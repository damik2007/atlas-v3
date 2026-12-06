# ATLAS Security Architecture & Threat Model

## 1. Executive Summary & Core Posture
ATLAS combines a hardened React SPA deployed to Cloudflare Pages with a stateless Express 5 REST API hosted on Microsoft Azure App Service (Linux B1) backed by MongoDB Atlas M0 (with deterministic Web Worker / in-memory fallback when offline). Zero secrets, passwords, or private tokens exist in source code or public commit history.

---

## 2. Threat Model & Control Boundaries

### Asset Inventory
1. **Application Code & Static Assets**: Static HTML, CSS, JavaScript, Web Worker compute bundle, and self-hosted fonts.
2. **Client State**: Local UI preferences and fallback cache in `localStorage` (`atlas:v1`, `atlas:auth`); Bearer JWT tokens issued by the backend API.
3. **Server Persistence**: User credentials (`scrypt` salted hashes), company profiles, private tender notes, saved tenders, and anonymized feedback (`clientIdHash`).

### Security Controls
- **Authentication & Timing-Attack Defense**: Passwords are hashed using Node.js `crypto.scrypt` ($N=16384, r=8, p=1$, 16-byte random salt) and verified via `crypto.timingSafeEqual`. Unknown-email logins run `dummyVerify` to equalize response times.
- **Authorization & Tenant Isolation (OWASP API1 BOLA)**: Every protected endpoint validates the HS256 JWT (`JWT_SECRET` required $\ge 32$ chars in production) and scopes database reads/writes strictly by `userId`, returning `403 Forbidden` on cross-tenant access attempts.
- **Administrative Export Guard**: `GET /api/feedback/export` requires `x-export-key` validated in constant time (`crypto.timingSafeEqual` over SHA-256 digests) and fails closed (`503`) if `EXPORT_KEY` is unconfigured in production.
- **Clickjacking & Injection Defense**: Enforced via Zod request validation, Helmet headers, `X-Frame-Options: DENY`, honeypot spam field on `POST /api/feedback`, and rate limiting (`express-rate-limit`).

---

## 3. Content Security Policy (CSP) Specifications

Defined in `public/_headers` and deployed at the edge via Cloudflare Pages:

```http
Content-Security-Policy: default-src 'self'; script-src 'self' 'sha256-a/zMjS9Jy/A54GTrKX5u9dbcx7pJNR5eqwdlEnE/fGE='; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://atlas-tenders-api-k79b.azurewebsites.net https://*.azurewebsites.net http://localhost:3098 http://localhost:3001; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'
```

### Additional Security Headers

```http
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), accelerometer=(), gyroscope=(), magnetometer=(), display-capture=(), screen-wake-lock=()
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
```

---

## 4. Supply Chain & Secret Management

1. **Zero Plaintext Secrets**: Tracked files and squashed `main` history pass `gitleaks` scans; local `.env`, handover secrets, and archives are blocked via `.gitignore`.
2. **SAST Verification**: Audited with Semgrep (`p/javascript`, `p/nodejs`, `p/secrets`); XML tender route (`GET /api/tenders/:id.xml`) uses `escapeXml()` and `application/xml` content type.
3. **Runtime Dependency Posture**: Production runtime uses `HashRouter` (client-side hash routing without SSR hydration or untrusted redirect targets). Keep dependencies updated regularly via `npm audit`.
