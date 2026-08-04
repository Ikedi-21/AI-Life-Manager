# 🧠 AI Life Manager

> Your personal AI-powered daily planner — built to adapt to your energy, reschedule on the fly, and help you end every day with clarity.

---

## What is this?

**AI Life Manager** is a full-stack productivity web app that generates intelligent, time-aware daily plans tailored to how you actually feel. It uses AI to build your schedule each morning, watches for overruns throughout the day, and wraps up with a personalised evening recap.

Unlike traditional to-do apps, AI Life Manager understands your energy level, wake/sleep times, and task priorities — then does the scheduling thinking for you.

---

## ✨ Features

| Feature | Description |
|---|---|
| ⚡ **Energy-Aware Planning** | Log your energy level (low / medium / high) each morning via an interactive Energy Dial before your plan is generated |
| 🤖 **AI Plan Generation** | Supabase Edge Functions call an LLM to create a structured, time-blocked daily plan from your task backlog |
| 🔁 **Smart Replanning** | Add a new task mid-day and the AI will replan your schedule around it, showing a before/after diff so you stay in control |
| ⏱️ **Overrun Watcher** | A background watcher detects when tasks are running over time and prompts you to replan automatically |
| 🌙 **Evening Recap** | At the end of your day an AI-generated recap summarises what you accomplished, what slipped, and what to carry forward |
| 📋 **Task Backlog** | Manage a persistent task list with priorities, durations, and soft-delete support |
| 🌍 **Internationalisation** | Multi-language support via `next-intl` |
| 🔔 **In-App Reminders** | Timed reminders fire for each plan item so you never miss a task |
| 🎨 **Glassmorphism UI** | A premium dark-mode interface with smooth animations and micro-interactions |

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 16, React 19, TypeScript |
| **Styling** | Tailwind CSS v4 |
| **Icons** | Lucide React |
| **Backend / DB** | Supabase (PostgreSQL + Auth + Edge Functions) |
| **AI** | LLM via Supabase Edge Functions (`generate-plan`, `generate-recap`) |
| **i18n** | next-intl |

---

## 📁 Project Structure

```
ai-life-manager/
├── app/
│   ├── page.tsx          # Main app shell — auth, plan orchestration, modals
│   ├── layout.tsx        # Root layout & metadata
│   └── globals.css       # Global styles & design tokens
├── components/
│   ├── AuthForm.tsx          # Sign-in / sign-up UI
│   ├── EnergyDial.tsx        # Interactive energy level selector
│   ├── PlanItemList.tsx      # Daily plan timeline
│   ├── TaskFormModal.tsx     # Add / edit tasks
│   ├── TaskListModal.tsx     # Full task backlog management
│   ├── ReplanDiffModal.tsx   # Before/after replan comparison
│   ├── DailyRecapModal.tsx   # Evening recap viewer
│   ├── SettingsModal.tsx     # User preferences
│   ├── ReplanWatcherToast.tsx # Overrun alert toast
│   └── ...
├── lib/
│   ├── planner/          # Fallback rule-based planner & time-section logic
│   ├── supabase/         # Supabase client setup
│   ├── i18n/             # Locale message config
│   ├── types/            # Shared TypeScript types
│   └── utils/            # Utility helpers
├── supabase/
│   ├── functions/
│   │   ├── generate-plan/    # Edge Function: AI plan generation
│   │   └── generate-recap/   # Edge Function: AI evening recap
│   └── migrations/       # PostgreSQL schema migrations
└── messages/             # i18n translation files
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project with the schema applied (see `supabase/migrations/`)

### 1. Clone & install

```bash
git clone https://github.com/your-username/ai-life-manager.git
cd ai-life-manager
npm install
```

### 2. Set up environment variables

Create a `.env.local` file in the root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Apply database migrations

Using the Supabase CLI:

```bash
supabase db push
```

Or run the SQL files in `supabase/migrations/` against your Supabase project in order.

### 4. Deploy Edge Functions

```bash
supabase functions deploy generate-plan
supabase functions deploy generate-recap
```

### 5. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🗄️ Database Schema (Overview)

The app uses the following core tables:

- **`profiles`** — User settings: wake/sleep times, energy profile, timezone, language
- **`tasks`** — Task backlog with priority, duration, and soft-delete (`deleted_at`)
- **`daily_plans`** — A plan record per user per day with status (`draft → committed → active → completed`)
- **`plan_items`** — Individual time-blocked items within a daily plan
- **`task_completions`** — Completion records for each plan item
- **`daily_recaps`** — End-of-day AI-generated recap data with AI insights

---

## 🔄 How the Planning Flow Works

```
Morning
  │
  ▼
Log Energy Level (low / medium / high)
  │
  ▼
AI generates time-blocked plan
  (via Supabase Edge Function → LLM)
  │
  ▼
Review & commit plan
  │
  ▼
Work through the day
  │
  ├─ Overrun detected? → Replan prompt
  ├─ New task added?   → Replan prompt
  │
  ▼
Evening recap trigger (near sleep time)
  │
  ▼
AI recap generated → Review & reflect
```

---

## 🌐 Internationalisation

The app supports multiple languages via `next-intl`. Translation files live in `messages/`. To add a new language:

1. Add a new locale file in `messages/`
2. Register it in `lib/i18n/config.ts`
3. Users can switch language from **Settings**

---

## 📜 Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |

---

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feat/your-feature`
3. Commit your changes: `git commit -m 'feat: add your feature'`
4. Push and open a Pull Request

---

## 📄 Licence

This project is private and not currently open-licensed. All rights reserved.
