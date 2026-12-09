import { useState } from 'react';
import {
  Search,
  Send,
  Plus,
  ArrowUpRight,
  Globe,
  Loader2,
  Check,
  Sparkles,
} from 'lucide-react';
import { AGENCY_AGENTS } from '../data/agencyCatalog';
import type {
  AgentRun,
  ChannelWorkspace,
  GroundingSource,
  VideoProject,
} from '../types/agency';

interface AnalyzedChannelResult {
  channelName: string;
  handle: string;
  channelUrl: string;
  niche: string;
  targetAudience: string;
  pillars: string[];
  voiceProfile: string;
  proofBank: string;
  weeklyCadence?: string;
  summary: string;
  suggestedPitches?: Array<{ title: string; topic: string; pillar: string }>;
  groundingSources?: GroundingSource[];
}

interface Props {
  channel: ChannelWorkspace;
  videos: VideoProject[];
  agentRuns: AgentRun[];
  onUpdateChannel: (updates: Partial<ChannelWorkspace>) => Promise<void>;
  onCreateVideo: (input: Partial<VideoProject>) => Promise<VideoProject>;
  onOpenVideo: (videoId: string) => void;
  onSaveAgentRun: (run: Omit<AgentRun, 'id' | 'ownerId' | 'channelId' | 'createdAt'>) => Promise<void>;
  onNavigate: (tab: 'command' | 'agents' | 'pipeline' | 'dna' | 'analytics') => void;
}

const QUICK_DISPATCH_PROMPTS = [
  {
    label: 'Plan what I film this week',
    agentId: 'youtube-ceo',
    prompt: 'Review our Channel DNA and active video slate. Recommend the exact 1 long-form video and 2 Shorts to prioritize filming this week, with clear rationale.',
  },
  {
    label: 'Generate 5 outlier video pitches',
    agentId: 'intelligence-head',
    prompt: 'Research current trends in our niche and pitch 5 high-upside video ideas with working titles, viewer pain points, and content pillar alignment.',
  },
  {
    label: 'Audit our packaging strategy',
    agentId: 'title-strategist',
    prompt: 'Evaluate our current video titles and thumbnail concepts against the Promise Sync standard and suggest sharper curiosity angles.',
  },
];

export function CommandCenter({
  channel,
  videos,
  agentRuns,
  onUpdateChannel,
  onCreateVideo,
  onOpenVideo,
  onSaveAgentRun,
  onNavigate,
}: Props) {
  const [analyzeQuery, setAnalyzeQuery] = useState(channel.channelUrl || '');
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [analyzed, setAnalyzed] = useState<AnalyzedChannelResult | null>(null);
  const [appliedAnalysis, setAppliedAnalysis] = useState(false);

  const [selectedAgentId, setSelectedAgentId] = useState('youtube-ceo');
  const [selectedVideoId, setSelectedVideoId] = useState('');
  const [useSearch, setUseSearch] = useState(true);
  const [dispatchPrompt, setDispatchPrompt] = useState('');
  const [runningAgent, setRunningAgent] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [latestOutput, setLatestOutput] = useState<{
    agentName: string;
    output: string;
    sources: GroundingSource[];
  } | null>(null);

  const publishedVideos = videos.filter((v) => v.stage === 'published');
  const activePipelineCount = videos.filter((v) => v.stage !== 'published').length;
  const ctrValues = publishedVideos
    .map((v) => v.metrics?.ctr)
    .filter((n): n is number => typeof n === 'number' && n > 0);
  const avgCtr = ctrValues.length
    ? (ctrValues.reduce((a, b) => a + b, 0) / ctrValues.length).toFixed(1)
    : '—';

  const handleAnalyzeChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!analyzeQuery.trim()) return;
    setAnalyzing(true);
    setAnalyzeError(null);
    setAppliedAnalysis(false);
    try {
      const res = await fetch('/api/channel/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ queryOrUrl: analyzeQuery.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to analyze channel');
      setAnalyzed(data);
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : 'Channel analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleApplyAnalyzedDna = async () => {
    if (!analyzed) return;
    await onUpdateChannel({
      channelName: analyzed.channelName || channel.channelName,
      handle: analyzed.handle || channel.handle,
      channelUrl: analyzed.channelUrl || analyzeQuery.trim(),
      niche: analyzed.niche || channel.niche,
      targetAudience: analyzed.targetAudience || channel.targetAudience,
      pillars: analyzed.pillars?.length ? analyzed.pillars.slice(0, 8) : channel.pillars,
      voiceProfile: analyzed.voiceProfile || channel.voiceProfile,
      proofBank: analyzed.proofBank || channel.proofBank,
      weeklyCadence: analyzed.weeklyCadence || channel.weeklyCadence,
    });
    setAppliedAnalysis(true);
  };

  const handleAddPitch = async (pitch: { title: string; topic: string; pillar: string }) => {
    const created = await onCreateVideo({
      title: pitch.title,
      selectedTitle: pitch.title,
      topic: pitch.topic,
      pillar: pitch.pillar || channel.pillars[0] || 'Core',
      stage: 'pitch',
    });
    onOpenVideo(created.id);
  };

  const runAgentPrompt = async (agentId: string, promptText: string) => {
    if (!promptText.trim()) return;
    const agent = AGENCY_AGENTS.find((a) => a.id === agentId) || AGENCY_AGENTS[0];
    const video = videos.find((v) => v.id === selectedVideoId) || null;
    setRunningAgent(true);
    setAgentError(null);
    try {
      const res = await fetch('/api/agent/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId: agent.id,
          prompt: promptText.trim(),
          channel,
          video,
          useSearch,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Agent run failed');

      setLatestOutput({
        agentName: agent.name,
        output: data.output,
        sources: data.groundingSources || [],
      });

      await onSaveAgentRun({
        agentId: agent.id,
        agentName: agent.name,
        skillUsed: agent.primarySkills[0] || 'consultation',
        videoId: video?.id,
        prompt: promptText.trim(),
        output: data.output,
        groundingSources: data.groundingSources || [],
      });
    } catch (err) {
      setAgentError(err instanceof Error ? err.message : 'Unable to reach agent.');
    } finally {
      setRunningAgent(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-neutral-200 rounded-lg p-5">
          <p className="text-xs text-neutral-500">Subscribers</p>
          <p className="mt-2 text-2xl font-semibold text-neutral-900 font-mono tabular-nums">
            {channel.subscriberCount.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-neutral-500 truncate">{channel.handle}</p>
        </div>
        <div className="bg-white border border-neutral-200 rounded-lg p-5">
          <p className="text-xs text-neutral-500">Avg Views / Video</p>
          <p className="mt-2 text-2xl font-semibold text-neutral-900 font-mono tabular-nums">
            {channel.avgViews.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-neutral-500 truncate">{channel.weeklyCadence}</p>
        </div>
        <div className="bg-white border border-neutral-200 rounded-lg p-5">
          <p className="text-xs text-neutral-500">Active Pipeline</p>
          <p className="mt-2 text-2xl font-semibold text-neutral-900 font-mono tabular-nums">
            {activePipelineCount}
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            {publishedVideos.length} published tracked
          </p>
        </div>
        <div className="bg-white border border-neutral-200 rounded-lg p-5">
          <p className="text-xs text-neutral-500">Avg Published CTR</p>
          <p className="mt-2 text-2xl font-semibold text-neutral-900 font-mono tabular-nums">
            {avgCtr === '—' ? '—' : `${avgCtr}%`}
          </p>
          <p className="mt-1 text-xs text-neutral-500">Target floor 6.0%+</p>
        </div>
      </section>

      {/* Channel Analyzer + Quick Agent Dispatch */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-lg p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-neutral-900">
                Agency Command Dispatch
              </h2>
              <p className="mt-0.5 text-xs text-neutral-500">
                Dispatch any specialist with your encoded Channel DNA and optional live web research.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('agents')}
              className="text-xs font-medium text-neutral-700 hover:text-[#DC2626] transition-colors whitespace-nowrap shrink-0"
            >
              Browse all 22 roles
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {QUICK_DISPATCH_PROMPTS.map((q) => (
              <button
                key={q.label}
                type="button"
                disabled={runningAgent}
                onClick={() => {
                  setSelectedAgentId(q.agentId);
                  setDispatchPrompt(q.prompt);
                  runAgentPrompt(q.agentId, q.prompt);
                }}
                className="px-3 py-1.5 text-xs font-medium bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                {q.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAgentPrompt(selectedAgentId, dispatchPrompt);
            }}
            className="mt-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Specialist Role
                </label>
                <select
                  value={selectedAgentId}
                  onChange={(e) => setSelectedAgentId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#DC2626]/20 focus:border-[#DC2626]"
                >
                  {AGENCY_AGENTS.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} — {a.department}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Video Context (optional)
                </label>
                <select
                  value={selectedVideoId}
                  onChange={(e) => setSelectedVideoId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#DC2626]/20 focus:border-[#DC2626]"
                >
                  <option value="">Channel-wide strategy</option>
                  {videos.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.selectedTitle || v.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <textarea
              rows={3}
              value={dispatchPrompt}
              onChange={(e) => setDispatchPrompt(e.target.value)}
              placeholder="Ask your YouTube Agency (e.g., Write 3 opening hooks for our next video or plan next week's upload slate)..."
              className="w-full px-3 py-2.5 text-sm bg-white border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#DC2626]/20 focus:border-[#DC2626]"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-neutral-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useSearch}
                  onChange={(e) => setUseSearch(e.target.checked)}
                  className="rounded border-neutral-300 text-[#DC2626] focus:ring-[#DC2626]"
                />
                <Globe className="w-3.5 h-3.5 text-neutral-500" />
                <span>Ground with live Google Search</span>
              </label>
              <button
                type="submit"
                disabled={runningAgent || !dispatchPrompt.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#DC2626] rounded-md hover:bg-[#B91C1C] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {runningAgent ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Running agent...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Dispatch Agent</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {agentError && (
            <div className="mt-4 p-3 text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-md">
              {agentError}
            </div>
          )}

          {latestOutput && (
            <div className="mt-5 pt-5 border-t border-neutral-200">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-semibold text-neutral-900">
                  Briefing from {latestOutput.agentName}
                </span>
                <span className="text-xs text-neutral-500">Saved to run history</span>
              </div>
              <div className="mt-2.5 text-sm text-neutral-800 whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto pr-1">
                {latestOutput.output}
              </div>
              {latestOutput.sources.length > 0 && (
                <div className="mt-3 pt-3 border-t border-neutral-100 flex flex-wrap gap-x-4 gap-y-1.5">
                  {latestOutput.sources.map((s) => (
                    <a
                      key={s.uri}
                      href={s.uri}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-neutral-600 hover:text-[#DC2626] underline underline-offset-2"
                    >
                      <span className="truncate max-w-[220px]">{s.title}</span>
                      <ArrowUpRight className="w-3 h-3 shrink-0" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Live YouTube Channel Intake / Analyzer */}
        <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-lg p-6">
          <h2 className="text-base font-semibold text-neutral-900">
            Import or Audit a Real YouTube Channel
          </h2>
          <p className="mt-0.5 text-xs text-neutral-500 leading-relaxed">
            Enter a live YouTube URL, @handle, or niche to research positioning and populate your Channel DNA.
          </p>

          <form onSubmit={handleAnalyzeChannel} className="mt-4 flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={analyzeQuery}
                onChange={(e) => setAnalyzeQuery(e.target.value)}
                placeholder="e.g. @mkbhd or https://youtube.com/@..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#DC2626]/20 focus:border-[#DC2626]"
              />
            </div>
            <button
              type="submit"
              disabled={analyzing || !analyzeQuery.trim()}
              className="px-4 py-2 text-sm font-medium text-neutral-900 bg-neutral-100 hover:bg-neutral-200 border border-neutral-300 rounded-md transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {analyzing ? 'Scanning...' : 'Analyze'}
            </button>
          </form>

          {analyzeError && (
            <p className="mt-3 text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-md px-3 py-2">
              {analyzeError}
            </p>
          )}

          {analyzed ? (
            <div className="mt-5 pt-4 border-t border-neutral-200 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-neutral-900">
                    {analyzed.channelName}
                  </h3>
                  <p className="text-xs text-neutral-500">
                    {analyzed.handle} · {analyzed.pillars?.slice(0, 3).join(' · ')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleApplyAnalyzedDna}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#DC2626] rounded-md hover:bg-[#B91C1C] transition-colors whitespace-nowrap shrink-0"
                >
                  {appliedAnalysis ? <Check className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>{appliedAnalysis ? 'Saved to DNA' : 'Apply to DNA'}</span>
                </button>
              </div>
              <p className="text-xs text-neutral-700 leading-relaxed">{analyzed.summary}</p>

              {analyzed.suggestedPitches && analyzed.suggestedPitches.length > 0 && (
                <div className="pt-2 space-y-2">
                  <p className="text-xs font-medium text-neutral-700">
                    Suggested Video Pitches
                  </p>
                  {analyzed.suggestedPitches.slice(0, 3).map((p, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 bg-neutral-50 border border-neutral-200 rounded-md flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-neutral-900 truncate">
                          {p.title}
                        </p>
                        <p className="text-xs text-neutral-500 truncate">
                          {p.pillar} · {p.topic}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddPitch(p)}
                        className="px-2 py-1 text-xs font-medium text-neutral-700 hover:text-[#DC2626] border border-neutral-300 bg-white rounded transition-colors whitespace-nowrap shrink-0"
                      >
                        Add to Slate
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {analyzed.groundingSources && analyzed.groundingSources.length > 0 && (
                <div className="pt-2 flex flex-wrap gap-x-3 gap-y-1">
                  {analyzed.groundingSources.slice(0, 4).map((s) => (
                    <a
                      key={s.uri}
                      href={s.uri}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-neutral-500 hover:text-neutral-900 underline underline-offset-2 truncate max-w-[180px]"
                    >
                      {s.title}
                    </a>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="mt-5 pt-4 border-t border-neutral-200 space-y-2">
              <p className="text-xs font-medium text-neutral-700">Active Channel Pillars</p>
              <p className="text-xs text-neutral-600 leading-relaxed">
                {channel.pillars.join(' · ')}
              </p>
              <p className="text-xs text-neutral-500 leading-relaxed pt-1">
                {channel.niche}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Active Production Slate & Recent Briefings */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-lg p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-neutral-900">Active Video Slate</h2>
            <button
              type="button"
              onClick={() => onNavigate('pipeline')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DC2626] hover:text-[#B91C1C] whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Open Pipeline</span>
            </button>
          </div>

          {videos.length === 0 ? (
            <div className="mt-6 py-8 text-center border border-dashed border-neutral-300 rounded-md">
              <p className="text-sm text-neutral-600">No videos in your slate yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('pipeline')}
                className="mt-3 px-4 py-2 text-xs font-medium text-white bg-[#DC2626] rounded-md hover:bg-[#B91C1C]"
              >
                Create First Video Pitch
              </button>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-neutral-200">
              {videos.slice(0, 5).map((video) => (
                <button
                  key={video.id}
                  type="button"
                  onClick={() => onOpenVideo(video.id)}
                  className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-neutral-50 px-2 -mx-2 rounded transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-neutral-900 truncate">
                      {video.selectedTitle || video.title}
                    </p>
                    <p className="mt-0.5 text-xs text-neutral-500 truncate">
                      {video.pillar} · {video.targetLength} ·{' '}
                      <span className="capitalize">{video.stage}</span>
                    </p>
                  </div>
                  <span className="text-xs font-medium text-neutral-700 shrink-0 whitespace-nowrap">
                    Open Studio
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-lg p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-neutral-900">Recent Agent Briefings</h2>
            <span className="text-xs text-neutral-500 font-mono tabular-nums">
              {agentRuns.length} saved
            </span>
          </div>

          {agentRuns.length === 0 ? (
            <p className="mt-4 text-xs text-neutral-500 leading-relaxed">
              No agent runs recorded yet. Dispatch a quick prompt on the left to generate your weekly filming plan or video pitches.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-neutral-200">
              {agentRuns.slice(0, 4).map((run) => (
                <div key={run.id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-neutral-900">
                      {run.agentName}
                    </span>
                    <span className="text-xs text-neutral-500 font-mono">
                      {run.skillUsed}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-neutral-600 line-clamp-2 leading-relaxed">
                    {run.output}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
