import { useState } from 'react';
import { Search, Send, Globe, Loader2, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { AGENCY_AGENTS } from '../data/agencyCatalog';
import type {
  AgencyAgent,
  AgentRun,
  ChannelWorkspace,
  GroundingSource,
  VideoProject,
} from '../types/agency';

interface Props {
  channel: ChannelWorkspace;
  videos: VideoProject[];
  agentRuns: AgentRun[];
  onSaveAgentRun: (run: Omit<AgentRun, 'id' | 'ownerId' | 'channelId' | 'createdAt'>) => Promise<void>;
}

const TIER_FILTERS = ['All', 'Executive', 'Department Head', 'Specialist'] as const;

export function AgentRoster({ channel, videos, agentRuns, onSaveAgentRun }: Props) {
  const [tierFilter, setTierFilter] = useState<(typeof TIER_FILTERS)[number]>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAgent, setSelectedAgent] = useState<AgencyAgent>(AGENCY_AGENTS[0]);
  const [videoId, setVideoId] = useState('');
  const [prompt, setPrompt] = useState(AGENCY_AGENTS[0].samplePrompts[0] || '');
  const [useSearch, setUseSearch] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ output: string; sources: GroundingSource[] } | null>(null);

  const filteredAgents = AGENCY_AGENTS.filter((agent) => {
    const matchesTier = tierFilter === 'All' || agent.tier === tierFilter;
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      agent.name.toLowerCase().includes(q) ||
      agent.roleTitle.toLowerCase().includes(q) ||
      agent.department.toLowerCase().includes(q) ||
      agent.primarySkills.some((s) => s.toLowerCase().includes(q));
    return matchesTier && matchesSearch;
  });

  const handleSelectAgent = (agent: AgencyAgent) => {
    setSelectedAgent(agent);
    setPrompt(agent.samplePrompts[0] || '');
    setResult(null);
    setError(null);
  };

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    const activeVideo = videos.find((v) => v.id === videoId) || null;
    setRunning(true);
    setError(null);
    try {
      const res = await fetch('/api/agent/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId: selectedAgent.id,
          prompt: prompt.trim(),
          channel,
          video: activeVideo,
          useSearch,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Agent execution failed');

      setResult({
        output: data.output,
        sources: data.groundingSources || [],
      });

      await onSaveAgentRun({
        agentId: selectedAgent.id,
        agentName: selectedAgent.name,
        skillUsed: selectedAgent.primarySkills[0] || 'consultation',
        videoId: activeVideo?.id,
        prompt: prompt.trim(),
        output: data.output,
        groundingSources: data.groundingSources || [],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to execute agent.');
    } finally {
      setRunning(false);
    }
  };

  const agentHistory = agentRuns.filter((r) => r.agentId === selectedAgent.id);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Directory: 22 Roles */}
      <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-neutral-200 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-neutral-900">
              Agency Roster
            </h2>
            <span className="text-xs font-mono text-neutral-500 tabular-nums">
              {filteredAgents.length} / {AGENCY_AGENTS.length} roles
            </span>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search role, skill, or department..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#DC2626]/20 focus:border-[#DC2626]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-md overflow-x-auto">
            {TIER_FILTERS.map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setTierFilter(tier)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  tierFilter === tier
                    ? 'bg-white text-neutral-900 shadow-sm'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {tier}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-neutral-200 max-h-[620px] overflow-y-auto">
          {filteredAgents.map((agent) => {
            const active = selectedAgent.id === agent.id;
            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => handleSelectAgent(agent)}
                className={`w-full px-4 py-3.5 text-left transition-colors ${
                  active ? 'bg-red-50/60' : 'hover:bg-neutral-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-sm font-semibold ${
                      active ? 'text-[#DC2626]' : 'text-neutral-900'
                    }`}
                  >
                    {agent.name}
                  </span>
                  <span className="text-xs text-neutral-500 whitespace-nowrap shrink-0">
                    {agent.department} · {agent.tier}
                  </span>
                </div>
                <p className="mt-1 text-xs text-neutral-600 line-clamp-1">
                  {agent.roleTitle}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Agent Workbench */}
      <div className="lg:col-span-7 space-y-6">
        <div className="bg-white border border-neutral-200 rounded-lg p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs text-neutral-500">
                {selectedAgent.department} · {selectedAgent.tier}
              </p>
              <h2 className="mt-1 text-xl font-bold text-neutral-900">
                {selectedAgent.name}
              </h2>
              <p className="mt-0.5 text-sm text-neutral-600">
                {selectedAgent.roleTitle}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-neutral-500">Encoded Skills</p>
              <p className="mt-0.5 text-xs font-mono text-neutral-800">
                {selectedAgent.primarySkills.join(', ')}
              </p>
            </div>
          </div>

          <p className="mt-4 text-sm text-neutral-700 leading-relaxed">
            {selectedAgent.summary}
          </p>

          <div className="mt-4 p-3.5 bg-neutral-50 border border-neutral-200 rounded-md flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#16A34A] mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-neutral-900">Quality Gate</p>
              <p className="mt-0.5 text-xs text-neutral-600 leading-relaxed">
                {selectedAgent.qualityGate}
              </p>
            </div>
          </div>

          {selectedAgent.samplePrompts.length > 0 && (
            <div className="mt-5">
              <p className="text-xs font-medium text-neutral-700 mb-2">Quick Tasks</p>
              <div className="flex flex-wrap gap-2">
                {selectedAgent.samplePrompts.map((sp, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setPrompt(sp)}
                    className="px-3 py-1.5 text-xs text-left bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-md transition-colors"
                  >
                    {sp}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleRun} className="mt-5 pt-5 border-t border-neutral-200 space-y-3">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Attach Video Context (optional)
              </label>
              <select
                value={videoId}
                onChange={(e) => setVideoId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#DC2626]/20 focus:border-[#DC2626]"
              >
                <option value="">General channel workspace ({channel.channelName})</option>
                {videos.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.selectedTitle || v.title} ({v.stage})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Task Instructions
              </label>
              <textarea
                rows={4}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={`Give ${selectedAgent.name} a specific deliverable...`}
                className="w-full px-3 py-2.5 text-sm bg-white border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#DC2626]/20 focus:border-[#DC2626]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-neutral-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useSearch}
                  onChange={(e) => setUseSearch(e.target.checked)}
                  className="rounded border-neutral-300 text-[#DC2626] focus:ring-[#DC2626]"
                />
                <Globe className="w-3.5 h-3.5 text-neutral-500" />
                <span>Include live Google Search grounding</span>
              </label>
              <button
                type="submit"
                disabled={running || !prompt.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#DC2626] rounded-md hover:bg-[#B91C1C] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {running ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Run {selectedAgent.name}</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {error && (
            <p className="mt-4 text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-md px-3 py-2">
              {error}
            </p>
          )}

          {result && (
            <div className="mt-5 pt-5 border-t border-neutral-200">
              <h3 className="text-xs font-semibold text-neutral-900">Deliverable</h3>
              <div className="mt-2.5 text-sm text-neutral-800 whitespace-pre-wrap leading-relaxed">
                {result.output}
              </div>
              {result.sources.length > 0 && (
                <div className="mt-3 pt-3 border-t border-neutral-100 flex flex-wrap gap-3">
                  {result.sources.map((s) => (
                    <a
                      key={s.uri}
                      href={s.uri}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-neutral-600 hover:text-[#DC2626] underline"
                    >
                      <span>{s.title}</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Agent Run History */}
        <div className="bg-white border border-neutral-200 rounded-lg p-6">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-sm font-semibold text-neutral-900">
              Past Deliverables from {selectedAgent.name}
            </h3>
            <span className="text-xs font-mono text-neutral-500 tabular-nums">
              {agentHistory.length} runs
            </span>
          </div>
          {agentHistory.length === 0 ? (
            <p className="mt-3 text-xs text-neutral-500">
              No saved deliverables for this role yet.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-neutral-200">
              {agentHistory.slice(0, 5).map((run) => (
                <div key={run.id} className="py-3 space-y-1.5">
                  <p className="text-xs font-medium text-neutral-800">{run.prompt}</p>
                  <p className="text-xs text-neutral-600 whitespace-pre-wrap line-clamp-4 leading-relaxed">
                    {run.output}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
