# 🏗️ Technical Architecture & System Design

**Project:** Gym Center — Next-Gen Connected Fitness Companion  
**Architecture Style:** Offline-Ready Progressive Web App (SPA) + Serverless Backend as a Service (BaaS)  
**Document Version:** 1.0.0  

---

## 1. System Topology & Architectural Overview

Gym Center is constructed as a decoupled Single Page Application (SPA) communicating asynchronously with a Supabase PostgreSQL backend via REST APIs and bidirectional WebSocket Realtime channels.

```mermaid
flowchart TD
    subgraph Client["PWA Client (Browser / Installed App)"]
        direction TB
        UI["React 19 View Layer<br/>(Tailored Screens & Components)"]
        Router["Navigation State Router<br/>(Active Tab + Route Extra)"]
        
        subgraph Contexts["Global State Contexts"]
            AuthCtx["AuthContext<br/>(Session / Role / User Profile)"]
            ThemeCtx["ThemeContext<br/>(Dark Obsidian / Light Slate / i18n)"]
            AdminCtx["AdminContext<br/>(Admin Realtime State / Telemetry)"]
        end
        
        SW["Service Worker (sw.js)<br/>(Cache-First Assets / Network-First Nav)"]
        Audio["Web Audio Engine<br/>(Synthesized Rest Timer Chimes)"]
        LocalStorage["LocalStorage Tier<br/>(Offline Drafts / PRs / Preferences)"]
    end

    subgraph Backend["Cloud Backend (Supabase / PostgreSQL)"]
        direction TB
        AuthService["Supabase Auth<br/>(JWT Tokens & Role Claims)"]
        Postgres["PostgreSQL Database<br/>(RLS-Protected Relational Tables)"]
        RealtimeEngine["Supabase Realtime Engine<br/>(PostgreSQL Change Data Capture / WebSockets)"]
        Storage["Storage Buckets<br/>(Avatars & Report Photos)"]
    end

    UI --> Router
    Router --> Contexts
    Contexts <--> LocalStorage
    UI --> Audio

    Client <==>|"HTTPS REST / GraphQL"| AuthService
    Client <==>|"HTTPS REST Queries"| Postgres
    Client <==>|"WSS Realtime Broadcast"| RealtimeEngine
    Client <==>|"CDN Pre-caching"| SW
```

---

## 2. Technology Stack Breakdown

| Layer | Technology | Version | Rationale |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | React | `19.2.8` | Latest React engine with enhanced concurrent rendering, hooks, and micro-optimizations |
| **Language** | TypeScript | `~6.0.2` | Comprehensive end-to-end static typing across database schemas, DTOs, and component props |
| **Build Tool & Bundler**| Vite | `^8.3.0` | Sub-second HMR, optimized Rolldown/ESBuild bundling, modern ES modules |
| **UI Icons** | Lucide React | `^1.53.0` | Lightweight, scalable vector iconography matching athletic precision |
| **Visual Effects** | Canvas Confetti | `^1.9.4` | Particle physics celebration engine for personal records and workout completions |
| **Sound Engine** | Web Audio API | Native Browser | Zero-dependency synthesized frequencies for interval rest timers |
| **PWA Engine** | Service Worker + Web App Manifest | W3C Standard | Offline resilience, fast caching, home screen installation on iOS, Android, and Desktop |
| **Backend / DB** | Supabase (PostgreSQL) | `^2.117.3` | Relational integrity, built-in Row-Level Security, instant WebSocket realtime replication |

---

## 3. Application Structure & Directory Tree

```
version initiale gym/
├── public/                       # Static public assets (unprocessed by bundler)
│   ├── favicon-16x16.png         # PWA favicon small
│   ├── favicon-32x32.png         # PWA favicon medium
│   ├── pwa-192x192.png           # PWA standard mobile icon
│   ├── pwa-512x512.png           # PWA splash screen icon
│   ├── pwa-maskable-512x512.png  # PWA adaptive maskable icon
│   ├── apple-touch-icon.png      # iOS home screen touch icon
│   ├── manifest.webmanifest      # W3C Web App Manifest
│   ├── sw.js                     # Offline Service Worker
│   └── logo.png                  # Master transparent brand mark
│
├── src/
│   ├── admin/                    # Admin Command Center module
│   │   ├── context/
│   │   │   └── AdminContext.tsx  # Centralized admin operations & realtime sync
│   │   ├── pages/                # Admin views (Telemetry, Members, Classes, Machines, Announcements, etc.)
│   │   ├── data/
│   │   │   └── seedData.ts       # Fallback seeds for admin demonstration
│   │   ├── AdminLayout.tsx       # Dedicated admin command shell with navigation drawer
│   │   └── types.ts              # Admin telemetry and control types
│   │
│   ├── components/               # Reusable UI components
│   │   ├── GymLogo.tsx           # Responsive brand logo component
│   │   ├── Navigation.tsx        # Bottom mobile bar, desktop sidebar, and drawer
│   │   ├── RestTimerOverlay.tsx  # Floating audio-visual rest timer
│   │   ├── InstallPwaPrompt.tsx  # PWA installation banner & iOS guide
│   │   └── BirthdayModal.tsx     # Automated celebratory modal
│   │
│   ├── context/                  # Global application contexts
│   │   ├── AuthContext.tsx       # Supabase session, RBAC roles, profile caching
│   │   └── ThemeContext.tsx      # Dark Obsidian vs Light theme & multi-language localization
│   │
│   ├── lib/                      # Core utility libraries
│   │   ├── audio.ts              # Web Audio API sound synthesizer
│   │   ├── birthday.ts           # Birthday detection & confetti launcher
│   │   ├── streak.ts             # Member attendance streak & grace period algorithms
│   │   ├── supabase.ts           # Configured Supabase client & storage bucket constants
│   │   └── uuid.ts               # RFC4122 UUID v4 generator
│   │
│   ├── locales/
│   │   └── translations.ts       # Type-safe dictionaries for EN, FR, and AR
│   │
│   ├── pages/                    # Athlete user portal screens
│   │   ├── HomeDashboard.tsx     # Athlete hub with live occupancy widget and quick actions
│   │   ├── WorkoutsHomeScreen.tsx# Routine selector, workout history, PR dashboard
│   │   ├── ActiveWorkoutScreen.tsx# Active set/rep/RPE session tracker
│   │   ├── PlanBuilderScreen.tsx # Custom routine creator and exercise organizer
│   │   ├── ClassesScreen.tsx     # Studio class timetable & instant reservations
│   │   ├── OccupancyScreen.tsx   # Detailed occupancy telemetry & best-times chart
│   │   ├── CheckinScannerScreen.tsx# Turnstile QR code pass & entry simulator
│   │   ├── MachinesScreen.tsx    # Equipment catalog, exercise guides & issue reporting
│   │   ├── PlaylistScreen.tsx    # Jukebox community queue & song upvoting
│   │   ├── BadgesScreen.tsx      # Milestone achievements & streak counters
│   │   ├── MeasurementsScreen.tsx# Physical telemetry & body recomposition logs
│   │   ├── MembershipScreen.tsx  # Active club pass & renewal options
│   │   ├── PaymentHistoryScreen.tsx# Historical payment receipts & references
│   │   ├── ProfileScreen.tsx     # Athlete profile editor & fitness goals
│   │   └── AuthScreens.tsx       # Login, sign-up, password recovery & demo quick access
│   │
│   ├── types/
│   │   └── index.ts              # Master TypeScript domain models and entity interfaces
│   │
│   ├── registerServiceWorker.ts  # Service Worker lifecycle manager
│   ├── App.tsx                   # Main router shell and layout distributor
│   ├── main.tsx                  # React 19 root entry point
│   └── index.css                 # Kinetic Obsidian design tokens & core styling
│
├── .env                          # Environment variables (Vite Supabase credentials)
├── index.html                    # Root HTML document with PWA metadata
├── vite.config.ts                # Vite 8 configuration
└── package.json                  # Dependencies and scripts
```

---

## 4. State Management Architecture

```mermaid
flowchart LR
    subgraph StateLayers["Layered State Management"]
        AuthCtx["AuthContext<br/>(User, Profile, Role, Demo Flags)"]
        ThemeCtx["ThemeContext<br/>(Theme: dark/light, Locale: en/fr/ar)"]
        AdminCtx["AdminContext<br/>(Live Occupancy, Telemetry, Maintenance)"]
        ScreenState["Local Screen State<br/>(Form Inputs, Active Filters)"]
        CacheState["LocalStorage Layer<br/>(Workout Drafts, Offline PRs, Dismissed Flags)"]
    end

    AuthCtx --> ScreenState
    ThemeCtx --> ScreenState
    AdminCtx --> ScreenState
    ScreenState <--> CacheState
```

### 4.1 Authentication & RBAC Layer (`AuthContext`)
- Manages Supabase JWT sessions and automatically refreshes user profiles from `profiles`.
- Role verification: `isAdmin` is computed from `profile.role === 'admin'` and configured admin credentials.
- Graceful Offline / Demo Fallback: When offline or exploring demo accounts, the context initializes `DEMO_USER` or `DEMO_ADMIN_USER` without throwing unhandled network exceptions.

### 4.2 Theme & Localization Layer (`ThemeContext`)
- **Theme Toggle:** Sets `data-theme="dark"` (Kinetic Obsidian) or `data-theme="light"` (Slate).
- **Localization:** Manages current language code (`en`, `fr`, `ar`).
- When Arabic (`ar`) is selected, dynamically sets `dir="rtl"` on `<html>`, switching typography to the Cairo font family.

### 4.3 Admin Telemetry Layer (`AdminContext`)
- Isolated from member state to prevent bloat.
- Subscribes to comprehensive Supabase Realtime channels to synchronize operations instantly across management tablets and reception workstations.

---

## 5. Supabase Database Schema & Realtime Channels

### 5.1 Relational Schema Overview

```mermaid
erDiagram
    PROFILES ||--o{ WORKOUT_PLANS : creates
    PROFILES ||--o{ WORKOUT_SESSIONS : records
    PROFILES ||--o{ CLASS_BOOKINGS : reserves
    PROFILES ||--o{ SONG_REQUESTS : submits
    PROFILES ||--o{ BODY_MEASUREMENTS : logs
    PROFILES ||--o{ MEMBERSHIPS : holds
    MEMBERSHIPS ||--o{ PAYMENTS : generates
    MEMBERSHIP_PLANS ||--o{ MEMBERSHIPS : specifies
    CLASSES ||--o{ CLASS_BOOKINGS : contains
    WORKOUT_PLANS ||--o{ PLAN_DAYS : divides
    PLAN_DAYS ||--o{ PLAN_EXERCISES : sequences
    EXERCISES ||--o{ PLAN_EXERCISES : defines
    MACHINES ||--o{ EXERCISES : utilizes
    MACHINES ||--o{ MACHINE_REPORTS : receives
    WORKOUT_SESSIONS ||--o{ WORKOUT_SETS : logs
```

### 5.2 Realtime Broadcast Channels

| Channel Identifier | Table(s) Watched | Events | Target Screens |
| :--- | :--- | :--- | :--- |
| `gym_occupancy_realtime` | `checkins`, `gym_settings` | `*` | `OccupancyScreen`, `HomeDashboard` |
| `gym_athlete_home_realtime` | `checkins`, `announcements`, `classes`, `song_requests` | `*` | `HomeDashboard` |
| `gym_classes_realtime` | `classes`, `class_bookings` | `*` | `ClassesScreen` |
| `gym_machines_realtime` | `machines` | `*` | `MachinesScreen` |
| `gym_membership_realtime` | `membership_plans`, `memberships` | `*` | `MembershipScreen` |
| `gym_announcements_realtime` | `announcements` | `*` | `AnnouncementsScreen` |
| `gym_admin_realtime_stream`| `checkins`, `gym_settings`, `classes`, `song_requests`, `machine_reports` | `*` | `AdminDashboard` & Admin Layout |

---

## 6. Progressive Web App (PWA) Implementation

```
┌────────────────────────────────────────────────────────────────────────┐
│                        PWA LIFECYCLE & CACHING                         │
├────────────────────────────────────────────────────────────────────────┤
│ 1. INSTALLATION                                                        │
│    - Browser fetches manifest.webmanifest                              │
│    - Service Worker pre-caches core App Shell                          │
│                                                                        │
│ 2. RUNTIME FETCH STRATEGY                                              │
│    - Navigations: Network-First ───► Cache Fallback (/index.html)     │
│    - Static Assets: Stale-While-Revalidate (Instant local launch)      │
│    - Backend API: Direct Network (Bypasses SW to guarantee freshness)  │
│                                                                        │
│ 3. INSTALL PROMPT                                                      │
│    - Captures 'beforeinstallprompt' event                              │
│    - Renders floating in-app banner for non-standalone users           │
│    - Provides dedicated 3-step modal guide for iOS Safari users        │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 7. Security & Privacy Architecture

1. **Tenant & Data Isolation:** Guaranteed via PostgreSQL Row-Level Security (RLS) policies. Members can only read/write their own workout sessions, body measurements, and bookings.
2. **Role-Based Gates:** Routes under `/admin` verify authenticated admin identity through server-side Supabase policies and client-side guards.
3. **Environment Security:** Production credentials use Vite environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_ADMIN_EMAIL`).
4. **Anonymized Branding:** Codebase, credentials, and telemetry streams are completely sanitized and anonymous, free from proprietary branding.
