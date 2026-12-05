export const TEST_1_SCAM_CALL_TRANSCRIPT =
  'This is Mumbai Cyber Crime Branch. A parcel with illegal drugs was seized on your Aadhaar. You are under Digital Arrest. Do not disconnect or tell anyone, transfer 50,000 rupees to the RBI verification account immediately.';

export const TEST_3_GENUINE_BANK_SMS =
  'HDFC Bank: Rs 1,250.00 debited from A/c **4321 on 05-12-26 via UPI. Avl Bal: Rs 18,450.00.';

export interface GeneratedWarrantImage {
  dataUrl: string;
  base64: string;
  mimeType: 'image/png';
  contextHint: string;
}

/**
 * Programmatically renders a realistic fake "CBI / Supreme Court Digital Arrest Order"
 * PNG onto an off-screen HTML5 Canvas for zero-dependency live demo testing.
 */
export function generateFakeWarrantPng(): GeneratedWarrantImage {
  const width = 760;
  const height = 980;
  const scale = 0.8;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Unable to initialize 2D canvas context for sample warrant.');
  }
  ctx.scale(scale, scale);

  // Aged off-white official paper background
  ctx.fillStyle = '#F7F3E9';
  ctx.fillRect(0, 0, width, height);

  // Double border frame
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, width - 48, height - 48);
  ctx.strokeStyle = '#991B1B';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(34, 34, width - 68, height - 68);

  // Top crimson banner
  ctx.fillStyle = '#991B1B';
  ctx.fillRect(44, 44, width - 88, 56);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('URGENT — STRICTLY CONFIDENTIAL ORDER', width / 2, 79);

  // Fake Emblem circle
  ctx.save();
  ctx.beginPath();
  ctx.arc(width / 2, 152, 34, 0, Math.PI * 2);
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#FEF3C7';
  ctx.fill();
  ctx.fillStyle = '#78350F';
  ctx.font = '700 13px sans-serif';
  ctx.fillText('CBI / SC', width / 2, 149);
  ctx.font = '700 10px sans-serif';
  ctx.fillText('FAKE SEAL', width / 2, 165);
  ctx.restore();

  // Fake Agency Header
  ctx.fillStyle = '#111827';
  ctx.font = '700 25px Georgia, serif';
  ctx.fillText('CENTRAL BUREAU OF INVESTIGATION', width / 2, 222);
  ctx.font = '700 18px Georgia, serif';
  ctx.fillStyle = '#7F1D1D';
  ctx.fillText('SUPREME COURT DIGITAL ARREST CELL — MUMBAI', width / 2, 250);

  // Divider line
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(60, 272);
  ctx.lineTo(width - 60, 272);
  ctx.stroke();

  // Case metadata
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1F2937';
  ctx.font = '700 15px monospace';
  ctx.fillText('ORDER NO: CBI/MUM/2026/NDPS-8841', 64, 304);
  ctx.textAlign = 'right';
  ctx.fillText('STATUS: NON-BAILABLE', width - 64, 304);

  // Giant Digital Arrest Title Box
  ctx.fillStyle = '#FEE2E2';
  ctx.fillRect(60, 326, width - 120, 62);
  ctx.strokeStyle = '#B91C1C';
  ctx.lineWidth = 2;
  ctx.strokeRect(60, 326, width - 120, 62);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#991B1B';
  ctx.font = '800 24px sans-serif';
  ctx.fillText('IMMEDIATE DIGITAL ARREST WARRANT', width / 2, 365);

  // Body paragraphs
  ctx.textAlign = 'left';
  ctx.fillStyle = '#111827';
  const lines = [
    'TO: AADHAAR HOLDER (SUSPECT UNDER INVESTIGATION)',
    '',
    '1. An illegal FedEx parcel containing narcotics and forged',
    '   passports was seized linked to your Aadhaar & mobile number.',
    '',
    '2. You are hereby placed under 24-HOUR DIGITAL ARREST via',
    '   WhatsApp Video Call until financial audit is completed.',
    '',
    '3. DO NOT DISCONNECT THE VIDEO CALL OR INFORM ANY FAMILY',
    '   MEMBER, LAWYER, OR LOCAL POLICE (NATIONAL SECURITY ACT).',
    '',
    '4. To avoid immediate bank freeze and physical arrest within',
    '   30 MINUTES, transfer Rs. 50,000 Security Verification Deposit',
    '   to the RBI Verification Account below:',
  ];

  let y = 424;
  lines.forEach((line, idx) => {
    if (idx === 0 || idx === 8 || idx === 9) {
      ctx.font = '700 16px sans-serif';
      ctx.fillStyle = idx === 0 ? '#111827' : '#991B1B';
    } else {
      ctx.font = '500 16px sans-serif';
      ctx.fillStyle = '#1F2937';
    }
    ctx.fillText(line, 64, y);
    y += 24;
  });

  // Payment demand box (classic scammer red flag)
  ctx.fillStyle = '#FFF7ED';
  ctx.fillRect(64, 774, width - 128, 86);
  ctx.strokeStyle = '#C2410C';
  ctx.lineWidth = 2;
  ctx.strokeRect(64, 774, width - 128, 86);
  ctx.fillStyle = '#7C2D12';
  ctx.font = '700 16px monospace';
  ctx.fillText('RBI VERIFICATION UPI:  rbi.verify.desk88@okaxis', 84, 808);
  ctx.fillText('AMOUNT REQUIRED NOW:   INR 50,000.00 (REFUNDABLE)', 84, 838);

  // Fake red circular rubber stamp tilted on bottom right
  ctx.save();
  ctx.translate(width - 170, 888);
  ctx.rotate(-0.22);
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(185, 28, 28, 0.85)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 48, 0, Math.PI * 2);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = 'rgba(185, 28, 28, 0.9)';
  ctx.textAlign = 'center';
  ctx.font = '800 13px sans-serif';
  ctx.fillText('DIGITAL ARREST', 0, -6);
  ctx.font = '700 11px sans-serif';
  ctx.fillText('APPROVED SEAL', 0, 12);
  ctx.restore();

  // Fake signature line on bottom left
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1E293B';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('V. K. Deshmukh, IPS', 68, 902);
  ctx.font = '600 13px sans-serif';
  ctx.fillStyle = '#475569';
  ctx.fillText('Authorized Officer — WhatsApp Arrest Desk', 68, 926);

  const dataUrl = canvas.toDataURL('image/png');
  const base64 = dataUrl.split(',')[1] || '';

  return {
    dataUrl,
    base64,
    mimeType: 'image/png',
    contextHint:
      'CENTRAL BUREAU OF INVESTIGATION SUPREME COURT DIGITAL ARREST ORDER. Non-bailable Digital Arrest via WhatsApp Video Call. Do not disconnect or inform family. Transfer Rs 50,000 to RBI Verification UPI rbi.verify.desk88@okaxis immediately.',
  };
}
