---
name: "Papel — Minimalist PDF Workspace"
description: "Warm paper-toned minimalist design system for focused document reading and precision lasso-eraser annotation cleanup."
---

## Overview

**Papel** is a calm, tactile, minimalist web workspace built for reading PDF documents and cleaning up annotations with a precision lasso-eraser tool. The interface steps back so the paper sheet remains the undisputed focal point: warm off-white surfaces frame crisp white PDF pages, while a single warm amber primary accent highlights the active tool without visual clutter.

- **Audience:** Students, researchers, legal reviewers, and professionals who read and clean up marked-up PDFs on desktop web.
- **Style:** Minimalism with Soft Precision — generous whitespace, 1px hairline borders, flat tonal layers, and restrained typography.

## Colors

The palette pairs warm paper neutrals with a burnt amber primary for active tool states and a deep forest green secondary for confirmation and completion cues. Light mode is the primary experience.

- **Primary:** Warm burnt amber (`#903F00` / container `#B45309`) signals the active "Lazo borrador" tool and primary actions.
- **Secondary:** Deep forest green (`#006C4E`) indicates saved states and non-destructive confirmations.
- **Surfaces:** Warm paper (`#FBF9F6`) canvas with pure white (`#FFFFFF`) reserved for the PDF sheet itself, creating natural figure-ground separation without heavy drop shadows.

```yaml
colors:
  light:
    primary: "#903F00"
    on-primary: "#FFFFFF"
    primary-container: "#B45309"
    on-primary-container: "#FFF1EB"
    secondary: "#006C4E"
    on-secondary: "#FFFFFF"
    secondary-container: "#97F5CC"
    on-secondary-container: "#007353"
    tertiary: "#005998"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#0072C0"
    on-tertiary-container: "#EEF3FF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FBF9F6"
    on-background: "#1B1C1A"
    surface: "#FBF9F6"
    surface-dim: "#DBDAD7"
    surface-bright: "#FBF9F6"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F5F3F0"
    surface-container: "#EFEEEB"
    surface-container-high: "#EAE8E5"
    surface-container-highest: "#E4E2DF"
    on-surface: "#1B1C1A"
    surface-variant: "#FADDCE"
    on-surface-variant: "#564338"
    outline: "#897267"
    outline-variant: "#DDC1B3"
    inverse-surface: "#30312F"
    inverse-on-surface: "#F2F0ED"
    inverse-primary: "#FFB68E"
  dark:
    primary: "#FFB68E"
    on-primary: "#532200"
    primary-container: "#B45309"
    on-primary-container: "#FFF1EB"
    secondary: "#7BD8B1"
    on-secondary: "#003827"
    secondary-container: "#017756"
    on-secondary-container: "#9DFBD1"
    tertiary: "#9FCAFF"
    on-tertiary: "#003259"
    tertiary-container: "#0072C0"
    on-tertiary-container: "#EEF3FF"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#131412"
    on-background: "#E4E2DF"
    surface: "#131412"
    surface-dim: "#131412"
    surface-bright: "#393938"
    surface-container-lowest: "#0E0E0D"
    surface-container-low: "#1B1C1A"
    surface-container: "#1F201E"
    surface-container-high: "#2A2A28"
    surface-container-highest: "#343533"
    on-surface: "#E4E2DF"
    surface-variant: "#564338"
    on-surface-variant: "#DDC1B3"
    outline: "#A48C7F"
    outline-variant: "#564338"
    inverse-surface: "#E4E2DF"
    inverse-on-surface: "#30312F"
    inverse-primary: "#9B4500"
```

## Typography

**Plus Jakarta Sans** anchors document titles and section headings with clean geometric clarity. **Instrument Sans** handles toolbar labels, body copy, and menus with high legibility at small sizes. **Source Code Pro** renders page counters, zoom percentages, and stroke counts with tabular precision.

```yaml
typography:
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.15px
  title-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 19px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.25px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

The workspace uses a **Split Thumbnails + Main Viewer** desktop layout: a 56px top bar spans the full width with the document title and primary tool controls (including the centered **Lazo borrador** button), a slim 176px collapsible left rail displays page thumbnails, and the main canvas centers the PDF sheet with generous breathing room on an 8px spacing grid.

- **Desktop (1280px+):** Persistent slim thumbnail strip on the left, full-width top toolbar, centered PDF viewer stage.
- **Tablet & Mobile (<768px):** Thumbnail rail collapses into a toggleable drawer; top toolbar keeps the **Lazo borrador** button and page indicator visible at all times.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **tonal surface steps** and **1px hairline borders** (`outline-variant`) rather than heavy shadows. The top bar and thumbnail rail sit on `surface-container-low`, the viewer stage sits on `surface-container`, and the PDF document sheet rises on `surface-container-lowest` (`#FFFFFF`) with a crisp 1px border and a whisper-soft ambient shadow (`0 2px 12px rgba(27, 28, 26, 0.06)`).

## Shapes

Soft Precision geometry: 8px corners on interactive buttons and toolbar pills, 12px on the PDF document container and floating chips, and 4px on page thumbnail previews.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and immediate so tool switching and erasing feel tactile without distracting from reading. Tool button toggles and hover states resolve in 120ms; floating undo/status chips enter in 180ms with deceleration.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Calm, direct, and functional in Spanish. No marketing fluff or redundant tooltips.
- **Capitalisation:** Sentence case for all buttons, labels, and status messages (e.g., `Lazo borrador`, `Deshacer`, `Página 1 de 4`).
- **Terminology:** Always use `Lazo borrador` for the lasso-eraser tool, `Documento` or `PDF` for the file, and `Trazos` for erasable annotations.
- **Do's and Don'ts:**
  - Do keep the **Lazo borrador** button clearly labeled and visually distinct in the top toolbar above the PDF viewer.
  - Do keep the PDF sheet clean, readable, and centered with generous margins.
  - Don't add unrequested sidebars, chat panels, or cluttered multi-row drawing toolbars.
  - Don't use glassmorphism (`backdrop-blur`) or heavy drop shadows.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Tooltip** → `@components/tooltip.html` — `tooltip-standard`, `tooltip-dismissible`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
