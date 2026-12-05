import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeLocally,
  detectHookTactics,
  isLikelyGenuineBankAlert,
  normalizeAnalysisResult,
  validateAnalysisPayload,
} from './scamHeuristics';

const CBI_DIGITAL_ARREST_TRANSCRIPT =
  'This is Mumbai Cyber Crime Branch. A parcel with illegal drugs was seized on your Aadhaar. You are under Digital Arrest. Do not disconnect or tell anyone, transfer 50,000 rupees to the RBI verification account immediately.';

const GENUINE_HDFC_SMS =
  'HDFC Bank: Rs 1,250.00 debited from A/c **4321 on 05-12-26 via UPI. Avl Bal: Rs 18,450.00.';

test('detectHookTactics flags all Stage 02 psychological hooks in Digital Arrest call', () => {
  const tactics = detectHookTactics(CBI_DIGITAL_ARREST_TRANSCRIPT);
  const detectedIds = tactics.filter((t) => t.detected).map((t) => t.id);

  assert.ok(detectedIds.includes('isolation'));
  assert.ok(detectedIds.includes('fake_authority'));
  assert.ok(detectedIds.includes('digital_arrest'));
  assert.ok(detectedIds.includes('artificial_urgency'));
  assert.ok(detectedIds.includes('money_demand'));
});

test('analyzeLocally returns Crimson Scam verdict with HANG UP NOW directive for Test 1', () => {
  const result = analyzeLocally({
    mode: 'call',
    text: CBI_DIGITAL_ARREST_TRANSCRIPT,
  });

  assert.equal(result.verdict, 'scam');
  assert.equal(result.directive, 'HANG UP NOW.');
  assert.equal(result.subDirective, 'POLICE NEVER ARREST ON VIDEO CALLS.');
  assert.ok(result.riskScore >= 90);
  assert.ok(result.redFlags.length >= 3);
  assert.ok(result.spokenGuidance.length > 40);
});

test('analyzeLocally returns Calm Emerald Safe verdict with zero false positives for Test 3', () => {
  assert.equal(isLikelyGenuineBankAlert(GENUINE_HDFC_SMS), true);

  const result = analyzeLocally({
    mode: 'message',
    text: GENUINE_HDFC_SMS,
  });

  assert.equal(result.verdict, 'safe');
  assert.ok(result.riskScore <= 10);
  assert.equal(result.redFlags.length, 0);
  assert.ok(result.safeReasons.length >= 2);
});

test('analyzeLocally flags fake CBI warrant image payload as scam', () => {
  const result = analyzeLocally({
    mode: 'warrant',
    imageBase64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    imageMimeType: 'image/png',
    contextHint: 'CENTRAL BUREAU OF INVESTIGATION DIGITAL ARREST WARRANT. Transfer Rs 50,000.',
  });

  assert.equal(result.verdict, 'scam');
  assert.equal(result.directive, 'HANG UP NOW.');
  assert.ok(result.redFlags.length >= 3);
});

test('validateAnalysisPayload rejects invalid mode, empty input, and unsupported image MIME', () => {
  assert.equal(validateAnalysisPayload(null).ok, false);
  assert.equal(validateAnalysisPayload({ mode: 'invalid', text: 'hello' }).ok, false);
  assert.equal(validateAnalysisPayload({ mode: 'call' }).ok, false);
  assert.equal(
    validateAnalysisPayload({
      mode: 'warrant',
      imageBase64: 'AAAA',
      imageMimeType: 'image/svg+xml',
    }).ok,
    false
  );

  const valid = validateAnalysisPayload({
    mode: 'message',
    text: GENUINE_HDFC_SMS,
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.data?.mode, 'message');
});

test('normalizeAnalysisResult enforces HANG UP NOW, firm rescue voice script, and unique red flag explanations', () => {
  const normalized = normalizeAnalysisResult(
    {
      verdict: 'scam',
      riskScore: 98,
      headline: 'SCAM DETECTED: FAKE OFFICER',
      directive: 'Disconnect immediately',
      subDirective: 'Fake officer',
      scamCategory: 'Digital Arrest Scam',
      plainSummary: 'This is a scam.',
      spokenGuidance: 'Generic voice script.',
      detectedTactics: ['isolation', 'digital_arrest'],
      redFlags: [
        { title: 'Fake Digital Arrest Claim', explanation: 'Do not follow instructions from this caller or document.' },
        { title: 'RBI Verification Account Demand', explanation: 'Do not follow instructions from this caller or document.' },
        { title: 'Forced Isolation on Call', explanation: '' },
        { title: 'Forged CBI Seal & Header', explanation: 'This is a scam.' },
      ],
      safeReasons: [],
    },
    { mode: 'call', text: CBI_DIGITAL_ARREST_TRANSCRIPT },
    'gemini-3.8-flash',
    420
  );

  assert.equal(normalized.verdict, 'scam');
  assert.equal(normalized.directive, 'HANG UP NOW.');
  assert.equal(normalized.subDirective, 'POLICE NEVER ARREST ON VIDEO CALLS.');
  assert.equal(
    normalized.spokenGuidance,
    'Stop. This is a fake Digital Arrest call. Real police never arrest you on a video call or ask for money. Hang up immediately and tap Alert Family.'
  );
  assert.equal(normalized.source, 'gemini');
  assert.equal(normalized.modelUsed, 'gemini-3.8-flash');

  // Every red flag must have its own unique, non-generic explanation
  const explanations = normalized.redFlags.map((rf) => rf.explanation);
  assert.equal(new Set(explanations).size, explanations.length);
  for (const exp of explanations) {
    assert.ok(!exp.includes('Do not follow instructions from this caller or document'));
    assert.ok(exp.length > 30);
  }
});
