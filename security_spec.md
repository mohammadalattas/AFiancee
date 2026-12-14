# A Fiancee — Security Specification & Dirty Dozen TDD

## 1. Data Invariants
1. **Identity Locking**: Once registered, `Full_Name`, `City`, `Marital_Status_ID`, `uid` (in `profiles`), and `Registered_Email` (in `users_private`) are immutable on updates.
2. **PII Isolation**: `Registered_Email` and `Security_Answer_Hash` live strictly in `users_private/{uid}` (owner-only read/write). Direct `Contact_Info` lives in `profile_contacts/{uid}` (`allow get: if isSignedIn()`, `allow list: if false`).
3. **Blocked Emails**: Deleted account email hashes are permanently stored in `blocked_emails/{emailHash}` with `allow update, delete: if false`.
4. **Proposal Privacy & Terminal States**: Proposals can only be read (`get`/`list`) by `senderUid` or `receiverUid`. Only `Pending` proposals can transition (`Accepted`/`Rejected` by receiver, `Cancelled` by sender); terminal statuses are locked.
5. **Commitment Integrity**: Commitments can only be read by participants. Duplicate active commitments between two partners are blocked by `active_commitment_pairs/{pairKey}` inside Firestore transactions. Male `Max_Commitments = 4`, Female `Max_Commitments = 1`.
6. **Advertisement Lifecycle**: Ads are created as `Active` by their `ownerUid` with 30-day `End_Date`. Any authenticated user can report an active ad (`Active -> Reported_Removed`), immediately hiding it from active listings.
7. **Secure List Queries**: `profiles` and `advertisements` `allow list` rules explicitly evaluate `resource.data` so deleted/hidden profiles and expired/reported ads cannot be scraped by third parties.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated profile creation**: `create /profiles/attacker` without `request.auth`.
2. **Identity spoofing on profile create**: `create /profiles/otherUid` with `uid: "otherUid"` by signed-in user `attackerUid`.
3. **Modifying locked `Full_Name` on profile update**: `update /profiles/uid` changing `Full_Name`.
4. **Modifying locked `City` on profile update**: `update /profiles/uid` changing `City`.
5. **Modifying locked `Registered_Email` in `users_private`**: `update /users_private/uid` changing `Registered_Email`.
6. **Shadow field injection (`ghostField: true`)**: `create` or `update /profiles/uid` with extra undeclared field.
7. **Reading another user's `users_private` PII**: `get /users_private/victimUid` by `attackerUid`.
8. **Listing `proposals` of unrelated users**: `list /proposals` where `senderUid != auth.uid && receiverUid != auth.uid`.
9. **Sender accepting their own `Pending` proposal**: `update /proposals/p1` by `senderUid` setting `status: "Accepted"`.
10. **Mutating a terminal `Accepted` proposal**: `update /proposals/p1` changing `Accepted -> Cancelled`.
11. **Non-participant ending a commitment**: `update /commitments/c1` by `outsiderUid` setting `status: "Not Committed Anymore"`.
12. **Resource poisoning with oversized ID or string**: `create /profiles/valid` with `Full_Name` > 120 chars or `profileId` > 128 chars.
