import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { AGENCY_AGENTS, DEFAULT_BANNED_WORDS } from './src/data/agencyCatalog.js';
import type { ChannelWorkspace, GroundingSource, VideoProject } from './src/types/agency.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractGroundingSources(response: unknown): GroundingSource[] {
  const r = response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{
          web?: { uri?: string; title?: string };
        }>;
      };
    }>;
  };
  const chunks = r?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const sources: GroundingSource[] = [];
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    const title = chunk?.web?.title || uri || 'Web Source';
    if (uri && !seen.has(uri)) {
      seen.add(uri);
      sources.push({ title, uri });
    }
    if (sources.length >= 10) break;
  }
  return sources;
}

function formatChannelContext(channel?: Partial<ChannelWorkspace>): string {
  if (!channel) return 'No channel workspace configured yet.';
  const banned = (channel.bannedWords?.length ? channel.bannedWords : DEFAULT_BANNED_WORDS).join(', ');
  const pillars = (channel.pillars ?? []).join(' | ') || 'Not defined';
  return [
    `CHANNEL NAME: ${channel.channelName || 'Untitled Channel'} (${channel.handle || '@creator'})`,
    channel.channelUrl ? `CHANNEL URL: ${channel.channelUrl}` : '',
    `NICHE & POSITIONING (STRATEGY.md): ${channel.niche || 'General creator education'}`,
    `TARGET AUDIENCE: ${channel.targetAudience || 'Curious builders and practitioners'}`,
    `CONTENT PILLARS: ${pillars}`,
    `CREATOR VOICE DNA (VOICE.md): ${channel.voiceProfile || 'Direct, conversational, practical, zero hype'}`,
    `BANNED VOCABULARY (NEVER USE): ${banned}`,
    `PROOF BANK (PROOF-BANK.md): ${channel.proofBank || 'Use concrete, verifiable examples and transparent walkthroughs.'}`,
    `WEEKLY CADENCE: ${channel.weeklyCadence || '1 long-form video + 2 Shorts per week'}`,
    channel.calibrationNotes ? `CALIBRATION LEARNINGS (CALIBRATION.md): ${channel.calibrationNotes}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function formatVideoContext(video?: Partial<VideoProject> | null): string {
  if (!video) return '';
  return [
    `ACTIVE VIDEO PROJECT:`,
    `- Working Title: ${video.selectedTitle || video.title || 'Untitled'}`,
    `- Topic / Premise: ${video.topic || 'Not specified'}`,
    `- Content Pillar: ${video.pillar || 'Core'}`,
    `- Pipeline Stage: ${video.stage || 'pitch'}`,
    `- Target Length: ${video.targetLength || '10-12 min'}`,
    video.promiseStatement ? `- Promise Statement: ${video.promiseStatement}` : '',
    video.thumbnailHookText ? `- Thumbnail Text: ${video.thumbnailHookText}` : '',
    video.thumbnailConcept ? `- Thumbnail Visual: ${video.thumbnailConcept}` : '',
    video.hookScript ? `- Current Hook Draft:\n${video.hookScript.slice(0, 1000)}` : '',
    video.fullScript ? `- Current Script Excerpt:\n${video.fullScript.slice(0, 2000)}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function handleApiError(res: express.Response, err: unknown) {
  console.error('Gemini API route error:', err);
  const msg = err instanceof Error ? err.message : 'Unexpected server error';
  const status = msg.includes('GEMINI_API_KEY') ? 500 : 502;
  res.status(status).json({ error: msg });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/channel/analyze', async (req, res) => {
    try {
      const { queryOrUrl } = req.body as { queryOrUrl?: string };
      if (!queryOrUrl || typeof queryOrUrl !== 'string' || !queryOrUrl.trim()) {
        return res.status(400).json({ error: 'Please enter a YouTube channel URL, @handle, or niche description.' });
      }

      const ai = getAiClient();
      const input = queryOrUrl.trim();
      const hasUrl = /^https?:\/\//i.test(input);
      const tools: Array<Record<string, unknown>> = [{ googleSearch: {} }];
      if (hasUrl) {
        tools.push({ urlContext: {} });
      }

      const researchPrompt = `Research this YouTube channel or creator niche thoroughly: "${input}".
Identify:
1. Exact channel name, @handle, and public URL if it exists.
2. Core niche, positioning wedge, and what sets their best-performing videos apart.
3. Target audience profile (experience level, primary goals, biggest frustrations).
4. 3 to 5 repeatable content pillars they cover.
5. Spoken voice, pacing, and editorial style.
6. Verifiable proof points, flagship series, or credibility signals.
7. 3 high-potential next video pitches aligned with recent trends in their niche.`;

      const researchResponse = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: researchPrompt,
        config: {
          tools,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const groundingSources = extractGroundingSources(researchResponse);
      const researchText = researchResponse.text ?? '';

      const extractResponse = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Convert the following YouTube channel research into clean, structured workspace memory fields. Keep voiceProfile actionable and specific. Keep pillars concise (2-5 words each).\n\nRESEARCH:\n${researchText}`,
        config: {
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              channelName: { type: Type.STRING },
              handle: { type: Type.STRING },
              channelUrl: { type: Type.STRING },
              niche: { type: Type.STRING },
              targetAudience: { type: Type.STRING },
              pillars: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              voiceProfile: { type: Type.STRING },
              proofBank: { type: Type.STRING },
              weeklyCadence: { type: Type.STRING },
              summary: { type: Type.STRING },
              suggestedPitches: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    topic: { type: Type.STRING },
                    pillar: { type: Type.STRING },
                  },
                },
              },
            },
            required: ['channelName', 'handle', 'niche', 'targetAudience', 'pillars', 'voiceProfile', 'proofBank', 'summary'],
          },
        },
      });

      const parsed = JSON.parse((extractResponse.text ?? '{}').trim());
      res.json({
        ...parsed,
        groundingSources,
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/agent/run', async (req, res) => {
    try {
      const { agentId, prompt, channel, video, useSearch } = req.body as {
        agentId?: string;
        prompt?: string;
        channel?: Partial<ChannelWorkspace>;
        video?: Partial<VideoProject> | null;
        useSearch?: boolean;
      };

      if (!agentId || !prompt?.trim()) {
        return res.status(400).json({ error: 'agentId and prompt are required.' });
      }

      const agent = AGENCY_AGENTS.find((a) => a.id === agentId);
      if (!agent) {
        return res.status(404).json({ error: `Unknown agent: ${agentId}` });
      }

      const ai = getAiClient();
      const systemInstruction = `${agent.systemDirective}

ROLE: ${agent.name} (${agent.roleTitle})
DEPARTMENT: ${agent.department}
PRIMARY SKILLS: ${agent.primarySkills.join(', ')}
NON-NEGOTIABLE QUALITY GATE: ${agent.qualityGate}

OPERATING RULES:
- Ground every recommendation in the creator's Channel DNA below.
- Never use any word from the BANNED VOCABULARY list.
- Write concrete, production-ready deliverables (exact titles, timestamps, spoken lines, visual directions)—never vague meta-advice.
- Never claim anything is auto-published; the creator holds final human sign-off.

${formatChannelContext(channel)}

${formatVideoContext(video)}`;

      const config: Record<string, unknown> = {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      };
      if (useSearch) {
        config.tools = [{ googleSearch: {} }];
      }

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt.trim(),
        config,
      });

      res.json({
        output: response.text ?? '',
        groundingSources: useSearch ? extractGroundingSources(response) : [],
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/video/packaging', async (req, res) => {
    try {
      const { channel, video, angleNote } = req.body as {
        channel?: Partial<ChannelWorkspace>;
        video?: Partial<VideoProject>;
        angleNote?: string;
      };

      if (!video?.topic && !video?.title) {
        return res.status(400).json({ error: 'Video topic or working title is required.' });
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Generate 6 distinct Title + Thumbnail Promise Pairs for this YouTube video.
VIDEO TOPIC: ${video.topic || video.title}
PILLAR: ${video.pillar || 'Core'}
${angleNote ? `CREATOR ANGLE NOTE: ${angleNote}` : ''}

Rules (Title-Thumbnail Promise Spec):
1. Title must be <= 58 characters, natural spoken curiosity, zero banned words.
2. Thumbnail Text must be 1 to 3 words MAX and NEVER repeat the words in the title—it must complement the title.
3. Thumbnail Visual Concept must describe at most 3 visual elements for instant mobile readability.
4. Hook First Line must confirm the exact click promise in sentence 1.`,
        config: {
          systemInstruction: `You are the Title Strategist and Thumbnail Designer working together in the YouTube Agency.\n${formatChannelContext(channel)}`,
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                title: { type: Type.STRING },
                thumbnailText: { type: Type.STRING },
                thumbnailConcept: { type: Type.STRING },
                promiseAngle: { type: Type.STRING },
                hookFirstLine: { type: Type.STRING },
              },
              required: ['id', 'title', 'thumbnailText', 'thumbnailConcept', 'promiseAngle', 'hookFirstLine'],
            },
          },
        },
      });

      const pairs = JSON.parse((response.text ?? '[]').trim());
      res.json({ pairs });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/video/script', async (req, res) => {
    try {
      const { channel, video, extraInstructions } = req.body as {
        channel?: Partial<ChannelWorkspace>;
        video?: Partial<VideoProject>;
        extraInstructions?: string;
      };

      if (!video?.topic && !video?.title) {
        return res.status(400).json({ error: 'Video details are required.' });
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Write the complete Hook, Full Spoken Script, Retention Drop-Off Audit, and Editor Brief for this video.
${formatVideoContext(video)}
${extraInstructions ? `EXTRA DIRECTION: ${extraInstructions}` : ''}

Requirements:
- hookScript: The first 30 seconds word-for-word. Immediately confirm the title+thumbnail promise, establish stakes, and open a curiosity loop. Zero "Hey guys" or "Welcome back".
- fullScript: Complete camera-ready spoken script matching targetLength (${video.targetLength || '8-12 min'}), structured with timestamps, [VISUAL / B-ROLL] cues, proof points from PROOF-BANK.md, and open-loop transitions between beats. Avoid ALL banned words.
- retentionAudit: Specific timestamp-by-timestamp audit checking the 30s Retention Floor, identifying potential drop-off zones, and verifying the Voice Gate & Banned Vocabulary check.
- editorBrief: Concise post-production brief covering pacing rhythm, A-roll/B-roll split, graphics callouts, audio/music shifts, and pattern-interrupt cadence.`,
        config: {
          systemInstruction: `You are the Hook Writer, Script Writer, Retention Engineer, and Production Head collaborating.\n${formatChannelContext(channel)}`,
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              hookScript: { type: Type.STRING },
              fullScript: { type: Type.STRING },
              retentionAudit: { type: Type.STRING },
              editorBrief: { type: Type.STRING },
            },
            required: ['hookScript', 'fullScript', 'retentionAudit', 'editorBrief'],
          },
        },
      });

      const result = JSON.parse((response.text ?? '{}').trim());
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/video/distribute', async (req, res) => {
    try {
      const { channel, video } = req.body as {
        channel?: Partial<ChannelWorkspace>;
        video?: Partial<VideoProject>;
      };

      if (!video?.topic && !video?.title) {
        return res.status(400).json({ error: 'Video details are required.' });
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Generate the Distribution & Repurposing Cascade package for this video.
${formatVideoContext(video)}

Return:
- description: YouTube-ready SEO description (first 2 lines hook the search snippet, chapters 00:00 placeholder, resources section, pinned comment draft).
- shortsScript: A punchy 45-second YouTube Short script cut from the sharpest insight of the main video.
- linkedinPost: A native text post summarizing the core thesis with zero fluff.
- newsletterIntro: A 150-word companion email driving subscribers to watch the full video.`,
        config: {
          systemInstruction: `You are the Distribution Head and Community Manager.\n${formatChannelContext(channel)}`,
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              description: { type: Type.STRING },
              shortsScript: { type: Type.STRING },
              linkedinPost: { type: Type.STRING },
              newsletterIntro: { type: Type.STRING },
            },
            required: ['description', 'shortsScript', 'linkedinPost', 'newsletterIntro'],
          },
        },
      });

      const result = JSON.parse((response.text ?? '{}').trim());
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/video/postmortem', async (req, res) => {
    try {
      const { channel, video } = req.body as {
        channel?: Partial<ChannelWorkspace>;
        video?: Partial<VideoProject>;
      };

      if (!video) {
        return res.status(400).json({ error: 'Video object is required.' });
      }

      const ai = getAiClient();
      const m = video.metrics || {};
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Run a YouTube Leak Audit & Postmortem on this published video.
${formatVideoContext(video)}

PERFORMANCE METRICS:
- Views: ${m.views ?? 0} (Channel avg: ${channel?.avgViews ?? 0})
- Click-Through Rate (CTR): ${m.ctr ?? 0}%
- Average View Duration (AVD %): ${m.avdPercent ?? 0}%
- Subscribers Gained: ${m.subsGained ?? 0}

Diagnose:
1. Whether the primary bottleneck was Packaging/CTR (<5%), Hook/Early Drop-off, or Mid-video Retention.
2. Specific changes to test on the next video in this pillar.
3. One crisp 1-2 sentence calibrationRule to append to CALIBRATION.md.`,
        config: {
          systemInstruction: `You are the Postmortem Analyst.\n${formatChannelContext(channel)}`,
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              analysis: { type: Type.STRING },
              calibrationRule: { type: Type.STRING },
            },
            required: ['analysis', 'calibrationRule'],
          },
        },
      });

      const result = JSON.parse((response.text ?? '{}').trim());
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`YouTube Agency server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
