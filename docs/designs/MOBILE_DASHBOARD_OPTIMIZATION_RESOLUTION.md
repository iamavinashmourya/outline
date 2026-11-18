# Resolution Document: Mobile Dashboard Optimization Spec (V1.0.0)
## Dual Goldfish Review Synthesis, Blocker Elimination & Architectural Resolution

**Feature**: Mobile-First Dashboard Redesign & Complete Mobile Optimization  
**Status**: APPROVED & RESOLVED FOR EXECUTION  
**Date**: 2026-11-16  
**Auditors**:
- `egm-design` (Hostile Design Critic)
- `egm-implementation-readiness` (Implementation Readiness Auditor / Tech Lead)

---

## 1. Executive Summary of Audit Findings

Both Goldfish auditors praised the core UX objective—eliminating mobile vertical scroll fatigue and replacing 3 vertically stacked action buttons with a dominant primary CTA and a sleek horizontal action row.

However, both reviewers exposed critical blockers:
1. **Touch Target Standard (WCAG 2.5.5 / Apple HIG)**: The draft specified `min-height: 2.35rem` (37.6px). It must be updated to `min-height: 2.75rem` (44px) with responsive fluid horizontal padding.
2. **Width Budget on 320px–360px**: In a 3-column chip row, 3 wide labels with icons could wrap or clip on narrow devices.
   *Resolution*: Clamp dashboard mobile page padding to `1rem` (16px) and card padding to `1rem`, with fluid chip text `font-size: clamp(0.72rem, 2.4vw, 0.8125rem);` and `flex: 1 1 0; min-width: 0;`.
3. **DOM Selector Mismatches**:
   - Spec used `.metric-value-row` and `.metric-number` (which do not exist).
     *Resolution*: Target verified DOM classes `.dashboard-metric-card .metric-card-value-wrap` and `.metric-value`.
   - Spec used `.focus-primary-btn`.
     *Resolution*: Target verified DOM class `.focus-primary-cta`.
4. **"Today's Study Queue" Scope**:
   - Both auditors noted that Section 3 lacked an implementation spec for a separate queue component.
   *Resolution*: Descope the auxiliary queue widget from V1.0.0. The hero focus card's `NEXT UP · LESSON X` block already functions as the primary active queue item, keeping the mobile dashboard lean and fast.
5. **Quiz Action Chip Routing**:
   *Resolution*: Link directly to `/courses/${slug}/${nextLessonNumber}#quiz` via `<a class="focus-chip" ...>` instead of an undefined button.
6. **2x2 Metric Grid CSS Specificity**:
   *Resolution*: Update lines 1950–1968 in `public/styles.css` directly: allow `grid-template-columns: repeat(2, minmax(0, 1fr))` to scale smoothly down to 320px with compact padding, removing the obsolete 36rem single-column override.
7. **Stageshow Phone Showcase Standards**:
   - Use `cursor={{ style: 'touch' }}` for authentic touch circle interaction.
   - Use authentic SVG icons (zero emoji in UI).
   - Use styled `div`/`span` instead of `h1`–`h6`.
   - Realistic choreography: touch tap on `Continue lesson 4`, touch scroll down to habit streak and 2x2 metrics, touch tap on `Syllabus`, seamless loop reset.

---

## 2. Item-by-Item Review Matrix & Consensus

| Item | Source | Severity | Decision | Exact Engineering Change |
| :--- | :--- | :--- | :--- | :--- |
| **Touch Target Size** | Design & Readiness | **Blocker** | **Resolved** | Set `.focus-chip { min-height: 2.75rem; }` (44px). |
| **Width Budget (< 380px)** | Design & Readiness | **Blocker** | **Resolved** | Clamp dashboard mobile padding to `1rem`, `.focus-chip` text to `clamp(0.72rem, 2.4vw, 0.8125rem)`, `flex: 1 1 0; min-width: 0;`. |
| **Selector Mismatches** | Readiness | **Blocker** | **Resolved** | Target `.focus-primary-cta`, `.metric-card-value-wrap`, `.metric-value`. |
| **Today's Study Queue Scope** | Design & Readiness | **Blocker** | **Resolved** | Descope separate queue widget to V1.1.0; rely on Hero Card's active lesson milestone. |
| **Quiz Chip Routing** | Design & Readiness | **Major** | **Resolved** | Use `<a class="focus-chip" href="/courses/${slug}/${nextLessonNumber}#quiz">`. |
| **Metric Grid CSS Refactor** | Readiness | **Major** | **Resolved** | In `styles.css:1950-1968`, maintain `repeat(2, minmax(0, 1fr))` on mobile down to 320px with compact padding, replacing the 36rem 1-col override. |
| **7-Day Consistency Reflow** | Design & Readiness | **Major** | **Resolved** | Fluid clamping on `.week-day-box`: `clamp(1.75rem, 6.5vw, 2.25rem)`. |
| **Stageshow Realism** | Design | **Blocker** | **Resolved** | Use `<Phone width={358} frame="pro" island>`, `cursor={{ style: 'touch' }}`, SVG icons, touch gesture choreography. |

---

## 3. Implementation Approval

The specification is now 100% actionable and ready for code execution in `public/styles.css`, `public/app.js`, and `.agents/skills/stageshow/examples/courseit-mobile-dashboard/`.
