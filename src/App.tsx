import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Forward,
  Mic,
  Moon,
  PhoneCall,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AnalysisMode,
  AnalysisRequestPayload,
  AnalysisResult,
  TestScenarioId,
  TrustedContact,
} from './types/kavach';
import { analyzeLocally, detectHookTactics } from './lib/scamHeuristics';
import { DEFAULT_TRUSTED_CONTACT } from './lib/guardianUtils';
import {
  generateFakeWarrantPng,
  TEST_1_SCAM_CALL_TRANSCRIPT,
  TEST_3_GENUINE_BANK_SMS,
} from './lib/warrantCanvas';
import { speakEnglish, stopSpeaking } from './lib/speechEngine';
import { CitizenShieldArtwork } from './components/CitizenShieldArtwork';
import { TestScenariosBar } from './components/TestScenariosBar';
import { LiveInputWorkspace } from './components/LiveInputWorkspace';
import { VerdictAndGuardianPanel } from './components/VerdictAndGuardianPanel';
import { HelplineSheet } from './components/HelplineSheet';

const TRUSTED_CONTACT_STORAGE_KEY = 'kavach_trusted_contact_v1';
const THEME_STORAGE_KEY = 'kavach_theme_v1';

type ShieldTheme = 'dark' | 'light';

function loadSavedTheme(): ShieldTheme {
  if (typeof window === 'undefined') return 'dark';
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark') return raw;
  } catch {
    // ignore storage errors
  }
  return 'dark';
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: { transcript: string };
    };
  };
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition || w.webkitSpeechRecognition || null) as SpeechRecognitionConstructor | null;
}

function loadSavedContact(): TrustedContact {
  if (typeof window === 'undefined') return DEFAULT_TRUSTED_CONTACT;
  try {
    const raw = window.localStorage.getItem(TRUSTED_CONTACT_STORAGE_KEY);
    if (!raw) return DEFAULT_TRUSTED_CONTACT;
    const parsed = JSON.parse(raw) as Partial<TrustedContact>;
    if (parsed && typeof parsed.name === 'string' && typeof parsed.phone === 'string') {
      return {
        name: parsed.name || DEFAULT_TRUSTED_CONTACT.name,
        relation: parsed.relation || DEFAULT_TRUSTED_CONTACT.relation,
        phone: parsed.phone || DEFAULT_TRUSTED_CONTACT.phone,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_TRUSTED_CONTACT;
}

function readFileAsBase64(file: File): Promise<{ dataUrl: string; base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      resolve({
        dataUrl,
        base64,
        mimeType: file.type || 'application/octet-stream',
      });
    };
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const [theme, setTheme] = useState<ShieldTheme>(loadSavedTheme);
  const [activeMode, setActiveMode] = useState<AnalysisMode>('call');
  const [activeScenario, setActiveScenario] = useState<TestScenarioId | null>(null);

  // Module 1: Listen to Call state
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isPlayingScammerClip, setIsPlayingScammerClip] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [uploadedAudio, setUploadedAudio] = useState<{
    name: string;
    base64: string;
    mimeType: string;
  } | null>(null);

  // Module 2: Scan Warrant state
  const [warrantImage, setWarrantImage] = useState<{
    name: string;
    dataUrl: string;
    base64: string;
    mimeType: string;
    contextHint?: string;
  } | null>(null);

  // Module 3: Paste Message state
  const [messageText, setMessageText] = useState('');

  // Analysis & Speech state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSpeakingAdvice, setIsSpeakingAdvice] = useState(false);

  // Family Guardian & Countdown state
  const [trustedContact, setTrustedContact] = useState<TrustedContact>(loadSavedContact);
  const [countdownSeconds, setCountdownSeconds] = useState(60);
  const [countdownActive, setCountdownActive] = useState(false);
  const [sheetMode, setSheetMode] = useState<'1930' | 'family' | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const scenarioTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const workspaceRef = useRef<HTMLDivElement | null>(null);

  const speechSupported = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);
  const liveTactics = useMemo(() => detectHookTactics(transcript), [transcript]);

  // Sync Tailwind dark variant class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Countdown timer effect for Panic-Breaker
  useEffect(() => {
    if (!countdownActive) return;
    if (countdownSeconds <= 0) {
      setCountdownActive(false);
      return;
    }
    const id = setInterval(() => {
      setCountdownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [countdownActive, countdownSeconds]);

  // Cleanup speech and timers on unmount
  useEffect(() => {
    return () => {
      stopSpeaking();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (scenarioTimerRef.current) {
        clearTimeout(scenarioTimerRef.current);
      }
    };
  }, []);

  const handleUpdateTrustedContact = useCallback((contact: TrustedContact) => {
    setTrustedContact(contact);
    try {
      window.localStorage.setItem(TRUSTED_CONTACT_STORAGE_KEY, JSON.stringify(contact));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  const handleToggleListening = useCallback(() => {
    setMicError(null);
    setValidationError(null);

    if (isListening) {
      stopListening();
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setMicError(
        'Live voice capture is not supported in this browser. You can upload an audio recording or type what the caller said.'
      );
      return;
    }

    try {
      stopSpeaking();
      const recognition = new Ctor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-IN';

      let committedText = transcript.trim();
      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            committedText = [committedText, piece.trim()].filter(Boolean).join(' ');
          } else {
            interim += piece;
          }
        }
        const combined = [committedText, interim.trim()].filter(Boolean).join(' ');
        setTranscript(combined);
      };

      recognition.onerror = (event) => {
        setMicError(
          event.error === 'not-allowed'
            ? 'Microphone permission was blocked. Allow microphone access or type what the caller is saying below.'
            : 'Microphone listening paused. You can tap Start again or paste the transcript below.'
        );
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setMicError('Could not start microphone listening. Please type or upload audio instead.');
      setIsListening(false);
    }
  }, [isListening, stopListening, transcript]);

  const speakVerdictGuidance = useCallback((guidanceText: string) => {
    if (!guidanceText.trim()) return;
    speakEnglish(guidanceText, {
      rate: 0.94,
      pitch: 1.0,
      onStart: () => setIsSpeakingAdvice(true),
      onEnd: () => setIsSpeakingAdvice(false),
    });
  }, []);

  const handleToggleSpeakAdvice = useCallback(() => {
    if (!result) return;
    if (isSpeakingAdvice) {
      stopSpeaking();
      setIsSpeakingAdvice(false);
    } else {
      speakVerdictGuidance(result.spokenGuidance);
    }
  }, [isSpeakingAdvice, result, speakVerdictGuidance]);

  const submitAnalysis = useCallback(
    async (payload: AnalysisRequestPayload, autoSpeak = true) => {
      setValidationError(null);
      setIsAnalyzing(true);
      stopListening();

      try {
        const response = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errJson = (await response.json().catch(() => ({}))) as { error?: string };
          throw new Error(errJson.error || `Server responded with ${response.status}`);
        }

        const data = (await response.json()) as AnalysisResult;
        setResult(data);

        if (data.verdict === 'scam' || data.verdict === 'suspicious') {
          setCountdownSeconds(60);
          setCountdownActive(true);
        } else {
          setCountdownActive(false);
        }

        if (autoSpeak && (data.verdict === 'scam' || data.verdict === 'suspicious')) {
          speakVerdictGuidance(data.spokenGuidance);
        }
      } catch {
        // Graceful client-side local heuristic fallback so emergency shield never fails or hangs
        const localFallback = analyzeLocally(payload, 95);
        setResult(localFallback);
        if (localFallback.verdict === 'scam' || localFallback.verdict === 'suspicious') {
          setCountdownSeconds(60);
          setCountdownActive(true);
          if (autoSpeak) {
            speakVerdictGuidance(localFallback.spokenGuidance);
          }
        }
      } finally {
        setIsAnalyzing(false);
      }
    },
    [speakVerdictGuidance, stopListening]
  );

  const handleAnalyzeCurrent = useCallback(() => {
    setValidationError(null);
    setActiveScenario(null);

    if (activeMode === 'call') {
      if (!transcript.trim() && !uploadedAudio) {
        setValidationError(
          'Start listening on speakerphone, upload a call clip, or type what the caller said.'
        );
        return;
      }
      void submitAnalysis({
        mode: 'call',
        text: transcript.trim() || undefined,
        audioBase64: uploadedAudio?.base64,
        audioMimeType: uploadedAudio?.mimeType,
      });
      return;
    }

    if (activeMode === 'warrant') {
      if (!warrantImage) {
        setValidationError('Please take a photo or upload a warrant or screenshot first.');
        return;
      }
      void submitAnalysis({
        mode: 'warrant',
        imageBase64: warrantImage.base64,
        imageMimeType: warrantImage.mimeType,
        contextHint: warrantImage.contextHint,
      });
      return;
    }

    if (!messageText.trim()) {
      setValidationError('Please paste the SMS or WhatsApp message you want Kavach to verify.');
      return;
    }
    void submitAnalysis({
      mode: 'message',
      text: messageText.trim(),
    });
  }, [activeMode, messageText, submitAnalysis, transcript, uploadedAudio, warrantImage]);

  const handleRunTestScenario = useCallback(
    (scenario: TestScenarioId) => {
      if (scenarioTimerRef.current) {
        clearTimeout(scenarioTimerRef.current);
        scenarioTimerRef.current = null;
      }
      stopSpeaking();
      stopListening();
      setIsSpeakingAdvice(false);
      setIsPlayingScammerClip(false);
      setValidationError(null);
      setMicError(null);
      setActiveScenario(scenario);

      if (scenario === 'cbi_call') {
        setActiveMode('call');
        setResult(null);
        setTranscript(TEST_1_SCAM_CALL_TRANSCRIPT);
        setIsPlayingScammerClip(true);

        // Speak the urgent scammer voice clip via Web Speech Synthesis, then trigger full Crimson Shield
        let triggered = false;
        const triggerCallAnalysis = () => {
          if (triggered) return;
          triggered = true;
          setIsPlayingScammerClip(false);
          if (scenarioTimerRef.current) {
            clearTimeout(scenarioTimerRef.current);
            scenarioTimerRef.current = null;
          }
          void submitAnalysis(
            {
              mode: 'call',
              text: TEST_1_SCAM_CALL_TRANSCRIPT,
            },
            true
          );
        };

        const startedSpeech = speakEnglish(TEST_1_SCAM_CALL_TRANSCRIPT, {
          rate: 1.08,
          pitch: 0.92,
          onEnd: () => {
            // Short pause before Kavach interrupts with Crimson Shield + calm voice
            scenarioTimerRef.current = setTimeout(triggerCallAnalysis, 350);
          },
        });

        // Safety timer so headless browsers or live demos transition briskly
        scenarioTimerRef.current = setTimeout(
          triggerCallAnalysis,
          startedSpeech ? 2400 : 1000
        );
        return;
      }

      if (scenario === 'fake_warrant') {
        setActiveMode('warrant');
        setResult(null);
        const generated = generateFakeWarrantPng();
        setWarrantImage({
          name: 'CBI_Supreme_Court_Digital_Arrest_Order.png',
          dataUrl: generated.dataUrl,
          base64: generated.base64,
          mimeType: generated.mimeType,
          contextHint: generated.contextHint,
        });
        void submitAnalysis(
          {
            mode: 'warrant',
            imageBase64: generated.base64,
            imageMimeType: generated.mimeType,
            contextHint: generated.contextHint,
          },
          true
        );
        return;
      }

      if (scenario === 'genuine_bank') {
        setActiveMode('message');
        setResult(null);
        setMessageText(TEST_3_GENUINE_BANK_SMS);
        void submitAnalysis(
          {
            mode: 'message',
            text: TEST_3_GENUINE_BANK_SMS,
          },
          false
        );
      }
    },
    [stopListening, submitAnalysis]
  );

  const handleAudioFileSelected = useCallback(async (file: File) => {
    setValidationError(null);
    try {
      const encoded = await readFileAsBase64(file);
      setUploadedAudio({
        name: file.name,
        base64: encoded.base64,
        mimeType: encoded.mimeType,
      });
    } catch {
      setValidationError('Could not read that audio file. Please try MP3, WAV, or WebM.');
    }
  }, []);

  const handleImageFileSelected = useCallback(async (file: File) => {
    setValidationError(null);
    try {
      const encoded = await readFileAsBase64(file);
      setWarrantImage({
        name: file.name,
        dataUrl: encoded.dataUrl,
        base64: encoded.base64,
        mimeType: encoded.mimeType,
      });
    } catch {
      setValidationError('Could not read that image file. Please try PNG, JPG, or WebP.');
    }
  }, []);

  const handleResetAll = useCallback(() => {
    stopSpeaking();
    stopListening();
    setIsSpeakingAdvice(false);
    setIsPlayingScammerClip(false);
    setResult(null);
    setActiveScenario(null);
    setValidationError(null);
    setCountdownActive(false);
    setCountdownSeconds(60);
  }, [stopListening]);

  const jumpToModule = useCallback((mode: AnalysisMode) => {
    setActiveMode(mode);
    setValidationError(null);
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, []);

  const isDanger = result?.verdict === 'scam' || result?.verdict === 'suspicious';
  const isSafe = result?.verdict === 'safe';
  const shieldTone = isAnalyzing
    ? 'scanning'
    : isDanger
    ? 'scam'
    : isSafe
    ? 'safe'
    : 'idle';

  return (
    <div
      data-shield-state={shieldTone}
      data-theme={theme}
      className={`min-h-screen transition-colors duration-300 ${
        isDanger
          ? 'bg-[#FDF2F2] text-slate-900 dark:bg-[#120A0E] dark:text-[#F4F7FA]'
          : 'bg-[#F7F5F0] text-slate-900 dark:bg-[#0B1018] dark:text-[#F4F7FA]'
      }`}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-[#F7F5F0]/95 backdrop-blur-md transition-colors duration-200 dark:border-white/8 dark:bg-[#0B1018]/92">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={handleResetAll}
            className="font-display text-xl font-extrabold tracking-tight text-emerald-950 transition-opacity hover:opacity-85 whitespace-nowrap shrink-0 dark:text-[#F6E9D7]"
          >
            Kavach
          </button>

          {/* Zone 2: Clean single-line text nav links */}
          <nav
            aria-label="Primary sections"
            className="hidden items-center gap-6 text-sm font-medium text-slate-700 md:flex dark:text-slate-300"
          >
            <button
              type="button"
              onClick={() => jumpToModule('call')}
              className="transition-colors hover:text-emerald-800 whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              Listen Call
            </button>
            <button
              type="button"
              onClick={() => jumpToModule('warrant')}
              className="transition-colors hover:text-emerald-800 whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              Scan Warrant
            </button>
            <button
              type="button"
              onClick={() => jumpToModule('message')}
              className="transition-colors hover:text-emerald-800 whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              Verify SMS
            </button>
            <button
              type="button"
              onClick={() => setSheetMode('family')}
              className="transition-colors hover:text-emerald-800 whitespace-nowrap shrink-0 dark:hover:text-white"
            >
              Family Shield
            </button>
          </nav>

          {/* Zone 3: Daylight / Dark Shield toggle + 1930 SOS */}
          <div className="flex items-center gap-2 shrink-0 sm:gap-2.5">
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-pressed={theme === 'light'}
              aria-label={
                theme === 'dark'
                  ? 'Switch to Daylight high-contrast theme'
                  : 'Switch to Dark Shield theme'
              }
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 transition-colors hover:bg-stone-100 whitespace-nowrap shrink-0 dark:border-white/15 dark:bg-[#162030] dark:text-slate-100 dark:hover:bg-[#1E2B40]"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4 text-amber-300 shrink-0" aria-hidden="true" />
                  <span>Daylight</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-emerald-800 shrink-0" aria-hidden="true" />
                  <span>Dark Shield</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSheetMode('1930')}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 sm:px-4 sm:text-sm ${
                isDanger
                  ? 'bg-red-600 text-white hover:bg-red-700 dark:hover:bg-red-500'
                  : 'bg-[#E56C4D] text-white hover:bg-[#D55C3D] dark:bg-[#EF876C] dark:text-[#1A0A06] dark:hover:bg-[#F59B84]'
              }`}
            >
              <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>1930 SOS</span>
            </button>
          </div>
        </div>
      </header>

      {/* One-Click Live Test Scenarios Bar */}
      <TestScenariosBar
        activeScenario={activeScenario}
        isBusy={isAnalyzing || isPlayingScammerClip}
        onRunScenario={handleRunTestScenario}
      />

      {/* Main Responsive Citizen Shield Workspace */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          {/* LEFT COLUMN: CITIZEN SHIELD CORE */}
          <aside className="lg:col-span-5">
            <div
              className={`rounded-3xl border p-5 shadow-sm transition-colors duration-300 sm:p-6 dark:shadow-none ${
                isDanger
                  ? 'border-red-300 bg-white dark:border-red-500/50 dark:bg-[#170E12]'
                  : 'border-stone-200 bg-white dark:border-white/10 dark:bg-[#111824]'
              }`}
            >
              {/* Shield Status Line */}
              <div className="flex items-center justify-between text-xs font-semibold">
                <span
                  className={
                    isDanger
                      ? 'text-red-700 dark:text-red-300'
                      : 'text-emerald-800 dark:text-emerald-300'
                  }
                >
                  {isDanger
                    ? 'Active Crimson Intervention'
                    : isSafe
                    ? 'Verified Safe'
                    : isAnalyzing
                    ? 'Analyzing Threat'
                    : 'Citizen Shield Ready'}
                </span>
                <span className="text-slate-600 dark:text-slate-400">English Voice Shield</span>
              </div>

              {/* Family Protection Shield Illustration */}
              <div className="mt-3">
                <CitizenShieldArtwork tone={shieldTone} />
              </div>

              {/* HERO CARD: Calm Emerald Idle/Safe OR Giant Crimson Hang-Up Directive */}
              {isDanger && result ? (
                <div
                  data-testid="crimson-alert-banner"
                  className="mt-4 rounded-2xl bg-gradient-to-b from-[#DC2626] to-[#B91C1C] p-5 text-center shadow-lg shadow-red-900/25 dark:shadow-red-950/60"
                >
                  <div className="inline-flex items-center gap-2 text-xs font-extrabold tracking-wider text-red-100 uppercase">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    <span>{result.headline}</span>
                  </div>
                  <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                    {result.directive}
                  </h1>
                  <p className="mt-1.5 text-base font-bold text-red-50">
                    {result.subDirective}
                  </p>
                  <button
                    type="button"
                    onClick={handleToggleSpeakAdvice}
                    className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-black/30 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-black/45"
                  >
                    {isSpeakingAdvice ? (
                      <>
                        <VolumeX className="h-4 w-4" aria-hidden="true" />
                        <span>Stop Spoken Guidance</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                        <span>Hear Calm Voice Advice Again</span>
                      </>
                    )}
                  </button>
                </div>
              ) : isSafe && result ? (
                <div
                  data-testid="safe-emerald-banner"
                  className="mt-4 rounded-2xl bg-gradient-to-br from-[#0F766E] via-[#0D9488] to-[#059669] p-5 text-white shadow-md shadow-emerald-900/15 dark:from-[#89DFC6] dark:via-[#68C7AC] dark:to-[#47A98E] dark:text-[#081A16] dark:shadow-emerald-950/40"
                >
                  <div className="flex items-center gap-2 text-xs font-extrabold tracking-wider uppercase">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Verified Safe</span>
                  </div>
                  <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight">
                    {result.directive}
                  </h1>
                  <p className="mt-1 text-sm font-semibold text-emerald-50 dark:text-[#0B2A23]">
                    {result.subDirective}
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    jumpToModule('call');
                    if (!isListening) handleToggleListening();
                  }}
                  className="mt-4 block w-full rounded-2xl bg-gradient-to-br from-[#0F766E] via-[#0D8A7B] to-[#0E9F6E] p-5 text-left text-white shadow-md shadow-emerald-900/15 transition-transform hover:brightness-105 active:scale-[0.99] dark:from-[#8CE0C8] dark:via-[#6ECAB0] dark:to-[#4FA892] dark:text-[#081815] dark:shadow-emerald-950/40"
                >
                  <h1 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-[26px]">
                    Verify Call &amp; Chat
                  </h1>
                  <p className="mt-1.5 text-sm font-semibold text-emerald-50 dark:text-[#0B2822]">
                    Tap here to listen on speakerphone, or choose a check below.
                  </p>
                </button>
              )}

              {/* 3 Oversized Quick-Action Tiles */}
              <div className="mt-4 grid grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => jumpToModule('call')}
                  className={`flex min-h-[86px] flex-col items-center justify-center gap-2 rounded-2xl border p-2.5 text-center transition-all ${
                    activeMode === 'call'
                      ? 'border-emerald-600 bg-emerald-50/90 dark:border-emerald-300/70 dark:bg-[#1B2838]'
                      : 'border-stone-200 bg-[#F7F4ED] hover:border-stone-300 dark:border-white/8 dark:bg-[#161F2E] dark:hover:border-white/20'
                  }`}
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-950 dark:bg-[#F5E9D6] dark:text-[#111827]">
                    <Mic className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold text-slate-900 whitespace-nowrap dark:text-slate-100">
                    Listen Call
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => jumpToModule('warrant')}
                  className={`flex min-h-[86px] flex-col items-center justify-center gap-2 rounded-2xl border p-2.5 text-center transition-all ${
                    activeMode === 'warrant'
                      ? 'border-emerald-600 bg-emerald-50/90 dark:border-emerald-300/70 dark:bg-[#1B2838]'
                      : 'border-stone-200 bg-[#F7F4ED] hover:border-stone-300 dark:border-white/8 dark:bg-[#161F2E] dark:hover:border-white/20'
                  }`}
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-950 dark:bg-[#F5E9D6] dark:text-[#111827]">
                    <ScanSearch className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold text-slate-900 whitespace-nowrap dark:text-slate-100">
                    Scan Warrant
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => jumpToModule('message')}
                  className={`flex min-h-[86px] flex-col items-center justify-center gap-2 rounded-2xl border p-2.5 text-center transition-all ${
                    activeMode === 'message'
                      ? 'border-emerald-600 bg-emerald-50/90 dark:border-emerald-300/70 dark:bg-[#1B2838]'
                      : 'border-stone-200 bg-[#F7F4ED] hover:border-stone-300 dark:border-white/8 dark:bg-[#161F2E] dark:hover:border-white/20'
                  }`}
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-950 dark:bg-[#F5E9D6] dark:text-[#111827]">
                    <Forward className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold text-slate-900 whitespace-nowrap dark:text-slate-100">
                    Paste SMS
                  </span>
                </button>
              </div>

              <p className="mt-4 text-center text-xs text-slate-600 dark:text-slate-400">
                Protecting you and your family in real time before any money is lost
              </p>

              {/* Oversized Bottom Emergency CTAs */}
              <div className="mt-4 space-y-2.5">
                <button
                  type="button"
                  onClick={() => setSheetMode('1930')}
                  className={`flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-extrabold transition-all active:scale-[0.99] ${
                    isDanger
                      ? 'border border-red-600 bg-red-600 text-white hover:bg-red-700 dark:border-red-400/70 dark:bg-red-600/20 dark:text-red-100 dark:hover:bg-red-600/35'
                      : 'bg-[#E56C4D] text-white hover:bg-[#D55C3D] dark:bg-[#EF8A6E] dark:text-[#1A0A06] dark:hover:bg-[#F59B82]'
                  }`}
                >
                  <PhoneCall className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>Call Cyber Helpline 1930</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSheetMode('family')}
                  className="flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-2xl border border-amber-700/45 bg-[#FFF8EE] px-4 py-3 text-sm font-bold text-amber-950 transition-colors hover:border-amber-700 hover:bg-amber-100/70 dark:border-[#C69C6D]/55 dark:bg-[#121824] dark:text-[#F5DEC0] dark:hover:border-[#E2B98A] dark:hover:bg-[#192131]"
                >
                  <Users className="h-5 w-5 shrink-0 text-amber-700 dark:text-[#F5A584]" aria-hidden="true" />
                  <span>Alert My Trusted Family Contact</span>
                </button>
              </div>
            </div>
          </aside>

          {/* RIGHT COLUMN: LIVE INTERVENTION WORKSPACE + VERDICT & FAMILY GUARDIAN */}
          <div ref={workspaceRef} className="space-y-6 lg:col-span-7">
            {/* Show Verdict First when Danger/Result is active so panicked user sees it immediately */}
            {(result || isAnalyzing) && (
              <VerdictAndGuardianPanel
                result={result}
                isAnalyzing={isAnalyzing}
                isSpeakingAdvice={isSpeakingAdvice}
                onToggleSpeakAdvice={handleToggleSpeakAdvice}
                trustedContact={trustedContact}
                onUpdateTrustedContact={handleUpdateTrustedContact}
                countdownSeconds={countdownSeconds}
                countdownActive={countdownActive}
                onStartCountdown={() => {
                  setCountdownSeconds(60);
                  setCountdownActive(true);
                }}
                onResetCountdown={() => {
                  setCountdownSeconds(60);
                  setCountdownActive(false);
                }}
                onOpen1930={() => setSheetMode('1930')}
                onResetAll={handleResetAll}
                scannedWarrantPreview={activeMode === 'warrant' ? warrantImage?.dataUrl : null}
              />
            )}

            <LiveInputWorkspace
              activeMode={activeMode}
              onSelectMode={(mode) => {
                setActiveMode(mode);
                setValidationError(null);
              }}
              transcript={transcript}
              onTranscriptChange={setTranscript}
              isListening={isListening}
              isPlayingScammerClip={isPlayingScammerClip}
              speechSupported={speechSupported}
              micError={micError}
              onToggleListening={handleToggleListening}
              onAudioFileSelected={handleAudioFileSelected}
              uploadedAudioName={uploadedAudio?.name || null}
              onClearAudio={() => setUploadedAudio(null)}
              warrantPreviewUrl={warrantImage?.dataUrl || null}
              warrantFileName={warrantImage?.name || null}
              onImageFileSelected={handleImageFileSelected}
              onClearImage={() => setWarrantImage(null)}
              messageText={messageText}
              onMessageTextChange={setMessageText}
              liveTactics={liveTactics}
              isAnalyzing={isAnalyzing}
              validationError={validationError}
              onAnalyzeCurrent={handleAnalyzeCurrent}
            />

            {/* Show Idle Guidance + Family Contact Card below workspace when no verdict yet */}
            {!result && !isAnalyzing && (
              <VerdictAndGuardianPanel
                result={null}
                isAnalyzing={false}
                isSpeakingAdvice={false}
                onToggleSpeakAdvice={handleToggleSpeakAdvice}
                trustedContact={trustedContact}
                onUpdateTrustedContact={handleUpdateTrustedContact}
                countdownSeconds={countdownSeconds}
                countdownActive={countdownActive}
                onStartCountdown={() => {
                  setCountdownSeconds(60);
                  setCountdownActive(true);
                }}
                onResetCountdown={() => {
                  setCountdownSeconds(60);
                  setCountdownActive(false);
                }}
                onOpen1930={() => setSheetMode('1930')}
                onResetAll={handleResetAll}
              />
            )}
          </div>
        </div>
      </main>

      {/* Quiet Emergency Footer */}
      <footer className="mt-10 border-t border-stone-200 py-6 dark:border-white/8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-600 sm:flex-row sm:px-6 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
            <span>Kavach — Real-Time Digital Arrest &amp; Scam Intervention Shield</span>
          </div>
          <span>National Cyber Crime Helpline: 1930 · cybercrime.gov.in</span>
        </div>
      </footer>

      {/* Emergency 1930 & Family Alert Dialog */}
      <HelplineSheet
        mode={sheetMode}
        trustedContact={trustedContact}
        scamCategory={result?.scamCategory}
        plainSummary={result?.plainSummary}
        onClose={() => setSheetMode(null)}
      />
    </div>
  );
}
