# Security Specification — YouTube Agency Studio

## 1. Data Invariants
1. **Owner Isolation**: Every `ChannelWorkspace`, `VideoProject`, and `AgentRun` is strictly scoped to `ownerId == request.auth.uid`. Cross-tenant reads or writes are denied.
2. **Master Gate Consistency**: Subcollections `/channels/{channelId}/videos/{videoId}` and `/channels/{channelId}/agentRuns/{runId}` verify both `resource.data.ownerId == request.auth.uid` and `get(/databases/$(database)/documents/channels/$(channelId)).data.ownerId == request.auth.uid`.
3. **Immutable Identity & Timestamps**: `ownerId`, `channelId`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
4. **Verified Auth**: All writes require `request.auth != null` and `request.auth.token.email_verified == true`.
5. **Bounded Payloads**: Every string has `.size()` caps, arrays (`pillars`, `bannedWords`, `titleThumbnailPairs`, `publishChecklist`, `groundingSources`) are strictly bounded in size, and document IDs match `^[a-zA-Z0-9_-]+$`.
6. **Publish Gate Locking**: Once a `VideoProject` reaches `stage == 'published'`, core production fields (`title`, `selectedTitle`, `fullScript`, `humanApprovedToPublish`, `stage`) are locked; only `metrics`, `postmortem`, `repurposing`, and `updatedAt` can be updated.

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. Creating a `ChannelWorkspace` with `ownerId` set to another user's UID.
2. Creating a `ChannelWorkspace` with unverified email (`email_verified: false`).
3. Updating a `ChannelWorkspace` with an extra shadow field `isAdmin: true`.
4. Creating a `ChannelWorkspace` with `createdAt` set to a client-forged timestamp instead of `request.time`.
5. Poisoning a document ID with >128 characters or invalid path characters (`../hack`).
6. Creating a `VideoProject` under a `channelId` owned by another user.
7. Creating a `VideoProject` with `channelId` field not matching the path `{channelId}`.
8. Creating a `VideoProject` with `pillars` or `bannedWords` exceeding bounded array limits (>30 items).
9. Updating a `published` video to mutate `humanApprovedToPublish` or `stage` back to `pitch`.
10. Listing `/channels` without `where('ownerId', '==', uid)`.
11. Reading another user's `/users/{otherUid}` document (PII email leak).
12. Mutating an immutable `/channels/{channelId}/agentRuns/{runId}` record after creation.
