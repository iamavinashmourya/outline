# Architecture & Design Specification: Tavily-Inspired Frontend Overhaul with Stageshow Interactive UI

**Document Status**: Approved EGM Specification  
**Date**: November 18, 2026  
**Target Systems**: `public/app.js`, `public/styles.css`, `public/tokens.css`, `scripts/test_runner.mjs`  
**Inspiration & Benchmark**: [Tavily AI (tavily.com)](https://www.tavily.com/) & Stageshow Interactive Engine (`.agents/skills/stageshow/`)  
**User Request**: *"Give new complete new design to frontend site with new detailed and new things add on frontend using stage show skill and want site design like https://www.tavily.com/"*

---

## 1. Executive Summary & Aesthetic Architecture

### 1.1 The Vision
CourseIt's public landing page (`/`) is transformed into a developer-grade, high-precision, cinematic dark product experience modeled directly after **Tavily (https://www.tavily.com/)**, incorporating the **Stageshow skill** for miniature interactive product UI.

Key design tenants:
- **Obsidian Dark Canvas Scoped to Landing**: Deep obsidian/void dark canvas (`#08090b` to `#0d0f14`) paired with subtle radial light bleeds (electric cyan `#38bdf8`, vibrant violet `#818cf8`, and indigo `#6366f1`), strictly scoped to `.tavily-landing` so that root design system tokens and other pages remain intact.
- **Luminous Micro-Borders**: Elevated glassmorphic surfaces with semi-transparent borders (`rgba(255, 255, 255, 0.08)` to `rgba(255, 255, 255, 0.14)`), backdrop blurs, and specular light edges.
- **Interactive Console in Hero**: A signature Tavily pattern where an interactive search/action bar sits directly in the hero, featuring multi-mode tab pills and instant generation affordance.
- **Miniature Product Stageshow Showcase**: A framed, breathing, interactive representation of CourseIt with authentic web breadcrumbs, bounded player, and an interactive quiz satellite card with timestamp replay.
- **Asymmetric Bento Grid Architecture**: Detailed cards displaying the multi-step AI pipeline, diagnostic assessment, study pacing, avatar identity, and data sovereignty.
- **Developer / Agent Terminal**: Live tabbed code playground demonstrating the underlying API, schemas, and quickstart commands.

---

## 2. 9-Section Architecture

1. **Section 1: Tavily-Style Hero & Interactive Console**:
   - Status kicker: `⚡ AUTONOMOUS CURRICULUM ENGINE · POWERED BY NEMOTRON 120B`
   - H1: `Turn any YouTube video or topic <span class="tavily-text-glow">into structured mastery.</span>` (Preserves test runner assertion).
   - Console with mode switcher: `⚡ Full Curriculum`, `🚀 Crash Course`, `🔬 Deep Dive`, `🎯 Diagnostic Test`.
   - Fast URL/Topic input with `[Build Course →]` CTA.
   - Setup prompt copy button: `[📋 Copy AI Setup Prompt]`.
2. **Section 2: Stageshow Interactive Product Showcase (`id="features"`)**:
   - CourseIt web chrome (`courseit.xyz/c/neural-networks/4`), traffic dots, telemetry badge.
   - Left: Syllabus navigation (active lesson detailed, others skeleton bars per Stageshow restraint rules).
   - Center: Bounded custom video player with live waveform track, synchronized captions, and play toggle.
   - Right: Interactive satellite quiz card with instant feedback and `[▶ Replay 06:14 explaining this]` jump action.
3. **Section 3: Capability & Trust Marquee**:
   - NVIDIA Nemotron 120B · YouTube Data v3 · Supadata Transcripts · Tavily Search API · SQLite Sovereignty · OAuth 2.0.
4. **Section 4: The Tavily Asymmetric Bento Grid (`id="how-it-works"`)**:
   - Card 1 (Span 8): Autonomous Multi-Source Pipeline (interactive node flow, latency stats).
   - Card 2 (Span 4): Adaptive Diagnostic Placement (skip calculator: 6h -> 2h 40m).
   - Card 3 (Span 4): Tactile Daily Cadence (interactive minutes radio pills & rolling projection).
   - Card 4 (Span 4): GenZ Avatar Identity Studio (procedural vector roll preview).
   - Card 5 (Span 4): 100% Data Sovereignty (local SQLite, 1-click JSON export, zero cookies).
5. **Section 5: Developer & Agent Terminal**:
   - Tabbed editor: Python SDK, TypeScript SDK, cURL REST, Course Schema JSON.
   - Syntax-highlighted code block with 1-click copy.
6. **Section 6: Curated Starter Curriculums (`id="courses"`)**:
   - Category filter pills: `All Curriculums`, `AI & ML`, `Computer Science`, `Web Engineering`, `Productivity`.
   - Dark course cards from `courses.json`.
7. **Section 7: Competitive Advantage Matrix**:
   - CourseIt vs Passive YouTube vs Generic MOOCs.
8. **Section 8: Interactive FAQ Accordion**:
   - Expandable questions on AI keys, video limits, and free access.
9. **Section 9: High-Impact Closing CTA Hero**:
   - Luminous neon gradient backdrop with quick topic entry and `[Start Learning Free]`.

---

## 3. Verification & Safety Standards
- **Zero Horizontal Overflow**: `document.documentElement.scrollWidth === window.innerWidth` across 360px, 390px, 768px, 1024px, and 1280px.
- **Test Integrity**: Full pass on `node scripts/test_runner.mjs` (36/36) and `node scripts/test_live_server.mjs`.
- **Knowledge Graph**: Update via `graphify update .`.
