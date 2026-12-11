# Security Roadmap

> This document is a forward-looking implementation plan. The current GitHub Pages demo is not production-secure and must not be used for confidential plant data or real operational control.

## Security implementation gate

Complete and approve this roadmap before connecting any real PLC, DCS, SCADA, Historian, LIMS, ERP, CMMS, employee identity, or confidential operational data.

## 1. Identity and authentication
- Replace demo/localStorage user handling with server-side identity management.
- Support secure sign-in, session expiry, logout, password reset and optional MFA.
- Store password verifiers using a modern adaptive password hash; never store plaintext passwords.
- Protect sessions with secure, HttpOnly, SameSite cookies and CSRF controls where applicable.

## 2. Authorization and tenant isolation
- Enforce role and granular permissions on the server/API, not only in the interface.
- Scope every query and mutation by authorized plant and organizational boundary.
- Deny access by default; validate permissions on every protected operation.
- Add tests for cross-plant and privilege-escalation attempts.

## 3. Application and API security
- Validate and normalize all input on the server.
- Apply rate limits, request size limits, secure headers, and safe error handling.
- Protect against injection, XSS, CSRF, IDOR/BOLA, and insecure direct object access.
- Keep secrets in a managed secret store; never commit credentials or tokens.
- Use dependency scanning, code review, and release checks.

## 4. Industrial OT/IT boundary
- Keep the dashboard and analytics outside the control network.
- Use an approved OT/IT DMZ and a hardened, read-only data gateway.
- Permit only explicitly approved outbound data flows; no dashboard-to-PLC command path.
- Separate collection, storage, analytics, and presentation networks.
- Review firewall rules and data mappings with plant automation and cybersecurity teams.

## 5. Data protection and audit
- Encrypt traffic in transit and sensitive data at rest.
- Define retention, backup, restore, and disaster-recovery procedures.
- Record authentication, access denials, permission changes, exports, configuration changes, and data-ingestion events.
- Restrict audit-log access and protect logs against tampering.

## 6. Verification and go-live
- Threat-model the architecture and document trust boundaries.
- Run SAST, dependency and container scans, API authorization tests, and penetration testing.
- Test backup restoration, incident response, key rotation, and account recovery.
- Obtain written approval from IT security, OT/automation, plant operations, and data owners.

## Current demo limitations
- User roles and permissions are presentation-only.
- Browser localStorage is not an authentication system or shared database.
- Demo records are synthetic; do not enter credentials, personal information, or confidential plant data.
- No live OT connection or control capability is implemented.
