# ATLAS Authentication & Security Architecture

## 1. Overview
The ATLAS platform implements a zero-trust, stateless cryptographic authentication mechanism designed to protect company bid data, proprietary financial parameters, and private tender evaluations.

---

## 2. Password Hashing Specification (`crypto.scrypt`)

ATLAS utilizes Node.js native `crypto.scrypt` instead of legacy bcrypt or PBKDF2:
- **Memory/CPU Cost Parameter ($N$)**: 16,384 ($2^{14}$)
- **Block Size Parameter ($r$)**: 8
- **Parallelization Parameter ($p$)**: 1
- **Key Length**: 64 bytes (512 bits)
- **Salt**: 16 cryptographically secure random bytes generated via `crypto.randomBytes(16)`.
- **Stored Format**: `salt:hash` (both serialized in hexadecimal).

### Why scrypt?
Unlike SHA-256 or PBKDF2, scrypt is specifically engineered to be memory-hard, making brute-force attacks via Application-Specific Integrated Circuits (ASICs) and GPU mining rigs economically unviable.

---

## 3. Timing-Attack Defense & Constant-Time Verification

### 3.1 Constant-Time Equality
To prevent side-channel timing attacks that detect character-by-character discrepancies during password verification, ATLAS strictly employs `crypto.timingSafeEqual`:
```javascript
const hashBuffer = Buffer.from(storedHash, 'hex');
const testBuffer = Buffer.from(computedHash, 'hex');
const matches = crypto.timingSafeEqual(hashBuffer, testBuffer);
```

### 3.2 Mitigation Against User Enumeration
Attackers often measure server response times to discover whether an email exists in the database (since hashing a candidate password takes ~60ms whereas a database "not found" return takes <2ms).

ATLAS defends against this by computing a dummy scrypt hash whenever an unknown email is submitted:
```javascript
if (!user) {
  // Execute dummy scrypt hash to equalize response latency
  await hashPassword('dummy_constant_entropy_buffer');
  return res.status(401).json({ error: 'Invalid email or password' });
}
```
As a result, both valid and invalid email responses take an identical ~60-70ms to respond, completely eliminating timing leakage.

---

## 4. JSON Web Tokens (JWT) & Session Management

- **Algorithm**: HMAC with SHA-256 (`HS256`).
- **Secret Entropy**: 48 bytes (384 bits) of cryptographically random entropy stored in Azure App Settings (`JWT_SECRET`).
- **Token Expiry**: 8 hours (`expiresIn: '8h'`).
- **Payload Claims**:
  ```json
  {
    "userId": "6af8a5...",
    "email": "demo.a@atlas.demo",
    "role": "bidder",
    "iat": 1731610800,
    "exp": 1731639600
  }
  ```
- **Storage Strategy**:
  - Web client stores the token in `sessionStorage` (cleared on browser close) or `localStorage` when "Remember Me" is checked.
  - Stored under key `atlas_auth_token`.

---

## 5. Multi-Tenant Data Isolation
Every data mutation and lookup query in the repository layer automatically enforces the tenant boundary:
- Companies: `db.companies.find({ userId })`
- Notes: `db.notes.find({ userId, tenderId })`
- Saved Tenders: `db.savedTenders.find({ userId })`

Any attempt to access or mutate a record owned by a different `userId` results in an immediate `403 Forbidden` response.
