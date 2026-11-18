# Architecture & Design Specification: Gen-Z Generative & Curated Avatar System

**Document Status**: Elephant Approved Specification (Post-Goldfish Resolution)  
**Date**: November 17, 2026  
**Target Systems**: `public/avatar.js`, `src/db.mjs`, `server.mjs`, `public/app.js`, `public/styles.css`  
**Reference Screenshots**: 
- `media_1794856715928_48bda8ca.png` (Sidebar initial monogram)
- `media_1794856721284_3f1079ce.png` (Top bar profile button)
- `media_1794856726984_3b8533f2.png` (Monogram crop)
- `docs/designs/GENZ_AVATAR_SYSTEM_RESOLUTION.md` (Resolution Ledger)

---

## 1. Executive Summary & Problem Analysis

### 1.1 The Symptom
The user shared three zoomed-in screenshots of the current avatar presentation: a plain, flat circle containing a single orange letter `"L"` on a pale peach background.  
User prompt:
> *"I want generate user profile image for every user with cool profile images genz based cool images that likes and trends according"*

### 1.2 Root Cause & Opportunity
Currently, users without third-party OAuth provider profile photos fall back to a generic single-letter text monogram:
```html
<span class="profile-avatar">L</span>
<span class="avatar-monogram">L</span>
```
This looks like an unstyled placeholder from 2012. Modern digital culture prizes expressive identity, visual aesthetics, and personalization (e.g., Discord Nitro, GitHub retro avatars, lo-fi aesthetics, contemporary streetwear, tactile risograph stamps, and modern editorial graphic design).

### 1.3 Design Goals
1. **Universal Zero-Configuration Cool**: Every user automatically receives a unique, vibrant, high-res Gen-Z vector avatar derived deterministically from their identity seed (account ID or username). No user ever sees a boring single-letter fallback unless they explicitly choose the "Classic Editorial Monogram" style.
2. **Contemporary Visual Culture Harmonized with CourseIt**:
   - 12 curated archetypes across 3 aesthetic families:
     - **Personas**: *Alpine Wanderer, Lo-Fi Risograph, Cyber Halftone, Ceramic Clay, Streetwear Monochrome, Ember Flame*
     - **Abstract Identifiers**: *Thermal Mesh, Bauhaus Prismatic, Astral Constellation*
     - **Editorial Craft**: *Studio Typographer, Monoline Botanical, Deep Obsidian*
   - Strictly bound to CourseIt's design tokens and OKLCH color space (chroma cap $\le 0.14$), preventing neon clashes.
3. **Multi-Tier Level of Detail (LOD)**:
   - **Micro LOD (18px–28px)**: Bold duotone macro geometry and clean emblems calibrated for instant semantic recognition on topbars, sidebars, and recent course items.
   - **Macro LOD (36px–84px)**: Rich vector depth, subtle highlights, and atmospheric rim lighting for profile pages and the Avatar Studio.
4. **Isomorphic Zero-Dependency Architecture**:
   - Consolidated in `public/avatar.js` as an ES module. Usable by Node.js (`server.mjs`, `db.mjs`) and the browser (`public/app.js`) with zero external npm dependencies and zero build step.
5. **Interactive Avatar Studio in Settings (`/settings`)**:
   - Showcase with dynamic glow preview.
   - 🎲 **Roll Random Avatar** button.
   - 12-item visual archetype picker with instant 1-click apply.
   - Option to toggle back to **Classic Editorial Monogram** or paste a custom photo URL.
6. **Robust Security & Persistence**:
   - Stored in SQLite `accounts.avatar_url` as lightweight identifier keys (`preset:<id>`, `seed:<hex>`) or verified raster data URIs (`data:image/png;base64,...` $\le$ 64KB) or `https://` URLs.
   - Zero raw unsanitized user SVG injection, eliminating XSS risks.

---

## 2. Technical Architecture & Component Flow

```
┌─────────────────────────────────────────────────────────────┐
│                 public/avatar.js (Isomorphic)               │
│  - FNV-1a Hash Generator (Seed -> 32-bit uint)              │
│  - 12 Curated Gen-Z Archetypes                              │
│  - Procedural Multi-LOD SVG Builder (ViewBox 0 0 100 100)   │
│  - Dynamic Gradient Prefixing (id="cg-${hash}-${idx}")      │
│  - resolveAvatarSrc() Helper                                │
└──────────────┬──────────────────────────────┬───────────────┘
               │                              │
       (Server-side import)           (Client-side import)
               │                              │
               ▼                              ▼
      ┌─────────────────┐            ┌─────────────────┐
      │   server.mjs    │            │  public/app.js  │
      │  & src/db.mjs   │            │                 │
      │                 │            │ - Topbar (22px) │
      │ - Preset Route  │            │ - Sidebar(22px) │
      │ - Avatar Update │            │ - Profile(76px) │
      │ - Default Seed  │            │ - Studio (84px) │
      └─────────────────┘            └─────────────────┘
```

---

## 3. The 12 Curated Gen-Z Archetypes

| ID | Name | Category | Base Visual Theme |
|----|------|----------|-------------------|
| `alpine-wanderer` | Alpine Wanderer | Persona | Terracotta mountain silhouette, fleece collar, warm dusk glow |
| `studio-typographer` | Studio Typographer | Editorial | Newsreader serif ligature stamp, inkwell background, brass ring |
| `lofi-risograph` | Lo-Fi Risograph | Persona | Tactile halftone dither, headphones, dual-tone matcha & slate |
| `thermal-mesh` | Thermal Mesh | Abstract | Fluid OKLCH heat-map mesh gradient, floating geometric contour |
| `cyber-halftone` | Cyber Halftone | Persona | Dark techwear silhouette, cyan-accented visor, dot-matrix grid |
| `bauhaus-prismatic` | Bauhaus Prismatic | Abstract | Interlocking terracotta, amber, and cobalt geometric planes |
| `monoline-botanical` | Monoline Botanical | Editorial | Crisp 1.5px monoline alpine flora, sage slate disc, bone accent |
| `ceramic-clay` | Ceramic Clay | Persona | Soft claymorphic rounded silhouette, pastel peach & terra tones |
| `streetwear-mono` | Streetwear Mono | Persona | High-contrast monochrome, oversized hoodie collar, minimal badge |
| `astral-constellation` | Astral Explorer | Abstract | Celestial line chart, starlight vertex network, nocturnal navy |
| `deep-obsidian` | Deep Obsidian | Editorial | Smoked obsidian crystal facet, warm copper specular rim highlight |
| `ember-flame` | Ember Flame | Persona | Stylized energetic flame crown, warm cedar backdrop, dark collar |

---

## 4. Database & API Contracts

### 4.1 Storage Model
Column: `accounts.avatar_url` (TEXT)
Supported values:
1. `preset:<archetype_id>` (e.g. `preset:alpine-wanderer`)
2. `seed:<hex_seed>` (e.g. `seed:8ba01a`)
3. `https://<valid_url>` (external verified photo)
4. `data:image/(png|jpeg|webp);base64,...` (uploaded raster image, max 64KB)
5. `NULL` (automatically falls back to deterministic `seed:${account.id.slice(0, 8)}`)

### 4.2 API Routes (`server.mjs`)
- `GET /api/avatars/presets`
  - Returns `{ presets: [...] }` containing the 12 curated archetypes with metadata, category, and rendered SVG data URIs.
- `POST /api/account/avatar`
  - Auth: Session required.
  - Body: `{ presetId?: string, seed?: string, customUrl?: string }`
  - Validation:
    - If `presetId`: must exist in `PRESET_ARCHETYPES`. Stores `preset:<presetId>`.
    - If `seed`: valid alphanumeric string $\le$ 32 chars. Stores `seed:<seed>`.
    - If `customUrl`: must start with `https://` or `data:image/(png|jpeg|webp);base64,` and be $\le$ 65,536 bytes.
  - Response: `200 OK { user: updatedAccount }`

---

## 5. UI Integration & Surfaces

### 5.1 Universal Avatar Helper (`public/app.js`)
```javascript
export function renderAvatarMarkup(userOrName, size = "sm", extraClass = "") {
  const src = resolveAvatarSrc(userOrName?.avatarUrl || userOrName?.id || userOrName, userOrName?.displayName);
  const sizeClass = `avatar-${size}`;
  return `<span class="user-avatar-wrap ${sizeClass} ${extraClass}">` +
    `<img src="${src}" class="user-avatar-img" alt="" loading="lazy">` +
  `</span>`;
}
```

### 5.2 Surfaces Updated
1. **Topbar Profile Header** (`.header-avatar-btn`): Renders 22px avatar (`.avatar-sm`).
2. **Sidebar Profile Footer** (`.sidebar-profile`): Renders 22px avatar (`.avatar-sm`), preserving active online beacon.
3. **Sidebar Rail Collapsed Mode**: Gracefully centers 22px avatar within 30px container.
4. **Roadmap Rosters**: Renders `.avatar-sm` for learners and creators.
5. **Profile Page** (`/profile`): Hero avatar displays 76px avatar (`.avatar-xl`) with verified status ring.
6. **Settings Page Avatar Studio** (`/settings`):
   - Card in Bento Grid (`.settings-span-6` under `#section-account`).
   - 84px avatar showcase with radiant specular glow.
   - 🎲 **Roll Random Avatar** button.
   - Category filter pills (All, Personas, Abstract, Editorial).
   - 12-item visual archetype grid with 1-click apply and active checkmark.
   - Custom Photo URL input with live preview.
   - 1-click **Restore Classic Monogram** toggle.

---

## 6. CSS Tokens & Dark Mode Compatibility

- Add to `public/tokens.css` / `public/styles.css`:
  - Ambient rim lighting on avatar boundaries (`box-shadow: 0 0 0 1px var(--color-rule)`).
  - Avatar sizing utility scale:
    - `.avatar-xs`: 18px
    - `.avatar-sm`: 22px
    - `.avatar-md`: 32px
    - `.avatar-lg`: 52px
    - `.avatar-xl`: 84px
  - Avatar Studio grid styles with responsive wrapping.

---

## 7. Verification Plan

1. Unit tests in `tests/avatar.test.mjs` via `node --test tests/avatar.test.mjs`.
2. Regression checks with `node scripts/test_runner.mjs` and `node scripts/test_live_server.mjs`.
3. Visual confirmation across Light and Dark modes.
4. Run `graphify update .` to keep knowledge graph in sync.
