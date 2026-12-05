import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  MessageCircle,
  PhoneCall,
  RotateCcw,
  Send,
  ShieldCheck,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AnalysisResult, TrustedContact } from '../types/kavach';
import {
  buildEmergencyMessage,
  buildSmsUrl,
  buildWhatsAppUrl,
  formatCountdown,
} from '../lib/guardianUtils';
import { AudioWaveform } from './AudioWaveform';

interface VerdictAndGuardianPanelProps {
  result: AnalysisResult | null;
  isAnalyzing: boolean;
  isSpeakingAdvice: boolean;
  onToggleSpeakAdvice: () => void;
  trustedContact: TrustedContact;
  onUpdateTrustedContact: (contact: TrustedContact) => void;
  countdownSeconds: number;
  countdownActive: boolean;
  onStartCountdown: () => void;
  onResetCountdown: () => void;
  onOpen1930: () => void;
  onResetAll: () => void;
  scannedWarrantPreview?: string | null;
}

export function VerdictAndGuardianPanel({
  result,
  isAnalyzing,
  isSpeakingAdvice,
  onToggleSpeakAdvice,
  trustedContact,
  onUpdateTrustedContact,
  countdownSeconds,
  countdownActive,
  onStartCountdown,
  onResetCountdown,
  onOpen1930,
  onResetAll,
  scannedWarrantPreview,
}: VerdictAndGuardianPanelProps) {
  const [editingContact, setEditingContact] = useState(false);
  const [draftContact, setDraftContact] = useState<TrustedContact>(trustedContact);
  const [copiedAlert, setCopiedAlert] = useState(false);
  const [alertDispatched, setAlertDispatched] = useState(false);

  const emergencyMessage = buildEmergencyMessage(
    trustedContact.name,
    result?.scamCategory,
    result?.plainSummary
  );
  const whatsappUrl = buildWhatsAppUrl(trustedContact.phone, emergencyMessage);
  const smsUrl = buildSmsUrl(trustedContact.phone, emergencyMessage);

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = draftContact.name.trim() || 'Trusted Family';
    const cleanedRelation = draftContact.relation.trim() || 'Family';
    const cleanedPhone = draftContact.phone.trim();
    onUpdateTrustedContact({
      name: cleanedName,
      relation: cleanedRelation,
      phone: cleanedPhone,
    });
    setEditingContact(false);
  };

  const handleCopyAlert = async () => {
    try {
      await navigator.clipboard.writeText(emergencyMessage);
      setCopiedAlert(true);
      setTimeout(() => setCopiedAlert(false), 2600);
    } catch {
      setCopiedAlert(false);
    }
  };

  if (isAnalyzing) {
    return (
      <section
        aria-live="polite"
        className="rounded-3xl border border-emerald-400/30 bg-[#131D2B] p-6"
      >
        <div className="flex items-center gap-3">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-300 border-t-transparent" />
          <h2 className="text-lg font-bold text-white">
            Checking for Digital Arrest &amp; Scam Tactics...
          </h2>
        </div>
        <p className="mt-2 text-sm text-slate-300">
          Stay calm and do not send any money. Kavach is scanning for fake police impersonation, isolation hooks, and forged warrant seals.
        </p>
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="h-14 animate-pulse rounded-xl bg-white/6" />
          <div className="h-14 animate-pulse rounded-xl bg-white/6" />
          <div className="h-14 animate-pulse rounded-xl bg-white/6" />
        </div>
      </section>
    );
  }

  // IDLE STATE: Calm guidance + Family Guardian setup
  if (!result) {
    return (
      <div className="space-y-5">
        <section className="rounded-3xl border border-white/10 bg-[#131B28] p-5 sm:p-6">
          <h2 className="text-lg font-bold text-white">
            How Kavach Stops Stage 02: The Hook
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
            Digital Arrest scammers rely on panic and secrecy before any money is lost. Use Kavach while the call or chat is still happening.
          </p>

          <ol className="mt-5 space-y-3.5">
            <li className="flex items-start gap-3.5 rounded-2xl bg-[#0D1420] p-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 font-mono text-sm font-bold text-emerald-300">
                1
              </span>
              <div>
                <h3 className="text-sm font-bold text-white">Detect Psychological Hooks Live</h3>
                <p className="mt-0.5 text-sm text-slate-300">
                  Catches fake CBI, Police, TRAI, or RBI claims, video-call arrest threats, and orders not to tell your family.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3.5 rounded-2xl bg-[#0D1420] p-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 font-mono text-sm font-bold text-emerald-300">
                2
              </span>
              <div>
                <h3 className="text-sm font-bold text-white">Scan Fake Warrants &amp; Screenshots</h3>
                <p className="mt-0.5 text-sm text-slate-300">
                  Spots forged seals, non-bailable WhatsApp arrest orders, and personal UPI "verification" traps in seconds.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3.5 rounded-2xl bg-[#0D1420] p-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 font-mono text-sm font-bold text-emerald-300">
                3
              </span>
              <div>
                <h3 className="text-sm font-bold text-white">Break Isolation with Spoken Calm Guidance</h3>
                <p className="mt-0.5 text-sm text-slate-300">
                  Reads calm English rescue steps out loud and alerts your trusted family contact in one tap.
                </p>
              </div>
            </li>
          </ol>
        </section>

        {/* Pre-Configured Trusted Family Guardian Card */}
        <section className="rounded-3xl border border-white/10 bg-[#131B28] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-5 w-5 text-emerald-300" aria-hidden="true" />
              <h2 className="text-base font-bold text-white">Family Guardian Contact</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setDraftContact(trustedContact);
                setEditingContact((prev) => !prev);
              }}
              className="min-h-[40px] rounded-xl border border-white/12 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/8"
            >
              {editingContact ? 'Cancel' : 'Edit Contact'}
            </button>
          </div>

          {editingContact ? (
            <form onSubmit={handleSaveContact} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="idle-guardian-name" className="block text-xs font-medium text-slate-400">
                  Name
                </label>
                <input
                  id="idle-guardian-name"
                  type="text"
                  value={draftContact.name}
                  onChange={(e) => setDraftContact({ ...draftContact, name: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-white/15 bg-[#0B111B] px-3 text-sm text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="idle-guardian-relation" className="block text-xs font-medium text-slate-400">
                  Relationship
                </label>
                <input
                  id="idle-guardian-relation"
                  type="text"
                  value={draftContact.relation}
                  onChange={(e) => setDraftContact({ ...draftContact, relation: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-white/15 bg-[#0B111B] px-3 text-sm text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="idle-guardian-phone" className="block text-xs font-medium text-slate-400">
                  Phone / WhatsApp
                </label>
                <input
                  id="idle-guardian-phone"
                  type="tel"
                  value={draftContact.phone}
                  onChange={(e) => setDraftContact({ ...draftContact, phone: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-white/15 bg-[#0B111B] px-3 font-mono text-sm text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-[#6CC9AF] px-5 py-2 text-sm font-bold text-[#081512] hover:bg-[#82D7BF]"
                >
                  Save Trusted Contact
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#0D1420] px-4 py-3.5">
              <div>
                <p className="text-sm font-bold text-white">
                  {trustedContact.name}{' '}
                  <span className="font-normal text-slate-400">· {trustedContact.relation}</span>
                </p>
                <p className="mt-0.5 font-mono text-xs text-emerald-300 tabular-nums">
                  {trustedContact.phone}
                </p>
              </div>
              <span className="text-xs text-slate-400">
                Ready for one-tap emergency alert
              </span>
            </div>
          )}
        </section>
      </div>
    );
  }

  const isDanger = result.verdict === 'scam' || result.verdict === 'suspicious';

  return (
    <div className="space-y-5" aria-live="polite">
      {/* VERDICT CARD */}
      <section
        data-testid="analysis-verdict-card"
        data-verdict={result.verdict}
        className={`rounded-3xl border p-5 sm:p-6 ${
          isDanger
            ? 'border-red-500/60 bg-[#1B1116]'
            : 'border-emerald-400/50 bg-[#0F201D]'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-2.5">
            {isDanger ? (
              <AlertTriangle className="mt-1 h-6 w-6 shrink-0 text-red-400" aria-hidden="true" />
            ) : (
              <ShieldCheck className="mt-1 h-6 w-6 shrink-0 text-emerald-300" aria-hidden="true" />
            )}
            <div className="min-w-0">
              <p
                className={`text-xs font-bold tracking-wide uppercase ${
                  isDanger ? 'text-red-300' : 'text-emerald-300'
                }`}
              >
                {result.scamCategory}
              </p>
              <h2 className="mt-0.5 text-lg font-extrabold leading-snug text-white sm:text-xl">
                {result.headline}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-black/25 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Check Another</span>
          </button>
        </div>

        {/* Compact Scanned Warrant Preview when viewing a Warrant verdict */}
        {scannedWarrantPreview && (
          <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-red-500/30 bg-[#120D11] p-3.5 sm:flex-row sm:items-center">
            <img
              src={scannedWarrantPreview}
              alt="Scanned fake arrest warrant preview"
              referrerPolicy="no-referrer"
              className="h-28 w-24 shrink-0 rounded-lg border border-white/15 object-cover object-top"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-red-300 uppercase">
                Document Scanned with Multimodal Vision
              </p>
              <p className="mt-1 text-sm text-slate-200">
                Kavach inspected this notice and flagged forged official seals, WhatsApp video-call arrest claims, and fraudulent RBI/UPI transfer demands below.
              </p>
            </div>
          </div>
        )}

        {/* Spoken English Audio Advice Player (Matches Citizen Shield Mockup) */}
        <div className="mt-5">
          <p className="mb-2 text-xs font-semibold text-slate-300">
            Click to Listen to Calm Safety Advice (English Voice)
          </p>
          <button
            type="button"
            onClick={onToggleSpeakAdvice}
            className={`flex min-h-[64px] w-full items-center gap-4 rounded-2xl border px-4 py-3 text-left transition-all ${
              isDanger
                ? 'border-red-400/50 bg-[#131926] hover:border-red-300'
                : 'border-emerald-400/45 bg-[#101D24] hover:border-emerald-300'
            }`}
          >
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                isSpeakingAdvice
                  ? 'bg-red-600 text-white'
                  : 'bg-[#203248] text-sky-300'
              }`}
            >
              {isSpeakingAdvice ? (
                <VolumeX className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Volume2 className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div className="flex-1">
              <AudioWaveform active={isSpeakingAdvice} variant="advice" />
            </div>
            <span className="text-xs font-bold text-white whitespace-nowrap shrink-0">
              {isSpeakingAdvice ? 'Stop Audio' : 'Play Voice'}
            </span>
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-200">
          {result.plainSummary}
        </p>

        {/* RED FLAGS (DANGER) OR SAFE REASONS (VERIFIED SAFE) */}
        {isDanger ? (
          <div className="mt-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-200">
              Red Flags Found (Plain English)
            </h3>
            <div className="space-y-2.5">
              {result.redFlags.map((flag, idx) => (
                <div
                  key={`${flag.title}-${idx}`}
                  className="flex items-start gap-3.5 rounded-2xl border border-white/8 bg-[#141A26] p-4"
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-red-600/20 text-red-400">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-white">
                      {idx + 1}. {flag.title}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-300">
                      {flag.explanation}
                    </p>
                    {flag.evidenceQuote && (
                      <p className="mt-1.5 text-xs font-medium text-red-300/90">
                        {flag.evidenceQuote}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Psychological Hook Tactics Summary */}
            <div className="pt-2">
              <h3 className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                Stage 02 Psychological Hooks Detected
              </h3>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {result.hookTactics.map((tactic) => (
                  <div
                    key={tactic.id}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs ${
                      tactic.detected
                        ? 'border-red-500/45 bg-red-950/35 text-red-100'
                        : 'border-white/8 bg-[#111722] text-slate-400'
                    }`}
                  >
                    <span className="font-semibold">{tactic.label}</span>
                    <span className={tactic.detected ? 'font-bold text-red-300' : 'text-slate-500'}>
                      {tactic.detected ? 'Detected' : 'Clear'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-2.5">
            <h3 className="text-sm font-bold text-emerald-200">
              Why This Looks Safe
            </h3>
            {result.safeReasons.map((reason, idx) => (
              <div
                key={`${reason}-${idx}`}
                className="flex items-start gap-3 rounded-2xl border border-emerald-400/20 bg-[#112A24] p-3.5"
              >
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />
                <p className="text-sm leading-relaxed text-emerald-50">{reason}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* PANIC-BREAKER & FAMILY GUARDIAN SHIELD */}
      {isDanger && (
        <section
          id="family-guardian-shield"
          aria-label="Panic-Breaker and Family Guardian Shield"
          className="rounded-3xl border border-amber-400/35 bg-[#151D2B] p-5 sm:p-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">
                Panic-Breaker &amp; Family Guardian Shield
              </h2>
              <p className="mt-0.5 text-sm text-slate-300">
                Break the scammer&apos;s isolation right now. Do not stay alone on the phone.
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-amber-400/40 bg-amber-950/35 px-4 py-2.5">
              <Clock className="h-5 w-5 text-amber-300 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-[11px] font-semibold text-amber-200">Isolation-Breaker Timer</p>
                <p
                  data-testid="isolation-countdown"
                  className="font-mono text-lg font-bold text-white tabular-nums"
                >
                  {formatCountdown(countdownSeconds)}
                </p>
              </div>
              <button
                type="button"
                onClick={countdownActive ? onResetCountdown : onStartCountdown}
                className="ml-2 min-h-[36px] rounded-lg bg-amber-400/20 px-2.5 py-1 text-xs font-bold text-amber-100 hover:bg-amber-400/30"
              >
                {countdownActive ? 'Reset' : 'Start 60s'}
              </button>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-amber-100/90">
            Rule of 60 Seconds: Put the phone down, breathe slowly until the timer finishes, and speak to a family member before taking any action.
          </p>

          {/* Trusted Family Contact Header & Edit */}
          <div className="mt-4 rounded-2xl border border-white/10 bg-[#0D1420] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-slate-400">Trusted Family Contact</p>
                <p className="mt-0.5 text-sm font-bold text-white">
                  {trustedContact.name} ({trustedContact.relation}) ·{' '}
                  <span className="font-mono text-emerald-300 tabular-nums">{trustedContact.phone}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDraftContact(trustedContact);
                  setEditingContact((prev) => !prev);
                }}
                className="min-h-[38px] rounded-xl border border-white/12 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
              >
                {editingContact ? 'Cancel' : 'Change Contact'}
              </button>
            </div>

            {editingContact && (
              <form onSubmit={handleSaveContact} className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <input
                  type="text"
                  aria-label="Trusted contact name"
                  value={draftContact.name}
                  onChange={(e) => setDraftContact({ ...draftContact, name: e.target.value })}
                  placeholder="Name"
                  className="min-h-[44px] rounded-xl border border-white/15 bg-[#131C2B] px-3 text-sm text-white"
                />
                <input
                  type="text"
                  aria-label="Relationship"
                  value={draftContact.relation}
                  onChange={(e) => setDraftContact({ ...draftContact, relation: e.target.value })}
                  placeholder="Relation"
                  className="min-h-[44px] rounded-xl border border-white/15 bg-[#131C2B] px-3 text-sm text-white"
                />
                <input
                  type="tel"
                  aria-label="Trusted contact phone number"
                  value={draftContact.phone}
                  onChange={(e) => setDraftContact({ ...draftContact, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="min-h-[44px] rounded-xl border border-white/15 bg-[#131C2B] px-3 font-mono text-sm text-white"
                />
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-[#6CC9AF] px-4 py-2 text-sm font-bold text-[#081512] hover:bg-[#82D7BF] sm:col-span-3"
                >
                  Save Family Contact
                </button>
              </form>
            )}

            {/* Pre-filled Emergency Alert Preview */}
            <div className="mt-3 rounded-xl border border-white/8 bg-[#090E16] p-3 text-xs leading-relaxed whitespace-pre-line text-slate-300">
              {emergencyMessage}
            </div>

            {/* One-tap Action Buttons */}
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setAlertDispatched(true)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-[#041812] transition-colors hover:bg-emerald-400"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Send WhatsApp Alert</span>
              </a>

              <a
                href={smsUrl}
                onClick={() => setAlertDispatched(true)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-amber-300/45 bg-amber-500/15 px-4 py-2.5 text-sm font-bold text-amber-100 transition-colors hover:bg-amber-500/25"
              >
                <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Send Emergency SMS</span>
              </a>

              <button
                type="button"
                onClick={handleCopyAlert}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#172132] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1F2C42]"
              >
                {copiedAlert ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                    <span>Alert Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Copy Message</span>
                  </>
                )}
              </button>
            </div>

            {alertDispatched && (
              <p className="mt-3 text-xs font-semibold text-emerald-300">
                Emergency family alert opened for {trustedContact.name}. Stay off the scammer&apos;s call until your family calls you back.
              </p>
            )}
          </div>

          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={onOpen1930}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#EF876C] px-5 py-2.5 text-sm font-extrabold text-[#1D0B07] transition-colors hover:bg-[#F69B84]"
            >
              <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Call National Cyber Helpline 1930</span>
            </button>
            <p className="text-xs text-slate-400">
              Official Government of India 24/7 Cyber Fraud Helpline
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
