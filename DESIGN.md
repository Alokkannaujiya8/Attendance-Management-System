---
name: "AMS Portal â€” HRMS Suite Design System"
description: "A calm, crisp, WCAG-compliant enterprise SaaS design system for HRMS and Attendance Management, built for Angular 20 + Bootstrap 5 + SCSS."
---

## Overview

AMS Portal (HRMS Suite) is an enterprise Human Resource & Attendance Management System designed for HR administrators, people managers, and employees. The interface conveys **calm authority, operational clarity, and effortless scannability**â€”balancing dense workforce data with generous breathing room.

- **Design Style:** Corporate / Modern Minimalism â€” crisp white surfaces over a cool slate-tinted canvas, restrained 1px hairline borders, subtle ambient elevation, and purposeful semantic color.
- **Target Stack Note:** Designed for implementation in Angular 20 + Bootstrap 5 + SCSS, relying exclusively on crisp inline SVG / Material Symbols icons, CSS accents, and clean initials avatars without external stock photography.
- **Theme Polarity:** Light mode primary for daytime enterprise productivity, with complete dark-mode token parity.

## Colors

The palette anchors on a confident **Cobalt Blue** primary (`#0037B0` / `#1D4ED8`) for primary actions and active navigation, paired with a **Deep Teal** secondary (`#006A61`) for attendance highlights and a cool **Slate** neutral scale (`#F8F9FF` canvas, `#FFFFFF` cards, `#0B1C30` ink).

- **Primary & Secondary:** Cobalt anchors primary CTAs, active sidebar items, and focus rings. Teal supports positive attendance trends and secondary accents.
- **Status Badges (HRMS Domain):**
  - **Present / Approved / Active:** `success-container` (`#DCFCE7`) background with `on-success-container` (`#14532D`) text and `success` (`#15803D`) dot/icon.
  - **Late / Half-Day / Pending:** `warning-container` (`#FEF3C7`) background with `on-warning-container` (`#78350F`) text and `warning` (`#B45309`) dot/icon.
  - **On Leave:** `info-container` (`#E0F2FE`) background with `on-info-container` (`#0C4A6E`) text and `info` (`#0369A1`) dot/icon.
  - **Absent / Rejected:** `light-error-container` (`#FFDAD6`) background with `light-on-error-container` (`#93000A`) text and `light-error` (`#BA1A1A`) dot/icon.
  - **Inactive:** `light-surface-container` (`#E5EEFF`) background with `light-on-surface-variant` (`#434655`) text.

```yaml
colors:
  success: "#15803D"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  warning: "#B45309"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  info: "#0369A1"
  info-container: "#E0F2FE"
  on-info-container: "#0C4A6E"
  light:
    primary: "#0037B0"
    on-primary: "#FFFFFF"
    primary-container: "#1D4ED8"
    on-primary-container: "#CAD3FF"
    secondary: "#006A61"
    on-secondary: "#FFFFFF"
    secondary-container: "#86F2E4"
    on-secondary-container: "#006F66"
    tertiary: "#7F2500"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#A73400"
    on-tertiary-container: "#FFC9B7"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F8F9FF"
    on-background: "#0B1C30"
    surface: "#F8F9FF"
    surface-dim: "#CBDBF5"
    surface-bright: "#F8F9FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#EFF4FF"
    surface-container: "#E5EEFF"
    surface-container-high: "#DCE9FF"
    surface-container-highest: "#D3E4FE"
    on-surface: "#0B1C30"
    surface-variant: "#E0E1F4"
    on-surface-variant: "#434655"
    outline: "#747686"
    outline-variant: "#C4C5D7"
    inverse-surface: "#213145"
    inverse-on-surface: "#EAF1FF"
    inverse-primary: "#B7C4FF"
    shadow: "#000000"
    scrim: "#000000"
  dark:
    primary: "#B7C4FF"
    on-primary: "#002682"
    primary-container: "#1D4ED8"
    on-primary-container: "#CAD3FF"
    secondary: "#6BD8CB"
    on-secondary: "#003732"
    secondary-container: "#29A195"
    on-secondary-container: "#001D1A"
    tertiary: "#FFB59C"
    on-tertiary: "#5C1900"
    tertiary-container: "#A73400"
    on-tertiary-container: "#FFC9B7"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#031427"
    on-background: "#D3E4FE"
    surface: "#031427"
    surface-dim: "#031427"
    surface-bright: "#2A3A4F"
    surface-container-lowest: "#000F21"
    surface-container-low: "#0B1C30"
    surface-container: "#102034"
    surface-container-high: "#1B2B3F"
    surface-container-highest: "#26364A"
    on-surface: "#D3E4FE"
    surface-variant: "#434655"
    on-surface-variant: "#C4C5D7"
    outline: "#8E90A0"
    outline-variant: "#434655"
    inverse-surface: "#D3E4FE"
    inverse-on-surface: "#213145"
    inverse-primary: "#2151DA"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

**Plus Jakarta Sans** provides crisp geometric clarity for page titles, KPI figures, and section headings. **Instrument Sans** handles all body copy, form labels, and table cells with high x-height legibility. **Spline Sans Mono** renders employee codes (`EMP-1042`), timestamps (`09:04 AM`), and duration metrics with `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: -0.1px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.4px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

The application uses a persistent **App Shell** on desktop (`1440x900`) and a **Drawer + Top Bar** pattern on mobile (`390x844`):
- **Sidebar (Expanded):** `248px` fixed width (`w-[248px]` / SCSS `$sidebar-width: 248px`), `min-h-screen`, `light-surface-container-lowest` background, `1px` right border (`light-outline-variant`). Houses the "AMS Portal / HRMS Suite" brand header, 7 primary nav items (`Dashboard`, `Employees`, `Attendance`, `Leaves`, `Shifts`, `Holidays`, `Reports`), and `Sign Out` pinned at the bottom.
- **Sidebar (Collapsed):** `72px` width (`$sidebar-collapsed-width: 72px`), centered 20px icons with tooltip labels on hover, preserving exact vertical rhythm.
- **Top Navbar:** `64px` height, `light-surface-container-lowest` background, `1px` bottom border (`light-outline-variant`). Contains mobile menu trigger (`lg:hidden`), page search/title area, notification bell dropdown with unread indicator, and user profile menu (initials avatar, email, and role badge).
- **Responsive Breakpoints:**
  - `sm` (`640px`): Single-column mobile stacks, 16px page padding, drawer navigation.
  - `md` (`768px`): 2-column KPI grid, horizontal filter bars.
  - `lg` (`1024px`): Persistent collapsible sidebar, 3-column or 6-column KPI grid.
  - `xl` (`1280px+`): Full 12-column fluid enterprise grid with `24px` page padding and `16px` grid gutters.
- **Data Table Rhythm:** `48px` minimum row height, `16px` horizontal cell padding, uppercase `label-sm` column headers on `light-surface-container-low` background, and `1px` bottom row dividers (`light-outline-variant`).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **tonal surface contrast + crisp 1px hairline borders** (`border-light-outline-variant`) rather than heavy drop shadows:
- **Canvas (`light-surface` `#F8F9FF`):** Soft cool-slate backdrop.
- **Cards, Sidebar, & Navbar (`light-surface-container-lowest` `#FFFFFF`):** Pure white elevated surfaces with `1px` `light-outline-variant` border and subtle ambient shadow (`0 1px 2px rgba(11, 28, 48, 0.04)`).
- **Dropdowns & Popovers:** `0 8px 24px -4px rgba(11, 28, 48, 0.08)` with `1px` `light-outline-variant` border.
- **KPI Cards:** Hovering subtly lifts border contrast without shifting layout.

## Shapes

Crisp, structured geometry suited to enterprise software:
- **Cards & Tables:** `8px` (`rounded-md`) outer radius.
- **Buttons, Inputs, & Sidebar Nav Items:** `6px` (`rounded`) radius.
- **Checkboxes & Small Tags:** `4px` (`rounded-sm`) radius.
- **Status Pills & Avatars:** `9999px` (`rounded-full`) pill shape.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel immediate and mechanicalâ€”never sluggish or ornamental. State changes on buttons, table rows, and sidebar links resolve in `120ms`. Dropdowns and mobile drawers decelerate smoothly over `200ms`. Respect `prefers-reduced-motion` and animate only `transform`, `opacity`, and `color`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of Voice:** Clear, concise, and operational. Avoid marketing fluff or exclamation marks in enterprise workflows.
- **Capitalisation:** Title Case for navigation items, page titles, and primary CTA buttons (`Add Employee`, `Mark Attendance`, `Apply for Leave`); Sentence case for helper text, descriptions, and empty states.
- **Numbers & Dates:** Use `tabular-nums` for all KPI counts, percentages (`94.2%`), employee codes (`EMP-1001`), and timestamps (`09:02 AM`). Use `DD MMM YYYY` for dates (`20 Dec 2026`).
- **Action Labels:** Always verb-first (`Add Employee`, `Check In`, `Approve`, `Reject`, `Sign In`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** â†’ `@components/badge.html` â€” `badge-numeric`, `badge-dot`
- **Button** â†’ `@components/button.html` â€” `button-primary`, `button-icon`, `button-with-icon`
- **Card** â†’ `@components/card.html` â€” `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** â†’ `@components/input-field.html` â€” `input-field-text`, `input-field-icon`
- **Table** â†’ `@components/table.html` â€” `table-standard`, `table-interactive`, `table-selectable`

