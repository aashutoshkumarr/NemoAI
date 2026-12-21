# Nemo AI — Complete Setup, Backend, APK & Demo Guide

**Nemo AI — Your Money, Understood.**
Target deadline: **20 December 2026, 12:00 PM IST**

---

## 1. Run the Mobile App on Your Android Phone

```powershell
npx expo login
npx expo start --tunnel
```

*(Same Wi-Fi/hotspot par bina tunnel ke `npx expo start` bhi chal jayega.)*

Bottom navigation: **`Home` · `Activity` · `Nemo` · `Plans` · `Profile`**

---

## 2. Official Nemo Mascot Asset

Replace this single file to update the character across every screen:
```text
D:\NemoAI\assets\mascot\nemo.png
```

---

## 3. Optional Live Node.js Backend + Gemini AI

```powershell
cd D:\NemoAI\backend
npm install
copy .env.example .env
```

Edit `backend/.env` (**keep API keys strictly on the backend**):
```env
PORT=4000
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
```

```powershell
npm run dev
```

In the app: **Profile → Node.js AI Backend URL → `http://<YOUR_IPV4>:4000` → Save & Test Connection**

---

## 4. Optional Supabase Cloud Setup

1. Create a free project at https://supabase.com
2. Run `D:\NemoAI\supabase\schema.sql` in **SQL Editor → New Query**.
3. Copy `D:\NemoAI\.env.example` to `D:\NemoAI\.env` and fill `EXPO_PUBLIC_SUPABASE_URL` & `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
4. Restart Expo (`npx expo start -c`).

---

## 5. Build the Final Android APK (EAS Build)

`eas.json` is pre-configured with `"buildType": "apk"` under `preview`.

```powershell
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```

---

## 6. Winning 3:50 Demo Video Script

| Time | What to Show |
|---|---|
| `0:00–0:20` | **Splash** — Animated Nemo mascot, *"Your Money, Understood."*, Get Started (or Explore Instant Demo). |
| `0:20–0:55` | **Quick Profile + Voice Onboarding** — Spoken questions (`expo-speech`), auto-saved draft, Pay Frequency, Goals & Challenges, optional **Direct PDF Upload**, Review & Edit. |
| `0:55–1:20` | **PDF Statement Sync** — Pick PDF (or Sample), show **Extracted Financial Summary**, edit a category (`Subscriptions`), import live. |
| `1:20–2:00` | **Home Dashboard (12 Modules)** — Shimmer Hero (`ACTUAL` / `CALCULATED` / `EST.` badges), Animated Balance, Health Ring, Daily Money Pulse (`₹650 less on Food`), 7-Day Spending Chart, Cash Flow, Goals, Budget, Subscriptions & Next Reminder. |
| `2:00–2:45` | **Nemo AI Companion** — Multi-conversation History, tap mascot bounce, ask *"How much am I spending on subscriptions?"* & *"Am I spending more than I earn?"*. |
| `2:45–3:20` | **Nemo Actions (Star Moment!)** — Say *"Eating out ka budget ₹3,000 kar do"* → show **Before → Proposed** card → tap **Confirm & Apply** (Confetti 🎉 + Haptics!) → demonstrate **Undo** → tap **View updated Plans →**. |
| `3:20–3:50` | **Plans & Profile** — **What-If Savings Simulator**, Smart Savings Coach, **Send Test Alert (3s)** OS notification, `INR ↔ USD` switch, Privacy modal & APK readiness. |

---

## 7. Pre-Submission Checklist

- [x] `npx expo-doctor`: **20/20 passed**
- [x] Android Hermes bundle: **0 errors**
- [x] All **15/15** assignment requirements implemented
- [ ] Replace `assets/mascot/nemo.png` with official character asset (if not swapped yet)
- [ ] Install APK on Android phone & do 1 complete walkthrough
- [ ] Record 3–4 min demo video with voiceover
- [ ] Submit APK + demo video before **20 Dec, 12:00 PM**
