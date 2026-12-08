# GB STUDY — Security Specification & Dirty Dozen Audit

## 1. Data Invariants
1. **Immutable Custom Platforms (`custom_platforms`)**: Only verified Admins (`gbclasses8@gmail.com` or `/admins/{uid}`) may create a platform with strict URL, icon, and length bounds. Once created, a platform can **NEVER** be updated or deleted (`allow update, delete: if false`).
2. **Admin-Controlled 16:9 Carousel Banners (`carousel_banners`)**: Only verified Admins may create or delete 16:9 carousel banners. All users have public read-only access for instant real-time updates.
3. **Posts & Polls (`posts`)**: Only verified Admins may create or delete posts/polls. Public students may ONLY perform bounded vote/reaction updates (`affectedKeys().hasOnly(['optionVotes', 'totalVotes', 'reactionCounts'])`) without altering `title`, `options`, `createdBy`, or `createdAt`.
4. **Private Comments (`private_comments`)**: Any student may create a size-bounded private comment referencing an existing `postId`. Only verified Admins may `get`, `list`, or `delete` private comments (zero student-to-student PII exposure).
5. **Global App Config (`app_config`)**: Only verified Admins may create/update `app_config` documents; all users may read them.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Platform Creation**: Anonymous request creating `/custom_platforms/p1` -> Rejected (`!isAdmin()`).
2. **Non-Admin Platform Deletion**: Even an Admin attempting `DELETE /custom_platforms/p1` -> Rejected (`allow delete: if false`).
3. **Unverified Admin Email Spoof**: User token with `email == 'gbclasses8@gmail.com'` but `email_verified: false` -> Rejected (`email_verified == true` enforced).
4. **Ghost Field Injection on Platform**: Admin creating platform with extra field `isOfficialHack: true` -> Rejected (`keys().hasOnly(...)`).
5. **Oversized ID Poisoning**: Request targeting `/posts/${'a'.repeat(200)}` -> Rejected (`isValidId` max 128 chars).
6. **Student Tampering with Poll Title**: Student update on `/posts/p1` changing `title` -> Rejected (`affectedKeys().hasOnly(['optionVotes', 'totalVotes', 'reactionCounts'])`).
7. **Student Bulk Vote Inflation**: Student update incrementing `totalVotes` by `+500` in one write -> Rejected (`totalVotes - existing().totalVotes` bounded to `[-1, 1]`).
8. **Student Injecting Unlisted Emoji Key**: Student update adding `'💀'` to `reactionCounts` -> Rejected (`reactionCounts.keys().hasOnly(['❤️', '🔥', '👏', '😢', '😮', '😁'])`).
9. **Student Reading Other Students' Private Comments**: Unauthenticated `LIST /private_comments` -> Rejected (`allow list: if isAdmin()`).
10. **Client Timestamp Forgery**: Creating a post or comment with backdated `createdAt` (`!= request.time`) -> Rejected (`incoming().createdAt == request.time`).
11. **Banner Deletion by Non-Admin**: Non-admin issuing `DELETE /carousel_banners/b1` -> Rejected (`isAdmin()` required).
12. **Self-Assigned Admin Escalation**: Non-admin writing `/admins/{uid}` -> Rejected (`allow read, write: if false` for clients).
