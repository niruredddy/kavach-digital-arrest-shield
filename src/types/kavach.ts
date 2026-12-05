export type AnalysisMode = 'call' | 'warrant' | 'message';

export type VerdictLevel = 'scam' | 'suspicious' | 'safe';

export type HookTacticId =
  | 'isolation'
  | 'fake_authority'
  | 'digital_arrest'
  | 'artificial_urgency'
  | 'money_demand';

export interface HookTactic {
  id: HookTacticId;
  label: string;
  detected: boolean;
  evidence: string;
}

export interface RedFlagItem {
  title: string;
  explanation: string;
  evidenceQuote?: string;
}

export interface AnalysisResult {
  verdict: VerdictLevel;
  riskScore: number;
  headline: string;
  directive: string;
  subDirective: string;
  scamCategory: string;
  plainSummary: string;
  spokenGuidance: string;
  redFlags: RedFlagItem[];
  safeReasons: string[];
  hookTactics: HookTactic[];
  source: 'gemini' | 'offline-shield';
  modelUsed: string;
  latencyMs: number;
}

export interface AnalysisRequestPayload {
  mode: AnalysisMode;
  text?: string;
  imageBase64?: string;
  imageMimeType?: string;
  audioBase64?: string;
  audioMimeType?: string;
  contextHint?: string;
}

export interface TrustedContact {
  name: string;
  relation: string;
  phone: string;
}

export type TestScenarioId = 'cbi_call' | 'fake_warrant' | 'genuine_bank';
