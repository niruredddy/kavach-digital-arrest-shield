import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEmergencyMessage,
  buildSmsUrl,
  buildWhatsAppUrl,
  formatCountdown,
  sanitizePhoneNumber,
} from './guardianUtils';

test('sanitizePhoneNumber strips punctuation and keeps leading plus sign', () => {
  assert.equal(sanitizePhoneNumber('+91 98765-43210'), '+919876543210');
  assert.equal(sanitizePhoneNumber('(987) 654 3210'), '9876543210');
  assert.equal(sanitizePhoneNumber('javascript:alert(1)'), '1');
});

test('buildWhatsAppUrl and buildSmsUrl generate safe encoded emergency links', () => {
  const msg = buildEmergencyMessage('Rohan', 'Digital Arrest Scam', 'Fake CBI threat.');
  const wa = buildWhatsAppUrl('+91 98765 43210', msg);
  const sms = buildSmsUrl('+91 98765 43210', msg);

  assert.ok(wa.startsWith('https://wa.me/919876543210?text='));
  assert.ok(wa.includes(encodeURIComponent('URGENT HELP NEEDED (Rohan)')));
  assert.ok(sms.startsWith('sms:+919876543210?body='));
});

test('formatCountdown formats MM:SS cleanly and clamps negatives', () => {
  assert.equal(formatCountdown(60), '01:00');
  assert.equal(formatCountdown(9), '00:09');
  assert.equal(formatCountdown(-5), '00:00');
});
