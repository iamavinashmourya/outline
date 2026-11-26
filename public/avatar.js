/**
 * CourseIt Isomorphic Avatar System
 * Generates deterministic, multi-LOD procedural vector avatars
 * and serves curated aesthetic archetypes.
 * Pure ES2024 / SVG - Zero external dependencies.
 */

export const AVATAR_CATEGORIES = [
  { id: "all", label: "All Archetypes" },
  { id: "persona", label: "Curated Personas" },
  { id: "abstract", label: "Abstract & Mesh" },
  { id: "editorial", label: "Editorial Craft" }
];

export function fnv1a(str) {
  let hash = 0x811c9dc5;
  const s = String(str || "courseit-learner");
  for (let i = 0; i < s.length; i++) {
    hash ^= s.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

// 12 Curated Archetypes bound to CourseIt Warm Obsidian & Terracotta Palette
export const PRESET_ARCHETYPES = [
  {
    id: "alpine-wanderer",
    name: "Alpine Wanderer",
    category: "persona",
    kicker: "Summit Seeker",
    renderSvg: (uid) => `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%">
        <defs>
          <linearGradient id="g-bg-${uid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#431407"/>
            <stop offset="50%" stop-color="#9a3412"/>
            <stop offset="100%" stop-color="#c2410c"/>
          </linearGradient>
          <linearGradient id="g-fleece-${uid}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f5e6d3"/>
            <stop offset="100%" stop-color="#d6c0a6"/>
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="50" fill="url(#g-bg-${uid})"/>
        <!-- Mountain peaks in background -->
        <polygon points="12,70 34,42 56,70" fill="#2d130a" opacity="0.6"/>
        <polygon points="40,70 65,35 90,70" fill="#200d07" opacity="0.8"/>
        <polygon points="65,35 72,46 65,50 57,46" fill="#fdf8f4" opacity="0.85"/>
        <!-- Alpine Wanderer Silhouette & High Collar Fleece -->
        <path d="M22,100 C22,78 36,68 50,68 C64,68 78,78 78,100 Z" fill="#1c1917"/>
        <path d="M36,68 L50,82 L64,68 C62,60 38,60 36,68 Z" fill="url(#g-fleece-${uid})"/>
        <circle cx="50" cy="46" r="16" fill="#fbcfe8" opacity="0.15"/>
        <circle cx="50" cy="45" r="14" fill="#e7c4aa"/>
        <!-- Beanie & Tinted Trail Glasses -->
        <path d="M35,42 C35,28 65,28 65,42 Z" fill="#c2410c"/>
        <rect x="33" y="40" width="34" height="5" rx="2.5" fill="#ea580c"/>
        <rect x="39" y="44" width="9" height="5" rx="2" fill="#0f172a"/>
        <rect x="52" y="44" width="9" height="5" rx="2" fill="#0f172a"/>
        <line x1="48" y1="46" x2="52" y2="46" stroke="#0f172a" stroke-width="1.5"/>
        <!-- Subtle Ambient Outer Rim -->
        <circle cx="50" cy="50" r="49" fill="none" stroke="rgba(255,255,255,0.15)" stroke-width="2"/>
      </svg>
    `
  },
  {
    id: "studio-typographer",
    name: "Studio Typographer",
    category: "editorial",
    kicker: "Editorial Craft",
    renderSvg: (uid) => `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%">
        <defs>
          <linearGradient id="g-bg-${uid}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#1c1917"/>
            <stop offset="100%" stop-color="#292524"/>
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="50" fill="url(#g-bg-${uid})"/>
        <!-- Tactile Grid & Brass Ring -->
        <circle cx="50" cy="50" r="43" fill="none" stroke="#d97706" stroke-width="1.2" stroke-dasharray="3,3" opacity="0.45"/>
        <circle cx="50" cy="50" r="38" fill="#171513" stroke="#d97706" stroke-width="1"/>
        <!-- Classic Typographic Ligature / Serif Emblem -->
        <text x="50" y="60" text-anchor="middle" font-family="'Newsreader', Georgia, serif" font-size="34" font-weight="600" font-style="italic" fill="#fef3c7" letter-spacing="-1">¶</text>
        <circle cx="50" cy="50" r="49" fill="none" stroke="#d97706" stroke-width="1.5" opacity="0.5"/>
      </svg>
    `
  },
  {
    id: "lofi-risograph",
    name: "Lo-Fi Risograph",
    category: "persona",
    kicker: "Chill Beats & Code",
    renderSvg: (uid) => `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%">
        <defs>
          <linearGradient id="g-bg-${uid}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#064e3b"/>
            <stop offset="100%" stop-color="#0f766e"/>
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="50" fill="url(#g-bg-${uid})"/>
        <!-- Halftone / Risograph Texture Dots -->
        <g fill="#a7f3d0" opacity="0.25">
          <circle cx="20" cy="25" r="1.5"/><circle cx="35" cy="20" r="1.5"/><circle cx="50" cy="18" r="1.5"/>
          <circle cx="65" cy="20" r="1.5"/><circle cx="80" cy="25" r="1.5"/><circle cx="85" cy="40" r="1.5"/>
          <circle cx="15" cy="40" r="1.5"/><circle cx="25" cy="80" r="1.5"/><circle cx="75" cy="80" r="1.5"/>
        </g>
        <!-- Character with Over-Ear Headphones -->
        <path d="M26,100 C26,80 38,72 50,72 C62,72 74,80 74,100 Z" fill="#134e4a"/>
        <circle cx="50" cy="48" r="15" fill="#fcd34d" opacity="0.95"/>
        <!-- Headphone Band & Earcups -->
        <path d="M31,48 C31,30 69,30 69,48" fill="none" stroke="#f0fdf4" stroke-width="4.5" stroke-linecap="round"/>
        <rect x="28" y="42" width="6" height="13" rx="3" fill="#34d399"/>
        <rect x="66" y="42" width="6" height="13" rx="3" fill="#34d399"/>
        <!-- Chill Curved Eyes & Smile -->
        <path d="M43,47 Q46,45 48,47" fill="none" stroke="#042f2e" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M52,47 Q54,45 57,47" fill="none" stroke="#042f2e" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M47,54 Q50,56 53,54" fill="none" stroke="#042f2e" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="50" cy="50" r="49" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="2"/>
      </svg>
    `
  },
  {
    id: "thermal-mesh",
    name: "Thermal Mesh",
    category: "abstract",
    kicker: "Generative Chroma",
    renderSvg: (uid) => `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%">
        <defs>
          <radialGradient id="g-r1-${uid}" cx="30%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#f97316"/>
            <stop offset="50%" stop-color="#db2777"/>
            <stop offset="100%" stop-color="#4c1d95"/>
          </radialGradient>
          <radialGradient id="g-r2-${uid}" cx="70%" cy="80%" r="60%">
            <stop offset="0%" stop-color="#06b6d4" stop-opacity="0.8"/>
            <stop offset="100%" stop-color="#4c1d95" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="50" fill="url(#g-r1-${uid})"/>
        <circle cx="50" cy="50" r="50" fill="url(#g-r2-${uid})"/>
        <!-- Floating Morphic Topographic Ribbons -->
        <path d="M20,50 Q40,25 60,45 T90,30" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="1.5"/>
        <path d="M10,65 Q35,45 65,65 T95,50" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="1.2"/>
        <circle cx="50" cy="50" r="49" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="2"/>
      </svg>
    `
  },
  {
    id: "cyber-halftone",
    name: "Cyber Halftone",
    category: "persona",
    kicker: "Techwear Neon",
    renderSvg: (uid) => `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%">
        <defs>
          <linearGradient id="g-bg-${uid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#09090b"/>
            <stop offset="100%" stop-color="#18181b"/>
          </linearGradient>
          <linearGradient id="g-visor-${uid}" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#06b6d4"/>
            <stop offset="100%" stop-color="#3b82f6"/>
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="50" fill="url(#g-bg-${uid})"/>
        <!-- Cyan Halftone Grid Lines -->
        <circle cx="50" cy="50" r="42" fill="none" stroke="#06b6d4" stroke-width="1" stroke-dasharray="2,4" opacity="0.3"/>
        <!-- Techwear Silhouette -->
        <path d="M22,100 C22,78 34,70 50,70 C66,70 78,78 78,100 Z" fill="#27272a"/>
        <!-- Cyber Visor & Head -->
        <circle cx="50" cy="46" r="14" fill="#3f3f46"/>
        <rect x="34" y="42" width="32" height="7" rx="3.5" fill="url(#g-visor-${uid})"/>
        <circle cx="38" cy="45.5" r="1.5" fill="#ffffff"/>
        <!-- Collar Accent Strap -->
        <rect x="42" y="70" width="16" height="30" fill="#18181b" stroke="#06b6d4" stroke-width="1.2"/>
        <circle cx="50" cy="50" r="49" fill="none" stroke="#06b6d4" stroke-width="1.5" opacity="0.6"/>
      </svg>
    `
  },
  {
    id: "bauhaus-prismatic",
    name: "Bauhaus Prismatic",
    category: "abstract",
    kicker: "Geometric Geometry",
    renderSvg: (uid) => `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%">
        <defs>
          <clipPath id="cp-${uid}"><circle cx="50" cy="50" r="50"/></clipPath>
        </defs>
        <g clip-path="url(#cp-${uid})">
          <rect width="100" height="100" fill="#fbf8f5"/>
          <!-- Bauhaus Interlocking Color Planes -->
          <polygon points="0,0 70,0 30,100 0,100" fill="#c2410c"/>
          <circle cx="65" cy="35" r="24" fill="#1e3a8a" opacity="0.9"/>
          <rect x="45" y="55" width="45" height="45" fill="#d97706"/>
          <line x1="15" y1="85" x2="85" y2="15" stroke="#1c1917" stroke-width="3"/>
        </g>
        <circle cx="50" cy="50" r="49" fill="none" stroke="rgba(28,25,23,0.15)" stroke-width="2"/>
      </svg>
    `
  },
  {
    id: "monoline-botanical",
    name: "Monoline Botanical",
    category: "editorial",
    kicker: "Alpine Flora",
    renderSvg: (uid) => `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%">
        <defs>
          <linearGradient id="g-bg-${uid}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#2c332d"/>
            <stop offset="100%" stop-color="#1d221e"/>
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="50" fill="url(#g-bg-${uid})"/>
        <!-- Fine Monoline Alpine Branch & Leaves -->
        <circle cx="50" cy="50" r="38" fill="none" stroke="#86efac" stroke-width="1.2" opacity="0.3"/>
        <path d="M50,80 Q50,50 35,30" fill="none" stroke="#dcfce7" stroke-width="2" stroke-linecap="round"/>
        <path d="M47,58 Q34,54 36,46 C44,46 47,54 47,58 Z" fill="#86efac" opacity="0.85"/>
        <path d="M49,46 Q62,40 58,32 C50,33 49,42 49,46 Z" fill="#86efac" opacity="0.85"/>
        <circle cx="35" cy="30" r="3" fill="#fef08a"/>
        <circle cx="50" cy="50" r="49" fill="none" stroke="#86efac" stroke-width="1.5" opacity="0.4"/>
      </svg>
    `
  },
  {
    id: "ceramic-clay",
    name: "Ceramic Clay",
    category: "persona",
    kicker: "Tactile Minimalist",
    renderSvg: (uid) => `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%">
        <defs>
          <linearGradient id="g-bg-${uid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fed7aa"/>
            <stop offset="100%" stop-color="#fdba74"/>
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="50" fill="url(#g-bg-${uid})"/>
        <!-- Soft Claymorphic Rounded Shapes -->
        <path d="M26,100 C26,76 38,70 50,70 C62,70 74,76 74,100 Z" fill="#9a3412"/>
        <circle cx="50" cy="46" r="16" fill="#fef3c7"/>
        <ellipse cx="44" cy="45" rx="2" ry="2.5" fill="#431407"/>
        <ellipse cx="56" cy="45" rx="2" ry="2.5" fill="#431407"/>
        <path d="M47,52 Q50,55 53,52" fill="none" stroke="#431407" stroke-width="2" stroke-linecap="round"/>
        <!-- Clay Bonnet / Arch -->
        <path d="M34,44 C34,26 66,26 66,44 Z" fill="#ea580c"/>
        <circle cx="50" cy="50" r="49" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="2"/>
      </svg>
    `
  },
  {
    id: "streetwear-mono",
    name: "Streetwear Mono",
    category: "persona",
    kicker: "Minimal Tech",
    renderSvg: (uid) => `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%">
        <defs>
          <linearGradient id="g-bg-${uid}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#27272a"/>
            <stop offset="100%" stop-color="#09090b"/>
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="50" fill="url(#g-bg-${uid})"/>
        <!-- Monochrome Graphic Streetwear Persona -->
        <path d="M20,100 C20,74 36,66 50,66 C64,66 80,74 80,100 Z" fill="#18181b"/>
        <!-- Oversized Collar & Cap -->
        <polygon points="40,66 50,78 60,66 50,60" fill="#ffffff"/>
        <circle cx="50" cy="45" r="13" fill="#e4e4e7"/>
        <!-- Backward Cap & Oval Shades -->
        <path d="M37,42 C37,30 63,30 63,42 Z" fill="#09090b"/>
        <rect x="36" y="40" width="32" height="3" rx="1.5" fill="#ffffff"/>
        <rect x="39" y="44" width="10" height="5" rx="2" fill="#09090b"/>
        <rect x="51" y="44" width="10" height="5" rx="2" fill="#09090b"/>
        <line x1="49" y1="46" x2="51" y2="46" stroke="#ffffff" stroke-width="1.2"/>
        <circle cx="50" cy="50" r="49" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="2"/>
      </svg>
    `
  },
  {
    id: "astral-constellation",
    name: "Astral Explorer",
    category: "abstract",
    kicker: "Nocturnal Stars",
    renderSvg: (uid) => `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%">
        <defs>
          <radialGradient id="g-bg-${uid}" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#1e1b4b"/>
            <stop offset="60%" stop-color="#0f172a"/>
            <stop offset="100%" stop-color="#020617"/>
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="50" fill="url(#g-bg-${uid})"/>
        <!-- Constellation Vertices & Connections -->
        <g stroke="#93c5fd" stroke-width="1.2" opacity="0.6">
          <line x1="25" y1="35" x2="45" y2="25"/>
          <line x1="45" y1="25" x2="68" y2="40"/>
          <line x1="68" y1="40" x2="55" y2="65"/>
          <line x1="55" y1="65" x2="32" y2="60"/>
          <line x1="32" y1="60" x2="25" y2="35"/>
          <line x1="45" y1="25" x2="55" y2="65"/>
        </g>
        <g fill="#ffffff">
          <circle cx="25" cy="35" r="2.5"/><circle cx="45" cy="25" r="3"/>
          <circle cx="68" cy="40" r="2.5"/><circle cx="55" cy="65" r="3.5"/>
          <circle cx="32" cy="60" r="2.5"/><circle cx="78" cy="72" r="1.5" opacity="0.5"/>
          <circle cx="20" cy="75" r="1.2" opacity="0.5"/>
        </g>
        <circle cx="50" cy="50" r="49" fill="none" stroke="#60a5fa" stroke-width="1.5" opacity="0.45"/>
      </svg>
    `
  },
  {
    id: "deep-obsidian",
    name: "Deep Obsidian",
    category: "editorial",
    kicker: "Smoked Crystal",
    renderSvg: (uid) => `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%">
        <defs>
          <linearGradient id="g-bg-${uid}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#121417"/>
            <stop offset="100%" stop-color="#242830"/>
          </linearGradient>
          <linearGradient id="g-copper-${uid}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ea580c"/>
            <stop offset="100%" stop-color="#9a3412"/>
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="50" fill="url(#g-bg-${uid})"/>
        <!-- Crystalline Facets with Copper Rim -->
        <polygon points="50,15 80,38 72,78 28,78 20,38" fill="#181b20" stroke="url(#g-copper-${uid})" stroke-width="1.8"/>
        <polygon points="50,15 50,55 80,38" fill="rgba(234,88,12,0.18)"/>
        <polygon points="50,15 50,55 20,38" fill="rgba(255,255,255,0.06)"/>
        <polygon points="50,55 72,78 28,78" fill="rgba(154,52,18,0.25)"/>
        <circle cx="50" cy="50" r="49" fill="none" stroke="url(#g-copper-${uid})" stroke-width="1.5" opacity="0.7"/>
      </svg>
    `
  },
  {
    id: "ember-flame",
    name: "Ember Flame",
    category: "persona",
    kicker: "Kinetic Spirit",
    renderSvg: (uid) => `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%">
        <defs>
          <linearGradient id="g-bg-${uid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#451a03"/>
            <stop offset="100%" stop-color="#1c1917"/>
          </linearGradient>
          <linearGradient id="g-flame-${uid}" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stop-color="#ea580c"/>
            <stop offset="60%" stop-color="#f97316"/>
            <stop offset="100%" stop-color="#fef08a"/>
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="50" fill="url(#g-bg-${uid})"/>
        <!-- High Collar Silhouette -->
        <path d="M22,100 C22,76 34,68 50,68 C66,68 78,76 78,100 Z" fill="#0c0a09"/>
        <!-- Stylized Flame Head / Crown -->
        <path d="M50,22 C56,32 64,36 64,48 C64,57 58,64 50,64 C42,64 36,57 36,48 C36,38 44,30 50,22 Z" fill="url(#g-flame-${uid})"/>
        <path d="M50,34 C54,40 58,44 58,50 C58,55 54,59 50,59 C46,59 42,55 42,50 C42,45 46,40 50,34 Z" fill="#fef08a"/>
        <circle cx="50" cy="50" r="49" fill="none" stroke="#f97316" stroke-width="1.5" opacity="0.6"/>
      </svg>
    `
  }
];

// Helper to look up an archetype preset by ID
export function getPresetArchetype(id) {
  return PRESET_ARCHETYPES.find(p => p.id === id) || PRESET_ARCHETYPES[0];
}

// Procedural Palette Layers (OKLCH Chroma-Safe)
const PROCEDURAL_PALETTES = [
  { name: "Terracotta Dusk", bg1: "#431407", bg2: "#9a3412", fg: "#ea580c", skin: "#fed7aa", rim: "#f97316" },
  { name: "Nocturnal Obsidian", bg1: "#09090b", bg2: "#18181b", fg: "#06b6d4", skin: "#e4e4e7", rim: "#22d3ee" },
  { name: "Alpine Sage", bg1: "#064e3b", bg2: "#0f766e", fg: "#10b981", skin: "#d1fae5", rim: "#34d399" },
  { name: "Midnight Cobalt", bg1: "#1e1b4b", bg2: "#1e3a8a", fg: "#60a5fa", skin: "#dbeafe", rim: "#93c5fd" },
  { name: "Warm Cedar", bg1: "#292524", bg2: "#44403c", fg: "#d97706", skin: "#fde68a", rim: "#fbbf24" },
  { name: "Smoked Berry", bg1: "#500724", bg2: "#831843", fg: "#f43f5e", skin: "#fecdd3", rim: "#fb7185" },
  { name: "Amethyst Dusk", bg1: "#3b0764", bg2: "#581c87", fg: "#a855f7", skin: "#f3e8ff", rim: "#c084fc" },
  { name: "Deep Forest", bg1: "#14532d", bg2: "#166534", fg: "#22c55e", skin: "#bbf7d0", rim: "#4ade80" }
];

const PROCEDURAL_HEADWEAR = [
  // 0: Clean Beanie
  (uid, col) => `<path d="M35,42 C35,28 65,28 65,42 Z" fill="${col.fg}"/><rect x="33" y="40" width="34" height="5" rx="2.5" fill="${col.rim}"/>`,
  // 1: Cap Forward
  (uid, col) => `<path d="M36,41 C36,30 64,30 64,41 Z" fill="${col.bg1}"/><rect x="34" y="39" width="34" height="4" rx="2" fill="${col.fg}"/><path d="M32,41 Q50,44 68,41 L65,45 Q50,47 35,45 Z" fill="${col.bg2}"/>`,
  // 2: Over-Ear Headphones
  (uid, col) => `<path d="M31,48 C31,30 69,30 69,48" fill="none" stroke="${col.rim}" stroke-width="4.5" stroke-linecap="round"/><rect x="27" y="42" width="6" height="13" rx="3" fill="${col.fg}"/><rect x="67" y="42" width="6" height="13" rx="3" fill="${col.fg}"/>`,
  // 3: Minimal Bun / Crest
  (uid, col) => `<circle cx="50" cy="27" r="7" fill="${col.fg}"/><path d="M36,42 C36,32 64,32 64,42 Z" fill="${col.bg2}"/>`,
  // 4: Halo / Orbital Starlight Ring
  (uid, col) => `<ellipse cx="50" cy="28" rx="20" ry="5" fill="none" stroke="${col.rim}" stroke-width="2.5" opacity="0.85"/>`
];

const PROCEDURAL_EYEWEAR = [
  // 0: Narrow Cyber Visor
  (uid, col) => `<rect x="35" y="43" width="30" height="6" rx="3" fill="${col.fg}"/><circle cx="39" cy="46" r="1.5" fill="#ffffff"/>`,
  // 1: Round Wireframe Spectacles
  (uid, col) => `<circle cx="43" cy="46" r="5" fill="none" stroke="${col.rim}" stroke-width="1.8"/><circle cx="57" cy="46" r="5" fill="none" stroke="${col.rim}" stroke-width="1.8"/><line x1="48" y1="46" x2="52" y2="46" stroke="${col.rim}" stroke-width="1.5"/>`,
  // 2: Chill Curved Eyes
  (uid, col) => `<path d="M41,46 Q44,43 47,46" fill="none" stroke="#1c1917" stroke-width="2" stroke-linecap="round"/><path d="M53,46 Q56,43 59,46" fill="none" stroke="#1c1917" stroke-width="2" stroke-linecap="round"/>`,
  // 3: Focused Dot Eyes with Specular Spark
  (uid, col) => `<circle cx="44" cy="46" r="2.5" fill="#1c1917"/><circle cx="45" cy="45" r="1" fill="#ffffff"/><circle cx="56" cy="46" r="2.5" fill="#1c1917"/><circle cx="57" cy="45" r="1" fill="#ffffff"/>`
];

/**
 * Procedural SVG Generator
 * Deterministically generates an SVG avatar from an arbitrary seed.
 * Options:
 * - lod: "micro" (18-28px, macro geometry only) | "macro" (36-84px, full details)
 */
export function generateAvatarSvg(seed, { lod = "macro" } = {}) {
  const hash = fnv1a(seed);
  const uid = (hash >>> 0).toString(16);

  const palIdx = hash % PROCEDURAL_PALETTES.length;
  const col = PROCEDURAL_PALETTES[palIdx];

  const headIdx = (hash >>> 4) % PROCEDURAL_HEADWEAR.length;
  const eyeIdx = (hash >>> 8) % PROCEDURAL_EYEWEAR.length;
  const smileVariant = (hash >>> 12) % 3;

  // Micro LOD: bold duotone silhouette & crisp emblem
  if (lod === "micro") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%">
      <defs>
        <linearGradient id="g-mc-${uid}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${col.bg1}"/>
          <stop offset="100%" stop-color="${col.bg2}"/>
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="50" fill="url(#g-mc-${uid})"/>
      <path d="M24,100 C24,78 36,68 50,68 C64,68 76,78 76,100 Z" fill="${col.fg}"/>
      <circle cx="50" cy="46" r="15" fill="${col.skin}"/>
      <circle cx="50" cy="50" r="49" fill="none" stroke="${col.rim}" stroke-width="2" opacity="0.6"/>
    </svg>`.replace(/\s+/g, " ").trim();
  }

  // Macro LOD: full illustration with collar, accessories, and atmospheric rim
  const mouthPath = smileVariant === 0
    ? `<path d="M46,54 Q50,57 54,54" fill="none" stroke="#1c1917" stroke-width="1.8" stroke-linecap="round"/>`
    : smileVariant === 1
    ? `<line x1="46" y1="54" x2="54" y2="54" stroke="#1c1917" stroke-width="1.8" stroke-linecap="round"/>`
    : `<path d="M47,53 Q50,56 53,53" fill="none" stroke="#1c1917" stroke-width="1.8" stroke-linecap="round"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%">
    <defs>
      <linearGradient id="g-bg-${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${col.bg1}"/>
        <stop offset="100%" stop-color="${col.bg2}"/>
      </linearGradient>
    </defs>
    <circle cx="50" cy="50" r="50" fill="url(#g-bg-${uid})"/>
    <!-- Subtle Background Ambient Geometry -->
    <circle cx="50" cy="50" r="41" fill="none" stroke="${col.rim}" stroke-width="1.2" stroke-dasharray="3,4" opacity="0.3"/>
    <!-- Body & Collar -->
    <path d="M22,100 C22,76 35,68 50,68 C65,68 78,76 78,100 Z" fill="${col.bg1}"/>
    <polygon points="42,68 50,79 58,68 50,62" fill="${col.fg}"/>
    <!-- Head & Skin Base -->
    <circle cx="50" cy="46" r="14" fill="${col.skin}"/>
    <!-- Eyes / Glasses Layer -->
    ${PROCEDURAL_EYEWEAR[eyeIdx](uid, col)}
    <!-- Mouth / Expression -->
    ${mouthPath}
    <!-- Headwear / Accessory Layer -->
    ${PROCEDURAL_HEADWEAR[headIdx](uid, col)}
    <!-- Specular Ambient Rim Ring -->
    <circle cx="50" cy="50" r="49" fill="none" stroke="${col.rim}" stroke-width="2" opacity="0.6"/>
  </svg>`.replace(/\s+/g, " ").trim();
}

/**
 * Editorial Classic Monogram SVG Generator
 * For learners who prefer a high-craft serif initial
 */
export function generateMonogramSvg(nameOrInitial, { bg = "#292524", textCol = "#fef3c7" } = {}) {
  const rawInitial = String(nameOrInitial || "L").trim().slice(0, 1).toUpperCase() || "L";
  const initial = rawInitial.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%">
    <circle cx="50" cy="50" r="50" fill="${bg}"/>
    <circle cx="50" cy="50" r="42" fill="none" stroke="${textCol}" stroke-width="1.2" stroke-dasharray="3,3" opacity="0.4"/>
    <text x="50" y="63" text-anchor="middle" font-family="'Newsreader', Georgia, serif" font-size="44" font-weight="600" fill="${textCol}">${initial}</text>
    <circle cx="50" cy="50" r="49" fill="none" stroke="${textCol}" stroke-width="2" opacity="0.5"/>
  </svg>`.replace(/\s+/g, " ").trim();
}

/**
 * Resolves an avatar source string (preset:id, seed:hex, custom URL, or null)
 * into a valid renderable image src (SVG Data URI or HTTP URL).
 */
export function resolveAvatarSrc(avatarValue, displayName = "Learner", { lod = "macro" } = {}) {
  if (!avatarValue) {
    const seed = displayName || "courseit-learner";
    return `data:image/svg+xml;utf8,${encodeURIComponent(generateAvatarSvg(seed, { lod }))}`;
  }

  const str = String(avatarValue).trim();

  // Preset Archetype
  if (str.startsWith("preset:")) {
    const presetId = str.slice(7);
    const preset = getPresetArchetype(presetId);
    return `data:image/svg+xml;utf8,${encodeURIComponent(preset.renderSvg(preset.id))}`;
  }

  // Procedural Seed
  if (str.startsWith("seed:")) {
    const seedVal = str.slice(5);
    return `data:image/svg+xml;utf8,${encodeURIComponent(generateAvatarSvg(seedVal, { lod }))}`;
  }

  // Classic Monogram
  if (str.startsWith("monogram:")) {
    const initial = str.slice(9) || displayName;
    return `data:image/svg+xml;utf8,${encodeURIComponent(generateMonogramSvg(initial))}`;
  }

  // Direct safe URL or data URI
  if (str.startsWith("https://") || str.startsWith("http://") || str.startsWith("data:image/")) {
    return str;
  }

  // Legacy or unformatted string -> treat as seed
  return `data:image/svg+xml;utf8,${encodeURIComponent(generateAvatarSvg(str, { lod }))}`;
}
