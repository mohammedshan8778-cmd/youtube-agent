import { useState } from 'react';
import { signInWithGoogle } from '../lib/firebase';
import { Play, Layers, FileText, CheckCircle2 } from 'lucide-react';

export function AuthGate({ onError }: { onError?: (msg: string) => void }) {
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setLoading(true);
    setLocalError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed. Please try again.';
      setLocalError(msg);
      onError?.(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col">
      <header className="w-full border-b border-neutral-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <span className="text-lg font-bold tracking-tight text-neutral-900 font-display whitespace-nowrap shrink-0">
            YouTube Agency
          </span>
          <span className="text-xs text-neutral-500 hidden sm:inline whitespace-nowrap shrink-0">
            22 Specialist Roles · Channel DNA · Production Pipeline
          </span>
          <button
            type="button"
            onClick={handleSignIn}
            disabled={loading}
            className="px-4 py-2 text-xs font-medium text-white bg-[#DC2626] rounded-md hover:bg-[#B91C1C] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {loading ? 'Connecting...' : 'Open Studio'}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-xs font-medium text-[#DC2626] tracking-wide">
            Channel Operations Workspace
          </p>
          <h1 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-neutral-900 leading-[1.12] [text-wrap:balance]">
            Your entire YouTube production team in one studio.
          </h1>
          <p className="mt-5 text-base text-neutral-600 leading-relaxed max-w-xl">
            Encode your channel strategy, spoken voice, and proof bank once. Dispatch 22 specialized agents to research outlier topics, lock title-thumbnail promises, draft retention-audited scripts, and prepare publish checklists—always with final human sign-off.
          </p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
            <div className="p-4 bg-white border border-neutral-200 rounded-lg">
              <div className="flex items-center gap-2 text-sm font-semibold text-neutral-900">
                <Play className="w-4 h-4 text-[#DC2626]" />
                <span>Promise-Locked Packaging</span>
              </div>
              <p className="mt-1.5 text-xs text-neutral-600 leading-relaxed">
                Titles, 3-word thumbnails, and first-30-second hooks aligned before filming.
              </p>
            </div>
            <div className="p-4 bg-white border border-neutral-200 rounded-lg">
              <div className="flex items-center gap-2 text-sm font-semibold text-neutral-900">
                <FileText className="w-4 h-4 text-[#DC2626]" />
                <span>Voice & Retention Gates</span>
              </div>
              <p className="mt-1.5 text-xs text-neutral-600 leading-relaxed">
                Spoken scripts scanned against banned filler words and 30s drop-off risks.
              </p>
            </div>
            <div className="p-4 bg-white border border-neutral-200 rounded-lg">
              <div className="flex items-center gap-2 text-sm font-semibold text-neutral-900">
                <Layers className="w-4 h-4 text-[#DC2626]" />
                <span>End-to-End Video Slate</span>
              </div>
              <p className="mt-1.5 text-xs text-neutral-600 leading-relaxed">
                Track pitches through packaging, scripting, editor briefs, and repurposing.
              </p>
            </div>
            <div className="p-4 bg-white border border-neutral-200 rounded-lg">
              <div className="flex items-center gap-2 text-sm font-semibold text-neutral-900">
                <CheckCircle2 className="w-4 h-4 text-[#DC2626]" />
                <span>Postmortem Calibration</span>
              </div>
              <p className="mt-1.5 text-xs text-neutral-600 leading-relaxed">
                Diagnose CTR vs. AVD leaks and feed winning rules back into Channel DNA.
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-4">
            <button
              type="button"
              onClick={handleSignIn}
              disabled={loading}
              className="inline-flex items-center justify-center gap-3 px-5 py-2.5 bg-white border border-neutral-300 rounded-md text-sm font-medium text-neutral-900 hover:bg-neutral-50 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
              </svg>
              <span>{loading ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>
            <span className="text-xs text-neutral-500">
              Saves your channel strategy and video pipeline privately per account.
            </span>
          </div>

          {localError && (
            <p className="mt-4 text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-md px-3 py-2">
              {localError}
            </p>
          )}
        </div>

        <div className="lg:col-span-5 flex flex-col">
          <div className="relative flex-1 min-h-[340px] rounded-lg overflow-hidden border border-neutral-200 bg-neutral-900">
            <img
              src="/src/assets/images/creator_studio_avatar_1796796136331.jpg"
              alt="Creator planning a YouTube video inside a studio"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent flex flex-col justify-end p-6">
              <p className="text-xs font-mono text-white/80">
                Channel DNA · Active Slate · Human Sign-Off
              </p>
              <p className="mt-1.5 text-base font-semibold text-white leading-snug">
                Built on structured creator SOPs—from raw pitch to post-publish leak audit.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
