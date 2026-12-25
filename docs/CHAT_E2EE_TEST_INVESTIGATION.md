# E2EE test investigation — conversation `6b19008c3a534ef8dd774a66`

> **Handoff:** Everything is merged in **[CHAT_E2EE_DEVELOPER_COMPLETE.md](./CHAT_E2EE_DEVELOPER_COMPLETE.md)** — give that single file to app developers.

**For app developers** (no backend repo required). General API behavior: [CHAT_E2EE_MESSAGING.md](./CHAT_E2EE_MESSAGING.md).

**Question:** For your test, is `deviceCopyMissing: true` due to **device-id rotation**, **missing Flutter fan-out**, or a **backend storage/delivery bug**?

**Data checked:** Connect **staging/dev** database, **23 December 2026**.  
If the app used a **different API host**, repeat the same IDs there — this report is only authoritative for the environment that holds this conversation document.

---

## Short answers

| Your question | Answer |
|---------------|--------|
| Seq **29** — which `deviceId` has the stored ciphertext? | **`45873a40-94e7-42b0-9716-e2f2d524214c`** only (sender B’s device). |
| Does the copy belong to **`6ea66381-e44f-488e-9721-b2753747746a`**? | **No.** That id has **no** row in device registration and **no** stored copy on any message in this conversation. |
| Was `6ea66381-…` rotated from an older id? | **Not on this backend.** It was **never registered** here. This is **not** the “old device id vs new device id” pattern for that uuid. |
| Is `6ea66381-…` in **`e2eeDevices`** with complete PQXDH? | **No.** |
| Seq **10** — what was stored? | **Two** copies: peer B + sender A’s own; sender’s copy is **`e2ee:v1:self:`** **on the backend** in `devicePayloads`. |
| Send-time `deviceCopies` | Not persisted; for seq **29** stored count = **1** (equals accepted fan-out). For seq **10** = **2**. |

**Verdict for this test on this backend:**

| Cause | Applies? |
|-------|----------|
| Device id rotation for **`6ea66381-…`** | **No** — id unknown here. |
| Missing client fan-out (seq **25–29**) | **Yes** — only sender self-copy stored; **recipient A had no active E2EE device** on server at send time. |
| Backend dropped a stored copy on read | **No** evidence. |

---

## 1. Conversation

| Field | Value |
|--------|--------|
| `conversationId` | `6b19008c3a534ef8dd774a66` |
| Type | `direct` |
| `lastSeq` | 29 |
| Participant **A** | `4b21f6f6-76ff-48d3-bcde-dac53669bc0b` |
| Participant **B** | `b143b909-7e33-418b-a1bb-37c03c68e31b` |

---

## 2. Device id you asked about: `6ea66381-e44f-488e-9721-b2753747746a`

| Check | Result on this backend |
|--------|-------------------------|
| Row in device registration (active or revoked) | **None** |
| Any `devicePayloads[].deviceId` in this conversation | **None** |
| Appears in current `e2eeDevices` (active + complete PQXDH) | **No** |

**What that means for the app team**

1. Confirm the build points at the **same API base URL** as this database (staging vs production).  
2. Confirm **`POST /api/v1/end-users/me/chats/devices`** completed successfully for that install on that host.  
3. If the app shows `6ea66381-…` locally but the server never received it, list/sync will not find copies keyed to that id.

This is **not** “message encrypted for older device `X` while you now use `6ea66381`” on this environment — **`6ea66381` was never on the server.**

---

## 3. Message sequence 29 (incoming text from B)

| Field | Value |
|--------|--------|
| `messageId` | `6b2b7d938218dd11ddd86777` |
| `clientMessageId` | `9b02d9c0-8679-4831-b8a2-6cde66ceee9e` |
| `createdAt` | `2026-12-23T07:51:47.327Z` (UTC) |
| **Sender** | **B** — `b143b909-7e33-418b-a1bb-37c03c68e31b` |
| `senderDeviceId` | `45873a40-94e7-42b0-9716-e2f2d524214c` |
| `body` | absent (fan-out-only message) |
| **`devicePayloads` count (stored)** | **1** |

### Stored encrypted copy (actual ids)

| `userId` | `deviceId` | Client ciphertext type (after server at-rest unwrap) |
|----------|------------|----------------------------------------------------------|
| `b143b909-7e33-418b-a1bb-37c03c68e31b` | **`45873a40-94e7-42b0-9716-e2f2d524214c`** | **`e2ee:v1:self:…`** (self-sealed blob stored server-side) |

- **Copy for `6ea66381-…`:** **does not exist.**  
- **Copy for participant A (`4b21f6f6-…`):** **does not exist.**

### Expected API behavior

| Viewer | `deviceId` in request / socket | Expected |
|--------|--------------------------------|----------|
| **B** (sender) | `45873a40-94e7-42b0-9716-e2f2d524214c` | Ciphertext returned; **`deviceCopyMissing: false`** |
| **A** (recipient) | any (including `6ea66381-…`) | **No ciphertext**; **`deviceCopyMissing: true`** (fan-out exists on server, but not for A) |

So if **A** was testing seq 29, missing content is because **no copy was ever stored for A**, not because the list API stripped a matching copy.

---

## 4. Why only one copy was accepted for seq 29

The API only **requires** ciphertext for **active, complete PQXDH** devices of participants (see [CHAT_E2EE_MESSAGING.md](./CHAT_E2EE_MESSAGING.md)).

At **`2026-12-23T07:51:47Z`**:

| Participant | Active complete E2EE device on server |
|-------------|----------------------------------------|
| **B** | Yes — `45873a40-94e7-42b0-9716-e2f2d524214c` |
| **A** | **No** — last complete device `750754dc-dfb5-4720-b98d-e74c39b1562f` was **revoked at `07:26:30` UTC** |

So the send could legally contain **only B’s self-copy**. The database shows exactly that — consistent with **client + server rules**, not a silent backend discard.

**Send-time `deviceCopies`:** only appears in server logs at send (`chat_message_fanout`). Durable evidence here: **`devicePayloads.length === 1`** for seq 29.

---

## 5. Device registration history (this backend)

### Participant B (`b143b909-…`)

| `deviceId` | Status | Complete PQXDH | `registrationId` | Notes |
|------------|--------|----------------|------------------|--------|
| **`45873a40-94e7-42b0-9716-e2f2d524214c`** | **Active** | Yes | 12984 | Updated `2026-12-23T07:48:52Z` |
| Same id (duplicate row) | Revoked | Yes | 12984 | Token rotation instant before active row |
| `09a0cc31-…` | Revoked | Yes | — | Older |

B moved to **`45873a40-…`** before seq **25**; messages **25–29** all store only this device.

### Participant A (`4b21f6f6-…`)

| `deviceId` | Revoked (UTC) | Complete PQXDH | Notes |
|------------|---------------|----------------|--------|
| **`750754dc-dfb5-4720-b98d-e74c39b1562f`** | **2026-12-23 07:26:30** | Yes | Last complete device before seq 29 |
| `2511aa9c-…`, `9badacfc-…`, … | Earlier | Mixed | Prior test rotations |
| **`e5f1b36a-e351-47aa-bef4-ab2fd232897b`** | 2025-12-11 | No (incomplete) | Used as `senderDeviceId` on early messages e.g. seq 10 |
| **`6ea66381-…`** | — | — | **Never registered** |

### Current `e2eeDevices` for this conversation (API-equivalent)

Only devices that are **non-revoked** and **complete PQXDH**:

| `userId` | `deviceId` | `registrationId` |
|----------|------------|------------------|
| `b143b909-7e33-418b-a1bb-37c03c68e31b` | `45873a40-94e7-42b0-9716-e2f2d524214c` | 12984 |

**A does not appear** — no active complete bundle on this host at investigation time.

---

## 6. Outgoing sequence 10 (audio, sent by A)

| Field | Value |
|--------|--------|
| `messageId` | `6b1a99d11f03a369631e8cb5` |
| `clientMessageId` | `ac6a3c31-95cf-45ea-918a-ca31b55204bb` |
| `createdAt` | `2026-12-10T12:23:45.888Z` |
| **Sender** | **A** — `4b21f6f6-…` |
| `senderDeviceId` | `e5f1b36a-e351-47aa-bef4-ab2fd232897b` |
| **`devicePayloads` count (stored)** | **2** |
| `body` | absent |

### Stored copies (submitted payload set as persisted)

| Role | `userId` | `deviceId` | Ciphertext type |
|------|----------|------------|-----------------|
| Peer **B** | `b143b909-…` | `c2fb0cd1-5976-4299-a1ca-867ae72ee4a4` | `e2ee:v1:…` (Signal to peer) |
| Sender **A** (own) | `4b21f6f6-…` | `e5f1b36a-e351-47aa-bef4-ab2fd232897b` | **`e2ee:v1:self:…` in `devicePayloads`** |

The original HTTP request body is not logged; **Mongo is the send-time record.** For seq 10, fan-out **did** include the peer and the sender’s own copy on the backend (self-seal in `devicePayloads`, not only local-only).

---

## 7. Fan-out pattern for all sequences in this chat

| Sequences | Stored `devicePayloads` count | Device ids in store (abbrev.) |
|-----------|-------------------------------|-------------------------------|
| 1–2 | 2 | A `e5f1b36a`, B `c2fb0cd1` |
| 3–5 | 1 | B `c2fb0cd1` only |
| 6–24 | 2 | Mix of A `e5f1b36a`, B `c2fb0cd1` |
| **25–29** | **1** | **B `45873a40` only** (self-seal) |

The drop to **one** stored copy from seq **25** onward matches **A having no active complete E2EE device** on the server, while **B** sends with only a self-copy. It does **not** look like a one-message backend regression on seq 29 alone.

---

## 8. Distinguishing the three hypotheses (your test)

### A. Device id rotation

- **For `6ea66381-…`:** **Does not apply** on this backend (id never existed in registration or Mongo).  
- **For A reading old messages:** earlier seqs may reference **revoked** ids (`e5f1b36a`, `750754dc`, …). That **would** cause `deviceCopyMissing` when querying with a **new** id — but seq **29** has **no** copy for **any** A device id.  
- **For B:** use **`45873a40-…`** for seq **25–29**; copy **is** stored.

### B. Missing encryption fan-out (client)

- **Seq 25–29:** **Yes** — only one copy stored; **recipient A was not in the active E2EE set**, so the server did not require A’s copy. If the product expectation is that B’s message must be readable on A’s phone, **A must register a complete device before B sends** and B’s client must include A in `devicePayloads`.  
- **Seq 10:** **No** — two copies stored (peer + self).

### C. Backend storage / delivery bug

- **Not supported** for seq **29**: nothing was stored for A to lose on read.  
- If **B** calls list/sync with `deviceId=45873a40-94e7-42b0-9716-e2f2d524214c` and still gets `deviceCopyMissing: true`, escalate with full JSON — this database says that copy **exists**.

---

## 9. What to verify in the app before the next two-device test

1. **Same API host** for register, send, list, and socket.  
2. After login, **`GET conversation`** → both users appear in **`e2eeDevices`** with non-empty `pqSignedPreKey`.  
3. On send **201**, inspect response `devicePayloads` length — for a direct chat with both sides active, expect **≥ 2** entries (peer + self).  
4. List history with **`?deviceId=`** equal to the install id from step 2.  
5. Socket **`auth.deviceId`** must match that same id.

---

## 10. Escalation packet (if B still cannot decrypt seq 29)

Include:

- `conversationId`: `6b19008c3a534ef8dd774a66`  
- `serverSequence`: `29`  
- `messageId`: `6b2b7d938218dd11ddd86777`  
- Your `userId` and exact **`deviceId`** used in API + socket  
- Full message JSON from API  
- API base URL / environment name  

**Expected if you are B with `deviceId=45873a40-…`:** ciphertext present, `deviceCopyMissing: false`.