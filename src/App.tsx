import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  LayoutDashboard,
  Users,
  Clapperboard,
  FileCode2,
  BarChart3,
  LogOut,
  Plus,
  Menu,
  X,
} from 'lucide-react';
import {
  createChannelWorkspace,
  createVideoProject,
  deleteVideoProject,
  ensureUserProfile,
  listAgentRuns,
  listChannelVideos,
  listUserChannels,
  saveAgentRun,
  seedStarterWorkspace,
  signOutUser,
  subscribeAuth,
  updateChannelWorkspace,
  updateVideoProject,
} from './lib/firebase';
import type { AgentRun, ChannelWorkspace, VideoProject } from './types/agency';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { CommandCenter } from './components/CommandCenter';
import { AgentRoster } from './components/AgentRoster';
import { VideoPipeline } from './components/VideoPipeline';
import { ChannelDnaView } from './components/ChannelDnaView';
import { AnalyticsPostmortemView } from './components/AnalyticsPostmortemView';

type NavTab = 'command' | 'agents' | 'pipeline' | 'dna' | 'analytics';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'command', label: 'Command Center', icon: LayoutDashboard },
  { id: 'agents', label: 'Agent Roster', icon: Users },
  { id: 'pipeline', label: 'Video Pipeline', icon: Clapperboard },
  { id: 'dna', label: 'Channel DNA', icon: FileCode2 },
  { id: 'analytics', label: 'Postmortems', icon: BarChart3 },
];

function StudioApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  const [channels, setChannels] = useState<ChannelWorkspace[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [videos, setVideos] = useState<VideoProject[]>([]);
  const [agentRuns, setAgentRuns] = useState<AgentRun[]>([]);

  const [activeTab, setActiveTab] = useState<NavTab>('command');
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const activeChannel = channels.find((c) => c.id === activeChannelId) || channels[0] || null;

  const loadChannelData = useCallback(async (uid: string, channelId: string) => {
    const [vidList, runList] = await Promise.all([
      listChannelVideos(uid, channelId),
      listAgentRuns(uid, channelId),
    ]);
    setVideos(vidList);
    setAgentRuns(runList);
  }, []);

  useEffect(() => {
    const unsub = subscribeAuth(async (u) => {
      setUser(u);
      setAuthReady(true);
      if (!u) {
        setChannels([]);
        setActiveChannelId(null);
        setVideos([]);
        setAgentRuns([]);
        return;
      }

      setLoadingWorkspace(true);
      setWorkspaceError(null);
      try {
        await ensureUserProfile(u);
        let userChannels = await listUserChannels(u.uid);
        if (userChannels.length === 0) {
          const seeded = await seedStarterWorkspace(u.uid);
          userChannels = [seeded.channel];
        }
        setChannels(userChannels);
        const firstId = userChannels[0].id;
        setActiveChannelId(firstId);
        await loadChannelData(u.uid, firstId);
      } catch (err) {
        setWorkspaceError(
          err instanceof Error ? err.message : 'Unable to load workspace from Firestore.'
        );
      } finally {
        setLoadingWorkspace(false);
      }
    });
    return unsub;
  }, [loadChannelData]);

  const handleSelectChannel = async (channelId: string) => {
    if (!user) return;
    setActiveChannelId(channelId);
    setSelectedVideoId(null);
    setLoadingWorkspace(true);
    try {
      await loadChannelData(user.uid, channelId);
    } finally {
      setLoadingWorkspace(false);
    }
  };

  const handleCreateChannel = async (input: Partial<ChannelWorkspace>) => {
    if (!user) return;
    const created = await createChannelWorkspace(user.uid, input);
    setChannels((prev) => [created, ...prev]);
    setActiveChannelId(created.id);
    setVideos([]);
    setAgentRuns([]);
  };

  const handleUpdateChannel = async (updates: Partial<ChannelWorkspace>) => {
    if (!activeChannel) return;
    await updateChannelWorkspace(activeChannel.id, updates);
    setChannels((prev) =>
      prev.map((ch) => (ch.id === activeChannel.id ? { ...ch, ...updates } : ch))
    );
  };

  const handleCreateVideo = async (input: Partial<VideoProject>) => {
    if (!user || !activeChannel) throw new Error('Workspace not ready');
    const created = await createVideoProject(user.uid, activeChannel.id, input);
    setVideos((prev) => [created, ...prev]);
    return created;
  };

  const handleUpdateVideo = async (
    videoId: string,
    updates: Partial<VideoProject>,
    isCurrentlyPublished = false
  ) => {
    if (!activeChannel) return;
    await updateVideoProject(activeChannel.id, videoId, updates, isCurrentlyPublished);
    setVideos((prev) =>
      prev.map((v) => (v.id === videoId ? { ...v, ...updates } : v))
    );
  };

  const handleDeleteVideo = async (videoId: string) => {
    if (!activeChannel) return;
    await deleteVideoProject(activeChannel.id, videoId);
    setVideos((prev) => prev.filter((v) => v.id !== videoId));
  };

  const handleSaveAgentRun = async (
    run: Omit<AgentRun, 'id' | 'ownerId' | 'channelId' | 'createdAt'>
  ) => {
    if (!user || !activeChannel) return;
    const saved = await saveAgentRun(user.uid, activeChannel.id, run);
    setAgentRuns((prev) => [saved, ...prev]);
  };

  const handleAppendCalibration = async (rule: string) => {
    if (!activeChannel) return;
    const existing = activeChannel.calibrationNotes?.trim();
    const nextNotes = existing ? `${existing}\n- ${rule}` : `- ${rule}`;
    await handleUpdateChannel({ calibrationNotes: nextNotes });
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <p className="text-sm text-neutral-500">Loading studio...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  if (workspaceError) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white border border-neutral-200 rounded-lg p-6">
          <h1 className="text-base font-semibold text-neutral-900">Connection Issue</h1>
          <p className="mt-2 text-xs text-neutral-600 font-mono break-all">{workspaceError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 text-xs font-medium text-white bg-[#DC2626] rounded-md"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (loadingWorkspace || !activeChannel) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <p className="text-sm text-neutral-500">Loading channel workspace...</p>
      </div>
    );
  }

  const currentNavLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label || 'Command Center';

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-neutral-200">
        <div className="h-16 px-6 flex items-center border-b border-neutral-200">
          <span className="text-base font-bold tracking-tight text-neutral-900 font-display whitespace-nowrap shrink-0">
            YouTube Agency
          </span>
        </div>

        <div className="px-4 py-4 border-b border-neutral-200">
          <p className="text-xs text-neutral-500">Active Channel</p>
          <p className="mt-0.5 text-sm font-semibold text-neutral-900 truncate">
            {activeChannel.channelName}
          </p>
          <p className="text-xs text-neutral-500 truncate">{activeChannel.handle}</p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id !== 'pipeline') setSelectedVideoId(null);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-red-50 text-[#DC2626]'
                    : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-neutral-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/src/assets/images/creator_studio_avatar_1796796136331.jpg"
              alt={user.displayName || 'Creator'}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-medium text-neutral-900 truncate">
                {user.displayName || user.email}
              </p>
              <p className="text-xs text-neutral-500 truncate">Creator</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => signOutUser()}
            className="p-1.5 text-neutral-500 hover:text-neutral-900 rounded-md"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative w-64 bg-white h-full border-r border-neutral-200 flex flex-col z-50">
            <div className="h-16 px-5 flex items-center justify-between border-b border-neutral-200">
              <span className="text-base font-bold text-neutral-900 font-display">
                YouTube Agency
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 text-neutral-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md ${
                      active ? 'bg-red-50 text-[#DC2626]' : 'text-neutral-700'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-neutral-200">
              <button
                type="button"
                onClick={() => signOutUser()}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-100 rounded-md"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-neutral-200 px-6 flex items-center justify-between gap-6 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ml-2 text-neutral-600 hover:text-neutral-900"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-sm text-neutral-500 truncate">
              <span className="text-neutral-900 font-medium">{activeChannel.channelName}</span>
              <span className="mx-2 text-neutral-300">/</span>
              <span>{currentNavLabel}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedVideoId(null);
              setActiveTab('pipeline');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#DC2626] rounded-md hover:bg-[#B91C1C] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Video Slate</span>
          </button>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8">
          {activeTab === 'command' && (
            <CommandCenter
              channel={activeChannel}
              videos={videos}
              agentRuns={agentRuns}
              onUpdateChannel={handleUpdateChannel}
              onCreateVideo={handleCreateVideo}
              onOpenVideo={(vid) => {
                setSelectedVideoId(vid);
                setActiveTab('pipeline');
              }}
              onSaveAgentRun={handleSaveAgentRun}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'agents' && (
            <AgentRoster
              channel={activeChannel}
              videos={videos}
              agentRuns={agentRuns}
              onSaveAgentRun={handleSaveAgentRun}
            />
          )}

          {activeTab === 'pipeline' && (
            <VideoPipeline
              channel={activeChannel}
              videos={videos}
              selectedVideoId={selectedVideoId}
              onSelectVideo={setSelectedVideoId}
              onCreateVideo={handleCreateVideo}
              onUpdateVideo={handleUpdateVideo}
              onDeleteVideo={handleDeleteVideo}
            />
          )}

          {activeTab === 'dna' && (
            <ChannelDnaView
              channel={activeChannel}
              channels={channels}
              onSelectChannel={handleSelectChannel}
              onCreateChannel={handleCreateChannel}
              onSaveChannel={handleUpdateChannel}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsPostmortemView
              channel={activeChannel}
              videos={videos}
              onUpdateVideo={handleUpdateVideo}
              onAppendCalibration={handleAppendCalibration}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudioApp />
    </ErrorBoundary>
  );
}
