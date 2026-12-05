import { MessageCircle, PhoneCall, Send, ShieldAlert, X } from 'lucide-react';
import type { TrustedContact } from '../types/kavach';
import { buildEmergencyMessage, buildSmsUrl, buildWhatsAppUrl } from '../lib/guardianUtils';

interface HelplineSheetProps {
  mode: '1930' | 'family' | null;
  trustedContact: TrustedContact;
  scamCategory?: string;
  plainSummary?: string;
  onClose: () => void;
}

export function HelplineSheet({
  mode,
  trustedContact,
  scamCategory,
  plainSummary,
  onClose,
}: HelplineSheetProps) {
  if (!mode) return null;

  const message = buildEmergencyMessage(trustedContact.name, scamCategory, plainSummary);
  const whatsappUrl = buildWhatsAppUrl(trustedContact.phone, message);
  const smsUrl = buildSmsUrl(trustedContact.phone, message);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center dark:bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="helpline-sheet-title"
    >
      <div className="w-full max-w-lg rounded-3xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-white/15 dark:bg-[#141C29]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShieldAlert
              className={`h-6 w-6 shrink-0 ${
                mode === '1930'
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-amber-600 dark:text-amber-300'
              }`}
              aria-hidden="true"
            />
            <h2
              id="helpline-sheet-title"
              className="text-xl font-extrabold text-slate-900 dark:text-white"
            >
              {mode === '1930'
                ? 'Call National Cyber Helpline 1930'
                : `Alert ${trustedContact.name} (${trustedContact.relation})`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close emergency dialog"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-stone-300 text-slate-700 hover:bg-stone-100 hover:text-slate-900 dark:border-white/12 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {mode === '1930' ? (
          <div className="mt-4 space-y-4">
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              First, hang up on the scammer. Then dial India&apos;s official 24/7 National Cyber Crime Helpline to report the number or freeze any unauthorized transfer immediately.
            </p>
            <div className="rounded-2xl border border-stone-200 bg-[#F5F2EB] p-4 text-sm text-slate-700 dark:border-white/10 dark:bg-[#0C121C] dark:text-slate-300">
              <p className="font-bold text-slate-900 dark:text-white">
                What to tell the 1930 operator:
              </p>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">
                <li>The scammer&apos;s phone number or WhatsApp number</li>
                <li>That they threatened a fake &quot;Digital Arrest&quot; or impersonated CBI / Police</li>
                <li>If any UPI or bank transfer was made, share the transaction reference right away</li>
              </ul>
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <a
                href="tel:1930"
                className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-red-600 px-5 py-3 text-base font-extrabold text-white hover:bg-red-700 dark:hover:bg-red-500"
              >
                <PhoneCall className="h-5 w-5" aria-hidden="true" />
                <span>Dial 1930 Now</span>
              </a>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[52px] items-center justify-center rounded-2xl border border-stone-300 px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-stone-100 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10"
              >
                Return to Shield
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              Send this pre-filled emergency alert to{' '}
              <strong className="text-slate-900 dark:text-white">{trustedContact.name}</strong> (
              <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                {trustedContact.phone}
              </span>
              ) so you are not alone on the call.
            </p>
            <div className="rounded-2xl border border-stone-200 bg-[#F5F2EB] p-3.5 text-xs leading-relaxed whitespace-pre-line text-slate-800 dark:border-white/10 dark:bg-[#0C121C] dark:text-slate-300">
              {message}
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-extrabold text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-[#041812] dark:hover:bg-emerald-400"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                <span>Send via WhatsApp</span>
              </a>
              <a
                href={smsUrl}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-amber-500/60 bg-amber-100 px-4 py-3 text-sm font-extrabold text-amber-950 hover:bg-amber-200 dark:border-amber-300/50 dark:bg-amber-500/15 dark:text-amber-100 dark:hover:bg-amber-500/25"
              >
                <Send className="h-5 w-5" aria-hidden="true" />
                <span>Send via SMS</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
