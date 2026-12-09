export type PipelineStage =
  | 'pitch'
  | 'packaging'
  | 'scripting'
  | 'production'
  | 'ready'
  | 'published';

export interface TitleThumbnailPair {
  id: string;
  title: string;
  thumbnailConcept: string;
  thumbnailText: string;
  promiseAngle: string;
  hookFirstLine: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
  category: 'packaging' | 'compliance' | 'distribution';
}

export interface VideoRepurposing {
  shortsScript?: string;
  linkedinPost?: string;
  newsletterIntro?: string;
}

export interface VideoMetrics {
  views?: number;
  ctr?: number;
  avdPercent?: number;
  subsGained?: number;
  revenueUsd?: number;
}

export interface ChannelWorkspace {
  id: string;
  ownerId: string;
  channelName: string;
  handle: string;
  channelUrl: string;
  niche: string;
  targetAudience: string;
  pillars: string[];
  voiceProfile: string;
  bannedWords: string[];
  proofBank: string;
  weeklyCadence: string;
  calibrationNotes: string;
  subscriberCount: number;
  avgViews: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VideoProject {
  id: string;
  ownerId: string;
  channelId: string;
  title: string;
  topic: string;
  pillar: string;
  stage: PipelineStage;
  targetLength: string;
  promiseStatement: string;
  selectedTitle: string;
  thumbnailConcept: string;
  thumbnailHookText: string;
  thumbnailBgUrl: string;
  titleThumbnailPairs: TitleThumbnailPair[];
  hookScript: string;
  fullScript: string;
  retentionAudit: string;
  editorBrief: string;
  description: string;
  publishChecklist: ChecklistItem[];
  repurposing: VideoRepurposing;
  metrics: VideoMetrics;
  postmortem: string;
  humanApprovedToPublish: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface AgentRun {
  id: string;
  ownerId: string;
  channelId: string;
  videoId?: string;
  agentId: string;
  agentName: string;
  skillUsed: string;
  prompt: string;
  output: string;
  groundingSources: GroundingSource[];
  createdAt?: unknown;
}

export interface AgencyAgent {
  id: string;
  name: string;
  roleTitle: string;
  tier: 'Executive' | 'Department Head' | 'Specialist';
  department: string;
  summary: string;
  primarySkills: string[];
  qualityGate: string;
  samplePrompts: string[];
  systemDirective: string;
}
