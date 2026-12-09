import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { DEFAULT_BANNED_WORDS, DEFAULT_PUBLISH_CHECKLIST } from '../data/agencyCatalog';
import type { AgentRun, ChannelWorkspace, VideoProject } from '../types/agency';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export function subscribeAuth(cb: (user: User | null) => void) {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function ensureUserProfile(user: User): Promise<void> {
  const userRef = doc(db, 'users', user.uid);
  const path = `users/${user.uid}`;
  try {
    const snap = await getDoc(userRef);
    const displayName = (user.displayName || user.email?.split('@')[0] || 'Creator').slice(0, 120);
    const email = (user.email || 'creator@example.com').slice(0, 200);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        displayName,
        email,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listUserChannels(uid: string): Promise<ChannelWorkspace[]> {
  const path = 'channels';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as ChannelWorkspace));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createChannelWorkspace(
  uid: string,
  input: Partial<ChannelWorkspace>
): Promise<ChannelWorkspace> {
  const path = 'channels';
  try {
    const payload = {
      ownerId: uid,
      channelName: (input.channelName?.trim() || 'Creator Studio').slice(0, 120),
      handle: (input.handle?.trim() || '@creatorstudio').slice(0, 80),
      channelUrl: (input.channelUrl?.trim() || '').slice(0, 300),
      niche: (input.niche?.trim() || 'Creator Education & Systems').slice(0, 300),
      targetAudience: (input.targetAudience?.trim() || 'Practical builders and creators looking for repeatable systems.').slice(0, 1500),
      pillars: (input.pillars?.length ? input.pillars : ['Systems & Workflows', 'Channel Breakdowns', 'Behind the Scenes']).slice(0, 8),
      voiceProfile: (input.voiceProfile?.trim() || 'Direct, calm, concrete, spoken rhythm. Zero hype or clickbait fluff.').slice(0, 4000),
      bannedWords: (input.bannedWords?.length ? input.bannedWords : DEFAULT_BANNED_WORDS).slice(0, 30),
      proofBank: (input.proofBank?.trim() || 'Add real milestones, viewer wins, and concrete case studies here.').slice(0, 5000),
      weeklyCadence: (input.weeklyCadence?.trim() || '1 Long-form video + 2 Shorts per week').slice(0, 200),
      calibrationNotes: (input.calibrationNotes?.trim() || '').slice(0, 4000),
      subscriberCount: Math.max(0, Number(input.subscriberCount ?? 0)),
      avgViews: Math.max(0, Number(input.avgViews ?? 0)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, path), payload);
    return { id: ref.id, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateChannelWorkspace(
  channelId: string,
  updates: Partial<ChannelWorkspace>
): Promise<void> {
  const path = `channels/${channelId}`;
  try {
    const sanitized: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.channelName !== undefined) sanitized.channelName = (updates.channelName.trim() || 'Untitled').slice(0, 120);
    if (updates.handle !== undefined) sanitized.handle = (updates.handle.trim() || '@channel').slice(0, 80);
    if (updates.channelUrl !== undefined) sanitized.channelUrl = updates.channelUrl.trim().slice(0, 300);
    if (updates.niche !== undefined) sanitized.niche = (updates.niche.trim() || 'General').slice(0, 300);
    if (updates.targetAudience !== undefined) sanitized.targetAudience = updates.targetAudience.slice(0, 1500);
    if (updates.pillars !== undefined) sanitized.pillars = updates.pillars.map((p) => p.slice(0, 80)).slice(0, 8);
    if (updates.voiceProfile !== undefined) sanitized.voiceProfile = updates.voiceProfile.slice(0, 4000);
    if (updates.bannedWords !== undefined) sanitized.bannedWords = updates.bannedWords.map((w) => w.slice(0, 60)).slice(0, 30);
    if (updates.proofBank !== undefined) sanitized.proofBank = updates.proofBank.slice(0, 5000);
    if (updates.weeklyCadence !== undefined) sanitized.weeklyCadence = updates.weeklyCadence.slice(0, 200);
    if (updates.calibrationNotes !== undefined) sanitized.calibrationNotes = updates.calibrationNotes.slice(0, 4000);
    if (updates.subscriberCount !== undefined) sanitized.subscriberCount = Math.max(0, Number(updates.subscriberCount));
    if (updates.avgViews !== undefined) sanitized.avgViews = Math.max(0, Number(updates.avgViews));

    await updateDoc(doc(db, 'channels', channelId), sanitized);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listChannelVideos(uid: string, channelId: string): Promise<VideoProject[]> {
  const path = `channels/${channelId}/videos`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as VideoProject));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createVideoProject(
  uid: string,
  channelId: string,
  input: Partial<VideoProject>
): Promise<VideoProject> {
  const path = `channels/${channelId}/videos`;
  try {
    const payload = {
      ownerId: uid,
      channelId,
      title: (input.title?.trim() || 'New Video Concept').slice(0, 160),
      topic: (input.topic?.trim() || 'Core channel tutorial or breakdown').slice(0, 500),
      pillar: (input.pillar?.trim() || 'Systems & Workflows').slice(0, 100),
      stage: input.stage || 'pitch',
      targetLength: (input.targetLength || '10-12 min').slice(0, 40),
      promiseStatement: (input.promiseStatement || '').slice(0, 600),
      selectedTitle: (input.selectedTitle || input.title || '').slice(0, 160),
      thumbnailConcept: (input.thumbnailConcept || '').slice(0, 800),
      thumbnailHookText: (input.thumbnailHookText || '').slice(0, 80),
      thumbnailBgUrl: (input.thumbnailBgUrl || '/src/assets/images/thumbnail_concept_studio_1796796136367.jpg').slice(0, 300),
      titleThumbnailPairs: (input.titleThumbnailPairs || []).slice(0, 12),
      hookScript: (input.hookScript || '').slice(0, 4000),
      fullScript: (input.fullScript || '').slice(0, 25000),
      retentionAudit: (input.retentionAudit || '').slice(0, 6000),
      editorBrief: (input.editorBrief || '').slice(0, 6000),
      description: (input.description || '').slice(0, 5000),
      publishChecklist: (input.publishChecklist?.length ? input.publishChecklist : DEFAULT_PUBLISH_CHECKLIST).slice(0, 20),
      repurposing: input.repurposing || {},
      metrics: input.metrics || {},
      postmortem: (input.postmortem || '').slice(0, 6000),
      humanApprovedToPublish: Boolean(input.humanApprovedToPublish ?? false),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, path), payload);
    return { id: ref.id, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateVideoProject(
  channelId: string,
  videoId: string,
  updates: Partial<VideoProject>,
  isCurrentlyPublished = false
): Promise<void> {
  const path = `channels/${channelId}/videos/${videoId}`;
  try {
    const sanitized: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };

    if (isCurrentlyPublished) {
      if (updates.metrics !== undefined) sanitized.metrics = updates.metrics;
      if (updates.postmortem !== undefined) sanitized.postmortem = updates.postmortem.slice(0, 6000);
      if (updates.repurposing !== undefined) sanitized.repurposing = updates.repurposing;
    } else {
      if (updates.title !== undefined) sanitized.title = (updates.title.trim() || 'Untitled').slice(0, 160);
      if (updates.topic !== undefined) sanitized.topic = (updates.topic.trim() || 'Topic').slice(0, 500);
      if (updates.pillar !== undefined) sanitized.pillar = updates.pillar.slice(0, 100);
      if (updates.stage !== undefined) sanitized.stage = updates.stage;
      if (updates.targetLength !== undefined) sanitized.targetLength = updates.targetLength.slice(0, 40);
      if (updates.promiseStatement !== undefined) sanitized.promiseStatement = updates.promiseStatement.slice(0, 600);
      if (updates.selectedTitle !== undefined) sanitized.selectedTitle = updates.selectedTitle.slice(0, 160);
      if (updates.thumbnailConcept !== undefined) sanitized.thumbnailConcept = updates.thumbnailConcept.slice(0, 800);
      if (updates.thumbnailHookText !== undefined) sanitized.thumbnailHookText = updates.thumbnailHookText.slice(0, 80);
      if (updates.thumbnailBgUrl !== undefined) sanitized.thumbnailBgUrl = updates.thumbnailBgUrl.slice(0, 300);
      if (updates.titleThumbnailPairs !== undefined) sanitized.titleThumbnailPairs = updates.titleThumbnailPairs.slice(0, 12);
      if (updates.hookScript !== undefined) sanitized.hookScript = updates.hookScript.slice(0, 4000);
      if (updates.fullScript !== undefined) sanitized.fullScript = updates.fullScript.slice(0, 25000);
      if (updates.retentionAudit !== undefined) sanitized.retentionAudit = updates.retentionAudit.slice(0, 6000);
      if (updates.editorBrief !== undefined) sanitized.editorBrief = updates.editorBrief.slice(0, 6000);
      if (updates.description !== undefined) sanitized.description = updates.description.slice(0, 5000);
      if (updates.publishChecklist !== undefined) sanitized.publishChecklist = updates.publishChecklist.slice(0, 20);
      if (updates.repurposing !== undefined) sanitized.repurposing = updates.repurposing;
      if (updates.metrics !== undefined) sanitized.metrics = updates.metrics;
      if (updates.postmortem !== undefined) sanitized.postmortem = updates.postmortem.slice(0, 6000);
      if (updates.humanApprovedToPublish !== undefined) sanitized.humanApprovedToPublish = updates.humanApprovedToPublish;
    }

    await updateDoc(doc(db, 'channels', channelId, 'videos', videoId), sanitized);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteVideoProject(channelId: string, videoId: string): Promise<void> {
  const path = `channels/${channelId}/videos/${videoId}`;
  try {
    await deleteDoc(doc(db, 'channels', channelId, 'videos', videoId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listAgentRuns(uid: string, channelId: string): Promise<AgentRun[]> {
  const path = `channels/${channelId}/agentRuns`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as AgentRun));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAgentRun(
  uid: string,
  channelId: string,
  input: Omit<AgentRun, 'id' | 'ownerId' | 'channelId' | 'createdAt'>
): Promise<AgentRun> {
  const path = `channels/${channelId}/agentRuns`;
  try {
    const payload: Record<string, unknown> = {
      ownerId: uid,
      channelId,
      agentId: input.agentId.slice(0, 80),
      agentName: input.agentName.slice(0, 120),
      skillUsed: (input.skillUsed || 'consultation').slice(0, 120),
      prompt: (input.prompt.trim() || 'Run agent').slice(0, 4000),
      output: (input.output.trim() || 'Completed').slice(0, 20000),
      groundingSources: (input.groundingSources || []).slice(0, 15),
      createdAt: serverTimestamp(),
    };
    if (input.videoId) {
      payload.videoId = input.videoId.slice(0, 128);
    }
    const ref = await addDoc(collection(db, path), payload);
    return {
      id: ref.id,
      ownerId: uid,
      channelId,
      videoId: input.videoId,
      agentId: input.agentId,
      agentName: input.agentName,
      skillUsed: input.skillUsed,
      prompt: input.prompt,
      output: input.output,
      groundingSources: input.groundingSources || [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function seedStarterWorkspace(uid: string): Promise<{
  channel: ChannelWorkspace;
  videos: VideoProject[];
}> {
  const channel = await createChannelWorkspace(uid, {
    channelName: 'Frame & Systems',
    handle: '@framesystems',
    channelUrl: '',
    niche: 'Practical filmmaking, creator workflows, and sustainable solo YouTube production systems',
    targetAudience:
      'Independent creators and technical founders building a weekly YouTube channel without burning out or hiring a 10-person agency.',
    pillars: ['Production Systems', 'Packaging & CTR Teardowns', 'Studio Gear & Audio', 'Channel Postmortems'],
    voiceProfile:
      'Direct, calm, concrete, spoken rhythm. Leads with the observable result, avoids hype adjectives, uses short punchy sentences paired with practical step-by-step demonstrations.',
    bannedWords: DEFAULT_BANNED_WORDS,
    proofBank:
      '- Cut weekly script-to-upload time from 18 hours to 5.5 hours using modular templates.\n- Grew average 30-day CTR from 4.1% to 7.8% by locking Title + Thumbnail + 30s Hook promise.\n- 14 consecutive weekly uploads with zero missed deadlines.',
    weeklyCadence: '1 Long-form (Tuesday 9am) + 2 Shorts (Thu/Sat)',
    calibrationNotes:
      'Thumbnails with 2–3 words max and concrete object contrast outperform text-heavy frames by +2.4% CTR.',
    subscriberCount: 28400,
    avgViews: 14200,
  });

  const v1 = await createVideoProject(uid, channel.id, {
    title: 'How I Script & Film a Weekly Video in 5 Hours',
    selectedTitle: 'The 5-Hour YouTube Production System (Full Breakdown)',
    topic: 'Step-by-step walkthrough of a repeatable weekly workflow from raw idea to scheduled upload without sacrificing retention.',
    pillar: 'Production Systems',
    stage: 'scripting',
    targetLength: '11 min',
    promiseStatement: 'You do not need a bigger team—you need a tighter sequence between packaging, spoken scripting, and filming.',
    thumbnailHookText: '5-HOUR SYSTEM',
    thumbnailConcept: 'Desk overhead shot showing cinema camera, clean microphone, and notebook with warm rim lighting.',
    thumbnailBgUrl: '/src/assets/images/thumbnail_concept_studio_1796796136367.jpg',
    hookScript:
      'Most creators spend twelve hours staring at a blank doc before they even turn on the camera. Last month I cut our entire weekly production down to five hours—and average view duration actually went up. Here is the exact sequence.',
  });

  const v2 = await createVideoProject(uid, channel.id, {
    title: 'Why 80% of Tech Thumbnails Fail Before Second One',
    selectedTitle: 'Why Viewers Scroll Past Good Videos',
    topic: 'Teardown of title-thumbnail promise mismatches and how fixing the first 15 seconds lifts CTR and 30s retention together.',
    pillar: 'Packaging & CTR Teardowns',
    stage: 'packaging',
    targetLength: '9 min',
    promiseStatement: 'Great edits cannot save a confusing promise between the thumbnail, title, and opening sentence.',
    thumbnailHookText: 'FIX THE CLICK',
    thumbnailConcept: 'Architectural blueprint table under warm tungsten lamp with clean grid layout.',
    thumbnailBgUrl: '/src/assets/images/thumbnail_concept_systems_1796796137809.jpg',
  });

  const v3 = await createVideoProject(uid, channel.id, {
    title: 'Acoustic Panel Setup That Actually Fixes Echo',
    selectedTitle: 'Stop Buying Cheap Foam (Fix Studio Audio Right)',
    topic: 'Practical acoustic treatment measurements and mic placement rules for untreated home offices.',
    pillar: 'Studio Gear & Audio',
    stage: 'published',
    targetLength: '10 min',
    promiseStatement: 'Mic distance and two well-placed broadband panels beat $800 of wall foam.',
    thumbnailHookText: 'ZERO ECHO',
    thumbnailConcept: 'Creator studio mic close-up with acoustic wood slats behind.',
    thumbnailBgUrl: '/src/assets/images/thumbnail_concept_studio_1796796136367.jpg',
    humanApprovedToPublish: true,
    metrics: {
      views: 31400,
      ctr: 8.4,
      avdPercent: 54.2,
      subsGained: 940,
      revenueUsd: 620,
    },
    postmortem:
      'Strong packaging alignment drove 8.4% CTR in the first 48 hours. Retention held at 74% past the 30-second mark because the opening audio A/B test confirmed the title promise immediately.',
  });

  return { channel, videos: [v1, v2, v3] };
}
