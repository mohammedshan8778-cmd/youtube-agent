import { useEffect, useState } from 'react';
import { Check, Plus, X, Loader2 } from 'lucide-react';
import type { ChannelWorkspace } from '../types/agency';

interface Props {
  channel: ChannelWorkspace;
  channels: ChannelWorkspace[];
  onSelectChannel: (id: string) => void;
  onCreateChannel: (input: Partial<ChannelWorkspace>) => Promise<void>;
  onSaveChannel: (updates: Partial<ChannelWorkspace>) => Promise<void>;
}

const DNA_FILES = [
  { id: 'strategy', label: 'STRATEGY.md' },
  { id: 'voice', label: 'VOICE.md' },
  { id: 'proof', label: 'PROOF-BANK.md' },
  { id: 'calibration', label: 'CALIBRATION.md' },
] as const;

export function ChannelDnaView({
  channel,
  channels,
  onSelectChannel,
  onCreateChannel,
  onSaveChannel,
}: Props) {
  const [activeFile, setActiveFile] = useState<(typeof DNA_FILES)[number]['id']>('strategy');
  const [channelName, setChannelName] = useState(channel.channelName);
  const [handle, setHandle] = useState(channel.handle);
  const [channelUrl, setChannelUrl] = useState(channel.channelUrl);
  const [niche, setNiche] = useState(channel.niche);
  const [targetAudience, setTargetAudience] = useState(channel.targetAudience);
  const [pillars, setPillars] = useState<string[]>(channel.pillars);
  const [newPillar, setNewPillar] = useState('');
  const [weeklyCadence, setWeeklyCadence] = useState(channel.weeklyCadence);
  const [subscriberCount, setSubscriberCount] = useState(String(channel.subscriberCount));
  const [avgViews, setAvgViews] = useState(String(channel.avgViews));
  const [voiceProfile, setVoiceProfile] = useState(channel.voiceProfile);
  const [bannedWords, setBannedWords] = useState<string[]>(channel.bannedWords);
  const [newBannedWord, setNewBannedWord] = useState('');
  const [proofBank, setProofBank] = useState(channel.proofBank);
  const [calibrationNotes, setCalibrationNotes] = useState(channel.calibrationNotes);

  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  const [creatingNew, setCreatingNew] = useState(false);
  const [newChName, setNewChName] = useState('');
  const [newChHandle, setNewChHandle] = useState('');
  const [newChNiche, setNewChNiche] = useState('');

  useEffect(() => {
    setChannelName(channel.channelName);
    setHandle(channel.handle);
    setChannelUrl(channel.channelUrl);
    setNiche(channel.niche);
    setTargetAudience(channel.targetAudience);
    setPillars(channel.pillars);
    setWeeklyCadence(channel.weeklyCadence);
    setSubscriberCount(String(channel.subscriberCount));
    setAvgViews(String(channel.avgViews));
    setVoiceProfile(channel.voiceProfile);
    setBannedWords(channel.bannedWords);
    setProofBank(channel.proofBank);
    setCalibrationNotes(channel.calibrationNotes);
  }, [channel]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedBanner(false);
    try {
      await onSaveChannel({
        channelName,
        handle,
        channelUrl,
        niche,
        targetAudience,
        pillars,
        weeklyCadence,
        subscriberCount: Math.max(0, Number(subscriberCount) || 0),
        avgViews: Math.max(0, Number(avgViews) || 0),
        voiceProfile,
        bannedWords,
        proofBank,
        calibrationNotes,
      });
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateNewChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChName.trim() || !newChNiche.trim()) return;
    await onCreateChannel({
      channelName: newChName.trim(),
      handle: newChHandle.trim() || `@${newChName.trim().toLowerCase().replace(/\s+/g, '')}`,
      niche: newChNiche.trim(),
    });
    setCreatingNew(false);
    setNewChName('');
    setNewChHandle('');
    setNewChNiche('');
  };

  return (
    <div className="space-y-6">
      {/* Multi-Channel Workspace Bar */}
      <div className="bg-white border border-neutral-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-medium text-neutral-500">Active Channel:</span>
          <select
            value={channel.id}
            onChange={(e) => onSelectChannel(e.target.value)}
            className="px-3 py-1.5 text-sm font-medium bg-white border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#DC2626]/20"
          >
            {channels.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.channelName} ({ch.handle})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setCreatingNew(!creatingNew)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-800 bg-neutral-100 hover:bg-neutral-200 border border-neutral-300 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Channel Workspace</span>
        </button>
      </div>

      {creatingNew && (
        <form
          onSubmit={handleCreateNewChannel}
          className="bg-white border border-neutral-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Channel Name</label>
            <input
              type="text"
              required
              value={newChName}
              onChange={(e) => setNewChName(e.target.value)}
              placeholder="e.g. Studio Craft"
              className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Handle</label>
            <input
              type="text"
              value={newChHandle}
              onChange={(e) => setNewChHandle(e.target.value)}
              placeholder="@studiocraft"
              className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">Core Niche</label>
            <input
              type="text"
              required
              value={newChNiche}
              onChange={(e) => setNewChNiche(e.target.value)}
              placeholder="Product design & hardware teardowns"
              className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#DC2626] rounded-md hover:bg-[#B91C1C] whitespace-nowrap shrink-0"
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => setCreatingNew(false)}
              className="px-3 py-2 text-sm text-neutral-600 hover:text-neutral-900"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Encoded Workspace Memory Files */}
      <form onSubmit={handleSave} className="bg-white border border-neutral-200 rounded-lg overflow-hidden">
        <div className="px-6 pt-4 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 overflow-x-auto">
            {DNA_FILES.map((file) => (
              <button
                key={file.id}
                type="button"
                onClick={() => setActiveFile(file.id)}
                className={`px-3.5 py-2.5 text-xs font-mono border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  activeFile === file.id
                    ? 'border-[#DC2626] text-neutral-900 font-semibold'
                    : 'border-transparent text-neutral-500 hover:text-neutral-900'
                }`}
              >
                {file.label}
              </button>
            ))}
          </div>

          <div className="pb-2 flex items-center gap-3">
            {savedBanner && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#16A34A]">
                <Check className="w-3.5 h-3.5" />
                <span>Saved</span>
              </span>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#DC2626] rounded-md hover:bg-[#B91C1C] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Save Channel DNA</span>
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {activeFile === 'strategy' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Channel Name
                  </label>
                  <input
                    type="text"
                    required
                    value={channelName}
                    onChange={(e) => setChannelName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Handle
                  </label>
                  <input
                    type="text"
                    required
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Channel URL
                  </label>
                  <input
                    type="url"
                    value={channelUrl}
                    onChange={(e) => setChannelUrl(e.target.value)}
                    placeholder="https://youtube.com/@..."
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Core Niche & Positioning Wedge
                </label>
                <input
                  type="text"
                  required
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Target Viewer Profile (ICP)
                </label>
                <textarea
                  rows={3}
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Content Pillars (max 8)
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {pillars.map((p, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs bg-neutral-100 border border-neutral-200 rounded-md text-neutral-800"
                    >
                      <span>{p}</span>
                      <button
                        type="button"
                        onClick={() => setPillars(pillars.filter((_, i) => i !== idx))}
                        className="text-neutral-400 hover:text-neutral-700"
                        aria-label={`Remove ${p}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2 max-w-md">
                  <input
                    type="text"
                    value={newPillar}
                    onChange={(e) => setNewPillar(e.target.value)}
                    placeholder="Add content pillar..."
                    className="flex-1 px-3 py-1.5 text-sm border border-neutral-300 rounded-md"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newPillar.trim() && pillars.length < 8) {
                        setPillars([...pillars, newPillar.trim()]);
                        setNewPillar('');
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-medium bg-neutral-100 border border-neutral-300 rounded-md hover:bg-neutral-200 whitespace-nowrap shrink-0"
                  >
                    Add Pillar
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Weekly Upload Cadence
                  </label>
                  <input
                    type="text"
                    value={weeklyCadence}
                    onChange={(e) => setWeeklyCadence(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Subscribers Baseline
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={subscriberCount}
                    onChange={(e) => setSubscriberCount(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-neutral-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Avg Views / Video
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={avgViews}
                    onChange={(e) => setAvgViews(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-neutral-300 rounded-md"
                  />
                </div>
              </div>
            </>
          )}

          {activeFile === 'voice' && (
            <>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Creator Spoken Voice DNA
                </label>
                <p className="text-xs text-neutral-500 mb-2">
                  Used by Hook Writer, Script Writer, and Creator Voice Encoder on every draft.
                </p>
                <textarea
                  rows={5}
                  value={voiceProfile}
                  onChange={(e) => setVoiceProfile(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Banned Vocabulary Gate (BANNED-VOCABULARY.md)
                </label>
                <p className="text-xs text-neutral-500 mb-2">
                  Agents are blocked from using these phrases, and scripts are scanned automatically for violations.
                </p>
                <div className="flex flex-wrap gap-2 mb-3">
                  {bannedWords.map((w, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono bg-red-50 border border-red-200 text-[#DC2626] rounded-md"
                    >
                      <span>{w}</span>
                      <button
                        type="button"
                        onClick={() => setBannedWords(bannedWords.filter((_, i) => i !== idx))}
                        className="hover:text-neutral-900"
                        aria-label={`Remove ${w}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2 max-w-md">
                  <input
                    type="text"
                    value={newBannedWord}
                    onChange={(e) => setNewBannedWord(e.target.value)}
                    placeholder="Add banned phrase..."
                    className="flex-1 px-3 py-1.5 text-sm border border-neutral-300 rounded-md"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newBannedWord.trim() && bannedWords.length < 30) {
                        setBannedWords([...bannedWords, newBannedWord.trim().toLowerCase()]);
                        setNewBannedWord('');
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-medium bg-neutral-100 border border-neutral-300 rounded-md hover:bg-neutral-200 whitespace-nowrap shrink-0"
                  >
                    Add Term
                  </button>
                </div>
              </div>
            </>
          )}

          {activeFile === 'proof' && (
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Verified Proof Bank
              </label>
              <p className="text-xs text-neutral-500 mb-2">
                Real channel milestones, experiments, client results, and verifiable numbers that script agents cite in place of generic claims.
              </p>
              <textarea
                rows={8}
                value={proofBank}
                onChange={(e) => setProofBank(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-md leading-relaxed"
              />
            </div>
          )}

          {activeFile === 'calibration' && (
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Channel Calibration Rules
              </label>
              <p className="text-xs text-neutral-500 mb-2">
                Accumulated rules extracted from published video postmortems and leak audits.
              </p>
              <textarea
                rows={8}
                value={calibrationNotes}
                onChange={(e) => setCalibrationNotes(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-md leading-relaxed"
              />
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
