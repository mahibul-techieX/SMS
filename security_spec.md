# Phase 0: Payload-First Security TDD Specification

## 1. Data Invariants

1. **Identity & Ownership Invariant**: Every document in `/issued_licenses/{licenseId}`, `/connected_schools/{schoolId}`, and `/support_tickets/{ticketId}` MUST have an `ownerId` matching `request.auth.uid` upon creation, and `ownerId` MUST remain immutable across all updates.
2. **Verified Email Invariant**: All read and write operations require an authenticated user with `request.auth.token.email_verified == true`.
3. **Strict Schema & Anti-Shadow-Field Invariant**: Every `create` and `update` must pass `isValidIssuedLicense(incoming())`, `isValidConnectedSchool(incoming())`, or `isValidSupportTicket(incoming())`, enforcing exact key allowlists (`keys().hasAll(...)` and `keys().hasOnly(...)`) and explicit string length and numeric bounds.
4. **Path Variable Hardening Invariant**: Every single-document operation (`get`, `create`, `update`, `delete`) must validate the path ID parameter via `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, length 1..128).
5. **Temporal Integrity Invariant**: `createdAt` and `updatedAt` must equal `request.time` on creation; `createdAt` is immutable on update and `updatedAt` must equal `request.time`.
6. **Terminal State Locking Invariant**: Once a `support_tickets` document reaches `status == 'Closed'`, non-admin users cannot mutate it further.
7. **Query Enforcer & Cost-Optimization Invariant**: `allow list` rules explicitly enforce `resource.data.ownerId == request.auth.uid || isBootstrappedAdmin()` without executing any `get()` or `exists()` lookups.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Unverified Email Spoof**: Authenticated user with `email: 'infomi957@gmail.com'` but `email_verified: false` attempting to read or write `/issued_licenses/LIC-101`.
2. **Identity Spoofing on Create**: Creating `/issued_licenses/LIC-101` with `ownerId: 'victim-uid'` instead of `request.auth.uid`.
3. **Shadow Field Injection on Create**: Creating `/issued_licenses/LIC-101` with an undeclared field `isSuperAdmin: true`.
4. **Shadow Field Injection on Update**: Updating `/connected_schools/SCH-01` with an undeclared field `bypassExpiry: true`.
5. **Path ID Poisoning**: Creating `/issued_licenses/bad$id!with spaces` or a 500-character ID.
6. **Value Poisoning (Oversized String)**: Updating `schoolName` in `/issued_licenses/LIC-101` with a 5,000-character string (exceeding `maxLength: 200`).
7. **Enum Bypass Attack**: Updating `tier` in `/connected_schools/SCH-01` to `'unlimited-hacked'` (outside `['trial', 'standard', 'enterprise']`).
8. **Immutable Field Mutation (`ownerId` / `createdAt`)**: Updating `/issued_licenses/LIC-101` to change `ownerId` or `createdAt`.
9. **Client Timestamp Forgery**: Creating or updating `/connected_schools/SCH-01` with a forged past or future `updatedAt` instead of `request.time`.
10. **PII / Cross-Tenant Blanket Read**: Authenticated non-owner attempting `get` on another user's `/issued_licenses/LIC-101` or `/support_tickets/TCK-901`.
11. **Unfiltered List Scraping**: Authenticated non-owner executing an unfiltered `list` query across `/issued_licenses` without constraining `ownerId == request.auth.uid`.
12. **Terminal State Unlocking**: Non-admin user attempting to update a `/support_tickets/TCK-901` document whose existing `status` is `'Closed'`.
