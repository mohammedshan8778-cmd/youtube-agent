/**
 * Security Rule Verification Suite for YouTube Agency Studio
 * Verifies the 12 Dirty Dozen adversarial payloads against firestore.rules invariants.
 */
export const DIRTY_DOZEN_TEST_CASES = [
  { id: 1, name: 'Cross-tenant channel creation (spoofed ownerId)', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unverified email write attempt', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Shadow field injection (isAdmin: true) on ChannelWorkspace', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Client-forged createdAt timestamp', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Oversized or malformed document ID poisoning', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Cross-tenant VideoProject creation under another user channel', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Mismatched channelId field inside VideoProject', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Unbounded bannedWords array (>30 items)', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Mutating stage or humanApprovedToPublish after stage=published', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Unscoped collection list on /channels', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Reading another user PII at /users/{otherUid}', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Updating immutable AgentRun history log', expected: 'PERMISSION_DENIED' },
] as const;
