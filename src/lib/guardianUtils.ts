import type { TrustedContact } from '../types/kavach';

export const DEFAULT_TRUSTED_CONTACT: TrustedContact = {
  name: 'Rohan Sharma',
  relation: 'Son',
  phone: '+91 98765 43210',
};

export function sanitizePhoneNumber(raw: string): string {
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '').slice(0, 15);
  if (!digits) return '';
  return hasPlus ? `+${digits}` : digits;
}

export function buildEmergencyMessage(
  contactName: string,
  scamCategory?: string,
  plainSummary?: string
): string {
  const greetingName = contactName.trim() || 'Family';
  const threat = scamCategory?.trim() || 'Suspected Digital Arrest / Fake Police Call';
  const detail =
    plainSummary?.trim() ||
    'Someone is pressuring me on a call or message right now and claiming an emergency.';

  return [
    `URGENT HELP NEEDED (${greetingName})`,
    `Kavach Scam Shield flagged a high-risk scam right now: ${threat}.`,
    detail,
    'Please call me immediately so I am not alone on this call. I am NOT transferring any money.',
  ].join('\n\n');
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digitsOnly = sanitizePhoneNumber(phone).replace(/^\+/, '');
  const encodedMsg = encodeURIComponent(message);
  if (digitsOnly.length >= 7) {
    return `https://wa.me/${digitsOnly}?text=${encodedMsg}`;
  }
  return `https://wa.me/?text=${encodedMsg}`;
}

export function buildSmsUrl(phone: string, message: string): string {
  const cleaned = sanitizePhoneNumber(phone);
  const encodedMsg = encodeURIComponent(message);
  return cleaned ? `sms:${cleaned}?body=${encodedMsg}` : `sms:?body=${encodedMsg}`;
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
