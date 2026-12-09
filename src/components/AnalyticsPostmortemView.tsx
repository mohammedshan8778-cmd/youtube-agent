import { useState } from 'react';
import { Sparkles, Loader2, Check } from 'lucide-react';
import type { ChannelWorkspace, VideoProject } from '../types/agency';

interface Props {
  channel: ChannelWorkspace;
  videos: VideoProject[];
  onUpdateVideo: (videoId: string, updates: Partial<VideoProject>, isCurrentlyPublished?: boolean) => Promise<void>;
  onAppendCalibration: (rule: string) => Promise<void>;
}

export function AnalyticsPostmortemView({
  channel,
  videos,
  onUpdateVideo,
  onAppendCalibration,
}: Props) {
  const publishedVideos = videos.filter((v) => v.stage === 'published');
  const [selectedId, setSelectedId] = useState<string>(publishedVideos[0]?.id || '');
  const selected = publishedVideos.find((v) => v.id === selectedId) || publishedVideos[0] || null;

  const [views, setViews] = useState(String(selected?.metrics?.views ?? 0));
  const [ctr, setCtr] = useState(String(selected?.metrics?.ctr ?? 0));
  const [avdPercent, setAvdPercent] = useState(String(selected?.metrics?.avdPercent ?? 0));
  const [subsGained, setSubsGained] = useState(String(selected?.metrics?.subsGained ?? 0));

  const [saving, setSaving] = useState(false);
  const [runningAudit, setRunningAudit] = useState(false);
  const [suggestedRule, setSuggestedRule] = useState<string | null>(null);
  const [ruleApplied, setRuleApplied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectVideo = (v: VideoProject) => {
    setSelectedId(v.id);
    setViews(String(v.metrics?.views ?? 0));
    setCtr(String(v.metrics?.ctr ?? 0));
    setAvdPercent(String(v.metrics?.avdPercent ?? 0));
    setSubsGained(String(v.metrics?.subsGained ?? 0));
    setSuggestedRule(null);
    setRuleApplied(false);
    setError(null);
  };

  const handleSaveMetrics = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await onUpdateVideo(
        selected.id,
        {
          metrics: {
            views: Math.max(0, Number(views) || 0),
            ctr: Math.max(0, Number(ctr) || 0),
            avdPercent: Math.max(0, Number(avdPercent) || 0),
            subsGained: Math.max(0, Number(subsGained) || 0),
          },
        },
        true
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRunPostmortem = async () => {
    if (!selected) return;
    setRunningAudit(true);
    setError(null);
    setRuleApplied(false);
    try {
      const updatedMetrics = {
        views: Math.max(0, Number(views) || 0),
        ctr: Math.max(0, Number(ctr) || 0),
        avdPercent: Math.max(0, Number(avdPercent) || 0),
        subsGained: Math.max(0, Number(subsGained) || 0),
      };
      const res = await fetch('/api/video/postmortem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel,
          video: { ...selected, metrics: updatedMetrics },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Postmortem failed');

      await onUpdateVideo(
        selected.id,
        {
          metrics: updatedMetrics,
          postmortem: data.analysis || '',
        },
        true
      );
      setSuggestedRule(data.calibrationRule || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to run postmortem');
    } finally {
      setRunningAudit(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Performance Table */}
      <div className="bg-white border border-neutral-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-neutral-900">
              Published Video Ledger & Leak Audit
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500">
              Track CTR and retention benchmarks to separate packaging leaks from script leaks.
            </p>
          </div>
          <span className="text-xs font-mono text-neutral-500 tabular-nums">
            {publishedVideos.length} published
          </span>
        </div>

        {publishedVideos.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-neutral-900">No published videos logged yet</p>
            <p className="mt-1 text-xs text-neutral-500">
              Mark a video as Published in the Video Pipeline once it goes live to track CTR, AVD%, and run postmortems.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 text-xs text-neutral-500 bg-neutral-50">
                  <th className="py-2.5 px-6 font-medium">Video Title</th>
                  <th className="py-2.5 px-4 font-medium">Pillar</th>
                  <th className="py-2.5 px-4 font-medium text-right">Views</th>
                  <th className="py-2.5 px-4 font-medium text-right">CTR</th>
                  <th className="py-2.5 px-4 font-medium text-right">AVD</th>
                  <th className="py-2.5 px-6 font-medium text-right">Subs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 text-sm">
                {publishedVideos.map((v) => {
                  const isActive = selected?.id === v.id;
                  const m = v.metrics || {};
                  return (
                    <tr
                      key={v.id}
                      onClick={() => selectVideo(v)}
                      className={`cursor-pointer transition-colors ${
                        isActive ? 'bg-red-50/50' : 'hover:bg-neutral-50'
                      }`}
                    >
                      <td className="py-3 px-6 font-medium text-neutral-900 max-w-xs truncate">
                        {v.selectedTitle || v.title}
                      </td>
                      <td className="py-3 px-4 text-xs text-neutral-600">{v.pillar}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-neutral-900">
                        {(m.views ?? 0).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        <span
                          className={
                            (m.ctr ?? 0) >= 6
                              ? 'text-[#16A34A]'
                              : (m.ctr ?? 0) > 0
                              ? 'text-[#D97706]'
                              : 'text-neutral-500'
                          }
                        >
                          {m.ctr ? `${m.ctr.toFixed(1)}%` : '—'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-neutral-900">
                        {m.avdPercent ? `${m.avdPercent.toFixed(1)}%` : '—'}
                      </td>
                      <td className="py-3 px-6 text-right font-mono tabular-nums text-neutral-900">
                        +{(m.subsGained ?? 0).toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveMetrics}
            className="lg:col-span-5 bg-white border border-neutral-200 rounded-lg p-6 space-y-4"
          >
            <h3 className="text-sm font-semibold text-neutral-900">
              Update Video Metrics
            </h3>
            <p className="text-xs text-neutral-500 truncate">
              {selected.selectedTitle || selected.title}
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Views
                </label>
                <input
                  type="number"
                  min={0}
                  value={views}
                  onChange={(e) => setViews(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-neutral-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  CTR (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={100}
                  value={ctr}
                  onChange={(e) => setCtr(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-neutral-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  AVD (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={100}
                  value={avdPercent}
                  onChange={(e) => setAvdPercent(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-neutral-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Subscribers Gained
                </label>
                <input
                  type="number"
                  min={0}
                  value={subsGained}
                  onChange={(e) => setSubsGained(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-neutral-300 rounded-md"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-medium text-neutral-900 bg-neutral-100 hover:bg-neutral-200 border border-neutral-300 rounded-md whitespace-nowrap shrink-0"
              >
                {saving ? 'Saving...' : 'Save Metrics'}
              </button>
              <button
                type="button"
                disabled={runningAudit}
                onClick={handleRunPostmortem}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#DC2626] rounded-md hover:bg-[#B91C1C] disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {runningAudit ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>Run Leak Audit</span>
              </button>
            </div>

            {error && (
              <p className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-md px-3 py-2">
                {error}
              </p>
            )}
          </form>

          <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-lg p-6 space-y-4">
            <h3 className="text-sm font-semibold text-neutral-900">
              Postmortem Analyst Diagnosis
            </h3>
            {selected.postmortem ? (
              <div className="text-sm text-neutral-800 whitespace-pre-wrap leading-relaxed">
                {selected.postmortem}
              </div>
            ) : (
              <p className="text-xs text-neutral-500">
                Click Run Leak Audit to diagnose packaging vs. retention performance for this video.
              </p>
            )}

            {suggestedRule && (
              <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-md space-y-2">
                <p className="text-xs font-semibold text-neutral-900">
                  Recommended Calibration Rule
                </p>
                <p className="text-xs font-mono text-neutral-700 leading-relaxed">
                  {suggestedRule}
                </p>
                <button
                  type="button"
                  disabled={ruleApplied}
                  onClick={async () => {
                    await onAppendCalibration(suggestedRule);
                    setRuleApplied(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#16A34A] rounded-md hover:bg-[#15803D] disabled:opacity-60"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{ruleApplied ? 'Added to CALIBRATION.md' : 'Save to CALIBRATION.md'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
