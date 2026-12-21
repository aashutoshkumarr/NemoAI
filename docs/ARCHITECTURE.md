# Nemo AI — Technical Architecture & Engineering Guide

> **Core Thesis:** Deterministic financial math computes every number; AI explains real figures and proposes confirmation-gated actions. API keys never leave the backend.

---

## 1. System Architecture

```mermaid
flowchart TB
    subgraph Client["Mobile Client — React Native + Expo SDK 58"]
        UI["11 Screens · 5 Tabs\n(Home · Activity · Nemo · Plans · Profile)"]
        FX["Pure RN Animated UI\n(HealthScoreRing · ShimmerHero · Confetti)"]
        CTX["AppContext (Atomic State + Undo Stack)"]
        ENG_C["Client Finance Engine\n(Offline-First Deterministic Math)"]
        AI_C["AI Client\n(Follow-Up Context + Local Fallback)"]
        VOICE["expo-speech (TTS)\n+ Keyboard STT"]
        NOTIF["expo-notifications\n(Local OS Schedules + Deep Link)"]
        STORE["AsyncStorage\n(Auto-Saved Drafts & Threads)"]
    end

    subgraph Backend["Node.js + Express API (backend/)"]
        SRV["server.js\n(/api/health · /api/chat · /api/statements/parse · /api/finance/summary)"]
        ENG_S["financeEngine.js\n(Single Source of Truth)"]
        GEM["geminiService.js\n(GEMINI_API_KEY Server-Only + Hinglish Action Detector)"]
        PDF["pdfParser.js\n(multer v2 + pdf-parse + DD/MM & MM/DD Normalizer)"]
    end

    subgraph Cloud["External Services (Optional)"]
        GEMINI["Google Gemini REST API"]
        SUPA["Supabase\n(Auth · PostgreSQL w/ RLS · Storage)"]
    end

    UI --> CTX
    FX --> UI
    CTX --> ENG_C
    CTX --> STORE
    CTX --> NOTIF
    UI --> VOICE
    UI --> AI_C
    AI_C -->|"POST /api/chat"| SRV
    UI -->|"POST /api/statements/parse (PDF)"| SRV
    SRV --> ENG_S
    SRV --> GEM
    SRV --> PDF
    GEM --> GEMINI
    CTX -.->|"Optional (.env)"| SUPA
    SRV -.->|"Optional (.env)"| SUPA
```

---

## 2. Permission-First Nemo Action Lifecycle

Every mutating natural-language command (English or Hinglish) passes through an explicit approval gate with atomic state updates and instant reversal:

```mermaid
sequenceDiagram
    actor User
    participant Chat as ChatScreen
    participant AI as aiService / geminiService
    participant Ctx as AppContext (Atomic)
    participant Home as Home & Plans Screens

    User->>Chat: "Eating out ka budget ₹3,000 kar do"
    Chat->>AI: Send message + real financial context + last 4 turns
    AI->>AI: Infer category (Food) + resolve follow-ups + compute impact
    AI-->>Chat: Return reply + pendingAction (requiresConfirmation: true)
    Chat-->>User: Render Before (₹6,000) → Proposed (₹3,000) Card

    alt User taps Confirm & Apply
        User->>Chat: Tap Confirm & Apply
        Chat->>Ctx: confirmChatAction(msgId) [single atomic setState]
        Ctx->>Ctx: Update budget + store reversible undoData snapshot
        Ctx-->>Chat: Confetti burst + success haptic + Undo pill
        Ctx-->>Home: Live balance, budget & health score recalculate
    else User taps Undo
        User->>Chat: Tap Undo
        Chat->>Ctx: undoChatAction(msgId)
        Ctx->>Ctx: Restore exact previous limit/row/profile value
        Ctx-->>Home: Reverted seamlessly
    else User taps Cancel
        User->>Chat: Tap Cancel
        Chat->>Ctx: cancelChatAction(msgId) — zero data modified
    end
```

---

## 3. Data Model (Supabase PostgreSQL + RLS)

Defined in [`supabase/schema.sql`](../supabase/schema.sql). Every table enforces Row Level Security (`auth.uid() = user_id`):

| Table | Purpose |
|---|---|
| `profiles` | Personal info, currency (`INR`/`USD`), income, fixed expenses, savings, debt, onboarding state |
| `transactions` | Income & expense entries with category, date, source (`manual`/`statement`/`nemo-chat`/`afford-check`) |
| `budgets` | Monthly per-category spending caps (unique per `user_id + category`) |
| `goals` | Savings milestones with target, current amount, deadline, icon, color |
| `reminders` | Upcoming bill & SIP reminders with completion state |
| `chat_messages` | Persisted AI conversation messages and source metadata |
| `statements` | Uploaded bank statement metadata and imported row counts |

---

## 4. Backend REST API Reference

| Method | Endpoint | Body / Payload | Description |
|---|---|---|---|
| `GET` | `/api/health` | — | Health status, active AI mode (`gemini` / `smart-fallback`), Supabase status |
| `POST` | `/api/chat` | `{ message, context, history }` | Grounded Gemini/fallback reply + `pendingAction` + `mood` + live `summary` |
| `POST` | `/api/statements/parse` | `multipart/form-data` (`statement`: PDF) | Extracts dates (`DD/MM` & `MM/DD`), merchants, amounts, debit/credit & categories |
| `POST` | `/api/finance/summary` | `{ profile, transactions, budgets, goals }` | Exact deterministic financial summary JSON |

---

## 5. Key Engineering Decisions

- **Offline-First Dual Mode:** The app launches with full functionality (local `AsyncStorage` persistence + grounded client AI engine) even without `.env` keys; plugging in `GEMINI_API_KEY` or Supabase credentials upgrades seamlessly.
- **Zero-Bloat Visuals:** `HealthScoreRing`, `ShimmerHeroCard`, `AnimatedNumber`, `ConfettiBurst`, and `WeeklySpendingChart` are built with pure React Native `Animated` and `View`s — no fragile native SVG/reanimated binary mismatches.
- **Security Hygiene:**
  - `GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` live exclusively in `backend/.env` (gitignored).
  - `multer` upgraded to `v2.x` (**0 known npm vulnerabilities** in `backend/`).
  - Global `ErrorBoundary` prevents hard red-screen crashes in demos and production builds.
- **Safe Schema Migrations:** `AppContext` auto-migrates legacy `AsyncStorage` payloads when new fields (`conversations`, `notificationPrefs`) are introduced.
- **Deterministic Health Score Formula:**
  $$\text{Score} = \text{clamp}\big(25,\, 98,\, 50 + \min(25, 0.7 \times \text{SavingsRate}) + \text{DebtPts} + \text{BudgetPts}\big)$$
  where $\text{DebtPts} \in \{+15, +5, -10\}$ and $\text{BudgetPts} \in \{+8, -8\}$. Every single point is surfaced to the user inside the **Financial Health Breakdown** modal.
