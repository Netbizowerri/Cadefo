# Full-Stack Agent Engineering Standards (`vercel-labs/agent-skills`)

## Core Engineering Rules Applied to CADEFO
1. **Monetary Integrity**: Store all money strictly as integer kobo (`100000` = ₦1,000.00) in PostgreSQL and format cleanly in Naira (`₦`).
2. **Server-Authoritative Business Logic**:
   - Membership Numbers (`CADEFO-000001`) are generated exclusively on the server via PostgreSQL sequence after verified payment confirmation.
   - Paystack webhooks verify `x-paystack-signature` using HMAC-SHA512 before activating memberships, issuing time-limited E-Book tokens, or recording 20% referral rewards.
   - Monthly referral reward activation runs idempotently and logs every execution in `audit_log`.
3. **Security & Privacy (NDPA)**:
   - Validate all inputs on client and server with `zod`.
   - Hash passwords with `crypto.scryptSync` + per-user random salt; verify tokens server-side (`Authorization: Bearer`).
   - Store uploaded CVs and insurance documents outside webroot with path-confinement checks (`path.resolve` + `path.sep`).
4. **Mobile-First Performance**:
   - Route-level lazy loading (`React.lazy`), clean empty/loading/error states, and full responsiveness from 360px mobile to 1440px desktop.
