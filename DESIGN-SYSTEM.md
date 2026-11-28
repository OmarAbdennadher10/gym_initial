# 🎨 Design System: Kinetic Obsidian

**System Name:** Kinetic Obsidian  
**Target Application:** Gym Center — Progressive Web App  
**Design Philosophy:** Precision Minimalism & High-Contrast Digital Athletics  
**Core Aesthetic:** Zero Glows, Zero Skeuomorphism, 16px Tonal Cards & Stadium Pills  
**Primary Signals:** Electric Lime (`#CCFF00`), Deep Obsidian (`#0A0B0E`), Energetic Cyan (`#00E5FF`)

---

## 1. Visual Philosophy & Core Pillars

### 1.1 Precision Minimalism
Kinetic Obsidian rejects decorative clutter, artificial 3D skeuomorphism, and heavy box shadows. Depth is achieved purely through **tonal surface stacking** (`#0A0B0E` → `#111317` → `#12151B` → `#1A1E26`) paired with razor-sharp 1px structural dividing lines.

### 1.2 High-Contrast Digital Athletics
Fitness telemetry requires instant comprehension under harsh gym fluorescent lighting or sunlight. The primary kinetic signal **Electric Lime (`#CCFF00`)** delivers maximum contrast against the Obsidian backdrop, creating an electric, urgent, and motivational atmosphere.

### 1.3 Stadium Pills & 16px Tonal Cards
Interactive elements follow strict geometry:
- **Buttons, badges, filter chips, and pill selectors** use complete rounded pill geometry (`border-radius: 9999px`).
- **Cards, modals, and sheets** strictly adhere to 16px rounded corners (`border-radius: 16px`).

---

## 2. Color Architecture & Design Tokens

### 2.1 Dark Mode (Primary Theme — Kinetic Obsidian)

```
┌────────────────────────────────────────────────────────────────────────┐
│  --primary: #CCFF00          (Electric Lime - Kinetic Focus Signal)    │
│  --bg: #0A0B0E               (Base Obsidian Canvas)                   │
│  --surface: #111317          (Level 0 Base Surface)                   │
│  --surface-card: #12151B     (Level 1 Structural Card)                │
│  --surface-elevated: #1A1E26 (Level 2 Modal / Floating Sheet)         │
│  --border: #1E232E           (Uniform 1px Structural Divide)          │
│  --secondary: #00E5FF        (Energetic Cyan - Secondary Vector)      │
│  --error / alert: #FF3B30    (Burn / High Alert Warning)              │
└────────────────────────────────────────────────────────────────────────┘
```

| Token | Hex / Value | Semantic Role & Usage |
| :--- | :--- | :--- |
| `--primary` | `#CCFF00` | Primary kinetic brand action, active workout status, progress fills |
| `--on-primary` | `#0A0B0E` | High-contrast text on primary buttons and badges |
| `--primary-subtle` | `rgba(204, 255, 0, 0.12)` | Chip backgrounds, badge surfaces, subtle hover states |
| `--primary-border` | `rgba(204, 255, 0, 0.35)` | Accent borders on active items, inputs in focus |
| `--secondary` | `#00E5FF` | Secondary metrics, class schedule tags, telemetry vector |
| `--bg` | `#0A0B0E` | Base obsidian canvas color |
| `--surface-card` | `#12151B` | Structural workout cards, machine cards, metrics panels |
| `--surface-elevated`| `#1A1E26` | Modals, bottom navigation bar, floating rest timers |
| `--surface-subtle` | `#222733` | Inset wells, slider backgrounds, disabled state containers |
| `--border` | `#1E232E` | 1px uniform container borders and table rows |
| `--text` | `#FFFFFF` | High-emphasis headers and primary values |
| `--text-secondary` | `#94A3B8` | Mid-emphasis descriptions, timestamps, exercise sub-labels |
| `--text-muted` | `#64748B` | Low-emphasis unit indicators (`kg`, `reps`), watermarks |

### 2.2 Functional Status Tokens (Occupancy & Telemetry)

| Status Token | Hex Value | Semantic Meaning |
| :--- | :--- | :--- |
| `--occupancy-quiet` | `#CCFF00` | Floor capacity < 40% (Plenty of space to train) |
| `--occupancy-moderate` | `#00E5FF` | Floor capacity 40%–75% (Comfortable session pace) |
| `--occupancy-busy` | `#FF8A00` | Floor capacity 75%–90% (Popular peak hours) |
| `--occupancy-full` | `#FF3B30` | Floor capacity > 90% (Turnstile throttling / wait times) |
| `--success` | `#CCFF00` | Successful set completion, booking confirmed |
| `--error` | `#FF3B30` | Out-of-order machine, failed validation, cancelled class |
| `--warning` | `#FFB020` | Waitlist position, subscription renewal reminder |

### 2.3 Light Mode (Alternate Theme — Slate High-Contrast)
For outdoor daytime visibility, the system provides a clean, athletic Slate theme via `[data-theme="light"]`:
- `--bg`: `#F8FAFC` (Slate 50)
- `--surface-card`: `#FFFFFF`
- `--primary`: `#0284C7` (Sky 600)
- `--text`: `#0F172A` (Slate 900)
- `--border`: `#E2E8F0` (Slate 200)

---

## 3. Typography Hierarchy

### 3.1 Font Families
- **Default (LTR / English & French):** `'Plus Jakarta Sans', system-ui, -apple-system, sans-serif`
  - Geometric yet friendly grotesque, engineered for digital interfaces and dense numerical readability.
- **Arabic (RTL):** `'Cairo', 'Plus Jakarta Sans', sans-serif`
  - High-clarity Arabic Naskh geometric hybrid with excellent horizontal balance.

### 3.2 Type Scale & Hierarchy

| Role | Font Size | Weight | Tracking | Line Height | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display H1** | `28px`–`32px` | 900 (Black) | `-0.03em` | `1.15` | Page titles, major telemetry figures |
| **Section H2** | `22px`–`24px` | 800 (ExtraBold) | `-0.02em` | `1.25` | Card headings, workout plan names |
| **Subhead H3** | `18px`–`20px` | 800 (ExtraBold) | `-0.01em` | `1.30` | Modal headers, exercise names |
| **Item H4** | `15px`–`16px` | 700 (Bold) | `0` | `1.40` | Table labels, song titles, class items |
| **Body Large** | `14.5px` | 500 (Medium) | `0` | `1.50` | Primary paragraphs, instructions |
| **Body Normal**| `13.5px` | 400 (Regular)| `0` | `1.50` | Form labels, card descriptions |
| **Caption / Tag**| `11px`–`12px` | 700 (Bold) | `+0.05em` | `1.20` | Badges, status tags (Uppercase) |
| **Metric Digit** | `20px`–`36px` | 900 (Black) | `-0.02em` | `1.0` | Numerical weights, reps, timer digits |

---

## 4. Spacing, Shapes & Elevation

### 4.1 8-Point Spacing Scale
The layout follows an 8pt modular grid (`4px`, `8px`, `12px`, `16px`, `24px`, `32px`, `48px`, `64px`).

### 4.2 Radii Geometry
- `--radius-sm`: `4px` (Micro-tags, progress bar indicators)
- `--radius-md`: `8px` (Input textfields, nested selector chips)
- `--radius-lg`: `16px` (Structural cards, modal containers, bottom sheets)
- `--radius-full`: `9999px` (Action buttons, status badges, filter stadium pills)

### 4.3 Tonal Depth Rules
- In Dark Mode, box shadows are intentionally zeroed out (`--shadow-sm: none; --shadow-lg: none`).
- Visual layering relies exclusively on background elevation steps (`#0A0B0E` → `#12151B` → `#1A1E26`) bounded by 1px subtle borders (`#1E232E` / `#2C3342`).

---

## 5. UI Component Library Specifications

### 5.1 Buttons (`.btn`)
- **Primary Button (`.btn-primary`):**
  - Background: `var(--primary)` (`#CCFF00`)
  - Color: `#0A0B0E` (Base Obsidian, weight 800)
  - Border: None
  - Border Radius: `9999px` (Stadium pill)
  - Padding: `10px 20px` (or `12px 24px` for CTA)
  - Hover / Active: Smooth scale `transform: scale(0.98)` with high-contrast brightness boost.
- **Outline Button (`.btn-outline`):**
  - Background: `transparent` (or `rgba(204, 255, 0, 0.04)`)
  - Border: `1px solid var(--border-elevated)` (or `var(--primary-border)`)
  - Color: `var(--text)` (or `var(--primary)`)
- **Icon Button (`.btn-icon`):**
  - Dimensions: `36px × 36px` (or `42px × 42px`)
  - Border Radius: `50%` or `10px`
  - Centered flex icon alignment, soft hover state.

### 5.2 Cards (`.card`)
- Background: `var(--surface-card)` (`#12151B`)
- Border: `1px solid var(--border)` (`#1E232E`)
- Border Radius: `16px`
- Padding: `16px` to `24px`
- Interactive Card: subtle border color transition to `var(--primary-border)` on hover.

### 5.3 Status Badges (`.status-badge`)
Compact stadium pills displaying operational and activity telemetry:
- **Available / Active:** Green/Lime pill (`background: rgba(204, 255, 0, 0.12)`, `color: #CCFF00`).
- **Out of Order / Error:** Red pill (`background: rgba(255, 59, 48, 0.12)`, `color: #FF3B30`).
- **Waitlisted / Pending:** Amber pill (`background: rgba(255, 176, 32, 0.12)`, `color: #FFB020`).

### 5.4 Form Controls & Inputs
- Background: `var(--surface)` / `var(--surface-subtle)`
- Border: `1px solid var(--border)`
- Border Radius: `8px` (or `9999px` for search pills)
- Focus State: Outline glow eliminated; replaced by crisp `border-color: var(--primary)` and subtle primary border box-shadow.

### 5.5 Rest Timer Overlay (`RestTimerOverlay`)
- Sticky floating bottom drawer with high-contrast countdown digits.
- Preset stadium pills for quick intervals (`30s`, `60s`, `90s`, `120s`).
- Audio toggle chime with Web Audio API synthesis.

---

## 6. Micro-Interactions & Animation Tokens

- **Easing Curve:** Standard cubic-bezier `cubic-bezier(0.16, 1, 0.3, 1)` for snappy kinetic feedback.
- **Duration Tokens:**
  - Micro (Icon hover, button press): `150ms`
  - Structural (Modal slide, page transition): `250ms`
  - Telemetry updates (Occupancy bar transition): `400ms ease`
- **Particle Celebrations:** Triggered via Canvas Confetti upon logging a Personal Record (PR), completing a workout, or unlocking achievement badges.
