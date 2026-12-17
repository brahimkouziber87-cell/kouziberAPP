# Security Summary

**Reviewed Files**: 9 (`server.ts`, `standalone-server.cjs`, `.env.example`, `firestore.rules`, `firebase-blueprint.json`, `public/firebase-setup.js`, `src/AiRemediationView.tsx`, `tests/server-security.test.mjs`, `package.json`)
**Issues Resolved**: 5

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Response Header Sanitization | `server.ts` | 1536 | The `year` query parameter on `/api/calendar/ministerial-milestones.ics` and `/api/calendar/decree.ics` was placed directly inside the `Content-Disposition` filename header. | Medium | Fixed | Restricted `year` to alphanumeric, underscore, and hyphen characters (`[^a-zA-Z0-9_-]`) capped at 20 characters before building the filename header. |
| Proxy Header Trust Consistency | `server.ts`, `standalone-server.cjs` | 99, 179 | `X-Forwarded-Proto` and `X-Forwarded-Host` were read even when `TRUST_PROXY` was disabled, allowing direct-connection clients to spoof HTTPS or forwarded host values. | Medium | Fixed | Centralized forwarded-header checks (`isTrustedHttpsRequest`, `getEffectiveRequestHost`, and `trustProxy`) so `X-Forwarded-*` headers are honored only when `TRUST_PROXY` is enabled. |
| API Endpoint CORS Scope | `standalone-server.cjs` | 118 | Wildcard `Access-Control-Allow-Origin: *` excluded `/api/cloud-sync/*` but still applied to `/api/analyze-class`. | Low | Fixed | Excluded all `/api/*` routes from permissive wildcard CORS headers in `standalone-server.cjs`. |
| Cloud Sync Payload & Atomic Storage | `server.ts`, `standalone-server.cjs` | 4972, 351 | Vault backup writes accepted raw parsed JSON keys without stripping `__proto__`/`constructor`/`prototype`, and `standalone-server.cjs` overwrote the vault file directly instead of atomic rename. | Low | Fixed | Applied recursive dangerous-key stripping (`stripDangerousKeysDeep` / `stripDangerousKeys`) on `/api/cloud-sync/push` and switched `standalone-server.cjs` to temporary-file write plus `fs.renameSync`. |
| Dependency Advisories (`npm audit`) | `package.json`, `package-lock.json` | — | Transitive/dev dependencies (`body-parser`, `proxy-addr`, `undici`, `zod`, `puppeteer`) report upstream advisories in `package-lock.json` (while runtime `vite` 6.4.6, `ws` 8.23.2, `express` 4.22.3, and `qs` 6.17.2 are already installed). | Low | Needs Follow-Up | Verified live `node_modules` runtime versions and avoided breaking major updates (`vite`/`express` major bumps); refresh `package-lock.json` and review `puppeteer` placement when next updating dependencies. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Firestore Rules & Owner Isolation | `firestore.rules` | Default-deny rule at root, email verification (`email_verified == true`), owner allowlist stored in inaccessible `config/owner` document, Base64 slot binding, and strict schema/size allowlists. |
| Cloud Sync Session & Vault Encryption | `server.ts`, `standalone-server.cjs` | Strictly accepts verified Google OAuth / RS256 Firebase ID tokens (`email_verified === true`), signs `HttpOnly; Secure; SameSite=None; Partitioned` cookies over HTTPS, and encrypts vault payloads with AES-256-GCM + PBKDF2-HMAC-SHA256. |
| Client HTML & AI Output Rendering | `src/AiRemediationView.tsx`, `public/app.js`, `public/pedagogical-sharing.js` | Drops active tags/event handlers (`DOMParser` + allowlist sanitizers) before rendering AI HTML, validates raster image data URLs against SVG/script payloads, and escapes imported names/labels. |
| Internal Project File Isolation | `server.ts`, `standalone-server.cjs` | `blockInternalProjectPaths` and Vite `server.fs` strict allow/deny rules block access to `data/`, `.env*`, `server.ts`, `firestore.rules`, `tests/`, and config files. |
| WebSocket Collaboration Guard | `server.ts` | Rejects cross-origin WebSocket upgrades, prevents second-client teacher role hijacking, strips prototype-pollution keys, and bounds room/peer counts and message rates. |

## PoC Verification

### 1. Ministerial ICS Filename Header Sanitization
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unvalidated query parameter in `Content-Disposition` response header |
| Impact | Medium |
| Affected File | `server.ts:1536-1580` |
| Test Scenario | `GET /api/calendar/ministerial-milestones.ics?year=2026%22%3bfilename*%3dUTF-8''evil.html` |

#### How It Was Fixed
Sanitized `req.query.year` against `/[^a-zA-Z0-9_-]/g` and bounded its length to 20 characters before inserting it into the `Content-Disposition` header and calendar feed.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request hits `GET /api/calendar/ministerial-milestones.ics` with `year=2026";filename*=UTF-8''evil.html`. | Query string parsed by Express. |
| 2 | `server.ts:1536-1537` applies `rawYear.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20)`. | Quotes, semicolons, apostrophes, and dots are removed (`2026filenameUTF-8evilh`). |
| 3 | `Content-Disposition` receives `attachment; filename="ministerial-calendar-2026filenameUTF-8evilh.ics"`. | **Handled Safely** (no parameter breakout possible). |

#### Conclusion
**Fix Verified** - Characters outside `[a-zA-Z0-9_-]` can no longer alter `Content-Disposition` header attributes.

### 2. Proxy Header Trust Boundary (`TRUST_PROXY`)
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unconditional acceptance of `X-Forwarded-Proto` and `X-Forwarded-Host` |
| Impact | Medium |
| Affected File | `server.ts:97-115, 212-225, 3278, 4733, 5253` and `standalone-server.cjs:179-193` |
| Test Scenario | Direct HTTP request with forged `X-Forwarded-Proto: https` and `X-Forwarded-Host: attacker.example` when `TRUST_PROXY` is unset |

#### How It Was Fixed
Gated both `X-Forwarded-Proto` and `X-Forwarded-Host` reads behind `TRUST_PROXY` (enabled automatically only on Cloud Run `K_SERVICE` or explicit `TRUST_PROXY=true`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Direct client sends `X-Forwarded-Proto: https` and `X-Forwarded-Host: attacker.example` while `TRUST_PROXY` is false. | Headers reach Express/HTTP handler. |
| 2 | `isTrustedHttpsRequest(req)` checks `req.secure` then `!TRUST_PROXY`, returning `false`; `sameOriginGuard` and WebSocket check ignore `x-forwarded-host` and read `req.get('host')`. | Forged proxy headers are ignored. |
| 3 | HSTS header is not forced over plain HTTP and same-origin verification enforces the actual socket `Host` header. | **Handled Safely**. |

#### Conclusion
**Fix Verified** - Forwarded proxy headers cannot spoof HTTPS status or allowed host origins on direct connections.
