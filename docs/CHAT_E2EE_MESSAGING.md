# Chat E2EE messaging — guide for app developers

> **Handoff:** Use **[CHAT_E2EE_DEVELOPER_COMPLETE.md](./CHAT_E2EE_DEVELOPER_COMPLETE.md)** — one file with the full API guide **and** the test investigation for conversation `6b19008c3a534ef8dd774a66`.

Standalone contract and troubleshooting for building the **Whibe chat client** against the **Connect API**. You do not need access to the backend or reference app repositories.

**API section in Swagger:** *End User Chats* (ask your team for the OpenAPI URL, e.g. `https://<api-host>/docs`).  
**REST prefix:** `/api/v1`  
**Review date:** December 2026

---

## 1. What the server does (and does not)

| Server | Client (your app) |
|--------|-------------------|
| Key directory (public keys, prekeys) | libsignal PQXDH + Double Ratchet |
| Stores opaque ciphertext (`e2ee:v1:…`, `e2ee:v1:self:…`) | Encrypt / decrypt |
| One **device copy** per active E2EE device per message | Fan-out encrypt to every device in `e2eeDevices` |
| Returns only **this device’s** copy when you pass `deviceId` | Stable install `deviceId` + socket auth |

The server **never** decrypts message plaintext.

---

## 2. Important: two different “device id” concepts

- **Connect E2EE `deviceId`:** Stable UUID (or string) per app install. Used in REST, sockets, `devicePayloads`, and `e2eeDevices`.
- **libsignal `deviceId` (1–127):** Internal to the Signal stack; **not** what you send to Connect.

Every chat request that returns ciphertext must use the **Connect** `deviceId` for this install.

---

## 3. Bootstrap order

1. End-user login (OTP) → access token  
2. **`POST /api/v1/end-users/me/chats/devices`** — register FCM + full PQXDH bundle (identity, signed prekeys, Kyber, one-time prekeys)  
3. Socket.IO connect with **`auth.deviceId`** = same install id  
4. Open conversation → read **`e2eeDevices`**  
5. Claim prekeys where needed → **`POST .../conversations/:id/prekeys`**  
6. Send with **`devicePayloads`** (one entry per target device)  
7. List / sync with **`?deviceId=`**; handle **`deviceCopyMissing`**

---

## 4. Device registration (`e2eeDevices`)

### Register keys

`POST /api/v1/end-users/me/chats/devices`

Body includes push token, platform, **`deviceId`**, **`registrationId`**, identity + signed + one-time prekeys (PQXDH complete set).

### Who appears in `e2eeDevices`

When you **GET** a conversation, the response includes **`e2eeDevices`**: every **active** device of every participant with a **complete** PQXDH bundle:

- `identityPublicKey`
- `signedPreKey` + `signedPreKeySignature`
- `pqSignedPreKey` + `pqSignedPreKeySignature`

Devices missing Kyber/signatures are **excluded** (legacy incomplete rows). Revoked devices are excluded.

### Send targets

On **send**, you must supply **`devicePayloads`** with one ciphertext per **active** device in that list, except your **sending** device may be omitted (you may use a local self-sealed `e2ee:v1:self:` copy instead).

Optional field per payload: **`registrationId`** (from `e2eeDevices`). If it no longer matches the server row, send fails with **`STALE_DEVICE`** so you reset the session and re-encrypt.

---

## 5. Sending messages

`POST /api/v1/end-users/me/chats/conversations/:conversationId/messages`

| Field | Notes |
|-------|--------|
| `clientMessageId` | Idempotency |
| `senderDeviceId` | Connect install id that is sending |
| `type` | `text`, media types, etc. |
| `body` | Legacy single blob **or** omit when using fan-out |
| `devicePayloads` | `{ userId, deviceId, ciphertext, registrationId? }[]` |
| `media` / `mediaKey` | Media metadata often inside E2EE plaintext |

**Ciphertext** must match server-accepted prefixes (e.g. `e2ee:v1:`).

### Success (201)

Response is the message **as this sender device sees it** (your copy in `body` / `devicePayloads`).

### Failure (409) — `CHAT_E2EE_DEVICE_MISMATCH`

`devicePayloads` does not match the live device list. Each `errors[]` entry includes `userId`, `deviceId`, and a code:

| Code | Action |
|------|--------|
| `MISSING_DEVICE` | Claim session, add ciphertext for that device, resend (same `clientMessageId`) |
| `STALE_DEVICE` | Reset session for that device, re-encrypt, resend |
| `EXTRA_DEVICE` | Drop copy for device not active; refresh `e2eeDevices` and resend |

Extra copies alone do **not** fail the send; the server drops them.

---

## 6. Reading messages (REST)

### List history

`GET /api/v1/end-users/me/chats/conversations/:conversationId/messages`

| Query | Purpose |
|-------|---------|
| `before` / `after` | Sequence cursors (`serverSequence`) |
| `limit` | Page size |
| **`deviceId`** | **Required for E2EE decrypt** — this install’s Connect device id |

### Sync (catch-up)

`GET /api/v1/end-users/me/chats/conversations/:conversationId/messages?after=<seq>&deviceId=<id>`

(Or dedicated sync endpoint if documented in your Swagger revision — same `deviceId` rule.)

### Message item fields (E2EE-relevant)

| Field | Meaning |
|-------|---------|
| `senderId` | Who sent (JWT still identifies sender; not “sealed sender” at transport layer) |
| `senderDeviceId` | Connect id of sending install |
| **`senderRegistrationId`** | Signal registration id for **sender’s** device — use for `ProtocolAddress`, including if sender device was later revoked |
| `body` | This device’s ciphertext when fan-out maps to a single copy in `body` for convenience |
| `devicePayloads` | Usually **only your** `{ userId, deviceId, ciphertext }` when `deviceId` query is set |
| **`deviceCopyMissing`** | See §7 |
| `expired` | Retention removed ciphertext; cannot decrypt from server |

### Backup / restore helpers

Any backup endpoint that returns message content also needs **`?deviceId=`** where documented.

---

## 7. `deviceCopyMissing: true` (critical)

### When the API sets it

`true` when **all** of the following hold:

1. You passed **`deviceId`** on the request (or socket has `auth.deviceId`), and  
2. The message was stored with **per-device fan-out** (`devicePayloads` non-empty on server), and  
3. There is **no** stored copy for **your** `userId` + **that** `deviceId`, and  
4. The message is not expired via retention.

Then the API returns **no** decryptable `body` / `devicePayloads` for you.

### When it is **false** but content is still empty

- Deleted / view-once spent messages  
- Legacy messages: **`body`** only, empty `devicePayloads` — server still returns **`body`** when `deviceId` is set; **not** `deviceCopyMissing`

### What it means for UX

Copy was never encrypted for **this** install, or the server no longer has it (retention / never delivered). Same idea as Signal “message not available on this device.” **You cannot decrypt it** by calling the API again.

### Most common real cause (Dec 2026 investigation)

**Device id rotation:** User reinstalls, clears storage, or registers a **new** `deviceId` + identity. Old messages hold ciphertext only for **old** `deviceId`s. The app correctly uses the **new** active id in `?deviceId=` → `deviceCopyMissing: true`. This is **expected**, not a list bug.

**Illustrative example (staging data):**

| | |
|--|--|
| Conversation | `6aba289ab649aaca5cc0dffb` |
| `serverSequence` | `29` |
| Stored copy | user’s **old** device `dca6b449-fcd9-4513-bf68-9beb04379c19` |
| App today | **new** active device `98d4dff0-6d78-4192-a811-f68fbb9a3cc8` |
| API | `deviceCopyMissing: true`, no body |

### What is **unlikely** if send returned 201

Server “dropping” a matching copy in the serializer when `devicePayloads[].deviceId` **equals** your query `deviceId` and `userId` matches. If you believe that happened, escalate with §10.

### Client checks before blaming the API

1. **`deviceId` in list/sync** === **`deviceId` in device registration** === **`auth.deviceId` on socket** (trim whitespace).  
2. **`GET` conversation `e2eeDevices`** — confirm your row is the id you query.  
3. Message sent **after** this install existed — otherwise missing copy is by design.  
4. If you only ever sent **`body`** without fan-out, older peers may not have per-device copies.

---

## 8. Socket.IO

Connect to the chat namespace with JWT and:

```json
{ "auth": { "token": "<access>", "deviceId": "<connect-install-device-id>" } }
```

### Events (names may match your Swagger)

| Event | Payload |
|-------|---------|
| `chat:message:new` | Message item; ciphertext scoped to **this socket’s** `deviceId` |
| `chat:message:sent` | Echo to sender; sending socket gets full sender view |
| `chat:message:edited` | Edit payload — **may not** be per-device fan-out on all server versions; prefer refetch with `deviceId` after edit if decrypt fails |

If **`deviceId` is omitted** on the socket, behavior differs from REST with `deviceId` set (`deviceCopyMissing` rules). **Always pass `deviceId`.**

---

## 9. Sender certificate (sealed sender inside ciphertext)

Short-lived certificate so the **receiver** can trust sender identity **inside** the decrypted plaintext.

### Fetch

`GET /api/v1/end-users/me/chats/sender-certificate?deviceId=<your-connect-device-id>`

Response JSON (version `1`):

| Field | Type | Description |
|-------|------|-------------|
| `userId` | string | Certificate subject |
| `deviceId` | string | Connect install id |
| `keyHash` | string | SHA-256 **hex** of identity public key string |
| `expiresAt` | number | Unix ms expiry (~24 h from issue) |
| `signature` | string | Base64 Ed25519 signature |
| `publicKey` | string | Base64 **raw 32-byte** Ed25519 public key that signed |

404 if device has no identity key. 503 if certificates disabled in environment.

### Signed bytes (exact)

UTF-8 encode newline-separated lines (no trailing newline after last line optional — match verification below):

```
connect-sender-cert-v1
<userId>
<deviceId>
<keyHash>
<expiresAt>
```

`expiresAt` is decimal string of integer ms.

### Verify signature

- Algorithm: **Ed25519**  
- Message: bytes above  
- Public key: decode `publicKey` from base64 → 32 bytes  
- Signature: decode `signature` from base64  

### Pinning the signing key (your app)

Production should ship a known trust anchor:

- **Build-time constant:** e.g. dart-define `CHAT_SENDER_CERT_PUBLIC_KEY` = base64 raw 32-byte Ed25519 public key (same encoding as `publicKey` in the certificate response).  
- **First-use pin:** If empty, pin the first `publicKey` that successfully verifies a certificate, then require all future certs to use that key.  
- On receive: `cert.publicKey` must equal pinned key **and** signature must verify.

Ask **platform / backend** for the production `CHAT_SENDER_CERT_PUBLIC_KEY` value for your build flavors.

### Put certificate inside plaintext before encrypt

Prefix the Signal plaintext (before encrypting to each device):

1. Leading byte: **NUL** (`0x00`)  
2. ASCII: `connect-sender-v1\n`  
3. **base64url** (no padding) of UTF-8 JSON:

```json
{
  "v": 1,
  "userId": "...",
  "deviceId": "...",
  "keyHash": "...",
  "expiresAt": 1234567890123,
  "signature": "...",
  "publicKey": "..."
}
```

4. `\n`  
5. Remaining bytes = inner payload (UTF-8 text, media key JSON, etc.)

Messages without this prefix may still decrypt; treat sender as unverified.

### Receiver checks (after decrypt)

1. Parse envelope; verify cert signature with pinned key.  
2. `cert.userId` === message `senderId`; `cert.deviceId` === message `senderDeviceId` (when present).  
3. `cert.keyHash` === SHA-256 hex of remote identity key from session.  
4. Message `createdAt` / server time ≤ `cert.expiresAt`.

---

## 10. Two-device E2EE test checklist

1. **Device A & B:** Complete `POST /devices`; note each **`deviceId`** and **`registrationId`**.  
2. **Open conversation on both:** Save full **`e2eeDevices`** list.  
3. **A sends** after sessions exist: `devicePayloads` includes **B’s** `deviceId` (and A’s self copy or self-seal).  
4. **B live:** Socket with `auth.deviceId` = B’s id → `chat:message:new` has ciphertext.  
5. **B history:** `GET messages?deviceId=<B's id>` → same ciphertext, `deviceCopyMissing: false`.  
6. **B replies;** A symmetric.  
7. If mismatch: fix 409 errors before expecting delivery.

---

## 11. Escalating to backend / platform

Include:

| Data | Why |
|------|-----|
| `conversationId` | Locate thread |
| `serverSequence` or `messageId` | Locate message |
| Your `userId` | Viewer |
| **`deviceId` used in API + socket** | Must match active row |
| `GET conversation` → your row in `e2eeDevices` | Proves server knows device |
| Raw JSON snippet | `deviceCopyMissing`, `devicePayloads`, `senderRegistrationId` |
| Whether message was sent **before or after** this install | Explains missing history |

Backend operators can confirm whether stored copies reference a **different** `deviceId` (rotation) vs missing storage at send time (`chat_message_fanout` log `deviceCopies` at send).

---

## 12. Investigation summary (API behavior, Dec 2026)

Internal backend review (no API contract change) concluded:

- Successful sends **do** persist per-device ciphertext when `devicePayloads` are accepted.  
- `e2eeDevices` and send-time validation use the same **complete PQXDH** device set.  
- List/sync/socket filtering returns the copy for matching **`userId` + `deviceId`** only.  
- Reports of “correct registered device but always missing” most often trace to **querying with a new `deviceId` while ciphertext exists only for a revoked/previous id**.  
- Undelivered copy retention (default ~30 days) can strip copies for devices that never acked delivery → `deviceCopyMissing` / `expired`.  
- **No serializer fix** was deployed from that review; client alignment on stable `deviceId` and fan-out send is the primary fix path.

---

## 13. Related product docs

- Whibe waitlist site architecture (separate concern): [WHIBE_WAITLIST.md](./WHIBE_WAITLIST.md)

For chat-specific Swagger and pinned sender-cert keys, use your team’s API base URL and release notes.