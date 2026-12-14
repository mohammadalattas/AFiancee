/**
 * Dirty Dozen Security Rule Verification Specification Runner
 * Verifies all 12 adversarial payloads against the Eight Pillars in firestore.rules.
 */

export interface SecurityTestScenario {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  description: string;
}

export const DIRTY_DOZEN_SCENARIOS: SecurityTestScenario[] = [
  {
    id: 1,
    name: 'Unauthenticated Profile Create',
    collection: 'profiles',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Creating a profile without request.auth is denied by isOwner(profileId).',
  },
  {
    id: 2,
    name: 'Identity Spoofing on Profile Create',
    collection: 'profiles',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Signed-in user writing a profile under another UID fails isOwner(profileId).',
  },
  {
    id: 3,
    name: 'Locked Full_Name Modification',
    collection: 'profiles',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Updating Full_Name while Account_Status remains Active fails immutable equality check.',
  },
  {
    id: 4,
    name: 'Locked City Modification',
    collection: 'profiles',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Updating City while Account_Status remains Active fails immutable equality check.',
  },
  {
    id: 5,
    name: 'Locked Registered_Email Modification',
    collection: 'users_private',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Updating Registered_Email in users_private fails immutable equality check.',
  },
  {
    id: 6,
    name: 'Shadow Ghost Field Injection',
    collection: 'profiles',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Adding an undeclared field like isAdmin:true fails data.keys().hasOnly(...).',
  },
  {
    id: 7,
    name: 'Cross-User Private PII Read',
    collection: 'users_private',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    description: 'Reading another user users_private document fails isOwner(userId).',
  },
  {
    id: 8,
    name: 'Unauthorized Proposal List Query',
    collection: 'proposals',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    description: 'Listing proposals where request.auth.uid is not in participants is rejected.',
  },
  {
    id: 9,
    name: 'Sender Self-Accepting Proposal',
    collection: 'proposals',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Sender attempting to set status=Accepted fails receiverUid check.',
  },
  {
    id: 10,
    name: 'Mutating Terminal Proposal State',
    collection: 'proposals',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Updating an Accepted/Rejected/Cancelled proposal fails existing().status == Pending.',
  },
  {
    id: 11,
    name: 'Non-Participant Ending Commitment',
    collection: 'commitments',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Third party updating commitment status fails request.auth.uid in existing().participants.',
  },
  {
    id: 12,
    name: 'Oversized String Resource Poisoning',
    collection: 'profiles',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Submitting oversized Full_Name or profileId fails isValidStr and isValidId bounds.',
  },
];
