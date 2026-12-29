# Security Specification — The Curious Developer

## 1. Data Invariants
1. **Default-Deny Baseline**: Every Firestore path not explicitly matched is denied for all reads and writes.
2. **Owner-Only Mutations**: Only an authenticated Google user with `email_verified == true` who either exists in `/admins/{request.auth.uid}` or matches the bootstrapped owner email (`kvssevitha@gmail.com`) may create, update, or delete portfolio content or modify settings.
3. **Zero Public Admin Claiming**: Visitors cannot write to `/admins/{uid}` to elevate themselves. Only an existing verified owner (or Firebase Console administrator) can manage `/admins`.
4. **Public Read Scope**: Unauthenticated visitors may read `/settings/site`, published & visible `/sections`, published & non-hidden `/projects`, and published & visible `/entries`. Draft or hidden documents remain strictly private to the owner.
5. **Immutable Provenance**: `ownerId` and `createdAt` cannot be modified after creation; `createdAt` and `updatedAt` must equal `request.time`.
6. **Strict Payload Boundaries**: Every document creation requires exact key validation (`hasAll` + `hasOnly`), type checks, string length bounds, ID regex checks (`^[a-zA-Z0-9_\-]+$`), and bounded array sizes.
7. **Storage Safety**: Only the authorized owner may upload or delete images under `/portfolio/{uid}/...`, restricted to safe raster image MIME types (`image/jpeg`, `image/png`, `image/webp`, `image/gif`, `image/x-icon`) and `<= 5 MB`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Write**: `{ "title": "Hacked" }` to `/projects/p1` with `auth = null`.
2. **Non-Owner Authenticated Write**: Google user `other@example.com` (`email_verified: true`) writes to `/settings/site`.
3. **Unverified Owner Email Spoof**: User with `email: "kvssevitha@gmail.com"` and `email_verified: false` attempts write to `/settings/site`.
4. **Self-Assigned Admin Escalation**: Visitor writes `{ "uid": "attacker", "email": "attacker@x.com", "role": "owner" }` to `/admins/attacker`.
5. **Shadow Ghost Field Injection**: Owner writes a project including `"isAdmin": true` or `"extraShadow": "payload"`.
6. **ID Poisoning**: Owner creates `/projects/../../bad$id` or a 500-character document ID.
7. **Draft Leak via List Query**: Unauthenticated visitor queries `/projects` without `where('status', '==', 'published')`.
8. **Hidden Project Direct Read**: Unauthenticated visitor calls `getDoc(doc(db, 'projects', 'hidden-project-id'))`.
9. **OwnerId Spoofing on Create**: User writes `ownerId: "someone-else"` instead of `request.auth.uid`.
10. **Immutable Field Mutation**: Owner updates a project attempting to alter `createdAt` or `ownerId`.
11. **Oversized Array / String Exhaustion**: Payload sends `technologies` with 250 elements or `fullArticle` exceeding 25,000 characters.
12. **Client-Spoofed Timestamp**: Payload sends `updatedAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()`.
