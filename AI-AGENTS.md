# 🤖 AI Coding Agents & Developer Guide

**Project:** Gym Center — Next-Gen Connected Fitness Companion  
**Document Version:** 1.0.0  
**Target:** AI Coding Agents (Antigravity, Claude Code, Cursor, Codex, Gemini CLI) & Human Contributors  

---

## 1. Prime Directives & Golden Rules

When modifying, extending, or maintaining this codebase, every AI agent **MUST** strictly adhere to these six inviolable rules:

### 1.1 Strict Anonymity & Branding Integrity
- The app identity is **Gym Center** (or generic "Gym").
- **NEVER** re-introduce "gymagine", proprietary client names, or specific domain names (`.tn`).
- Demo credentials, seeds, and fallbacks must remain anonymous:
  - Admin email: `admin@gymcenter.com`
  - Athlete email: `athlete@gymcenter.com`
  - Supabase realtime channel names: `gym_*` (e.g. `gym_occupancy_realtime`, `gym_classes_realtime`).

### 1.2 Design System Fidelity (Kinetic Obsidian)
- **Zero Inline Hex Colors:** Never use arbitrary hardcoded colors (e.g. `color: "#ccff00"`). Always reference CSS design tokens:
  - `var(--primary)` (`#CCFF00` Electric Lime)
  - `var(--bg)` (`#0A0B0E` Base Obsidian)
  - `var(--surface-card)` (`#12151B`)
  - `var(--surface-elevated)` (`#1A1E26`)
  - `var(--border)` (`#1E232E`)
  - `var(--text)`, `var(--text-secondary)`, `var(--text-muted)`
- **Shape Language:**
  - Buttons, status badges, and filter pills **MUST** use stadium pills: `border-radius: var(--radius-full)` (`9999px`).
  - Cards, modals, and sheets **MUST** use `border-radius: var(--radius-lg)` (`16px`).
- **Zero Skeuomorphic Shadows:** In dark mode, depth is strictly tonal. Do not add heavy fuzzy drop-shadows or neon glow halos.

### 1.3 Tri-Lingual Localization Parity
- UI strings must **never** be hardcoded directly into JSX.
- Always retrieve text from `const { t } = useTheme()`:
  - Access translations via `t.yourStringKey`.
- When adding a new key to `src/locales/translations.ts`, **YOU MUST PROVIDE ALL THREE LOCALES**:
  1. `en` (English)
  2. `fr` (French)
  3. `ar` (Arabic)
- Verify that Arabic displays cleanly when `dir="rtl"` is active on the HTML document.

### 1.4 Supabase Realtime Channel Hygiene
- Whenever subscribing to a Supabase channel in `useEffect`, **ALWAYS** return a cleanup function:
  ```typescript
  useEffect(() => {
    const channel = supabase
      .channel('gym_example_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'example' }, () => {
        loadData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);
  ```
- Failure to clean up channels creates memory leaks and duplicate WebSocket subscriptions.

### 1.5 React 19 & TypeScript Strictness
- Never use `any` when a domain model exists in `src/types/index.ts` or `src/admin/types.ts`.
- Pure render functions: never invoke side-effects or impure constructors (such as `new Date()` mutations) directly inside render loops.
- Handle optional fields gracefully using optional chaining (`user?.id`, `profile?.full_name ?? 'Athlete'`).

### 1.6 Verification Mandate
- Before completing any task, agents **MUST** execute:
  1. `npm run build` — guarantees TypeScript compiles with zero errors and Vite bundles cleanly.
  2. `npm run lint` — ensures Oxlint reports zero blocking errors.

---

## 2. Directory Structure & Key Files

| Directory / File | Description & Agent Responsibility |
| :--- | :--- |
| `src/types/index.ts` | **Domain Entities:** Check here first for existing interfaces (`UserProfile`, `WorkoutPlan`, `GymClass`, `Machine`, etc.). |
| `src/context/AuthContext.tsx` | **Auth & RBAC:** Session handling, demo accounts, role checks (`isAdmin`). |
| `src/context/ThemeContext.tsx`| **Theme & i18n:** Dark/Light theme switching, language dictionary provider (`t`). |
| `src/admin/context/AdminContext.tsx`| **Admin Operations:** Supabase telemetry streams, turnstile state, broadcast controls. |
| `src/locales/translations.ts` | **Localization:** Contains `Translations` interface and dictionaries for `en`, `fr`, and `ar`. |
| `src/index.css` | **Tokens & Layout:** CSS variables, card classes (`.card`), button styles (`.btn-primary`). |
| `public/manifest.webmanifest`| **PWA Manifest:** Controls app name, theme color, icons, and shortcuts. |
| `public/sw.js` | **Service Worker:** Handles offline caching and network strategies. |
| `src/components/InstallPwaPrompt.tsx`| **Install Banner:** Manages `beforeinstallprompt` and iOS installation guidance. |

---

## 3. Standard Agent Workflows

### 3.1 Workflow A: Adding a New Screen
1. **Define Types:** If new entities are required, export them in `src/types/index.ts`.
2. **Add Localization:** Add required copy keys to `Translations` interface in `src/locales/translations.ts` and populate `en`, `fr`, and `ar`.
3. **Build Screen Component:** Create `src/pages/YourNewScreen.tsx`.
   - Consume `useTheme()` for translations and styling tokens.
   - Consume `useAuth()` for user profile and session data.
   - Use `.page-container` wrapper with standard headers.
4. **Wire Navigation:**
   - In `src/components/Navigation.tsx`, add the item to `mainNavItems` or the quick drawer menu.
   - In `src/App.tsx`, import your component and register its case in `renderCurrentPage()`.

### 3.2 Workflow B: Interacting with Supabase
1. Import `supabase` from `../lib/supabase`.
2. Always handle both online Supabase queries and local fallback:
   ```typescript
   try {
     const { data, error } = await supabase.from('machines').select('*');
     if (!error && data) {
       setMachines(data);
       localStorage.setItem('gym_cached_machines', JSON.stringify(data));
     } else {
       // Fall back to cached local data
       const cached = localStorage.getItem('gym_cached_machines');
       if (cached) setMachines(JSON.parse(cached));
     }
   } catch (_) {
     const cached = localStorage.getItem('gym_cached_machines');
     if (cached) setMachines(JSON.parse(cached));
   }
   ```

### 3.3 Workflow C: Triggering Particle Celebrations
- For user achievements, PR breaks, or completed workouts:
  ```typescript
  import confetti from 'canvas-confetti';

  confetti({
    particleCount: 80,
    spread: 60,
    origin: { y: 0.7 },
    colors: ['#CCFF00', '#00E5FF', '#FFFFFF']
  });
  ```

---

## 4. Common Pitfalls & Anti-Patterns to Avoid

| ❌ Anti-Pattern | ✅ Correct Pattern |
| :--- | :--- |
| Hardcoding `"Welcome Back"` in a component | `t.welcomeBack` via `useTheme()` |
| `style={{ color: '#CCFF00' }}` | `style={{ color: 'var(--primary)' }}` |
| Forgetting to unsubscribe from Supabase channel | `return () => { supabase.removeChannel(channel); };` |
| Calling `new Date()` directly in render function body | Compute in `useMemo` or store in state |
| Using `window.location.href = ...` for internal navigation | Use `onNavigate('targetTab')` router callback |
| Breaking PWA standalone mode with full page reloads | Use React state transitions |

---

## 5. Build, Lint & Test Commands

```bash
# Development server with HMR
npm run dev

# TypeScript typecheck & production Vite build
npm run build

# Fast Oxlint code quality verification
npm run lint

# Preview production build locally
npm run preview
```
