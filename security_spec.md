# Security Specification — Aryan Sharma Portfolio

## 1. Data Invariants
1. **Single-Owner Administration**: Only a signed-in user with a verified email matching the owner (`aureviastudeoo@gmail.com`) or listed in `/admins/{uid}` may create, update, delete, or read draft records.
2. **Draft Confidentiality**: Unauthenticated visitors and non-admin signed-in users can only `get` or `list` `/projects` and `/timeline` documents where `status == 'published'`.
3. **Bounded Schemas**: Every string field enforces strict `.size()` caps, every list enforces max length + element type check on index 0 when non-empty, and every write enforces exact allowed keys via `hasAll` / `hasOnly` (on create) and `affectedKeys().hasOnly(...)` (on update).
4. **Immutable Ownership & Temporal Integrity**: On `/projects`, `createdBy` must equal `request.auth.uid` on create and cannot change on update; `createdAt` must equal `request.time` on create and cannot change on update; `updatedAt` must equal `request.time` on create and update.
5. **Path Hardening**: All single-document operations (`get`, `create`, `update`, `delete`) validate document IDs via `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. Dirty Dozen Malicious Payloads
1. Unauthenticated `create` on `/projects/p1` with `status: "published"` -> DENIED.
2. Authenticated non-admin `create` on `/projects/p2` with `createdBy: "attacker"` -> DENIED.
3. Authenticated user with matching admin email but `email_verified: false` -> DENIED.
4. Non-admin `list` query on `/projects` without `where('status', '==', 'published')` -> DENIED.
5. Admin `create` on `/projects/p3` with shadow key `isApproved: true` -> DENIED.
6. Admin `create` on `/projects/p4` with invalid `category: "Hacked"` -> DENIED.
7. Admin `create` on `/projects/p5` with `description` exceeding 2000 chars -> DENIED.
8. Admin `create` on `/projects/p6` with `software` array of 13 items (exceeds max 12) -> DENIED.
9. Admin `update` on `/projects/p1` modifying immutable `createdBy` or `createdAt` -> DENIED.
10. Admin `create` on `/projects/p7` with forged client timestamp `createdAt: 2020-01-01` -> DENIED.
11. Non-admin `get` on `/site/unknown_doc` or `list` on `/site` -> DENIED.
12. Non-admin `create` on `/admins/self_uid` for privilege escalation -> DENIED.
