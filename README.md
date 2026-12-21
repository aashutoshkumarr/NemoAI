<p align="center">
  <img src="./docs/banner.png" alt="Nemo AI — Your Money, Understood." width="100%" />
</p>

<h1 align="center">Nemo AI — Your Money, Understood.</h1>

<p align="center">
  A calm, voice-first <strong>AI Personal Finance Companion</strong> built with React Native (Expo SDK 58), Node.js, Gemini AI, and Supabase.<br/>
  <em>Nemo doesn’t just tell you what to do — Nemo helps you do it, with your permission.</em>
</p>

<p align="center">
  <img alt="Expo SDK" src="https://img.shields.io/badge/Expo-SDK%2058-0F4C5C?style=for-the-badge&logo=expo&logoColor=white" />
  <img alt="React Native" src="https://img.shields.io/badge/React%20Native-0.88-2A9D8F?style=for-the-badge&logo=react&logoColor=white" />
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-Express-1E7A6F?style=for-the-badge&logo=nodedotjs&logoColor=white" />
  <img alt="Gemini AI" src="https://img.shields.io/badge/Gemini%20AI-Backend%20Only-E07A5F?style=for-the-badge&logo=googlegemini&logoColor=white" />
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" />
  <img alt="Expo Doctor" src="https://img.shields.io/badge/Expo%20Doctor-20%2F20%20Passed-1D8F6E?style=for-the-badge" />
  <a href="https://github.com/aashutoshkumarr/NemoAI/actions/workflows/ci.yml"><img alt="CI Status" src="https://github.com/aashutoshkumarr/NemoAI/actions/workflows/ci.yml/badge.svg?style=for-the-badge" /></a>
</p>

<p align="center">
  <a href="#why-nemo-ai-stands-out"><strong>Overview</strong></a> ·
  <a href="#-try-asking-nemo-interactive"><strong>Try Asking Nemo</strong></a> ·
  <a href="#-screen-by-screen-explorer"><strong>Explore Screens</strong></a> ·
  <a href="#system-architecture"><strong>Architecture</strong></a> ·
  <a href="#quick-start"><strong>Quick Start</strong></a> ·
  <a href="#-frequently-asked-questions"><strong>FAQ</strong></a>
</p>

> [!TIP]
> **Works immediately with zero setup keys!** Nemo AI ships in an offline-first dual mode with realistic seed data, instant demo access, and a grounded local AI engine — plug in `GEMINI_API_KEY` or Supabase anytime to go live in the cloud.

---

## Visual Identity & Companion

<table>
  <tr>
    <td align="center" width="50%">
      <img src="./assets/mascot/nemo.png" alt="Nemo AI Mascot" width="220" /><br/>
      <strong>Nemo Companion Mascot</strong><br/>
      <sub>5 dynamic moods (happy, thoughtful, encouraging, listening, speaking), pulsing voice rings & spring tap reactions</sub>
    </td>
    <td align="center" width="50%">
      <img src="./assets/images/icon.png" alt="Nemo AI App Icon" width="220" /><br/>
      <strong>Mobile App Icon</strong><br/>
      <sub>Adaptive Android icon & splash emblem · Swap <code>assets/mascot/nemo.png</code> anytime to update globally</sub>
    </td>
  </tr>
</table>

---

## Why Nemo AI Stands Out

- **Deterministic Math, Zero Hallucinations** — Every balance, safe-to-spend daily allowance, trend comparison, and health score point is calculated deterministically. AI explains real recorded figures instead of inventing numbers.
- **Permission-First Nemo Actions** — Natural **English & Hinglish** commands (e.g. *"Eating out ka budget ₹3,000 kar do"*, *"Nemo, meri salary aaj receive hui hai"*) generate **Before → Proposed** impact cards requiring explicit confirmation — complete with **Confetti** and one-tap **Undo**.
- **Voice-First Financial Onboarding** — 7 guided spoken questions (`expo-speech`), auto-saved draft progress, pay frequency, EMI repayments, multi-select goals & challenges, and **optional direct PDF bank statement upload** right inside onboarding.
- **Offline-First Dual Mode** — Works immediately out of the box with `AsyncStorage` persistence and a grounded local AI engine. Plug in `GEMINI_API_KEY` or Supabase credentials anytime for live cloud AI and PostgreSQL sync.

---

## User Journey Flow

```mermaid
flowchart LR
    A["Splash & Intro\n(Instant Demo / Auth)"] --> B["Quick Profile\n(Name · Age · Job)"]
    B --> C["Voice-First Onboarding\n(7 Spoken Qs + Auto-Save)"]
    C --> D["Optional PDF Sync\n(Extract · Review · Summary)"]
    D --> E["Home Dashboard\n(12 Modules + Health Ring)"]
    E --> F["Activity\n(CRUD · 7D/30D/All · CSV)"]
    E --> G["Nemo AI Companion\n(Hinglish · Voice · Actions)"]
    E --> H["Plans & Coach\n(Afford Check · What-If)"]
    E --> I["Profile & Settings\n(INR/USD · OS Alerts · Privacy)"]
```

---

## System Architecture

```mermaid
flowchart TB
    subgraph Mobile["Android Mobile App — React Native + Expo SDK 58"]
        SCREENS["11 Screens · 5 Bottom Tabs\n(Home · Activity · Nemo · Plans · Profile)"]
        FX["Pure RN Animated FX\n(HealthScoreRing · ShimmerHero · Confetti · WeeklyBars)"]
        CTX["AppContext\n(Atomic State + Undo Stack + Auto-Migration)"]
        FIN_C["financeService.js\n(Deterministic Math + Affordability + Pulse)"]
        AI_C["aiService.js\n(Follow-Up Context + Local Fallback Engine)"]
        VOICE["expo-speech (TTS) · expo-haptics · expo-notifications"]
        EXPORT["exportService.js (CSV & Financial Report Share)"]
        LOCAL["AsyncStorage (Offline Persistence)"]
    end

    subgraph API["Node.js + Express Backend (backend/)"]
        SRV["server.js"]
        ENG["financeEngine.js"]
        GEM["geminiService.js\n(GEMINI_API_KEY Server-Only)"]
        PDF["pdfParser.js\n(multer v2 + pdf-parse)"]
    end

    subgraph Cloud["Optional Cloud Services"]
        GEMINI["Google Gemini REST API"]
        SUPA["Supabase (Auth · PostgreSQL + RLS · Storage)"]
    end

    SCREENS --> CTX
    FX --> SCREENS
    CTX --> FIN_C
    CTX --> LOCAL
    CTX --> VOICE
    SCREENS --> EXPORT
    SCREENS --> AI_C
    AI_C -->|"POST /api/chat"| SRV
    SCREENS -->|"POST /api/statements/parse"| SRV
    SRV --> ENG
    SRV --> GEM
    SRV --> PDF
    GEM --> GEMINI
    CTX -.->|"Optional .env"| SUPA
    SRV -.->|"Optional .env"| SUPA
```

---

## Permission-First Action Flow

```mermaid
sequenceDiagram
    actor User
    participant Chat as ChatScreen
    participant AI as AI Engine
    participant Ctx as AppContext (Atomic)

    User->>Chat: "Eating out ka budget ₹3,000 kar do"
    Chat->>AI: Message + live context + last 4 turns
    AI-->>Chat: Reply + pendingAction (requiresConfirmation: true)
    Chat-->>User: Show Before (₹6,000) → Proposed (₹3,000) + Impact
    User->>Chat: Tap Confirm & Apply
    Chat->>Ctx: confirmChatAction() [single atomic update]
    Ctx-->>User: Confetti + Haptic + Undo pill + Live dashboard sync
    opt Reversible Trust
        User->>Chat: Tap Undo
        Chat->>Ctx: undoChatAction() → restores ₹6,000 cleanly
    end
```

---

## Complete Feature Suite

| Area | Highlights |
|---|---|
| **Home Dashboard (12 Modules)** | Shimmer Hero Card, animated glowing **Health Score Ring** with **Explainable Score Breakdown & Emergency Runway**, smooth count-up balance, `ACTUAL` / `CALCULATED` / `EST.` badges, **Daily Money Pulse** (real week-over-week comparison), 7-Day Spending Bar Chart, Cash Flow & Net Worth, Expense Breakdown, Monthly Budget, Savings Goals, Recurring Subscriptions & Next Reminder |
| **Voice-First Onboarding** | 7 spoken questions (`expo-speech`, mute toggle), natural English/Hinglish answer extraction, auto-saved draft progress, Pay Frequency, Debt & EMI, multi-select Goals & Challenges, optional **Direct PDF Upload**, and full Review & Edit |
| **Bank Statement PDF** | Document picker (`expo-document-picker`), processing status, `DD/MM/YYYY` & `MM/DD/YYYY` date normalization, extracted financial summary (`INCOME` / `EXPENSES` / `NET`), editable categories (incl. `Subscriptions`), and batch ledger import |
| **Nemo AI Companion** | 5 contextual moods, interactive tap-to-react spring bounce, multi-turn follow-up resolution (*"lower that budget to 1000"*), grounded answers for subscriptions / overspending / 50-30-20 / expense reduction / commitments, spoken voice replies, **multi-conversation history** (view, resume, create, delete) |
| **Nemo Actions** | Permission-gated `Before → Proposed` cards for logging transactions, updating budgets/income/savings, and creating goals — with **Confetti Burst** and atomic one-tap **Undo** |
| **Plans & Smart Tools** | **Can I Afford This?** impulse-buy guard (`Go for it` / `Think twice` / `Better to wait` + goal delay + `Skip & Save` / `Buy & Log`), **Smart Savings Coach**, **What-If Savings Simulator**, and category budgets |
| **Activity & Exports** | Full income/expense CRUD, search, type & `7D / 30D / All` filters, payment frequencies, **`Subscriptions`**, and native **CSV export** |
| **Notifications & Settings** | OS-level local reminder schedules (`expo-notifications`: daily budget check-in, weekly goal nudge, monthly summary) with tap-to-navigate + **`Send Test Alert (3s)`**, live **`INR (₹) / USD ($)`** switcher, profile & finances editor, **Share Financial Summary Report**, Privacy modal & backend health tester |

---

## Project Structure

```text
NemoAI/
├── assets/
│   ├── images/                # App icon & adaptive foreground
│   └── mascot/nemo.png        # Nemo companion character asset
├── docs/
│   ├── banner.png             # GitHub README hero banner
│   └── ARCHITECTURE.md        # Deep technical architecture & API guide
├── src/
│   ├── components/            # HealthScoreRing, ShimmerHeroCard, AnimatedNumber, ConfettiBurst, WeeklySpendingChart, NemoMascot, ErrorBoundary
│   ├── context/               # AppContext (atomic state, Undo, auto-migration)
│   ├── data/                  # Realistic demo seed data & starter threads
│   ├── navigation/            # AppNavigator (5 tabs + notification deep-linking)
│   ├── screens/               # 11 complete screens (Splash → Profile)
│   ├── services/              # financeService, aiService, voiceService, statementService, notificationService, exportService, hapticService, storageService, supabase
│   ├── theme/                 # Warm Cream & Deep Teal design tokens
│   └── utils/                 # INR/USD formatting, categories, frequencies
├── backend/
│   ├── routes/                # chat.js, statements.js, finance.js
│   ├── services/              # financeEngine.js, geminiService.js, pdfParser.js
│   └── server.js              # Express API server (multer v2, 0 vulnerabilities)
├── supabase/
│   └── schema.sql             # PostgreSQL schema + Row Level Security (RLS)
├── eas.json                   # Expo EAS Build config (preview = Android APK)
├── app.json                   # Expo SDK 58 app config & plugins
└── SETUP_AND_DEMO_GUIDE.md    # Setup, deployment & demo walkthrough script
```

---

## Quick Start

```bash
# 1. Install mobile dependencies & start Expo
npm install
npx expo start
# Or over tunnel (requires free Expo login):
npx expo login && npx expo start --tunnel

# 2. (Optional) Start live Node.js + Gemini backend
cd backend
npm install
cp .env.example .env      # add GEMINI_API_KEY (server-side only!)
npm run dev

# 3. Build standalone Android APK (Expo EAS)
npm install -g eas-cli
eas build --platform android --profile preview
```

### Environment Variables

- **Mobile (`.env`, public only):** `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_BACKEND_URL`
- **Backend (`backend/.env`, secret):** `PORT`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`

---

## Verification Status

- `npx expo-doctor`: **20/20 checks passed**
- Static audit (`src/` + `App.js`): **38 files, 0 issues**
- Android Hermes bundle: **1,101 modules, 3.5 MB, 0 errors**
- Backend dependencies: **0 vulnerabilities** (`multer@2.x`)

---

## Documentation

- [Architecture & API Guide](./docs/ARCHITECTURE.md)
- [Setup & Demo Walkthrough Script](./SETUP_AND_DEMO_GUIDE.md)
- [Contributing Guidelines](./CONTRIBUTING.md)

---

## About Nemo AI

**Most people earn a paycheck every month — yet still struggle to answer three simple questions:** *Where did my money go? How much can I safely spend today? And how do I hit my savings goals without feeling overwhelmed?*

**Nemo AI** was designed to solve that gap without turning personal finance into another spreadsheet. Instead of burying users under dense charts and endless forms, Nemo brings together a **calm, human-centered mobile experience**, **voice-first onboarding**, **bank statement intelligence**, and an **animated AI companion** that speaks your language (English & Hinglish) and always asks before taking action.

### Product Philosophy

1. **Clarity over Clutter** — Actual figures, calculated balances, and estimates are explicitly labeled so users always know what they are looking at.
2. **Trust by Design** — Every mutating AI action shows a clear `Before → Proposed` impact preview, requires explicit user confirmation, and supports instant one-tap `Undo`.
3. **Zero Hallucinated Finance** — A deterministic calculation engine owns the math; AI is strictly responsible for understanding intent, explaining real numbers, and guiding better habits.
4. **Built for Real Life** — Works seamlessly offline in dual mode, supports both **INR (`₹`)** and **USD (`$`)**, and upgrades cleanly when connected to a live Gemini backend and Supabase cloud database.

---

## Tech Stack Overview

| Layer | Technology |
|---|---|
| **Mobile App** | React Native `0.88`, Expo `SDK 58`, React Navigation (Stack + Bottom Tabs) |
| **Motion & Feedback** | Pure React Native `Animated` API, `expo-linear-gradient`, `expo-haptics` |
| **Voice & Alerts** | `expo-speech` (TTS), Android Keyboard STT, `expo-notifications` (Local OS Schedules) |
| **Backend API** | Node.js, Express, REST APIs, `multer@2.x`, `pdf-parse`, `cors`, `dotenv` |
| **AI Orchestration** | Google Gemini REST API (server-side only) + Grounded Local Fallback Engine |
| **Database & Storage** | Supabase (Auth, PostgreSQL with Row Level Security, Storage) + `AsyncStorage` |
| **Packaging & Delivery** | Expo EAS Build (Standalone Android APK) |

---

## Security & Privacy

- **No Client-Side Secrets:** `GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` never ship inside the mobile app or repository.
- **Row Level Security (RLS):** Every table in `supabase/schema.sql` restricts reads and writes strictly to `auth.uid() = user_id`.
- **Permission-First AI:** Budgets, goals, income, and transactions are never modified silently — explicit user approval is required every time.
- **Clean Dependency Tree:** Backend upgraded to `multer@2.x` with **0 known npm vulnerabilities**.

---

## Roadmap

- [ ] iOS TestFlight release & cross-platform verification
- [ ] Full real-time Supabase bidirectional sync (beyond auth & schema)
- [ ] OCR extraction for scanned/image-based bank statement PDFs
- [ ] On-device speech-to-text microphone button & additional regional languages
- [ ] Biometric app lock (`expo-local-authentication`) for extra privacy

---

## ⚡ Try Asking Nemo (Interactive)

Click any prompt below to preview how Nemo responds using **real recorded numbers** and **permission-first action cards**:

<details>
  <summary><strong>1. “Eating out ka budget ₹3,000 kar do”</strong> &nbsp;<sub>(Hinglish Budget Action)</sub></summary>

  <br/>

  **Nemo says:**
  > Great move! I can update your **Food** budget to **₹3,000**. Frees up **₹3,000/month** toward your savings goals. Please tap **Confirm** below before I apply this change.

  **Action Card Rendered:**
  | BEFORE | PROPOSED |
  | :---: | :---: |
  | `₹6,000` | **`₹3,000`** |

  - Tap **`Confirm & Apply`** → atomic update + Confetti burst + haptic feedback
  - Tap **`Undo`** → immediately restores `₹6,000`
  - Tap **`View updated Plans →`** → jumps straight to the updated budget bar
</details>

<details>
  <summary><strong>2. “How much am I spending on subscriptions?”</strong> &nbsp;<sub>(Grounded Q&amp;A + Follow-Up Memory)</sub></summary>

  <br/>

  **Nemo says:**
  > You have **2 recurring subscriptions** totaling **₹998/month** (₹11,976/year):
  > - Netflix Standard Plan: **₹649**
  > - Spotify & Cloud Storage: **₹349**
  >
  > Want me to set a tighter monthly Subscriptions budget?

  **Follow-up test:** Reply *“Lower that budget to 800”* — Nemo resolves *“that”* to **Subscriptions** automatically from conversation memory and renders a confirmation card!
</details>

<details>
  <summary><strong>3. “Nemo, meri salary aaj receive hui hai”</strong> &nbsp;<sub>(Smart Income Logging Without Repeating Numbers)</sub></summary>

  <br/>

  Even without typing the amount, Nemo pulls your saved monthly salary (`₹75,000`) from your profile and prepares a confirmation card:
  > Adds **+₹75,000** to your monthly inflow and recalculates your safe-to-spend balance.

  Tap **`Confirm & Apply`** to record it live in Activity & update Home immediately.
</details>

<details>
  <summary><strong>4. “How can I reduce my monthly expenses?”</strong> &nbsp;<sub>(Actionable Coaching)</sub></summary>

  <br/>

  **Nemo says:**
  > Your biggest flexible spending areas are:
  > - Shopping: **₹3,200**
  > - Food: **₹2,650**
  > - Subscriptions: **₹998**
  >
  > Trimming just **20%** saves **₹1,370/month** (**₹16,440/year**)!
</details>

<details>
  <summary><strong>5. “Mujhe ₹20,000 save karne hain. Help me plan.”</strong> &nbsp;<sub>(Smart Goal Creation)</sub></summary>

  <br/>

  **Nemo calculates a realistic plan:**
  - **3 months:** `₹6,667/month`
  - **4 months:** `₹5,000/month`

  Shows a `Create Savings Goal` confirmation card — approve once and it appears instantly inside **Plans & Goals**.
</details>

---

## 📱 Screen-by-Screen Explorer

<details>
  <summary><strong>Onboarding &amp; Auth (Splash · Login · Signup · Voice Onboarding)</strong></summary>

  - **Splash Screen** — Animated Nemo mascot, *“Your Money, Understood.”*, **Get Started**, **Sign in**, and **Explore Instant Demo** for zero-friction evaluation.
  - **Quick Profile (Signup/Login)** — Email authentication (Supabase-ready + local persistence), name, age, employment status, and occupation.
  - **Voice-First Financial Onboarding** — 7 guided spoken questions (`expo-speech`, mute toggle), natural English/Hinglish answer parsing, auto-saved progress draft, Pay Frequency, Monthly Debt & EMI, multi-select Goals & Challenges, optional **Direct PDF Bank Statement Upload**, and full Review & Edit.
</details>

<details>
  <summary><strong>Home Dashboard (12 Modules + Animated Health Ring)</strong></summary>

  - **Shimmer Hero Card** with smooth count-up balance, `ACTUAL` / `CALCULATED` / `EST.` badges, and glowing **`HealthScoreRing`**.
  - **Explainable Health Breakdown Modal** — tap the ring to see exact points for **Savings Rate**, **Debt-to-Income**, **Budget Discipline**, plus **Emergency Runway (months)** and a one-tap *Ask Nemo How to Improve →* button.
  - **Daily Money Pulse** — real week-over-week spending comparison (*“₹650 less on Food this week”*).
  - **7-Day Spending Bar Chart**, **Cash Flow & Net Worth**, **Spending Breakdown**, **Monthly Budget**, **Savings Goals**, **Recurring Subscriptions**, **Next Bill Reminder**, **Recent Activity**, and a floating **Talk to Nemo** button.
</details>

<details>
  <summary><strong>Activity &amp; Bank Statement PDF Sync</strong></summary>

  - **Activity Tab** — Full income/expense CRUD, search, type filter (`All` / `Expenses` / `Income`), time-period filter (`7D` / `30D` / `All`), payment frequencies, **`Subscriptions`** category, and one-tap native **CSV Export**.
  - **Bank Statement PDF** — Pick any PDF (`expo-document-picker`), view processing state, normalize both `DD/MM/YYYY` & `MM/DD/YYYY` dates, inspect the **Extracted Financial Summary** (`INCOME` / `EXPENSES` / `NET`), edit categories inline, and batch-import into the live ledger.
</details>

<details>
  <summary><strong>Nemo AI Companion &amp; Multi-Thread History</strong></summary>

  - Living **Nemo Mascot** with 5 moods (`happy`, `thoughtful`, `encouraging`, `listening`, `speaking`), pulsing voice ring, and spring tap-to-react bounce.
  - Spoken voice replies (`expo-speech`) with replay per message and global mute toggle.
  - **Multi-Conversation History Modal** — view, resume, start new, and delete chat threads.
  - Permission-first **Action Confirmation Cards** with **Confetti Burst** and atomic **`Undo`**.
</details>

<details>
  <summary><strong>Plans, Smart Tools &amp; Profile / Settings</strong></summary>

  - **Can I Afford This?** — Impulse-buy guard showing instant verdict (`Go for it` / `Think twice` / `Better to wait`), post-purchase daily allowance, goal delay in days, **`Skip & Save`** (adds straight to goal + confetti!), and **`Buy & Log`**.
  - **Smart Savings Coach & What-If Simulator** — Target/timeline planning + quick cut-back simulation (`+extra/year`, updated savings rate, months saved).
  - **Goals & Bill Reminders** — Contribution tracking, deadlines, completion toggles.
  - **Profile & Settings** — Live **`INR (₹) ↔ USD ($)`** currency switch, profile & financial info editor, **Share Financial Summary Report**, Privacy overview, **OS-level `expo-notifications`** schedules with **`Send Test Alert (3s)`**, and backend health diagnostics.
</details>

---

## ❓ Frequently Asked Questions

<details>
  <summary><strong>Does Nemo AI work without API keys or internet?</strong></summary>
  Yes! By default it runs on <code>AsyncStorage</code> persistence and a grounded deterministic local AI engine. Adding <code>GEMINI_API_KEY</code> (on the Node.js backend only) or Supabase credentials unlocks live cloud AI and PostgreSQL sync automatically.
</details>

<details>
  <summary><strong>How do you prevent the AI from hallucinating financial numbers?</strong></summary>
  Every calculation (balance, safe-to-spend, daily allowance, health score, runway, and week-over-week comparisons) runs in pure deterministic code (<code>financeService.js</code> &amp; <code>financeEngine.js</code>). The AI only receives computed real context and explains those exact figures — asking clarifying questions whenever data is missing.
</details>

<details>
  <summary><strong>Are API keys safe in the Android APK?</strong></summary>
  Yes. Secret keys (<code>GEMINI_API_KEY</code>, <code>SUPABASE_SERVICE_ROLE_KEY</code>) live exclusively inside <code>backend/.env</code> (gitignored) and are never bundled into the mobile app.
</details>

<details>
  <summary><strong>How do I replace the Nemo mascot character?</strong></summary>
  Replace a single file — <code>assets/mascot/nemo.png</code> — and every screen (Splash, Login, Onboarding, Dashboard, Chat, Profile) updates automatically.
</details>

---

## License & Author

Released under the [MIT License](./LICENSE).

Originally built for the **Humanity Founders Hackathon** by **[Ashutosh Kumar](https://github.com/aashutoshkumarr)**.

<p align="center">
  <em>Nemo AI — Your Money, Understood.</em><br/>
  <sub>If you found this project inspiring, consider giving it a ⭐ on GitHub!</sub>
</p>
