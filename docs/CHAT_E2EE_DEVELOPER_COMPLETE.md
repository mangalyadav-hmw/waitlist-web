# Whibe chat E2EE — complete guide for app developers

**Single handoff document.** Implement and debug end-to-end encrypted chat against the **Connect (Whibe) API** without access to any backend or reference app repository.

| | |
|--|--|
| **REST prefix** | `/api/v1` |
| **Swagger** | Ask your team for the OpenAPI URL → section **End User Chats** |
| **Review date** | December 2026 |

### Table of contents

**Part I — API contract**

1. [What the server does](#1-what-the-server-does-and-does-not)  
2. [Connect `deviceId` vs libsignal](#2-two-different-device-id-concepts)  
3. [Bootstrap order](#3-bootstrap-order)  
4. [Device registration & `e2eeDevices`](#4-device-registration-and-e2eedevices)  
5. [Sending messages](#5-sending-messages)  
6. [Reading messages (REST)](#6-reading-messages-rest)  
7. [`deviceCopyMissing`](#7-devicecopymissing-true)  
8. [Socket.IO](#8-socketio)  
9. [Sender certificate](#9-sender-certificate-sealed-sender-inside-ciphertext)  
10. [Two-device test checklist](#10-two-device-e2ee-test-checklist)  
11. [Escalation to platform team](#11-escalation-to-platform-team)

**Part II — Your test thread investigated**

12. [Test short answers](#12-test-investigation-short-answers)  
13. [Conversation `6b19008c3a534ef8dd774a66`](#13-conversation-6b19008c3a534ef8dd774a66)  
14. [Device `6ea66381-…`](#14-device-id-6ea66381-e44f-488e-9721-b2753747746a)  
15. [Message sequence 29](#15-message-sequence-29)  
16. [Message sequence 10](#16-message-sequence-10-outgoing-audio)  
17. [Fan-out history seq 1–29](#17-fan-out-history-sequences-129)  
18. [Verdict: rotation vs fan-out vs backend bug](#18-verdict-rotation-vs-fan-out-vs-backend-bug)

---

# Part I — API contract

## 1. What the server does (and does not)

| Server | Your app |
|--------|----------|
| Key directory (public keys, prekeys) | libsignal PQXDH + Double Ratchet |
| Stores opaque ciphertext (`e2ee:v1:…`, `e2ee:v1:self:…`) | Encrypt / decrypt |
| One **device copy** per active E2EE device per message | Fan-out encrypt to every device in `e2eeDevices` |
| Returns only **this device’s** copy when you pass `deviceId` | Stable install `deviceId` + socket auth |

The server **never** decrypts message plaintext.

---

## 2. Two different “device id” concepts

- **Connect E2EE `deviceId`:** Stable UUID (or string) per app install. Used in REST, sockets, `devicePayloads`, and `e2eeDevices`.
- **libsignal `deviceId` (1–127):** Internal to Signal; **not** sent to Connect.

Every request that returns ciphertext must use the **Connect** `deviceId` for this install.

---

## 3. Bootstrap order

1. End-user login (OTP) → access token  
2. **`POST /api/v1/end-users/me/chats/devices`** — FCM + full PQXDH bundle  
3. Socket.IO with **`auth.deviceId`** = same install id  
4. Open conversation → **`e2eeDevices`**  
5. **`POST /api/v1/end-users/me/chats/conversations/:id/prekeys`** where sessions are missing  
6. Send with **`devicePayloads`**  
7. List / sync with **`?deviceId=`**

---

## 4. Device registration and `e2eeDevices`

### Register

`POST /api/v1/end-users/me/chats/devices`

Include push token, platform, **`deviceId`**, **`registrationId`**, identity key, signed prekeys, Kyber keys, one-time prekeys.

### Who is in `e2eeDevices`

On **GET conversation**, **`e2eeDevices`** lists every **active** participant device with a **complete** PQXDH bundle:

- `identityPublicKey`
- `signedPreKey` + `signedPreKeySignature`
- `pqSignedPreKey` + `pqSignedPreKeySignature`

Incomplete or **revoked** devices are **omitted**.

### Send targets

One **`devicePayloads`** entry per **active** device in that list. Your **sending** device may be omitted if you use local self-seal; you may also store **`e2ee:v1:self:`** on the server in `devicePayloads`.

Per payload, optional **`registrationId`** from `e2eeDevices`. Mismatch → **`STALE_DEVICE`** (409).

---

## 5. Sending messages

`POST /api/v1/end-users/me/chats/conversations/:conversationId/messages`

| Field | Notes |
|-------|--------|
| `clientMessageId` | Idempotency |
| `senderDeviceId` | This install’s Connect `deviceId` |
| `type` | `text`, `audio`, etc. |
| `body` | Legacy single blob, or omit when using fan-out |
| `devicePayloads` | `{ userId, deviceId, ciphertext, registrationId? }[]` |

Ciphertext prefixes: e.g. **`e2ee:v1:`**, **`e2ee:v1:self:`**.

### 201 Created

Message as **this sender device** sees it.

### 409 `CHAT_E2EE_DEVICE_MISMATCH`

| Code | Client action |
|------|----------------|
| `MISSING_DEVICE` | Claim session, add copy, resend (same `clientMessageId`) |
| `STALE_DEVICE` | Reset session, re-encrypt, resend |
| `EXTRA_DEVICE` | Remove extra copy, refresh `e2eeDevices`, resend |

Extra copies for inactive devices are **dropped** by the server without failing the send.

**Important:** If a participant has **no** active complete device on the server, the API does **not** require a copy for them. A send may succeed with only peer + self copies, or only a sender self-copy.

---

## 6. Reading messages (REST)

`GET /api/v1/end-users/me/chats/conversations/:conversationId/messages`

| Query | Purpose |
|-------|---------|
| `before` / `after` | `serverSequence` cursors |
| `limit` | Page size |
| **`deviceId`** | **Required** for E2EE — this install’s Connect id |

Sync: same endpoint with `after=<seq>&deviceId=<id>` (unless your Swagger documents a dedicated sync route).

### Message fields (E2EE)

| Field | Meaning |
|-------|---------|
| `senderRegistrationId` | Use for sender’s Signal address |
| `body` / `devicePayloads` | Your device’s ciphertext only when `deviceId` is set |
| **`deviceCopyMissing`** | §7 |
| `expired` | Retention removed ciphertext |

---

## 7. `deviceCopyMissing: true`

Set when:

1. You passed **`deviceId`** (REST or socket), and  
2. Message has **non-empty** stored `devicePayloads` (fan-out message), and  
3. **No** copy for your **`userId` + `deviceId`**, and  
4. Not retention-expired.

**Not** set for legacy **`body`-only** messages (empty `devicePayloads`); those still return `body`.

### Common causes

| Cause | What happened |
|-------|----------------|
| **Device id rotation** | Ciphertext stored for **old** `deviceId`; app queries with **new** id after reinstall. |
| **Never fanned out to you** | Send succeeded without your device in the active E2EE set (see Part II). |
| **Wrong API environment** | App’s `deviceId` never registered on the host that holds the message. |
| **Retention** | Undelivered copy expired (~30 days default). |

Unlikely if send returned 201 and your **`deviceId` matches** a stored `devicePayloads[].deviceId` for your `userId`.

### Client checks

1. `deviceId` on list/sync === registration === socket `auth.deviceId`.  
2. You appear in **`e2eeDevices`** before the peer sends.  
3. Send **201** response shows enough `devicePayloads` for a direct chat (usually peer + self when both sides active).

---

## 8. Socket.IO

```json
{
  "auth": {
    "token": "<access-jwt>",
    "deviceId": "<connect-install-device-id>"
  }
}
```

| Event | Notes |
|-------|--------|
| `chat:message:new` | Ciphertext for **this socket’s** `deviceId` |
| `chat:message:sent` | Sender echo |
| `chat:message:edited` | May not be per-device on all server versions; refetch with `deviceId` if decrypt fails |

Always set **`deviceId`** on connect.

---

## 9. Sender certificate (sealed sender inside ciphertext)

### Fetch

`GET /api/v1/end-users/me/chats/sender-certificate?deviceId=<your-device-id>`

Response: `userId`, `deviceId`, `keyHash`, `expiresAt` (ms), `signature` (base64), `publicKey` (base64 raw 32-byte Ed25519). TTL ~24h.

### Signed message (UTF-8)

```
connect-sender-cert-v1
<userId>
<deviceId>
<keyHash>
<expiresAt>
```

`keyHash` = SHA-256 **hex** of identity public key string. Verify with Ed25519.

### Pin signing key in your app

- Build flag e.g. **`CHAT_SENDER_CERT_PUBLIC_KEY`** = same base64 raw 32-byte key as `publicKey` in API responses.  
- Or pin first key that verifies, then enforce forever.  
- On receive: `cert.publicKey` === pinned key and signature valid.

Get production key value from your **platform team**.

### Inside Signal plaintext (before encrypt)

`\u0000connect-sender-v1\n` + base64url(JSON cert with `v`, `userId`, `deviceId`, `keyHash`, `expiresAt`, `signature`, `publicKey`) + `\n` + inner payload.

### After decrypt

Match `cert.userId` / `cert.deviceId` to message sender; `cert.keyHash` to session identity hash; cert not expired at send time.

---

## 10. Two-device E2EE test checklist

1. Both users: successful **`POST /devices`**; note **`deviceId`**.  
2. **`GET conversation`**: both in **`e2eeDevices`** with Kyber fields present.  
3. Send: **`devicePayloads`** includes peer (+ self). On **201**, count ≥ 2 for active direct chat.  
4. Socket + list use **same** `deviceId`.  
5. Recipient: `deviceCopyMissing: false` on new messages.

---

## 11. Escalation to platform team

Provide: API base URL, `conversationId`, `serverSequence` or `messageId`, your `userId`, **`deviceId`** used everywhere, full JSON for the message item, screenshot of your row in **`e2eeDevices`**, and whether the message was sent before or after this install registered.

---

# Part II — Your test thread investigated

**Environment:** Connect **staging/dev** database, **23 December 2026**.  
If your app used another API host, these IDs may not exist there — confirm environment first.

**Conversation:** `6b19008c3a534ef8dd774a66`  
**Device id you asked about:** `6ea66381-e44f-488e-9721-b2753747746a`

---

## 12. Test investigation — short answers

| Question | Answer |
|----------|--------|
| Seq **29** — which `deviceId` has the stored copy? | **`45873a40-94e7-42b0-9716-e2f2d524214c`** only (sender B). |
| Copy for **`6ea66381-…`**? | **No.** |
| Was **`6ea66381-…`** rotated from an older id? | **No** on this backend — **never registered**. |
| In **`e2eeDevices`** with complete PQXDH? | **No.** |
| Seq **10** stored copies? | **2** — peer B + sender A; A’s own is **`e2ee:v1:self:`** in `devicePayloads`. |
| Send-time `deviceCopies` | Not in DB; stored counts: seq **29** → **1**, seq **10** → **2**. |

| Verdict | Applies to this test? |
|---------|------------------------|
| Device id rotation for **`6ea66381-…`** | **No** |
| Missing fan-out (client / no active peer device) | **Yes** for seq **25–29** |
| Backend storage or delivery bug | **No** evidence |

---

## 13. Conversation `6b19008c3a534ef8dd774a66`

| Field | Value |
|--------|--------|
| Type | `direct` |
| `lastSeq` | 29 |
| Participant **A** | `4b21f6f6-76ff-48d3-bcde-dac53669bc0b` |
| Participant **B** | `b143b909-7e33-418b-a1bb-37c03c68e31b` |

---

## 14. Device id `6ea66381-e44f-488e-9721-b2753747746a`

| Check | Result |
|--------|--------|
| Device registration row (any status) | **None** |
| Any stored copy in this conversation | **None** |
| Current `e2eeDevices` | **Not listed** |

**Implication for app team:** Not device-id rotation for this uuid — **environment mismatch** or **`POST /devices` never succeeded** on this API host while the app shows this id locally.

---

## 15. Message sequence 29

| Field | Value |
|--------|--------|
| `messageId` | `6b2b7d938218dd11ddd86777` |
| `clientMessageId` | `9b02d9c0-8679-4831-b8a2-6cde66ceee9e` |
| `createdAt` | `2026-12-23T07:51:47.327Z` UTC |
| Sender | **B** (`b143b909-…`) |
| `senderDeviceId` | `45873a40-94e7-42b0-9716-e2f2d524214c` |
| Stored copies | **1** |

| Stored `userId` | Stored `deviceId` | Ciphertext type |
|-----------------|-------------------|-----------------|
| `b143b909-7e33-418b-a1bb-37c03c68e31b` | `45873a40-94e7-42b0-9716-e2f2d524214c` | `e2ee:v1:self:…` |

No copy for **A** or for **`6ea66381-…`**.

### Expected API

| Viewer | `deviceId` | Result |
|--------|------------|--------|
| **B** | `45873a40-94e7-42b0-9716-e2f2d524214c` | Ciphertext; **`deviceCopyMissing: false`** |
| **A** | any | **`deviceCopyMissing: true`**; no body |

At send time **A** had **no** active complete E2EE device (last complete device revoked **07:26:30** UTC, message **07:51:47** UTC). Server correctly accepted **one** copy (B self only).

---

## 16. Message sequence 10 (outgoing audio)

| Field | Value |
|--------|--------|
| `messageId` | `6b1a99d11f03a369631e8cb5` |
| Sender | **A** (`4b21f6f6-…`) |
| `senderDeviceId` | `e5f1b36a-e351-47aa-bef4-ab2fd232897b` |
| Stored copies | **2** |

| Role | `userId` | `deviceId` | Type |
|------|----------|------------|------|
| Peer B | `b143b909-…` | `c2fb0cd1-5976-4299-a1ca-867ae72ee4a4` | `e2ee:v1:…` |
| Sender A | `4b21f6f6-…` | `e5f1b36a-e351-47aa-bef4-ab2fd232897b` | **`e2ee:v1:self:…`** on server |

This shows **normal fan-out** when both sides had target devices on the server at that time.

---

## 17. Fan-out history (sequences 1–29)

| Sequences | Stored copy count | Notes |
|-----------|-------------------|--------|
| 1–2, 6–24 | 2 | A + B devices (varies by sender) |
| 3–5 | 1 | B only |
| **25–29** | **1** | B `45873a40-…` self-seal only |

Drop at seq **25** aligns with **A off the active E2EE list**, not a single-message backend failure on seq **29**.

### Registration snapshot (this backend)

**B — active:** `45873a40-94e7-42b0-9716-e2f2d524214c` (PQXDH complete, `registrationId` 12984).

**A — active complete devices at investigation:** **none**. Last complete: `750754dc-dfb5-4720-b98d-e74c39b1562f` revoked 2026-12-23 07:26:30 UTC.

**`e2eeDevices` equivalent today:** only B’s row above.

---

## 18. Verdict: rotation vs fan-out vs backend bug

### A. Device id rotation

- **`6ea66381-…`:** does **not** apply on this host.  
- **A on seq 29:** not rotation — **no copy for any A device id**.  
- **B on seq 25–29:** use **`45873a40-…`**; copy exists.

### B. Missing encryption fan-out

- **Seq 25–29:** **yes** — only B’s self-copy; A was not an active E2EE target on server. Fix: **A registers complete device before B sends**; B’s client must include A in `devicePayloads` when A appears in `e2eeDevices`.  
- **Seq 10:** fan-out **worked** (2 copies).

### C. Backend bug

- **Not supported** for seq 29 for recipient A (nothing stored to lose).  
- If **B** uses `deviceId=45873a40-94e7-42b0-9716-e2f2d524214c` and still gets `deviceCopyMissing` on seq 29, escalate with Part I §11 — platform data says copy **exists**.

---

## Platform behavior summary (Dec 2026)

- Successful sends **persist** accepted `devicePayloads`.  
- List, sync, and socket return ciphertext only for matching **`userId` + `deviceId`**.  
- `deviceCopyMissing` usually means **no copy for this device**, not silent server deletion of a matching copy.  
- No API contract change from this review; align **environment**, **registration**, **`e2eeDevices`**, and **fan-out** before the next two-device test.