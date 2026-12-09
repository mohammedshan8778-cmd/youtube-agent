import { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  ArrowLeft,
  Sparkles,
  Check,
  AlertTriangle,
  ShieldCheck,
  Loader2,
  Trash2,
  Lock,
} from 'lucide-react';
import { DEFAULT_PUBLISH_CHECKLIST, PIPELINE_STAGES } from '../data/agencyCatalog';
import type {
  ChannelWorkspace,
  PipelineStage,
  TitleThumbnailPair,
  VideoProject,
} from '../types/agency';

interface Props {
  channel: ChannelWorkspace;
  videos: VideoProject[];
  selectedVideoId: string | null;
  onSelectVideo: (id: string | null) => void;
  onCreateVideo: (input: Partial<VideoProject>) => Promise<VideoProject>;
  onUpdateVideo: (videoId: string, updates: Partial<VideoProject>, isCurrentlyPublished?: boolean) => Promise<void>;
  onDeleteVideo: (videoId: string) => Promise<void>;
}

const THUMBNAIL_PRESETS = [
  {
    label: 'Studio Desk & Lens',
    url: '/src/assets/images/thumbnail_concept_studio_1796796136367.jpg',
  },
  {
    label: 'Blueprint Systems',
    url: '/src/assets/images/thumbnail_concept_systems_1796796137809.jpg',
  },
];

export function VideoPipeline({
  channel,
  videos,
  selectedVideoId,
  onSelectVideo,
  onCreateVideo,
  onUpdateVideo,
  onDeleteVideo,
}: Props) {
  const [stageFilter, setStageFilter] = useState<'all' | PipelineStage>('all');
  const [showNewForm, setShowNewForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTopic, setNewTopic] = useState('');
  const [newPillar, setNewPillar] = useState(channel.pillars[0] || 'Core');
  const [creating, setCreating] = useState(false);

  const selectedVideo = videos.find((v) => v.id === selectedVideoId) || null;

  const filteredVideos = videos.filter(
    (v) => stageFilter === 'all' || v.stage === stageFilter
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newTopic.trim()) return;
    setCreating(true);
    try {
      const created = await onCreateVideo({
        title: newTitle.trim(),
        selectedTitle: newTitle.trim(),
        topic: newTopic.trim(),
        pillar: newPillar,
        stage: 'pitch',
      });
      setNewTitle('');
      setNewTopic('');
      setShowNewForm(false);
      onSelectVideo(created.id);
    } finally {
      setCreating(false);
    }
  };

  if (selectedVideo) {
    return (
      <VideoStudioEditor
        channel={channel}
        video={selectedVideo}
        onBack={() => onSelectVideo(null)}
        onSave={(updates) =>
          onUpdateVideo(selectedVideo.id, updates, selectedVideo.stage === 'published')
        }
        onDelete={async () => {
          await onDeleteVideo(selectedVideo.id);
          onSelectVideo(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-md overflow-x-auto">
          <button
            type="button"
            onClick={() => setStageFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              stageFilter === 'all'
                ? 'bg-white text-neutral-900 shadow-sm'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            All ({videos.length})
          </button>
          {PIPELINE_STAGES.map((st) => {
            const count = videos.filter((v) => v.stage === st.id).length;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setStageFilter(st.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  stageFilter === st.id
                    ? 'bg-white text-neutral-900 shadow-sm'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {st.label} ({count})
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowNewForm(!showNewForm)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#DC2626] rounded-md hover:bg-[#B91C1C] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Video Pitch</span>
        </button>
      </div>

      {showNewForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white border border-neutral-200 rounded-lg p-6 space-y-4"
        >
          <h3 className="text-sm font-semibold text-neutral-900">Create Video Pitch</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Working Title
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Why Most Creator Workflows Break at 10 Videos"
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Content Pillar
              </label>
              <select
                value={newPillar}
                onChange={(e) => setNewPillar(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md"
              >
                {(channel.pillars.length ? channel.pillars : ['Core']).map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Core Premise / Viewer Problem
            </label>
            <textarea
              rows={2}
              required
              value={newTopic}
              onChange={(e) => setNewTopic(e.target.value)}
              placeholder="What specific problem or curiosity gap does this video resolve?"
              className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={creating}
              className="px-4 py-2 text-xs font-medium text-white bg-[#DC2626] rounded-md hover:bg-[#B91C1C] disabled:opacity-50"
            >
              {creating ? 'Creating...' : 'Create & Open Studio'}
            </button>
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="px-3 py-2 text-xs text-neutral-600 hover:text-neutral-900"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {filteredVideos.length === 0 ? (
        <div className="bg-white border border-neutral-200 rounded-lg p-12 text-center">
          <p className="text-sm font-medium text-neutral-900">No videos in this stage</p>
          <p className="mt-1 text-xs text-neutral-500">
            Add a new video pitch or switch filters to manage your production slate.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredVideos.map((video) => {
            const bg =
              video.thumbnailBgUrl || '/src/assets/images/thumbnail_concept_studio_1796796136367.jpg';
            return (
              <button
                key={video.id}
                type="button"
                onClick={() => onSelectVideo(video.id)}
                className="group text-left bg-white border border-neutral-200 rounded-lg overflow-hidden hover:border-neutral-400 transition-colors flex flex-col"
              >
                <div className="relative aspect-video w-full bg-neutral-900 overflow-hidden">
                  <img
                    src={bg}
                    alt={video.selectedTitle || video.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex items-end p-3.5">
                    {video.thumbnailHookText && (
                      <span className="text-sm font-bold tracking-tight text-white uppercase font-display">
                        {video.thumbnailHookText}
                      </span>
                    )}
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs text-neutral-500">
                      {video.pillar} · {video.targetLength} ·{' '}
                      <span className="capitalize font-medium text-neutral-800">
                        {video.stage}
                      </span>
                    </p>
                    <h3 className="mt-1.5 text-sm font-semibold text-neutral-900 line-clamp-2 leading-snug">
                      {video.selectedTitle || video.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-neutral-600 line-clamp-2 leading-relaxed">
                      {video.topic}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between text-xs">
                    <span
                      className={
                        video.humanApprovedToPublish
                          ? 'text-[#16A34A] font-medium'
                          : 'text-neutral-500'
                      }
                    >
                      {video.humanApprovedToPublish ? 'Creator approved' : 'Draft in progress'}
                    </span>
                    <span className="font-medium text-neutral-900 group-hover:text-[#DC2626]">
                      Edit Studio
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function VideoStudioEditor({
  channel,
  video,
  onBack,
  onSave,
  onDelete,
}: {
  channel: ChannelWorkspace;
  video: VideoProject;
  onBack: () => void;
  onSave: (updates: Partial<VideoProject>) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [activeTab, setActiveTab] = useState<'packaging' | 'script' | 'publish'>('packaging');
  const [title, setTitle] = useState(video.title);
  const [selectedTitle, setSelectedTitle] = useState(video.selectedTitle || video.title);
  const [topic, setTopic] = useState(video.topic);
  const [pillar, setPillar] = useState(video.pillar);
  const [stage, setStage] = useState<PipelineStage>(video.stage);
  const [targetLength, setTargetLength] = useState(video.targetLength);
  const [promiseStatement, setPromiseStatement] = useState(video.promiseStatement);
  const [thumbnailHookText, setThumbnailHookText] = useState(video.thumbnailHookText);
  const [thumbnailConcept, setThumbnailConcept] = useState(video.thumbnailConcept);
  const [thumbnailBgUrl, setThumbnailBgUrl] = useState(
    video.thumbnailBgUrl || THUMBNAIL_PRESETS[0].url
  );
  const [pairs, setPairs] = useState<TitleThumbnailPair[]>(video.titleThumbnailPairs || []);
  const [hookScript, setHookScript] = useState(video.hookScript);
  const [fullScript, setFullScript] = useState(video.fullScript);
  const [retentionAudit, setRetentionAudit] = useState(video.retentionAudit);
  const [editorBrief, setEditorBrief] = useState(video.editorBrief);
  const [description, setDescription] = useState(video.description);
  const [checklist, setChecklist] = useState(
    video.publishChecklist?.length ? video.publishChecklist : DEFAULT_PUBLISH_CHECKLIST
  );
  const [repurposing, setRepurposing] = useState(video.repurposing || {});
  const [humanApproved, setHumanApproved] = useState(video.humanApprovedToPublish);

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [aiLoading, setAiLoading] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isPublishedLocked = video.stage === 'published';

  useEffect(() => {
    setTitle(video.title);
    setSelectedTitle(video.selectedTitle || video.title);
    setTopic(video.topic);
    setPillar(video.pillar);
    setStage(video.stage);
    setTargetLength(video.targetLength);
    setPromiseStatement(video.promiseStatement);
    setThumbnailHookText(video.thumbnailHookText);
    setThumbnailConcept(video.thumbnailConcept);
    setThumbnailBgUrl(video.thumbnailBgUrl || THUMBNAIL_PRESETS[0].url);
    setPairs(video.titleThumbnailPairs || []);
    setHookScript(video.hookScript);
    setFullScript(video.fullScript);
    setRetentionAudit(video.retentionAudit);
    setEditorBrief(video.editorBrief);
    setDescription(video.description);
    setChecklist(video.publishChecklist?.length ? video.publishChecklist : DEFAULT_PUBLISH_CHECKLIST);
    setRepurposing(video.repurposing || {});
    setHumanApproved(video.humanApprovedToPublish);
  }, [video]);

  const bannedViolations = useMemo(() => {
    const combined = `${hookScript}\n${fullScript}`.toLowerCase();
    return (channel.bannedWords || []).filter((w) => w.trim() && combined.includes(w.toLowerCase()));
  }, [hookScript, fullScript, channel.bannedWords]);

  const handleSaveAll = async (overrideStage?: PipelineStage) => {
    setSaving(true);
    setSavedNotice(false);
    try {
      await onSave({
        title,
        selectedTitle,
        topic,
        pillar,
        stage: overrideStage ?? stage,
        targetLength,
        promiseStatement,
        thumbnailHookText,
        thumbnailConcept,
        thumbnailBgUrl,
        titleThumbnailPairs: pairs,
        hookScript,
        fullScript,
        retentionAudit,
        editorBrief,
        description,
        publishChecklist: checklist,
        repurposing,
        humanApprovedToPublish: humanApproved,
      });
      if (overrideStage) setStage(overrideStage);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleGeneratePackaging = async () => {
    setAiLoading('packaging');
    setAiError(null);
    try {
      const res = await fetch('/api/video/packaging', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel,
          video: { ...video, title, topic, pillar },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate packaging');
      setPairs(data.pairs || []);
      await onSave({ titleThumbnailPairs: data.pairs || [] });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Packaging generation failed');
    } finally {
      setAiLoading(null);
    }
  };

  const handleGenerateScript = async () => {
    setAiLoading('script');
    setAiError(null);
    try {
      const res = await fetch('/api/video/script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel,
          video: {
            ...video,
            title,
            selectedTitle,
            topic,
            pillar,
            targetLength,
            promiseStatement,
            thumbnailHookText,
            thumbnailConcept,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate script');
      setHookScript(data.hookScript || '');
      setFullScript(data.fullScript || '');
      setRetentionAudit(data.retentionAudit || '');
      setEditorBrief(data.editorBrief || '');
      await onSave({
        hookScript: data.hookScript || '',
        fullScript: data.fullScript || '',
        retentionAudit: data.retentionAudit || '',
        editorBrief: data.editorBrief || '',
        stage: stage === 'pitch' || stage === 'packaging' ? 'scripting' : stage,
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Script generation failed');
    } finally {
      setAiLoading(null);
    }
  };

  const handleGenerateDistribution = async () => {
    setAiLoading('distribute');
    setAiError(null);
    try {
      const res = await fetch('/api/video/distribute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel,
          video: {
            ...video,
            selectedTitle,
            topic,
            pillar,
            promiseStatement,
            hookScript,
            fullScript,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Distribution generation failed');
      const nextRepurposing = {
        shortsScript: data.shortsScript || '',
        linkedinPost: data.linkedinPost || '',
        newsletterIntro: data.newsletterIntro || '',
      };
      setDescription(data.description || '');
      setRepurposing(nextRepurposing);
      await onSave({
        description: data.description || '',
        repurposing: nextRepurposing,
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Distribution generation failed');
    } finally {
      setAiLoading(null);
    }
  };

  const completedChecklistCount = checklist.filter((c) => c.done).length;

  return (
    <div className="space-y-6">
      {/* Studio Top Bar */}
      <div className="bg-white border border-neutral-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="p-2 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 rounded-md transition-colors shrink-0"
            aria-label="Back to pipeline"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <p className="text-xs text-neutral-500">
              {pillar} · {targetLength} ·{' '}
              <span className="capitalize font-medium text-neutral-800">{stage}</span>
            </p>
            <h2 className="text-lg font-bold text-neutral-900 truncate">
              {selectedTitle || title}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!isPublishedLocked ? (
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value as PipelineStage)}
              className="px-3 py-1.5 text-xs font-medium bg-white border border-neutral-300 rounded-md"
            >
              {PIPELINE_STAGES.filter((s) => s.id !== 'published').map((s) => (
                <option key={s.id} value={s.id}>
                  Stage: {s.label}
                </option>
              ))}
            </select>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#16A34A] bg-emerald-50 border border-emerald-200 rounded-md">
              <Lock className="w-3.5 h-3.5" />
              <span>Published (Locked)</span>
            </span>
          )}

          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#16A34A]">
              <Check className="w-3.5 h-3.5" />
              <span>Saved</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => handleSaveAll()}
            disabled={saving}
            className="px-4 py-2 text-xs font-medium text-white bg-[#DC2626] rounded-md hover:bg-[#B91C1C] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {saving ? 'Saving...' : 'Save Video'}
          </button>

          {confirmDelete ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onDelete}
                className="px-3 py-2 text-xs font-medium text-white bg-neutral-900 rounded-md"
              >
                Confirm Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2 py-2 text-xs text-neutral-500"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="p-2 text-neutral-400 hover:text-[#DC2626] rounded-md"
              aria-label="Delete video"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Studio Sub-Navigation */}
      <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-md w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('packaging')}
          className={`px-4 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'packaging'
              ? 'bg-white text-neutral-900 shadow-sm'
              : 'text-neutral-600 hover:text-neutral-900'
          }`}
        >
          1. Packaging & Promise
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('script')}
          className={`px-4 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'script'
              ? 'bg-white text-neutral-900 shadow-sm'
              : 'text-neutral-600 hover:text-neutral-900'
          }`}
        >
          2. Hook, Script & Retention
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('publish')}
          className={`px-4 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'publish'
              ? 'bg-white text-neutral-900 shadow-sm'
              : 'text-neutral-600 hover:text-neutral-900'
          }`}
        >
          3. Publish & Repurpose ({completedChecklistCount}/{checklist.length})
        </button>
      </div>

      {aiError && (
        <div className="p-3 text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-md">
          {aiError}
        </div>
      )}

      {/* TAB 1: PACKAGING & PROMISE */}
      {activeTab === 'packaging' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-base font-semibold text-neutral-900">
                Title & Thumbnail Promise Sync
              </h3>
              <button
                type="button"
                disabled={Boolean(aiLoading) || isPublishedLocked}
                onClick={handleGeneratePackaging}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#DC2626] rounded-md hover:bg-[#B91C1C] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {aiLoading === 'packaging' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>Generate 6 Title-Thumbnail Pairs</span>
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-neutral-700">
                  Selected Upload Title
                </label>
                <span
                  className={`text-xs font-mono tabular-nums ${
                    selectedTitle.length > 58 ? 'text-[#D97706]' : 'text-neutral-500'
                  }`}
                >
                  {selectedTitle.length}/58 chars
                </span>
              </div>
              <input
                type="text"
                disabled={isPublishedLocked}
                value={selectedTitle}
                onChange={(e) => setSelectedTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Thumbnail Hook Text (1–3 words max)
                </label>
                <input
                  type="text"
                  disabled={isPublishedLocked}
                  value={thumbnailHookText}
                  onChange={(e) => setThumbnailHookText(e.target.value)}
                  placeholder="e.g. 5-HOUR SYSTEM"
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Target Length
                </label>
                <input
                  type="text"
                  disabled={isPublishedLocked}
                  value={targetLength}
                  onChange={(e) => setTargetLength(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Visual Thumbnail Concept
              </label>
              <textarea
                rows={2}
                disabled={isPublishedLocked}
                value={thumbnailConcept}
                onChange={(e) => setThumbnailConcept(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Core Promise Statement (must match first 30 seconds)
              </label>
              <textarea
                rows={2}
                disabled={isPublishedLocked}
                value={promiseStatement}
                onChange={(e) => setPromiseStatement(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
              />
            </div>

            {pairs.length > 0 && (
              <div className="pt-4 border-t border-neutral-200 space-y-3">
                <h4 className="text-xs font-semibold text-neutral-900">
                  Generated Title-Thumbnail Pairs
                </h4>
                <div className="space-y-2.5">
                  {pairs.map((pair) => (
                    <div
                      key={pair.id}
                      className="p-3.5 bg-neutral-50 border border-neutral-200 rounded-md flex items-start justify-between gap-4"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="text-sm font-semibold text-neutral-900">{pair.title}</p>
                        <p className="text-xs text-neutral-600">
                          Thumbnail Text: <strong className="text-neutral-900">{pair.thumbnailText}</strong> · {pair.promiseAngle}
                        </p>
                        <p className="text-xs text-neutral-500">{pair.thumbnailConcept}</p>
                      </div>
                      {!isPublishedLocked && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTitle(pair.title);
                            setThumbnailHookText(pair.thumbnailText);
                            setThumbnailConcept(pair.thumbnailConcept);
                            setPromiseStatement(pair.promiseAngle);
                            if (!hookScript) setHookScript(pair.hookFirstLine);
                          }}
                          className="px-3 py-1.5 text-xs font-medium bg-white border border-neutral-300 hover:border-[#DC2626] hover:text-[#DC2626] rounded-md transition-colors whitespace-nowrap shrink-0"
                        >
                          Lock Pair
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Live Mobile Feed Card Preview */}
          <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-lg p-6 space-y-4">
            <h3 className="text-sm font-semibold text-neutral-900">
              Mobile Feed Impression Preview
            </h3>
            <div className="border border-neutral-200 rounded-lg overflow-hidden bg-white">
              <div className="relative aspect-video w-full bg-neutral-900">
                <img
                  src={thumbnailBgUrl}
                  alt="Thumbnail preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex items-end justify-between p-4">
                  <span className="text-xl font-bold tracking-tight text-white uppercase font-display drop-shadow">
                    {thumbnailHookText || '3-WORD HOOK'}
                  </span>
                  <span className="px-1.5 py-0.5 text-xs font-mono bg-black/80 text-white rounded">
                    11:24
                  </span>
                </div>
              </div>
              <div className="p-3.5 flex gap-3">
                <img
                  src="/src/assets/images/creator_studio_avatar_1796796136331.jpg"
                  alt={channel.channelName}
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-full object-cover shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-neutral-900 line-clamp-2 leading-snug">
                    {selectedTitle || title}
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    {channel.channelName} · Preview
                  </p>
                </div>
              </div>
            </div>

            {!isPublishedLocked && (
              <div>
                <p className="text-xs font-medium text-neutral-700 mb-2">
                  Studio Frame Backdrop
                </p>
                <div className="flex gap-2">
                  {THUMBNAIL_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setThumbnailBgUrl(preset.url)}
                      className={`px-3 py-1.5 text-xs rounded-md border transition-colors ${
                        thumbnailBgUrl === preset.url
                          ? 'border-[#DC2626] bg-red-50 text-[#DC2626] font-medium'
                          : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: HOOK, SCRIPT & RETENTION */}
      {activeTab === 'script' && (
        <div className="space-y-6">
          <div className="bg-white border border-neutral-200 rounded-lg p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-neutral-900">
                  Script, Hook & Retention Gate
                </h3>
                <p className="mt-0.5 text-xs text-neutral-500">
                  Drafted in your Channel Voice DNA and checked against Banned Vocabulary.
                </p>
              </div>
              <button
                type="button"
                disabled={Boolean(aiLoading) || isPublishedLocked}
                onClick={handleGenerateScript}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#DC2626] rounded-md hover:bg-[#B91C1C] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {aiLoading === 'script' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>Draft Script & Retention Audit</span>
              </button>
            </div>

            {/* Voice Gate Live Check */}
            <div
              className={`mt-4 p-3.5 rounded-md border flex items-start gap-2.5 ${
                bannedViolations.length > 0
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              {bannedViolations.length > 0 ? (
                <AlertTriangle className="w-4 h-4 text-[#D97706] mt-0.5 shrink-0" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-[#16A34A] mt-0.5 shrink-0" />
              )}
              <div className="text-xs">
                {bannedViolations.length > 0 ? (
                  <>
                    <span className="font-semibold">Banned Vocabulary Detected:</span>{' '}
                    {bannedViolations.join(', ')}. Replace these terms before filming.
                  </>
                ) : (
                  <>
                    <span className="font-semibold">Voice Gate Passed:</span> Zero banned filler phrases found across hook and script.
                  </>
                )}
              </div>
            </div>

            <div className="mt-5 space-y-5">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  0:00 – 0:30 Cold Open Hook
                </label>
                <textarea
                  rows={4}
                  disabled={isPublishedLocked}
                  value={hookScript}
                  onChange={(e) => setHookScript(e.target.value)}
                  placeholder="Word-for-word opening confirming the thumbnail promise immediately..."
                  className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-md leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Full Spoken Script
                </label>
                <textarea
                  rows={14}
                  disabled={isPublishedLocked}
                  value={fullScript}
                  onChange={(e) => setFullScript(e.target.value)}
                  placeholder="Camera-ready spoken script with [VISUAL] and open-loop cues..."
                  className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-md leading-relaxed font-sans"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-neutral-200 rounded-lg p-6">
              <label className="block text-sm font-semibold text-neutral-900 mb-2">
                Retention Engineer Audit
              </label>
              <textarea
                rows={8}
                disabled={isPublishedLocked}
                value={retentionAudit}
                onChange={(e) => setRetentionAudit(e.target.value)}
                placeholder="Drop-off zones, 30s retention floor check, and open-loop review..."
                className="w-full px-3 py-2 text-xs font-mono border border-neutral-300 rounded-md leading-relaxed"
              />
            </div>
            <div className="bg-white border border-neutral-200 rounded-lg p-6">
              <label className="block text-sm font-semibold text-neutral-900 mb-2">
                Editor Brief & Shot List
              </label>
              <textarea
                rows={8}
                disabled={isPublishedLocked}
                value={editorBrief}
                onChange={(e) => setEditorBrief(e.target.value)}
                placeholder="Pacing notes, A-roll/B-roll split, graphics callouts, and audio cues..."
                className="w-full px-3 py-2 text-xs font-mono border border-neutral-300 rounded-md leading-relaxed"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PUBLISH CHECKLIST & REPURPOSE */}
      {activeTab === 'publish' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 bg-white border border-neutral-200 rounded-lg p-6 space-y-5">
            <div>
              <h3 className="text-base font-semibold text-neutral-900">
                Pre-Publish Checklist & Human Sign-Off
              </h3>
              <p className="mt-0.5 text-xs text-neutral-500">
                The agency prepares all packaging and compliance items—nothing ships without your explicit approval.
              </p>
            </div>

            <div className="divide-y divide-neutral-200">
              {checklist.map((item) => (
                <label
                  key={item.id}
                  className="py-3 flex items-start gap-3 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    disabled={isPublishedLocked}
                    checked={item.done}
                    onChange={(e) =>
                      setChecklist(
                        checklist.map((c) =>
                          c.id === item.id ? { ...c, done: e.target.checked } : c
                        )
                      )
                    }
                    className="mt-0.5 rounded border-neutral-300 text-[#DC2626] focus:ring-[#DC2626]"
                  />
                  <span
                    className={`text-sm ${
                      item.done ? 'line-through text-neutral-400' : 'text-neutral-800'
                    }`}
                  >
                    {item.label}
                  </span>
                </label>
              ))}
            </div>

            <div className="pt-4 border-t border-neutral-200 space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={isPublishedLocked}
                  checked={humanApproved}
                  onChange={(e) => setHumanApproved(e.target.checked)}
                  className="rounded border-neutral-300 text-[#16A34A] focus:ring-[#16A34A]"
                />
                <span className="text-sm font-semibold text-neutral-900">
                  Creator Sign-Off: Approved for Upload
                </span>
              </label>

              {!isPublishedLocked && (
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    disabled={!humanApproved || saving}
                    onClick={() => handleSaveAll('published')}
                    className="px-4 py-2 text-xs font-medium text-white bg-[#16A34A] rounded-md hover:bg-[#15803D] transition-colors disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    Mark as Published
                  </button>
                  <span className="text-xs text-neutral-500 self-center">
                    Requires creator sign-off above.
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 bg-white border border-neutral-200 rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-base font-semibold text-neutral-900">
                SEO Description & Repurposing Cascade
              </h3>
              <button
                type="button"
                disabled={Boolean(aiLoading)}
                onClick={handleGenerateDistribution}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#DC2626] rounded-md hover:bg-[#B91C1C] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {aiLoading === 'distribute' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>Generate Cascade</span>
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                YouTube Description & Chapters
              </label>
              <textarea
                rows={5}
                disabled={isPublishedLocked}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono border border-neutral-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                YouTube Short Script (45s Cut)
              </label>
              <textarea
                rows={4}
                value={repurposing.shortsScript || ''}
                onChange={(e) =>
                  setRepurposing({ ...repurposing, shortsScript: e.target.value })
                }
                className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                LinkedIn Companion Post
              </label>
              <textarea
                rows={4}
                value={repurposing.linkedinPost || ''}
                onChange={(e) =>
                  setRepurposing({ ...repurposing, linkedinPost: e.target.value })
                }
                className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Newsletter Companion Intro
              </label>
              <textarea
                rows={3}
                value={repurposing.newsletterIntro || ''}
                onChange={(e) =>
                  setRepurposing({ ...repurposing, newsletterIntro: e.target.value })
                }
                className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-md"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
