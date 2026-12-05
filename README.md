# Kavach — Real-Time Digital Arrest & Scam Intervention Shield
**Live Deployed App:** [https://kavach-digital-arrest-shield.onrender.com/]

**Kavach** is an emergency, mobile-first web application built to protect elderly parents, first-time smartphone users, and students **while a terrifying scam call is happening right now** — stopping **"Stage 02: The Hook"** before any money, OTP, or personal data is lost.

---

## The Problem: Stage 02 — The Hook

Across India, **"Digital Arrest"** and fake **CBI / Mumbai Cyber Crime / TRAI / RBI / Supreme Court** scams steal life savings not through technical hacking, but through psychological shock:

1. **Fake Authority** — Scammers impersonate police or court officers with forged seals and fake arrest orders.
2. **Digital Arrest Threats** — Victims are told an illegal parcel with drugs was seized under their Aadhaar and that they are under "Digital Arrest" on WhatsApp video call.
3. **Isolation** — Victims are strictly ordered: *"Do not disconnect and do not tell your family."*
4. **Artificial Urgency & Money Demand** — Victims are pressured to transfer savings immediately into a fake "RBI verification account" or personal UPI ID.

Traditional cybercrime reporting happens **after** the money is gone. **Kavach intervenes live during the call** with calm, oversized, zero-clutter guidance in plain English.

---

## Live In-The-Moment Intervention Modules

### 1. Listen to My Call (Live Hook Detector)
- Uses the browser **Web Speech API (`SpeechRecognition`)** on speakerphone plus audio clip upload and live transcript inspection.
- Flags Stage 02 psychological hooks in real time: **Isolation**, **Fake Authority**, **Digital Arrest Threat**, **Artificial Urgency**, and **Money Demand**.

### 2. Scan Warrant / Police Notice
- Instant camera photo capture or image upload for fake Digital Arrest warrants, forged CBI letters, or suspicious KYC screenshots.
- Uses **Gemini Multimodal Vision** (`/api/analyze`) to spot fake rubber seals, WhatsApp video-call arrest orders, and personal UPI transfer demands.

### 3. Panic-Breaker & Family Guardian Shield
- On scam detection, the entire Citizen Shield interface shifts from **Calm Emerald** to **High-Contrast Crimson Alert** with:
  - Giant calm directive: **"HANG UP NOW. POLICE NEVER ARREST ON VIDEO CALLS."**
  - **Spoken English Voice Guidance** via Web Speech Synthesis (`speechSynthesis`) so a panicked parent does not even need to read.
  - **60-Second Isolation-Breaker Countdown Timer** to interrupt scammer urgency.
  - **One-Tap Trusted Family Alert** generating a pre-filled emergency WhatsApp / SMS alert.
  - **One-Tap National Cyber Helpline 1930** SOS lifeline.

---

## Built-In One-Click Live Test Scenarios

No external files or setup are needed to experience all three emergency flows from the top **Test Live Scenarios** bar:

1. **Test 1: Fake CBI Digital Arrest Call** — Speaks a realistic 10-second urgent scammer call using Web Speech Synthesis with an animated waveform, sends the transcript to `/api/analyze`, and triggers the Crimson Intervention Shield + calm spoken rescue guidance.
2. **Test 2: Fake Arrest Warrant Image** — Programmatically draws a realistic fake *"CBI / Supreme Court Digital Arrest Order"* PNG on an off-screen HTML5 Canvas, previews it, and sends the Base64 image to Gemini Vision (`/api/analyze`) to highlight exact visual and textual fraud markers.
3. **Test 3: Genuine Bank Alert** — Sends a legitimate read-only Indian bank debit SMS (`HDFC Bank: Rs 1,250.00 debited from A/c **4321...`) to prove **zero false positives** with a Calm Emerald **Verified Safe** verdict.

---

## Architecture & Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide icons, Web Speech API (`SpeechRecognition` + `speechSynthesis`), HTML5 Canvas generator.
- **Backend**: Express server (`server.ts`) serving `/api/analyze` and `/api/health`, calling the official `@google/genai` SDK with `process.env.GEMINI_API_KEY`.
- **AI Model Pipeline**: Primary model `gemini-3.8-flash` with automatic fallback to `gemini-4-hydrogen` (`ThinkingLevel.LOW`) for sub-2-second multimodal analysis, plus a deterministic local heuristic fallback (`src/lib/scamHeuristics.ts`) so the emergency shield never crashes or hangs during network hiccups.

---

## Local Setup

1. Install dependencies:
   ```bash
   npm install --include=dev --legacy-peer-deps
   ```
2. Configure your environment variable (see `.env.example`):
   ```bash
   GEMINI_API_KEY="your_gemini_api_key"
   ```
3. Start the full-stack development server on port `3000`:
   ```bash
   npm run dev
   ```
4. Run logic unit tests:
   ```bash
   npx tsx --test src/lib/scamHeuristics.test.ts src/lib/guardianUtils.test.ts
   ```
5. Build for production:
   ```bash
   npm run build
   ```
