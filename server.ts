import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  analyzeLocally,
  normalizeAnalysisResult,
  validateAnalysisPayload,
} from './src/lib/scamHeuristics';
import type { AnalysisRequestPayload } from './src/types/kavach';

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL = 'gemini-3.8-flash';
const FALLBACK_MODEL = 'gemini-4-hydrogen';
const GEMINI_TIMEOUT_MS = 8500;

const SYSTEM_INSTRUCTION = `You are Kavach, an emergency real-time Digital Arrest and phone scam intervention shield protecting elderly parents, first-time smartphone users, and students in India.

CRITICAL RULES:
1. Respond 100% in clear, simple, calm, high-impact ENGLISH. Never use Hindi, Kannada, or technical jargon.
2. Focus on "Stage 02: The Hook" — catching psychological manipulation BEFORE any money or data is lost:
   - Isolation ("do not tell anyone", "do not disconnect", "stay on video call")
   - Fake Authority (impersonating CBI, Mumbai Cyber Crime, Police, TRAI, RBI, Customs, Supreme Court, Narcotics)
   - Digital Arrest threats (fake arrest warrants, seized illegal parcel linked to Aadhaar/SIM, money laundering claims)
   - Artificial Urgency (immediate payment deadlines, frozen account threats)
   - Money Demand ("RBI verification account", "security deposit", personal UPI, OTP, remote apps)
3. ZERO FALSE POSITIVES: Legitimate read-only bank transaction alerts (e.g., HDFC/SBI/ICICI debit/credit SMS with masked account like **4321, UPI reference, and Avl Bal with no links or demands) MUST be marked verdict="safe" with riskScore <= 10.
4. For warrant/police notice images, inspect every visual and textual fraud indicator carefully: fake seals/emblems, WhatsApp video-call arrest orders, threats to stay silent, and demands to transfer money to an RBI verification account or personal UPI ID.
5. For any verdict="scam", set spokenGuidance to exactly: "Stop. This is a fake Digital Arrest call. Real police never arrest you on a video call or ask for money. Hang up immediately and tap Alert Family."
6. Every item in redFlags MUST include its own unique, specific, plain-English explanation tailored to that exact indicator. Never repeat or reuse the same generic sentence across multiple red flags.`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    verdict: {
      type: Type.STRING,
      description: 'Must be exactly one of: scam, suspicious, safe',
    },
    riskScore: {
      type: Type.INTEGER,
      description: '0 to 100 fraud risk score',
    },
    headline: {
      type: Type.STRING,
      description: 'Short uppercase banner title, e.g. SCAM DETECTED: FAKE OFFICER (DIGITAL ARREST) or VERIFIED SAFE: GENUINE BANK ALERT',
    },
    directive: {
      type: Type.STRING,
      description: '3-4 word calm emergency directive, e.g. HANG UP NOW. or YOU ARE SAFE.',
    },
    subDirective: {
      type: Type.STRING,
      description: 'One short high-impact line, e.g. POLICE NEVER ARREST ON VIDEO CALLS.',
    },
    scamCategory: {
      type: Type.STRING,
      description: 'Short plain-English category name',
    },
    plainSummary: {
      type: Type.STRING,
      description: '2 short sentences in plain English explaining what is happening',
    },
    spokenGuidance: {
      type: Type.STRING,
      description: 'Calm, reassuring spoken English audio script for a frightened user (35-55 words)',
    },
    detectedTactics: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Subset of: isolation, fake_authority, digital_arrest, artificial_urgency, money_demand',
    },
    redFlags: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: 'Short plain-English title of this specific red flag',
          },
          explanation: {
            type: Type.STRING,
            description: 'Unique 1-2 sentence plain-English explanation specific to this exact red flag (never repeat another red flag explanation)',
          },
          evidenceQuote: {
            type: Type.STRING,
            description: 'Exact short quote or visual detail observed',
          },
        },
        required: ['title', 'explanation'],
      },
      description: '3 to 4 distinct plain-English red flags for scam/suspicious verdicts; empty array for safe',
    },
    safeReasons: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '2 to 3 plain-English reasons why this is safe; empty array for scam',
    },
  },
  required: [
    'verdict',
    'riskScore',
    'headline',
    'directive',
    'subDirective',
    'scamCategory',
    'plainSummary',
    'spokenGuidance',
    'detectedTactics',
    'redFlags',
    'safeReasons',
  ],
};

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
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

function buildGeminiParts(payload: AnalysisRequestPayload) {
  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

  if (payload.imageBase64 && payload.imageMimeType) {
    parts.push({
      inlineData: {
        mimeType: payload.imageMimeType,
        data: payload.imageBase64,
      },
    });
  }

  if (payload.audioBase64 && payload.audioMimeType) {
    parts.push({
      inlineData: {
        mimeType: payload.audioMimeType,
        data: payload.audioBase64,
      },
    });
  }

  const modeDescription =
    payload.mode === 'call'
      ? 'LIVE PHONE CALL TRANSCRIPT OR AUDIO'
      : payload.mode === 'warrant'
      ? 'UPLOADED WARRANT / POLICE NOTICE / SCREENSHOT IMAGE'
      : 'PASTED SMS / WHATSAPP / CHAT MESSAGE';

  const promptLines = [
    `Analyze this ${modeDescription} for Digital Arrest or phone scam tactics.`,
  ];

  if (payload.text) {
    promptLines.push(`User-provided text/transcript:\n"""\n${payload.text}\n"""`);
  }

  if (payload.mode === 'warrant' && payload.imageBase64) {
    promptLines.push(
      'Inspect the attached image carefully. Extract any forged seals, fake CBI/Supreme Court headers, Digital Arrest claims, isolation threats, or UPI/bank transfer demands.'
    );
  }

  parts.push({ text: promptLines.join('\n\n') });
  return parts;
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Gemini timeout after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function runGeminiWithModel(
  ai: GoogleGenAI,
  model: string,
  payload: AnalysisRequestPayload
): Promise<Record<string, unknown>> {
  const parts = buildGeminiParts(payload);
  const config: Record<string, unknown> = {
    systemInstruction: SYSTEM_INSTRUCTION,
    responseMimeType: 'application/json',
    responseSchema: RESPONSE_SCHEMA,
  };

  if (model === FALLBACK_MODEL) {
    config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
  }

  const response = await withTimeout(
    ai.models.generateContent({
      model,
      contents: { parts },
      config,
    }),
    GEMINI_TIMEOUT_MS
  );

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error(`Empty response from ${model}`);
  }

  const parsed = JSON.parse(rawText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error(`Invalid JSON payload from ${model}`);
  }
  return parsed as Record<string, unknown>;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'kavach-shield' });
  });

  app.post('/api/analyze', async (req, res) => {
    const startedAt = Date.now();
    const validation = validateAnalysisPayload(req.body);
    if (!validation.ok || !validation.data) {
      res.status(400).json({ error: validation.error || 'Invalid input.' });
      return;
    }

    const payload = validation.data;
    const ai = createGeminiClient();

    if (!ai) {
      const localResult = analyzeLocally(payload, Date.now() - startedAt);
      res.json(localResult);
      return;
    }

    const modelsToTry = [PRIMARY_MODEL, FALLBACK_MODEL];
    for (const model of modelsToTry) {
      try {
        const parsed = await runGeminiWithModel(ai, model, payload);
        const normalized = normalizeAnalysisResult(
          parsed,
          payload,
          model,
          Date.now() - startedAt
        );
        res.json(normalized);
        return;
      } catch (err) {
        console.warn(`[Kavach] Model ${model} fallback triggered:`, err instanceof Error ? err.message : 'unknown error');
      }
    }

    // Graceful local heuristic fallback so live emergency demos never crash or hang
    const localResult = analyzeLocally(payload, Date.now() - startedAt);
    res.json(localResult);
  });

  const httpServer = http.createServer(app);
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build artifacts not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Kavach server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start Kavach server:', error);
  process.exit(1);
});
