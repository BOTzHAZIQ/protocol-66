<div align="center">
  <img src="./assets/icon.svg" alt="Protocol 66 Logo" width="88" height="88" />
  <h1>Protocol 66</h1>
  <p><strong>66-Day Comeback Engine — Zero-Paywall Habit, Workout &amp; Discipline PWA</strong></p>

  <p>
    <img src="https://img.shields.io/badge/PWA-Offline%20Ready-3B82F6?style=for-the-badge&logo=pwa&logoColor=white" alt="PWA Offline Ready" />
    <img src="https://img.shields.io/badge/JavaScript-ES6%20Modules-38BDF8?style=for-the-badge&logo=javascript&logoColor=090D16" alt="ES6 Modules" />
    <img src="https://img.shields.io/badge/Tailwind%20CSS-CDN-0EA5E9?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/Build%20Tools-Zero-10B981?style=for-the-badge" alt="Zero Build Tools" />
    <img src="https://img.shields.io/badge/Paywall-None%20(100%25%20Local)-1E293B?style=for-the-badge" alt="Zero Paywall" />
  </p>
</div>

---

## Overview

**Protocol 66** is a lightweight, offline-first Progressive Web App engineered around the science of 66-day habit formation. Designed with a **Midnight Electric Blue** dark-mode interface (`#090D16` / `#3B82F6` / `#38BDF8`), it combines daily workout and discipline tracking with live consistency benchmarking, gamified XP ranks, a 66-day GitHub-style heatmap, pure SVG data visualizations, and an anti-cheat accountability lock — all stored locally in your browser with zero accounts, zero tracking, and zero paywalls.

---

## Core Features

### 1. Today Dashboard (`66-Day Comeback Engine`)
- **Live Daily Progress Ring (SVG):** Smoothly animates daily completion percentage (`Day X / 66`) as you check off habits.
- **Live Consistency Score + 70% Benchmark:** Real-time rolling consistency across elapsed days with a visual 70% benchmark marker and dynamic status badge (`On Track` vs `At Risk`).
- **Current Streak & Dynamic XP Rank System:** Earn `+25 XP` per completed habit, `+20 XP` for clearing the daily 70% benchmark, and `+30 XP` bonus for a 100% Perfect Day. Progress through six tiers:
  - `E-Rank` (Initiate) → `D-Rank` (Apprentice) → `C-Rank` (Disciplined) → `B-Rank` (Vanguard) → `A-Rank` (Elite) → `S-Rank` (Sovereign)
- **Categorized Habits & Workouts:** Organize and filter daily actions across `Workout`, `Disiplin`, `Fokus`, and `Kesihatan`. Comes pre-seeded with 4 realistic starter habits on first launch (fully editable and deletable).
- **Full CRUD Modal:** Add, edit, and delete habits with custom short targets (e.g., `5km Run`, `60m Deep Work`).

### 2. Analytics & 66-Day Heatmap (`Progress` Tab)
- **66-Day Visual Heatmap:** Interactive 66-tile contribution grid (`Day 1` – `Day 66`) with 4 electric-blue intensity levels (`0%`, `<50%`, `50–79%`, `80–100%`).
- **Interactive Day Inspector:** Tap any day tile on the heatmap to inspect completed and missed habits for that date (and edit past records when Strict Mode is disabled).
- **Pure SVG 7-Day Performance Chart:** Zero external charting libraries — responsive inline SVG bar chart featuring gradient bars and a dashed `70%` benchmark threshold line.
- **Key Milestone Stats:** Best Streak, Perfect Days (`100%`), and Total Accumulated XP.

### 3. Accountability & Local Data Portability (`Settings` Tab)
- **Strict Anti-Cheat Lock:** Automatically locks all past days after local midnight when enabled so historical discipline stays honest.
- **JSON Export & Import:** Download a structured `.json` backup or restore it on another device (laptop ↔ smartphone) with built-in schema validation.
- **Safe Challenge Reset:** Restart at `Day 1 / 66` through a guarded confirmation modal with an option to preserve custom habits or restore starter templates.
- **Offline PWA Support:** Installable to mobile home screens or desktop via `manifest.json` and `sw.js` caching.

---

## Tech Stack

- **Markup:** Semantic HTML5 + PWA Meta Tags
- **Styling:** Tailwind CSS (CDN) + Custom CSS Glassmorphism & Animations (`css/styles.css`)
- **Logic:** Modular Vanilla JavaScript (Native ES6 Modules, zero bundler)
- **Graphics:** Pure Inline SVG (App Icon, Progress Ring, 7-Day Chart)
- **Persistence:** `localStorage` + Portable `.json` Export/Import
- **Offline:** Native Service Worker (`sw.js`) + Web App Manifest (`manifest.json`)

---

## Project Structure

```text
protocol-66/
├── index.html          # Semantic HTML5 shell, PWA metadata, modals & mobile-first layout
├── manifest.json       # Web App Manifest (standalone mode, #090D16 theme, SVG icons)
├── sw.js               # Service Worker for offline app-shell & runtime caching
├── README.md           # Project documentation
├── assets/
│   └── icon.svg        # Modern geometric Midnight Electric Blue SVG app emblem
├── css/
│   └── styles.css      # Glassmorphism cards, blue glow utilities, heatmap & micro-animations
└── js/
    ├── store.js        # LocalStorage state manager, CRUD, JSON Export/Import & reset logic
    ├── engine.js       # 66-day date math, consistency score, streaks, XP/Rank & anti-cheat lock
    ├── ui.js           # Pure DOM/SVG renderers (Progress Ring, Heatmap, 7-Day SVG Chart, Modals)
    └── app.js          # App entry point, event delegation, modal orchestration & SW registration
```

---

## Getting Started

Because Protocol 66 uses native **ES6 Modules** and a **Service Worker**, run it through any lightweight local HTTP server (opening `index.html` directly via `file://` is blocked by browser CORS rules for ES modules).

### Option 1: Using Python (Built-in)
```bash
git clone https://github.com/<your-username>/protocol-66.git
cd protocol-66
python -m http.server 8080
```
Open `http://localhost:8080` in your browser.

### Option 2: Using Node.js (`npx serve`)
```bash
npx serve . -l 8080
```

### Option 3: VS Code Live Server
Open the project folder in VS Code, right-click `index.html`, and select **Open with Live Server**.

---

## Deployment

Protocol 66 requires **zero build step** and deploys directly as static files on:
- **GitHub Pages** (`Settings → Pages → Deploy from main branch / root`)
- **Cloudflare Pages** / **Netlify** / **Vercel** (set output directory to `.`)

---

## License

MIT License — free to use, fork, and customize without restrictions.
