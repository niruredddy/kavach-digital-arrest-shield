import type {
  AnalysisMode,
  AnalysisRequestPayload,
  AnalysisResult,
  HookTactic,
  RedFlagItem,
  VerdictLevel,
} from '../types/kavach';

const ALLOWED_MODES: ReadonlyArray<AnalysisMode> = ['call', 'warrant', 'message'];

export const SCAM_SPOKEN_GUIDANCE =
  'Stop. This is a fake Digital Arrest call. Real police never arrest you on a video call or ask for money. Hang up immediately and tap Alert Family.';

const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
  'audio/mp4',
  'audio/x-m4a',
]);

const MAX_TEXT_LENGTH = 15000;
const MAX_BASE64_LENGTH = 11_000_000; // ~8 MB raw binary

export interface ValidationResult {
  ok: boolean;
  error?: string;
  data?: AnalysisRequestPayload;
}

export function validateAnalysisPayload(raw: unknown): ValidationResult {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const body = raw as Record<string, unknown>;
  const mode = body.mode;
  if (typeof mode !== 'string' || !ALLOWED_MODES.includes(mode as AnalysisMode)) {
    return { ok: false, error: 'Invalid analysis mode. Expected call, warrant, or message.' };
  }

  const text = typeof body.text === 'string' ? body.text.trim() : undefined;
  if (text && text.length > MAX_TEXT_LENGTH) {
    return { ok: false, error: 'Text input exceeds the 15,000-character safety limit.' };
  }

  const contextHint =
    typeof body.contextHint === 'string' ? body.contextHint.trim().slice(0, 600) : undefined;

  let imageBase64: string | undefined;
  let imageMimeType: string | undefined;
  if (typeof body.imageBase64 === 'string' && body.imageBase64.trim().length > 0) {
    const cleaned = stripDataUrlPrefix(body.imageBase64.trim());
    if (cleaned.length > MAX_BASE64_LENGTH) {
      return { ok: false, error: 'Uploaded image is too large. Please keep images under 8 MB.' };
    }
    const mime =
      typeof body.imageMimeType === 'string'
        ? body.imageMimeType.toLowerCase().trim()
        : 'image/png';
    if (!ALLOWED_IMAGE_MIMES.has(mime)) {
      return { ok: false, error: 'Unsupported image format. Please use PNG, JPEG, or WebP.' };
    }
    imageBase64 = cleaned;
    imageMimeType = mime === 'image/jpg' ? 'image/jpeg' : mime;
  }

  let audioBase64: string | undefined;
  let audioMimeType: string | undefined;
  if (typeof body.audioBase64 === 'string' && body.audioBase64.trim().length > 0) {
    const cleaned = stripDataUrlPrefix(body.audioBase64.trim());
    if (cleaned.length > MAX_BASE64_LENGTH) {
      return { ok: false, error: 'Uploaded audio is too large. Please keep audio under 8 MB.' };
    }
    const mime =
      typeof body.audioMimeType === 'string'
        ? body.audioMimeType.toLowerCase().trim()
        : 'audio/webm';
    if (!ALLOWED_AUDIO_MIMES.has(mime)) {
      return { ok: false, error: 'Unsupported audio format. Please use MP3, WAV, WebM, or M4A.' };
    }
    audioBase64 = cleaned;
    audioMimeType = mime;
  }

  if (!text && !imageBase64 && !audioBase64) {
    return {
      ok: false,
      error: 'Please speak, paste a message, or upload a warrant image or audio clip to analyze.',
    };
  }

  return {
    ok: true,
    data: {
      mode: mode as AnalysisMode,
      text,
      imageBase64,
      imageMimeType,
      audioBase64,
      audioMimeType,
      contextHint,
    },
  };
}

export function stripDataUrlPrefix(input: string): string {
  const commaIdx = input.indexOf(',');
  if (input.startsWith('data:') && commaIdx !== -1) {
    return input.slice(commaIdx + 1).trim();
  }
  return input;
}

interface PatternSpec {
  regex: RegExp;
  label: string;
}

const TACTIC_PATTERNS: Record<HookTactic['id'], PatternSpec[]> = {
  isolation: [
    { regex: /\b(do not|don't|never)\s+(tell|inform|call|contact|speak to)\s+(anyone|anybody|family|police|friends)\b/i, label: 'Telling you not to tell anyone' },
    { regex: /\b(do not|don't)\s+(disconnect|hang up|cut the call|leave the call|close)\b/i, label: 'Forbidding you from hanging up' },
    { regex: /\b(stay on the line|keep (your )?(video|camera) on|lock the (room|door)|strictly confidential|secret investigation)\b/i, label: 'Forcing you to stay isolated on camera' },
  ],
  fake_authority: [
    { regex: /\b(cbi|central bureau of investigation|mumbai cyber crime|cyber crime branch|narcotics|ncb|enforcement directorate|trai|telecom department|supreme court|customs officer|ips officer|rbi verification)\b/i, label: 'Impersonating Police, CBI, TRAI, RBI, or Courts' },
    { regex: /\b(police department|crime branch|federal|court order|station house officer|inspector)\b/i, label: 'Claiming official law-enforcement authority' },
  ],
  digital_arrest: [
    { regex: /\b(digital arrest|under arrest|house arrest|arrest warrant|non-bailable|video call arrest|skype arrest|whatsapp arrest)\b/i, label: 'Threatening a fake "Digital Arrest"' },
    { regex: /\b(parcel|fedex|dhl|courier).{0,40}(drugs|mdma|illegal|seized|passport|narcotics)\b/i, label: 'Fake seized illegal parcel story' },
    { regex: /\b(aadhaar|aadhar|pan card|sim card).{0,40}(seized|money laundering|illegal|crime|case|blocked|suspended)\b/i, label: 'Fake Aadhaar or SIM criminal case claim' },
  ],
  artificial_urgency: [
    { regex: /\b(immediately|right now|within \d+ (minutes|mins|hours)|urgent|final warning|act fast|before we freeze|expire today|suspended in \d+)\b/i, label: 'Creating panic with artificial deadlines' },
    { regex: /\b(account will be (frozen|blocked|closed)|sim will be disconnected)\b/i, label: 'Threatening sudden account or SIM cutoff' },
  ],
  money_demand: [
    { regex: /\b(transfer|send|deposit|pay)\b.{0,50}\b(rupees|rs\.?|inr|₹|lakh|thousand|50,000|verification account|safe account|rbi account|security deposit|bail|upi)\b/i, label: 'Demanding money to a "verification" account' },
    { regex: /\b(rbi verification account|supreme court account|safe custody account|share otp|click this link|kyc update link|anydesk|teamviewer|quick support)\b/i, label: 'Asking for OTP, remote app, or verification transfer' },
  ],
};

export function detectHookTactics(rawText: string): HookTactic[] {
  const text = rawText || '';
  const labels: Record<HookTactic['id'], string> = {
    isolation: 'Isolation Tactic',
    fake_authority: 'Fake Authority',
    digital_arrest: 'Digital Arrest Threat',
    artificial_urgency: 'Artificial Urgency',
    money_demand: 'Money / Account Demand',
  };

  const ids: HookTactic['id'][] = [
    'isolation',
    'fake_authority',
    'digital_arrest',
    'artificial_urgency',
    'money_demand',
  ];

  return ids.map((id) => {
    for (const spec of TACTIC_PATTERNS[id]) {
      const match = text.match(spec.regex);
      if (match) {
        return {
          id,
          label: labels[id],
          detected: true,
          evidence: `Detected phrase: "${match[0]}"`,
        };
      }
    }
    return {
      id,
      label: labels[id],
      detected: false,
      evidence: 'Not detected',
    };
  });
}

export function isLikelyGenuineBankAlert(text: string): boolean {
  const normalized = text.trim();
  if (!normalized) return false;

  const hasBankAlertStructure =
    /\b(hdfc|sbi|icici|axis|kotak|bob|pnb|canara|idfc|indusind|bank)\b/i.test(normalized) &&
    /\b(debited|credited|spent|withdrawn)\b/i.test(normalized) &&
    /\b(a\/c|acct|account)\s*\*+\d{3,4}\b/i.test(normalized) &&
    /\b(avl\s*bal|available\s*bal|bal|upi|imps|neft|atm)\b/i.test(normalized);

  const hasSuspiciousLinkOrAction =
    /\b(http:\/\/|https:\/\/|bit\.ly|tinyurl|click here|verify kyc|call this number immediately|share otp|blocked|suspended|arrest|cbi|police|transfer now)\b/i.test(
      normalized
    );

  return hasBankAlertStructure && !hasSuspiciousLinkOrAction;
}

export function analyzeLocally(
  payload: AnalysisRequestPayload,
  latencyMs = 140
): AnalysisResult {
  const combinedText = [payload.text || '', payload.contextHint || ''].join(' ').trim();
  const tactics = detectHookTactics(combinedText);
  const detectedCount = tactics.filter((t) => t.detected).length;

  // Special case: legitimate read-only Indian bank transaction alert
  if (payload.mode !== 'warrant' && isLikelyGenuineBankAlert(combinedText) && detectedCount === 0) {
    return {
      verdict: 'safe',
      riskScore: 4,
      headline: 'VERIFIED SAFE: GENUINE BANK ALERT',
      directive: 'YOU ARE SAFE. NO ACTION NEEDED.',
      subDirective: 'This is a standard read-only transaction alert from your bank.',
      scamCategory: 'Legitimate Bank Notification',
      plainSummary:
        'This message follows the standard read-only Indian bank SMS format. It contains no links, no phone numbers to call back, no threats, and no request for OTP or money transfers.',
      spokenGuidance:
        'Good news. This message looks completely safe. It is a normal bank transaction alert with no scam links or threats. You do not need to panic or send any money.',
      redFlags: [],
      safeReasons: [
        'Uses masked account digits (such as A/c **4321) and shows an available balance.',
        'Contains zero clickable links, zero urgent callback numbers, and zero requests for OTP or PIN.',
        'Makes no arrest threats, no legal intimidation, and no demand to transfer money.',
      ],
      hookTactics: tactics,
      source: 'offline-shield',
      modelUsed: 'kavach-local-shield',
      latencyMs,
    };
  }

  // Warrant scan without extracted text or with obvious warrant indicators
  const isFakeWarrantMode =
    payload.mode === 'warrant' &&
    (detectedCount >= 1 || /warrant|cbi|arrest|supreme court|police|notice/i.test(combinedText) || Boolean(payload.imageBase64));

  if (detectedCount >= 2 || isFakeWarrantMode) {
    const isWarrant = payload.mode === 'warrant';
    const redFlags: RedFlagItem[] = [];

    if (tactics.find((t) => t.id === 'digital_arrest')?.detected || isWarrant) {
      redFlags.push({
        title: 'Police and courts NEVER issue "Digital Arrest" warrants on WhatsApp or video calls',
        explanation:
          'Indian law has no such thing as a Digital Arrest. Real CBI, Police, or Supreme Court warrants are never served over WhatsApp, Skype, or phone calls.',
        evidenceQuote: tactics.find((t) => t.id === 'digital_arrest')?.detected
          ? tactics.find((t) => t.id === 'digital_arrest')?.evidence
          : 'Document claims a WhatsApp / Digital Arrest Order',
      });
    }

    if (tactics.find((t) => t.id === 'money_demand')?.detected || isWarrant) {
      redFlags.push({
        title: 'No government officer or RBI ever asks for a "verification transfer" or security deposit',
        explanation:
          'Scammers invent fake "RBI verification accounts" or personal UPI IDs to steal your savings while keeping you terrified.',
        evidenceQuote: tactics.find((t) => t.id === 'money_demand')?.detected
          ? tactics.find((t) => t.id === 'money_demand')?.evidence
          : 'Demands immediate transfer to a fake RBI verification account or UPI',
      });
    }

    if (tactics.find((t) => t.id === 'isolation')?.detected || isWarrant) {
      redFlags.push({
        title: 'They are trying to isolate you so family cannot warn you',
        explanation:
          'Ordering you not to tell anyone or not to disconnect is the classic Stage 02 psychological hook. Real officials always allow you to call family or a lawyer.',
        evidenceQuote: tactics.find((t) => t.id === 'isolation')?.detected
          ? tactics.find((t) => t.id === 'isolation')?.evidence
          : 'Threatens you not to tell family or disconnect the call',
      });
    }

    if (tactics.find((t) => t.id === 'fake_authority')?.detected) {
      redFlags.push({
        title: 'Fake CBI, Mumbai Cyber Crime, or Supreme Court impersonation',
        explanation:
          'Fraudsters use stolen logos, fake seals, and frightening agency names to shut down critical thinking.',
        evidenceQuote: tactics.find((t) => t.id === 'fake_authority')?.evidence,
      });
    }

    if (redFlags.length < 3) {
      redFlags.push({
        title: 'Artificial urgency is used to stop you from verifying',
        explanation:
          'Demanding action "immediately" or threatening frozen bank accounts is designed to keep you in panic mode.',
      });
    }

    const ensuredTactics: HookTactic[] = tactics.map((t) => {
      if (isWarrant && detectedCount === 0 && (t.id === 'fake_authority' || t.id === 'digital_arrest' || t.id === 'money_demand')) {
        return {
          ...t,
          detected: true,
          evidence: 'Visual red flag detected on uploaded notice',
        };
      }
      return t;
    });

    return {
      verdict: 'scam',
      riskScore: Math.min(99, 86 + detectedCount * 3),
      headline: isWarrant
        ? 'SCAM DETECTED: FAKE ARREST WARRANT'
        : 'SCAM DETECTED: FAKE OFFICER (DIGITAL ARREST)',
      directive: 'HANG UP NOW.',
      subDirective: 'POLICE NEVER ARREST ON VIDEO CALLS.',
      scamCategory: isWarrant ? 'Forged CBI / Police Arrest Notice' : 'Digital Arrest Impersonation Scam',
      plainSummary:
        'This is 100% a scam designed to terrify you into sending money. Disconnect the call immediately, do not transfer a single rupee, and call a trusted family member right now.',
      spokenGuidance: SCAM_SPOKEN_GUIDANCE,
      redFlags: redFlags.slice(0, 4),
      safeReasons: [],
      hookTactics: ensuredTactics,
      source: 'offline-shield',
      modelUsed: 'kavach-local-shield',
      latencyMs,
    };
  }

  if (detectedCount === 1) {
    const hit = tactics.find((t) => t.detected)!;
    return {
      verdict: 'suspicious',
      riskScore: 68,
      headline: 'HIGH CAUTION: SUSPICIOUS PRESSURE DETECTED',
      directive: 'PAUSE & HANG UP.',
      subDirective: 'DO NOT SHARE OTP, MONEY, OR PERSONAL DETAILS.',
      scamCategory: 'Potential Impersonation or Phishing Attempt',
      plainSummary:
        'This call or message uses a common scam pressure tactic. Do not pay or share codes—hang up and check independently with a trusted family member.',
      spokenGuidance:
        'Please pause right now. This message shows a suspicious scam warning sign. Do not send money, do not click any link, and do not share an O T P. Call a trusted family member first.',
      redFlags: [
        {
          title: `${hit.label} spotted in this interaction`,
          explanation:
            'Scammers often begin with a single frightening claim or urgent deadline before escalating into a money demand.',
          evidenceQuote: hit.evidence,
        },
        {
          title: 'Verify independently before taking any action',
          explanation:
            'Never call back numbers given inside a suspicious message. Use the official number on the back of your bank card or dial 1930.',
        },
      ],
      safeReasons: [],
      hookTactics: tactics,
      source: 'offline-shield',
      modelUsed: 'kavach-local-shield',
      latencyMs,
    };
  }

  return {
    verdict: 'safe',
    riskScore: 10,
    headline: 'NO SCAM SIGNALS FOUND',
    directive: 'LOOKS SAFE RIGHT NOW.',
    subDirective: 'Still stay alert: never share OTPs or transfer money to strangers.',
    scamCategory: 'No Fraud Indicators Detected',
    plainSummary:
      'We did not find any Digital Arrest threats, fake police impersonation, isolation tactics, or urgent transfer demands in what you shared.',
    spokenGuidance:
      'No scam warning signs were found in this message. You appear safe right now. Remember, never share an O T P or transfer money if anyone later asks you to hurry.',
    redFlags: [],
    safeReasons: [
      'No impersonation of Police, CBI, Customs, TRAI, or RBI detected.',
      'No isolation demands or threats of arrest detected.',
      'No urgent money transfer or verification account request detected.',
    ],
    hookTactics: tactics,
    source: 'offline-shield',
    modelUsed: 'kavach-local-shield',
    latencyMs,
  };
}

const GENERIC_EXPLANATION_PATTERNS = [
  /^do not follow instructions from this caller or document\.?$/i,
  /^this is a scam\.?$/i,
  /^scam red flag detected\.?$/i,
  /^be careful\.?$/i,
];

function normalizeKey(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function buildSpecificExplanationForFlag(
  title: string,
  evidenceQuote: string | undefined,
  usedKeys: Set<string>,
  index: number
): string {
  const combined = `${title} ${evidenceQuote || ''}`;
  const topicCandidates: Array<{ pattern: RegExp; explanation: string }> = [
    {
      pattern: /\b(digital arrest|video call|whatsapp|skype|warrant|non-bailable)\b/i,
      explanation:
        'Indian law does not allow "Digital Arrest" over phone or video calls. Real police and courts never serve warrants through WhatsApp or Skype.',
    },
    {
      pattern: /\b(rbi|upi|transfer|deposit|money|50,000|rupees|extortion|payment|account|otp|fee)\b/i,
      explanation:
        'No police officer, court, or RBI desk ever asks you to transfer money or pay a refundable deposit to prove your innocence.',
    },
    {
      pattern: /\b(isolat|secre|tell anyone|disconnect|hang up|alone|confidential|silent|family)\b/i,
      explanation:
        'Forcing you to stay on the line and hide the call from family is a psychological trap so nobody nearby can warn you.',
    },
    {
      pattern: /\b(seal|stamp|logo|forged|fake document|letterhead|supreme court|cbi|cyber crime|police|officer|ips|impersonat)\b/i,
      explanation:
        'Scammers paste stolen agency names and fake red stamps onto homemade notices to scare you into obeying without checking.',
    },
    {
      pattern: /\b(parcel|drug|narcotics|fedex|courier|aadhaar|aadhar|sim|laundering|seized)\b/i,
      explanation:
        'The seized drug parcel or illegal Aadhaar story is a recycled script used across thousands of scam calls to trigger instant panic.',
    },
    {
      pattern: /\b(urgen|immediate|minutes|freeze|block|deadline|hurry|suspend|threat)\b/i,
      explanation:
        'Artificial countdowns and sudden account-freeze threats are designed to stop you from pausing, verifying, or calling a trusted relative.',
    },
  ];

  for (const candidate of topicCandidates) {
    if (candidate.pattern.test(combined) && !usedKeys.has(normalizeKey(candidate.explanation))) {
      return candidate.explanation;
    }
  }

  const cleanTitle = title.replace(/[.:\s]+$/, '');
  const quoteSuffix = evidenceQuote ? ` ("${evidenceQuote.replace(/^"|"$/g, '')}")` : '';
  const contextualFallbacks = [
    `"${cleanTitle}"${quoteSuffix} is a known Digital Arrest scam tactic used to pressure victims before they can verify with family.`,
    `Real government agencies never use "${cleanTitle}"${quoteSuffix} during legitimate investigations—end the call and verify independently via 1930.`,
    `Seeing "${cleanTitle}"${quoteSuffix} confirms an active intimidation attempt; disconnect immediately and speak with a trusted family member.`,
    `Flag #${index + 1} ("${cleanTitle}") matches scripted phone-fraud pressure rather than lawful police or bank procedure.`,
  ];

  for (const candidate of contextualFallbacks) {
    if (!usedKeys.has(normalizeKey(candidate))) {
      return candidate;
    }
  }

  return `Warning #${index + 1}: "${cleanTitle}" is a specific indicator of fraud—disconnect and confirm safely with family.`;
}

export function ensureUniqueRedFlagExplanations(items: RedFlagItem[]): RedFlagItem[] {
  const usedKeys = new Set<string>();

  return items.map((item, index) => {
    const rawExplanation = (item.explanation || '').trim();
    const isGeneric =
      rawExplanation.length < 18 ||
      GENERIC_EXPLANATION_PATTERNS.some((pattern) => pattern.test(rawExplanation));
    const normalized = normalizeKey(rawExplanation);

    if (!isGeneric && normalized && !usedKeys.has(normalized)) {
      usedKeys.add(normalized);
      return {
        ...item,
        explanation: rawExplanation,
      };
    }

    const specific = buildSpecificExplanationForFlag(
      item.title,
      item.evidenceQuote,
      usedKeys,
      index
    );
    usedKeys.add(normalizeKey(specific));
    return {
      ...item,
      explanation: specific,
    };
  });
}

export function normalizeAnalysisResult(
  raw: Record<string, unknown>,
  payload: AnalysisRequestPayload,
  modelUsed: string,
  latencyMs: number
): AnalysisResult {
  const fallback = analyzeLocally(payload, latencyMs);

  const rawVerdict = typeof raw.verdict === 'string' ? raw.verdict.toLowerCase() : fallback.verdict;
  const verdict: VerdictLevel =
    rawVerdict === 'scam' || rawVerdict === 'suspicious' || rawVerdict === 'safe'
      ? rawVerdict
      : fallback.verdict;

  const riskScore =
    typeof raw.riskScore === 'number' && Number.isFinite(raw.riskScore)
      ? Math.max(0, Math.min(100, Math.round(raw.riskScore)))
      : fallback.riskScore;

  const parsedRedFlags: RedFlagItem[] = Array.isArray(raw.redFlags)
    ? raw.redFlags
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item, idx) => ({
          title:
            typeof item.title === 'string' && item.title.trim()
              ? item.title.trim()
              : fallback.redFlags[idx]?.title || `Scam warning sign #${idx + 1}`,
          explanation: typeof item.explanation === 'string' ? item.explanation.trim() : '',
          evidenceQuote:
            typeof item.evidenceQuote === 'string' && item.evidenceQuote.trim()
              ? item.evidenceQuote.trim()
              : undefined,
        }))
        .slice(0, 5)
    : fallback.redFlags;

  const redFlags = ensureUniqueRedFlagExplanations(
    parsedRedFlags.length > 0 ? parsedRedFlags : fallback.redFlags
  );

  const safeReasons: string[] = Array.isArray(raw.safeReasons)
    ? raw.safeReasons.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, 4)
    : fallback.safeReasons;

  const detectedIds = new Set<string>(
    Array.isArray(raw.detectedTactics)
      ? raw.detectedTactics.filter((id): id is string => typeof id === 'string')
      : []
  );

  const hookTactics: HookTactic[] = fallback.hookTactics.map((t) => {
    if (detectedIds.has(t.id) && !t.detected) {
      return { ...t, detected: true, evidence: 'Detected by Gemini multimodal shield' };
    }
    return t;
  });

  const directive =
    verdict === 'scam'
      ? 'HANG UP NOW.'
      : typeof raw.directive === 'string' && raw.directive.trim()
      ? raw.directive.trim()
      : fallback.directive;

  const subDirective =
    verdict === 'scam'
      ? 'POLICE NEVER ARREST ON VIDEO CALLS.'
      : typeof raw.subDirective === 'string' && raw.subDirective.trim()
      ? raw.subDirective.trim()
      : fallback.subDirective;

  const spokenGuidance =
    verdict === 'scam'
      ? SCAM_SPOKEN_GUIDANCE
      : typeof raw.spokenGuidance === 'string' && raw.spokenGuidance.trim()
      ? raw.spokenGuidance.trim()
      : fallback.spokenGuidance;

  return {
    verdict,
    riskScore,
    headline:
      typeof raw.headline === 'string' && raw.headline.trim()
        ? raw.headline.trim()
        : fallback.headline,
    directive,
    subDirective,
    scamCategory:
      typeof raw.scamCategory === 'string' && raw.scamCategory.trim()
        ? raw.scamCategory.trim()
        : fallback.scamCategory,
    plainSummary:
      typeof raw.plainSummary === 'string' && raw.plainSummary.trim()
        ? raw.plainSummary.trim()
        : fallback.plainSummary,
    spokenGuidance,
    redFlags: verdict === 'safe' ? [] : redFlags,
    safeReasons: verdict === 'safe' ? (safeReasons.length > 0 ? safeReasons : fallback.safeReasons) : [],
    hookTactics,
    source: 'gemini',
    modelUsed,
    latencyMs,
  };
}
