# Resolution Ledger: Gen-Z Avatar System Specification

**Document Reference**: [GENZ_AVATAR_SYSTEM_SPEC.md](file:///c:/Users/avina/Documents/Codex/2026-11-04/new-chat/courseit-local/docs/designs/GENZ_AVATAR_SYSTEM_SPEC.md)  
**Reviewers**:
- **Hostile Design Critic** (`egm-design`)
- **Implementation Readiness Auditor** (`egm-implementation-readiness`)  
**Resolution Date**: November 17, 2026  
**Status**: Resolved & Awaiting User Approval

---

## 1. Synthesis of Goldfish Findings & Consensus

Both independent reviewers raised critical, complementary insights:
1. **Aesthetic & Brand Cohesion**: The system must not look like 2017 "boomer vaporwave" or cheap NFT clip-art. It must harmonize with CourseIt's **Warm Obsidian & Alpine Editorial Sanctuary** using OKLCH chroma caps ($\le 0.14$), refined tactile mascot/graphic treatments, and preserve the option for classic high-craft typographic monograms.
2. **Micro-Scale Legibility (Multi-LOD)**: Fine details collapse at 18px–22px (topbar/sidebar). A 2-tier Level of Detail (LOD) architecture is mandatory so micro avatars present bold silhouette/duotone forms while macro avatars (52px–84px) showcase rich textures and ambient rim lighting.
3. **Module Architecture**: `src/avatar.mjs` was unreachable by the client browser. Consolidating the engine into `public/avatar.js` makes it isomorphic: importable by Node.js (`server.mjs`, `db.mjs`) and the browser (`public/app.js`) with zero build step.
4. **Security & Data Contract**: Prevent XSS by strictly forbidding raw, unsanitized user-submitted SVGs; restrict custom image uploads to safe raster data URIs (`data:image/png;base64,...`) capped at 64KB, or valid `https://` URLs.
5. **DOM Completeness**: Include `/profile` hero avatar alongside topbar, sidebar, roadmaps, and settings. Standardize avatar sizing tokens (`.avatar-xs`, `.avatar-sm`, `.avatar-md`, `.avatar-lg`, `.avatar-xl`).

---

## 2. Itemized Resolution Table

| # | Auditor | Severity | Issue | Concrete Resolution |
|---|---------|----------|-------|---------------------|
| **1** | Design | **Blocker** | "Boomer-Coded" synthwave/vaporwave tropes & NFT clip-art risk | Replace 80s tropes with 12 authentic, contemporary aesthetics: *Alpine Wanderer, Studio Typographer, Lo-Fi Risograph, Thermal Mesh, Cyber-Glitch Halftone, Bauhaus Prismatic, Monoline Botanical, Ceramic Clay, Streetwear Monochrome, Astral Constellation, Deep Obsidian, Ember Flame*. Use monoline vector geometry, refined gradients, and atmospheric lighting instead of cartoon caricature clip-art. |
| **2** | Design | **Blocker** | Palette clash with CourseIt "Warm Obsidian / Alpine" brand | Enforce an OKLCH chroma cap ($\le 0.14$). Bind background colorways to CourseIt illustration tokens (`--color-mountain-near`, `--color-forest-tree`, `--color-peach-soft`, `--color-accent-soft`). Avatars feature an ambient rim light and border ring (`1.5px solid var(--color-rule)`) preventing background bleed in dark mode. |
| **3** | Design | **Blocker** | 16px–24px legibility collapse | Adopt 2-Tier LOD: Micro LOD (18px–28px) renders bold geometric duotone silhouettes and clean emblems without micro clutter. Macro LOD (36px–84px) reveals fine linework, textures, and depth. |
| **4** | Design | **Major** | Serious learners alienated / loss of monograms | Provide 4 distinct avatar categories in Settings Avatar Studio: (A) Curated Personas, (B) Abstract Mineral & Gradients, (C) High-Craft Editorial Monogram (Newsreader serif on curated slate colorways), and (D) Custom Image URL/Upload. Users can toggle back to Classic Monogram with 1 click. |
| **5** | Design & Readiness | **Blocker** | SVG Storage & URL Resolution Anti-Pattern | Standardize `accounts.avatar_url`: <br>1. Presets store `preset:<id>` (e.g. `preset:alpine-wanderer`).<br>2. Procedural rolls store `seed:<hex>` (e.g. `seed:e4a81b`).<br>3. Custom uploads store `data:image/png;base64,...` or `https://...`.<br>`renderAvatarMarkup()` seamlessly resolves `preset:*` and `seed:*` via the isomorphic `avatar.js` engine into inline SVG data URIs, ensuring zero 404 broken image links. |
| **6** | Readiness | **Blocker** | Module boundary: `src/` not served to browser | Place the engine in `public/avatar.js` as an isomorphic ES module. Both `server.mjs` and `public/app.js` import `{ generateAvatarSvg, PRESET_ARCHETYPES, AVATAR_CATEGORIES } from "./avatar.js"`. Zero bundler required. |
| **7** | Readiness | **Major** | Missing SVG geometry, FNV-1a bit math, gradient ID collisions | Formalize standard `viewBox="0 0 100 100"`. Implement 32-bit FNV-1a hash with bit-shift layer distribution. Inject dynamic gradient IDs (`id="cg-${hash.slice(0,6)}-${index}"`) preventing DOM cross-talk across multiple avatars. |
| **8** | Readiness | **Major** | Profile Page (`/profile`) omitted | Wire `renderAvatarMarkup(account, "xl")` into `public/app.js` line 2680 (`profilePage`), maintaining `.profile-avatar-status` active indicator. |
| **9** | Design & Readiness | **Major** | Security: Stored XSS via raw SVG data URIs | Disallow arbitrary user-submitted `<svg>` payloads. Custom uploads accept only safe raster data URIs (`data:image/png`, `data:image/jpeg`, `data:image/webp`) or `https://` URLs. Enforce a 64KB ceiling. Always render via `<img src="..." alt="">`. |
| **10** | Readiness | **Major** | Settings Bento Grid UX & State Flow | Expand Card D (`#section-account`) into a dedicated Avatar Studio card (`.settings-span-6`). When the user clicks a preset or rolls, optimistically update `state.session.avatarUrl` and `state.dashboard.account.avatarUrl`, immediately refresh `.header-avatar-btn`, `.sidebar-profile`, and the studio preview, and display a confirmation toast. |
| **11** | Readiness | **Moderate** | CSS sizing & collapsed sidebar rail | Standardize CSS classes: `.avatar-xs` (18px), `.avatar-sm` (22px), `.avatar-md` (32px), `.avatar-lg` (52px), `.avatar-xl` (84px). Ensure inner `img` uses `width: 100%; height: 100%; object-fit: cover; border-radius: 50%`. Handle `.workspace-shell.is-collapsed .sidebar-profile` gracefully. |
| **12** | Readiness | **Moderate** | Testing infrastructure alignment | Write tests in `tests/avatar.test.mjs` using Node 22 native test runner (`node:test`, `node:assert`). Validate FNV-1a determinism, SVG syntax validity, unique gradient IDs, and API response contracts. |

---

## 3. Concrete Architectural Specifications

### 3.1 Isomorphic Avatar Module (`public/avatar.js`)
```javascript
// public/avatar.js
export const PRESET_ARCHETYPES = [
  { id: "alpine-wanderer", name: "Alpine Wanderer", category: "persona", ... },
  { id: "studio-typographer", name: "Studio Typographer", category: "editorial", ... },
  { id: "lofi-risograph", name: "Lo-Fi Risograph", category: "persona", ... },
  { id: "thermal-mesh", name: "Thermal Mesh", category: "abstract", ... },
  { id: "cyber-halftone", name: "Cyber Halftone", category: "persona", ... },
  { id: "bauhaus-prismatic", name: "Bauhaus Prismatic", category: "abstract", ... },
  { id: "monoline-botanical", name: "Monoline Botanical", category: "editorial", ... },
  { id: "ceramic-clay", name: "Ceramic Clay", category: "persona", ... },
  { id: "streetwear-mono", name: "Streetwear Mono", category: "persona", ... },
  { id: "astral-constellation", name: "Astral Explorer", category: "abstract", ... },
  { id: "deep-obsidian", name: "Deep Obsidian", category: "editorial", ... },
  { id: "ember-flame", name: "Ember Flame", category: "persona", ... }
];

export function fnv1a(str) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function generateAvatarSvg(seed, options = { size: "macro" }) {
  // Returns clean, self-contained SVG string with unique gradient IDs
}

export function resolveAvatarSrc(avatarUrlOrSeed, displayName = "Learner") {
  // Resolves preset:*, seed:*, http*, or falls back to deterministic seed SVG data URI
}
```

### 3.2 Database & API Contracts
- `src/db.mjs`:
  - `updateAccountAvatar(accountId, avatarUrl)`: updates `accounts.avatar_url`.
  - `getAccount()` / `accountById()`: if `avatar_url` is null, computes default `seed:${id.slice(0, 8)}`.
- `server.mjs`:
  - `GET /api/avatars/presets`: returns array of 12 archetypes with rendered SVG data URIs and categories.
  - `POST /api/account/avatar`: accepts `{ presetId }`, `{ seed }`, or `{ customUrl }` (validated safe raster $\le$ 64KB or `https://`). Updates account and returns updated user object.

---

## 4. Verification & Testing Strategy

1. **Unit Test Suite** (`tests/avatar.test.mjs`):
   - `node --test tests/avatar.test.mjs`
   - Deterministic seed generation (same seed = same SVG output).
   - Valid XML tags and absence of unescaped characters.
   - Unique gradient ID prefixing to prevent DOM collision.
   - Preset resolution integrity.
2. **Regression Suite**:
   - `node scripts/test_runner.mjs` (34/34 passing).
   - `node scripts/test_live_server.mjs` (all 7 sections passing).
3. **Visual Verification Script** (`scripts/verify_genz_avatars.mjs`):
   - Launches headless browser to capture screenshots of:
     - Topbar and sidebar avatar rendering across Light & Dark modes.
     - Settings Avatar Studio bento card with preset picker and roll action.
     - Profile page hero showcase.
4. **Graphify Sync**:
   - Run `graphify update .` to update the AST knowledge graph.
