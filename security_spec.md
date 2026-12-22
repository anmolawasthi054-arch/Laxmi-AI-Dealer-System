# Security Specification — Laxmi AI Dealer System

## Data Invariants
1. Only authenticated users with verified emails (`email_verified == true`) listed in `/admins/{uid}` or matching the bootstrapped super admin email may read or mutate any dealer record.
2. No public or unauthenticated reads or writes exist anywhere in Firestore.
3. All document IDs match `^[a-zA-Z0-9_\-]+$` with maximum length 128.
4. `createdAt` must equal `request.time` on creation and cannot be modified on update; `updatedAt` must equal `request.time` on update.
5. `payments` records cannot be deleted from the client ledger and cannot transition to `verified` without `verifiedBy == request.auth.uid`, `verifiedAt == request.time`, and a non-empty `upiReference`.
6. `activity_logs` are append-only immutable audit records (no client update or delete).
7. `demo_apks.downloadUrl` must use `https://` and never store binary APK content.
8. Non-admin users cannot self-assign admin privileges in `/admins/{uid}`.

## Dirty Dozen Adversarial Payloads (must all be denied)
1. Unauthenticated `list` on `/leads` -> PERMISSION_DENIED.
2. Signed-in user with `email_verified: false` spoofing admin email reading `/payments` -> PERMISSION_DENIED.
3. Non-admin authenticated user writing to `/admins/{theirUid}` with `role: "super_admin"` -> PERMISSION_DENIED.
4. Creating a `/leads` document with an extra shadow field `isVerified: true` -> PERMISSION_DENIED.
5. Creating a `/leads` document with a 200-char ID or invalid characters in document ID -> PERMISSION_DENIED.
6. Creating a `/payments` document with `verificationStatus: "verified"` without matching `verifiedBy` / `verifiedAt` -> PERMISSION_DENIED.
7. Deleting a `/payments` record -> PERMISSION_DENIED.
8. Updating or deleting an `/activity_logs` record -> PERMISSION_DENIED.
9. Updating `/leads/{id}` with a client-spoofed `createdAt` timestamp -> PERMISSION_DENIED.
10. Creating `/demo_apks` with `downloadUrl: "javascript:alert(1)"` -> PERMISSION_DENIED.
11. Creating `/campaigns` with `body` exceeding 8000 characters -> PERMISSION_DENIED.
12. Creating `/leads` with `createdBy` set to another user's UID -> PERMISSION_DENIED.
