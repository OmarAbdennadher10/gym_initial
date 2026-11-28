# 📋 Product Requirements Document (PRD)

**Project Name:** Gym Center — Next-Gen Connected Fitness Companion  
**Document Version:** 1.0.0  
**Status:** Approved / Production  
**Target Platform:** Progressive Web App (Mobile-First Responsive Web, PWA Standalone on iOS / Android / Desktop)  
**Tech Stack:** React 19, TypeScript, Vite 8, Supabase (PostgreSQL, Auth, Realtime, Storage), CSS3 Tokens (Kinetic Obsidian)

---

## 1. Executive Summary & Vision

### 1.1 Purpose
Gym Center is a modern, high-performance Progressive Web Application designed to bridge the gap between gym athletes, floor equipment, studio activities, and club administrators. It replaces legacy, fragmented gym management software with a unified, real-time digital companion.

### 1.2 Core Value Proposition
- **For Athletes / Members:** A zero-friction companion to track workout splits, record sets with RPE, view real-time gym floor crowdedness before heading out, book studio classes, control the gym music jukebox, and seamlessly check in at the turnstile using a digital QR pass.
- **For Gym Owners & Staff:** A real-time Command Center providing live occupancy telemetry, equipment maintenance monitoring, announcements broadcasting, class capacity oversight, and member subscription tracking.

---

## 2. Target Audience & User Personas

### 2.1 Persona A: "The Focused Lifter" (Amine)
- **Profile:** Trains 4–6 days a week, follows structured Push/Pull/Legs splits.
- **Needs:** Fast set/rep logging with RPE, automatic 1RM calculation, audio rest timer between heavy sets, and quick occupancy checks to avoid crowded squat racks.
- **Pain Points:** Clunky fitness apps with paywalls, slow loading times, lack of offline reliability during basement gym sessions.

### 2.2 Persona B: "The Studio Class Enthusiast" (Sarah)
- **Profile:** Attends HIIT, Yoga, and Spin classes 3 times a week.
- **Needs:** Clear timetable, instant spot booking, automated waitlist notifications, and calendar sync.
- **Pain Points:** Showing up to full classes, complicated cancellation policies.

### 2.3 Persona C: "The Club Operator / Staff" (Alex)
- **Profile:** Manages daily gym floor operations, turnstile check-ins, equipment safety, and atmosphere.
- **Needs:** Live floor occupancy telemetry, instant member lookup, machine maintenance reporting queue, loudspeaker/sound system playlist moderation, and broadcast announcements.
- **Pain Points:** Disjointed spreadsheets, manual attendance counts, missed machine repair reports.

---

## 3. Product Modules & Functional Requirements

```
                       ┌───────────────────────────────┐
                       │          GYM CENTER           │
                       └───────────────┬───────────────┘
                                       │
        ┌──────────────────────────────┴──────────────────────────────┐
        ▼                                                             ▼
┌──────────────────────────────┐                       ┌──────────────────────────────┐
│        ATHLETE PORTAL        │                       │     ADMIN COMMAND CENTER     │
├──────────────────────────────┤                       ├──────────────────────────────┤
│ • Real-time Occupancy Glance │                       │ • Live Floor Telemetry       │
│ • Workout Tracker & RPE      │                       │ • Turnstile Simulation / RLS │
│ • Rest Timer with Audio      │                       │ • Class Scheduler & Rosters  │
│ • Machine Catalog & Issues   │                       │ • Machine Maintenance Queue  │
│ • Class Booking & Waitlist   │                       │ • Broadcast Announcements    │
│ • Jukebox Song Requests      │                       │ • Jukebox Queue Moderation   │
│ • Gamification & Badges      │                       │ • Member Subscriptions & Pass│
│ • Body Metric Tracking       │                       │ • Real-time Supabase Streams │
│ • Digital QR Check-in Pass   │                       └──────────────────────────────┘
└──────────────────────────────┘
```

### 3.1 Real-Time Occupancy & Floor Telemetry
- **FR-1.1:** Real-time athlete counter displaying current people inside the facility (`current_count` vs `max_capacity`).
- **FR-1.2:** Dynamic Status Indicator:
  - *Quiet* (< 40% capacity) — Green / Electric Lime signal
  - *Moderate* (40%–75% capacity) — Cyan signal
  - *Busy* (75%–90% capacity) — Amber signal
  - *Full / Peak* (> 90% capacity) — Crimson warning signal
- **FR-1.3:** Hourly Historical Occupancy Graph showing average traffic across each day of the week to recommend "Best Times to Train".
- **FR-1.4:** Instant sync via Supabase Realtime WebSocket stream (`gym_occupancy_realtime`).

### 3.2 Smart Workout Tracking, Routine Builder & PR Engine
- **FR-2.1:** Custom Routine Creation with split days (Push, Pull, Legs, Upper, Lower, Full Body).
- **FR-2.2:** Active Workout Session logger:
  - Add / edit / delete sets on the fly.
  - Log Weight (kg), Repetitions, and RPE (Rate of Perceived Exertion 6–10).
  - Check off completed sets with instant visual feedback.
  - Calculate total session volume (kg) and workout duration.
- **FR-2.3:** Personal Record (PR) Engine:
  - Automatically calculates Estimated 1RM via the Epley / Brzycki composite formula: $\text{1RM} = \text{weight} \times (1 + \frac{\text{reps}}{30})$.
  - Detects new all-time records and triggers celebratory confetti animations.
  - Historical PR progression charts filtered by muscle group and exercise.

### 3.3 Audio-Visual Rest Timer
- **FR-3.1:** Integrated rest timer overlay accessible with one tap from any active set.
- **FR-3.2:** Quick-select presets: 30s, 60s, 90s, 120s, 180s, plus custom duration adjustments (+15s / -15s).
- **FR-3.3:** Web Audio API sound synthesis:
  - Countdown warning tick at 3s, 2s, 1s.
  - Distinct motivational chime at 0s indicating set readiness.
  - Background audio permission handling and vibration / haptic trigger on mobile.

### 3.4 Equipment Catalog & Maintenance Incident Reporting
- **FR-4.1:** Searchable and filterable machine catalog categorized by muscle group (Chest, Back, Legs, Shoulders, Arms, Core, Cardio).
- **FR-4.2:** Machine status badges (`Available`, `Out of Order`).
- **FR-4.3:** Equipment detail sheet containing proper posture guidance, target muscle anatomies, and instructions.
- **FR-4.4:** Member incident reporting: allows members to submit repair tickets with notes when equipment requires attention.

### 3.5 Studio Classes, Bookings & Waitlist Management
- **FR-5.1:** Interactive class schedule with category filters (HIIT, Spin, Yoga, Strength, Boxing, Mobility).
- **FR-5.2:** One-tap spot reservation with real-time remaining seat counter.
- **FR-5.3:** Automatic waitlisting when class capacity is reached.
- **FR-5.4:** Cancellation policy with automated enforcement window (free cancellation up to 2 hours before start).

### 3.6 Social Jukebox & Community Sound System
- **FR-6.1:** Live "Now Playing" track banner showing song title, artist, and upvote tally.
- **FR-6.2:** Song Request queue: members can suggest tracks to be played on the club audio system.
- **FR-6.3:** Upvoting mechanism: tracks with the highest member upvotes rise to the top of the queue.
- **FR-6.4:** Rate limiting: members are limited to a configurable maximum of 2 song requests per calendar day.

### 3.7 Gamification, Streaks & Milestone Badges
- **FR-7.1:** Workout attendance streak counter with automatic grace period calculation.
- **FR-7.2:** Achievement unlock badges:
  - *First Check-in*, *Iron Warrior (50 Workouts)*, *Centurion (100 Visits)*
  - *PR Crusher*, *Night Owl (Late Workouts)*, *Early Bird (Dawn Sessions)*
  - *Consistency Master (30-day streak)*
- **FR-7.3:** Birthday Celebration Modal: automatically detects user birthday, reveals tailored motivation quote, and fires celebratory particle confetti.

### 3.8 Body Measurements & Physical Telemetry
- **FR-8.1:** Metric tracking across key checkpoints: Body Weight (kg), Body Fat Percentage (%), Chest (cm), Waist (cm), and Arm (cm).
- **FR-8.2:** Historical timeline and progress logs to visualize body recomposition trends over 30, 90, and 365-day horizons.

### 3.9 Digital Membership Pass & Turnstile QR Access
- **FR-9.1:** Dynamic digital club card displaying member status (`Active`, `Expired`, `Frozen`), plan type, and days remaining.
- **FR-9.2:** Dynamic Turnstile QR Code generator for physical reception scanner integration.
- **FR-9.3:** Interactive Reception Turnstile Simulator for instant check-in / check-out verification.
- **FR-9.4:** Detailed payment receipts history with official reference numbers, payment channels, and timestamps.

### 3.10 Multilingual Internationalization (i18n)
- **FR-10.1:** Seamless runtime language switching:
  - **English (EN)** — Default international language
  - **French (FR)** — Regional French localization
  - **Arabic (AR)** — Native right-to-left (RTL) localization with Cairo typography
- **FR-10.2:** Language preference persists across sessions via `localStorage`.

### 3.11 Admin Command Center (Staff & Management)
- **FR-11.1:** Role-Based Access Control (RBAC): strictly gated to accounts with `role: 'admin'`.
- **FR-11.2:** Live Operations Console with turnstile controls, active check-in counters, and peak hour toggles.
- **FR-11.3:** Announcements broadcaster: instant push of gym notices with unread badge tracking across all member devices.
- **FR-11.4:** Jukebox queue moderation: approve, reject, or mark songs as played.
- **FR-11.5:** Class capacity overrides, schedule creation, and cancellation alerts.

---

## 4. Progressive Web App (PWA) Requirements

### 4.1 Installability
- **PWA-1:** Standalone window mode without browser URL chrome.
- **PWA-2:** Web App Manifest with compliant icons (192px, 512px, 512px maskable, 180px Apple touch icon).
- **PWA-3:** In-app Smart Install Banner with Chromium native install hook and iOS Safari Step-by-Step guide.

### 4.2 Offline Reliability
- **PWA-4:** Service Worker (`sw.js`) pre-caching core application shell, stylesheets, and icons.
- **PWA-5:** Network-first strategy with cache fallback for navigation, ensuring the app opens even when subterranean reception drops.
- **PWA-6:** Safe bypass for Supabase API calls and realtime channels to prevent stale data contamination.

---

## 5. Non-Functional Requirements & Performance Targets

| Requirement | Metric / Specification | Target |
| :--- | :--- | :--- |
| **First Contentful Paint (FCP)** | Measured via Lighthouse | < 1.0s |
| **Time to Interactive (TTI)** | Client hydration time | < 1.5s |
| **Realtime Latency** | Turnstile / Occupancy broadcast | < 200ms |
| **Responsive Range** | Supported viewports | 320px (Mobile) to 2560px (4K Displays) |
| **Data Security** | Supabase Row-Level Security (RLS) | 100% tenant-isolated |
| **Theme Ergonomics** | Contrast ratio on dark mode | WCAG AAA compliant (Electric Lime on Obsidian) |
