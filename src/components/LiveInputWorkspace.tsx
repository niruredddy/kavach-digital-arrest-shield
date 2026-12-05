import { useRef } from 'react';
import {
  Camera,
  FileAudio,
  MessageSquareText,
  Mic,
  MicOff,
  ScanSearch,
  ShieldAlert,
  Upload,
  X,
} from 'lucide-react';
import type { AnalysisMode, HookTactic } from '../types/kavach';
import { AudioWaveform } from './AudioWaveform';

interface LiveInputWorkspaceProps {
  activeMode: AnalysisMode;
  onSelectMode: (mode: AnalysisMode) => void;
  transcript: string;
  onTranscriptChange: (val: string) => void;
  isListening: boolean;
  isPlayingScammerClip: boolean;
  speechSupported: boolean;
  micError: string | null;
  onToggleListening: () => void;
  onAudioFileSelected: (file: File) => void;
  uploadedAudioName: string | null;
  onClearAudio: () => void;
  warrantPreviewUrl: string | null;
  warrantFileName: string | null;
  onImageFileSelected: (file: File) => void;
  onClearImage: () => void;
  messageText: string;
  onMessageTextChange: (val: string) => void;
  liveTactics: HookTactic[];
  isAnalyzing: boolean;
  validationError: string | null;
  onAnalyzeCurrent: () => void;
}

export function LiveInputWorkspace({
  activeMode,
  onSelectMode,
  transcript,
  onTranscriptChange,
  isListening,
  isPlayingScammerClip,
  speechSupported,
  micError,
  onToggleListening,
  onAudioFileSelected,
  uploadedAudioName,
  onClearAudio,
  warrantPreviewUrl,
  warrantFileName,
  onImageFileSelected,
  onClearImage,
  messageText,
  onMessageTextChange,
  liveTactics,
  isAnalyzing,
  validationError,
  onAnalyzeCurrent,
}: LiveInputWorkspaceProps) {
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const imageUploadRef = useRef<HTMLInputElement | null>(null);
  const cameraCaptureRef = useRef<HTMLInputElement | null>(null);

  const detectedLiveTactics = liveTactics.filter((t) => t.detected);

  return (
    <section
      aria-label="Live Intervention Tools"
      className="rounded-3xl border border-white/10 bg-[#131B28] p-5 sm:p-6"
    >
      {/* Mode Switch Tabs */}
      <div
        role="tablist"
        aria-label="Verification method"
        className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#0C121C] p-1.5"
      >
        <button
          role="tab"
          type="button"
          aria-selected={activeMode === 'call'}
          onClick={() => onSelectMode('call')}
          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
            activeMode === 'call'
              ? 'bg-[#223247] text-emerald-200 shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Mic className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Listen to Call</span>
        </button>

        <button
          role="tab"
          type="button"
          aria-selected={activeMode === 'warrant'}
          onClick={() => onSelectMode('warrant')}
          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
            activeMode === 'warrant'
              ? 'bg-[#223247] text-emerald-200 shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <ScanSearch className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Scan Warrant</span>
        </button>

        <button
          role="tab"
          type="button"
          aria-selected={activeMode === 'message'}
          onClick={() => onSelectMode('message')}
          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
            activeMode === 'message'
              ? 'bg-[#223247] text-emerald-200 shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <MessageSquareText className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Paste Message</span>
        </button>
      </div>

      {/* MODULE 1: LISTEN TO MY CALL */}
      {activeMode === 'call' && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">
                Listen to My Call — Live Hook Detector
              </h2>
              <p className="mt-0.5 text-sm text-slate-300">
                Put the suspicious call on speakerphone and let Kavach listen for Digital Arrest threats.
              </p>
            </div>
          </div>

          {/* Live Waveform & Oversized Mic Control */}
          <div
            className={`rounded-2xl border p-4 transition-colors ${
              isPlayingScammerClip
                ? 'border-red-500/60 bg-red-950/30'
                : isListening
                ? 'border-emerald-400/60 bg-emerald-950/30'
                : 'border-white/10 bg-[#0D1420]'
            }`}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onToggleListening}
                className={`inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl px-5 py-3 text-sm font-bold transition-transform active:scale-[0.98] whitespace-nowrap shrink-0 ${
                  isListening
                    ? 'bg-red-600 text-white hover:bg-red-500'
                    : 'bg-[#6CC9AF] text-[#081512] hover:bg-[#7ED5BC]'
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="h-5 w-5" aria-hidden="true" />
                    <span>Stop Listening</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-5 w-5" aria-hidden="true" />
                    <span>Start Speakerphone Listener</span>
                  </>
                )}
              </button>

              <div className="flex-1">
                <AudioWaveform
                  active={isListening || isPlayingScammerClip}
                  variant={isPlayingScammerClip ? 'scammer' : 'listen'}
                />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                {isPlayingScammerClip
                  ? 'Playing simulated Fake CBI Digital Arrest caller voice...'
                  : isListening
                  ? 'Listening live in English — speak or hold speakerphone close.'
                  : speechSupported
                  ? 'Ready to listen on speakerphone, or upload a call recording below.'
                  : 'Live microphone transcription is unavailable in this browser. Upload audio or type what the caller said below.'}
              </span>
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/*"
                className="sr-only"
                aria-label="Upload recorded call audio"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onAudioFileSelected(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => audioInputRef.current?.click()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#152030] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-emerald-400/50 hover:text-white whitespace-nowrap"
              >
                <FileAudio className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Upload Audio Clip</span>
              </button>
            </div>

            {micError && (
              <p className="mt-2.5 text-xs font-medium text-amber-300" role="alert">
                {micError}
              </p>
            )}

            {uploadedAudioName && (
              <div className="mt-3 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-950/40 px-3 py-2 text-xs text-emerald-100">
                <span className="truncate font-medium">Audio ready: {uploadedAudioName}</span>
                <button
                  type="button"
                  onClick={onClearAudio}
                  aria-label="Remove uploaded audio clip"
                  className="ml-2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-emerald-200 hover:bg-white/10"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {/* Live Transcript Box */}
          <div>
            <label htmlFor="call-transcript-input" className="block text-sm font-semibold text-slate-200">
              Live Call Transcript (or type what the caller is saying)
            </label>
            <textarea
              id="call-transcript-input"
              rows={4}
              value={transcript}
              onChange={(e) => onTranscriptChange(e.target.value)}
              placeholder='Example: "This is Mumbai Cyber Crime Branch. Your Aadhaar is linked to a seized drug parcel. Stay on WhatsApp video call..."'
              className="mt-2 w-full rounded-2xl border border-white/12 bg-[#0B111B] p-3.5 text-sm leading-relaxed text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />
          </div>

          {/* Real-time Psychological Hook Preview */}
          {detectedLiveTactics.length > 0 && (
            <div className="rounded-2xl border border-red-500/40 bg-red-950/25 p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-red-200">
                <ShieldAlert className="h-4 w-4 text-red-400 shrink-0" aria-hidden="true" />
                <span>Live Hook Tactics Spotted ({detectedLiveTactics.length})</span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-red-100/90">
                {detectedLiveTactics.map((t, index) => (
                  <span key={t.id} className="inline-flex items-center gap-2.5">
                    {index > 0 && (
                      <span aria-hidden="true" className="text-red-400/70">
                        ·
                      </span>
                    )}
                    <span>{t.label}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODULE 2: SCAN WARRANT / POLICE NOTICE */}
      {activeMode === 'warrant' && (
        <div className="mt-5 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-white">
              Scan Warrant, Police Notice, or Screenshot
            </h2>
            <p className="mt-0.5 text-sm text-slate-300">
              Take a photo or upload any Digital Arrest order, CBI letter, or KYC link screenshot for instant visual inspection.
            </p>
          </div>

          <input
            ref={imageUploadRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            aria-label="Upload warrant or police notice image"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImageFileSelected(file);
              e.target.value = '';
            }}
          />
          <input
            ref={cameraCaptureRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            aria-label="Capture photo with camera"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImageFileSelected(file);
              e.target.value = '';
            }}
          />

          {warrantPreviewUrl ? (
            <div className="rounded-2xl border border-white/15 bg-[#0C121C] p-3.5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="truncate text-xs font-semibold text-slate-300">
                  {warrantFileName || 'Uploaded notice preview'}
                </span>
                <button
                  type="button"
                  onClick={onClearImage}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-white/12 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </div>
              <div className="flex justify-center overflow-hidden rounded-xl bg-black/40 p-2">
                <img
                  src={warrantPreviewUrl}
                  alt="Uploaded arrest warrant or police notice being scanned"
                  referrerPolicy="no-referrer"
                  className="max-h-72 w-auto rounded-lg object-contain"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => cameraCaptureRef.current?.click()}
                className="flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-emerald-400/40 bg-[#0E1824] p-5 text-center transition-colors hover:border-emerald-300 hover:bg-[#132233]"
              >
                <Camera className="h-7 w-7 text-emerald-300" aria-hidden="true" />
                <span className="text-sm font-bold text-white">Take Photo with Camera</span>
                <span className="text-xs text-slate-400">Point at WhatsApp warrant or letter</span>
              </button>

              <button
                type="button"
                onClick={() => imageUploadRef.current?.click()}
                className="flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/20 bg-[#0D1420] p-5 text-center transition-colors hover:border-emerald-300/60 hover:bg-[#132030]"
              >
                <Upload className="h-7 w-7 text-[#F5E9D6]" aria-hidden="true" />
                <span className="text-sm font-bold text-white">Upload Screenshot or Notice</span>
                <span className="text-xs text-slate-400">PNG, JPG, or WebP up to 8 MB</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* MODULE 3: PASTE / FORWARD MESSAGE */}
      {activeMode === 'message' && (
        <div className="mt-5 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-white">
              Verify SMS, WhatsApp, or Bank Alert
            </h2>
            <p className="mt-0.5 text-sm text-slate-300">
              Paste any frightening message, courier warning, or bank SMS to verify if it is real or a scam.
            </p>
          </div>

          <div>
            <label htmlFor="message-paste-input" className="block text-sm font-semibold text-slate-200">
              Message Text
            </label>
            <textarea
              id="message-paste-input"
              rows={5}
              value={messageText}
              onChange={(e) => onMessageTextChange(e.target.value)}
              placeholder='Paste the SMS or WhatsApp message here...'
              className="mt-2 w-full rounded-2xl border border-white/12 bg-[#0B111B] p-3.5 text-sm leading-relaxed text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* Validation Error */}
      {validationError && (
        <p className="mt-3 text-sm font-medium text-rose-300" role="alert">
          {validationError}
        </p>
      )}

      {/* Primary Submit Action */}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          disabled={isAnalyzing}
          onClick={onAnalyzeCurrent}
          className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#6CC9AF] px-6 py-3.5 text-base font-bold text-[#081512] shadow-lg shadow-emerald-950/40 transition-all hover:bg-[#82D7BF] active:scale-[0.99] disabled:cursor-wait disabled:opacity-65 sm:w-auto"
        >
          <span>
            {isAnalyzing
              ? 'Checking with Kavach Shield...'
              : activeMode === 'call'
              ? 'Analyze Call Now'
              : activeMode === 'warrant'
              ? 'Scan Document Now'
              : 'Verify Message Now'}
          </span>
        </button>

        <p className="text-xs text-slate-400">
          Private check · Never asks for bank PIN or OTP
        </p>
      </div>
    </section>
  );
}
