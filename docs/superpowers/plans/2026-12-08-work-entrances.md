# Work Entrances Implementation Plan

> **For agentic workers:** Execute inline with executing-plans; use the project-authorized DeepSeek handoff for final review and publishing.

**Goal:** Deliver the approved six category-specific entrances without regressing touch scrolling.

**Architecture:** A small route-motion module uses existing Astro lifecycle events and the persistent veil. A dedicated stylesheet provides decorative panels/marks. Page content remains structurally unchanged; finite Web Animations animate existing elements and release their styles on completion.

**Tech Stack:** Astro 5, JavaScript, CSS, native Web Animations API. No dependencies.

**Spec:** ../specs/2026-12-08-work-entrances-design.md

## Global Constraints

- Only transform and opacity; no additional animation loops or pointermove listeners.
- Exit 130ms, entry at most 500ms; network fetch may take longer.
- Respect reduced motion, touch scrolling, theme switching, history and cancelled navigation.
- Keep existing works, atlas and easter eggs. Never stage the unrelated .claude directory.

## Task 1: Route lifecycle and category motion

Files: create src/scripts/work-transitions.js and src/styles/work-transitions.css; modify src/layouts/Base.astro.

- [x] Replace the single veil with two decorative panels, four framing corners and two construction guides, all aria-hidden inside the existing persistent veil.
- [x] Export initWorkTransitions(); bind once during Base boot. Route matching is exactly /work/(film|game|ui|identity|poster|tools)/, with an optional trailing slash.
- [x] Wrap the Astro preparation loader to await both the existing load and the 130ms cover. Cancel old animations before each navigation and clean up on its AbortSignal. Keep existing fallback transitions for other routes.
- [x] On before-swap, set the destination document's data-work-transition attribute and suppress duplicate root view-transition animation. On after-swap, animate existing first-screen selectors for 500ms or less and clear all transient styles afterward. Back/forward and reduced motion bypass custom animation.
- [x] Use .take__frame/.take__text; .gm-cover/.gm-copy; .compare/.ui-intro; .id-plate/.id-intro; first visible .ps-tile elements/.ps-intro; .tl-intro/.tl-piece for the six routes. Decorative marks fit the destination content's bounding rectangle, not arbitrary screen coordinates.
- [x] Build with the workspace Node executable and inspect git diff --check.

## Task 2: Functional and visual verification

Files: test scripts/screenshots under F:/deepseek/test2/shots (outside repository).

- [x] Via CDP, click real links from homepage/Work and assert destination pathname, active finite animations, correct category, and cleanup after 650ms.
- [x] Capture midpoint frames and completed pages at 1440 and 390 for all six routes; inspect both themes. Assert no horizontal overflow or runtime errors.
- [x] Test history restoration, rapid navigation, reduced motion (no custom animations), direct entry and native mobile scrolling. Verify representative existing interactions after navigation.
- [x] Run shots/audit.mjs and the production build. Check only related files are changed.
- [x] Dynamically find the portfolio DeepSeek session with Orca CLI and send the authorized review/build/commit/push handoff; end the turn after delivery.
