import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  fnv1a,
  PRESET_ARCHETYPES,
  AVATAR_CATEGORIES,
  getPresetArchetype,
  generateAvatarSvg,
  generateMonogramSvg,
  resolveAvatarSrc
} from "../public/avatar.js";

describe("Isomorphic Avatar System", () => {
  test("fnv1a generates deterministic 32-bit unsigned integers", () => {
    const h1 = fnv1a("local-learner");
    const h2 = fnv1a("local-learner");
    const h3 = fnv1a("different-seed");

    assert.equal(typeof h1, "number");
    assert.equal(h1, h2, "Same seed must produce identical hash");
    assert.notEqual(h1, h3, "Different seeds must produce different hashes");
    assert.ok(h1 >= 0 && h1 <= 0xffffffff, "Must be valid 32-bit unsigned int");
  });

  test("PRESET_ARCHETYPES contains exactly 12 curated archetypes", () => {
    assert.equal(PRESET_ARCHETYPES.length, 12, "Must contain exactly 12 archetypes");
    const categories = new Set(PRESET_ARCHETYPES.map(a => a.category));
    assert.ok(categories.has("persona"), "Must have persona category");
    assert.ok(categories.has("abstract"), "Must have abstract category");
    assert.ok(categories.has("editorial"), "Must have editorial category");

    for (const archetype of PRESET_ARCHETYPES) {
      assert.ok(archetype.id, "Archetype must have an id");
      assert.ok(archetype.name, "Archetype must have a name");
      const svg = archetype.renderSvg(archetype.id);
      assert.ok(svg.includes("<svg"), "Rendered SVG must contain <svg tag");
      assert.ok(svg.includes("</svg>"), "Rendered SVG must contain </svg> closing tag");
      assert.ok(svg.includes("viewBox=\"0 0 100 100\""), "Must have standard viewBox");
    }
  });

  test("generateAvatarSvg supports multi-LOD (micro and macro)", () => {
    const microSvg = generateAvatarSvg("alex", { lod: "micro" });
    const macroSvg = generateAvatarSvg("alex", { lod: "macro" });

    assert.ok(microSvg.includes("<svg"), "Micro LOD must be valid SVG");
    assert.ok(macroSvg.includes("<svg"), "Macro LOD must be valid SVG");
    assert.notEqual(microSvg, macroSvg, "Micro and macro LODs must produce distinct geometries");
  });

  test("generateAvatarSvg includes deterministic, unique gradient IDs", () => {
    const svg1 = generateAvatarSvg("seed-one");
    const svg2 = generateAvatarSvg("seed-two");

    assert.match(svg1, /id="g-bg-[0-9a-f]+"/);
    assert.match(svg2, /id="g-bg-[0-9a-f]+"/);
    assert.notEqual(svg1, svg2);
  });

  test("resolveAvatarSrc correctly resolves all formats into data URIs or URLs", () => {
    // 1. Preset resolution
    const presetSrc = resolveAvatarSrc("preset:alpine-wanderer");
    assert.ok(presetSrc.startsWith("data:image/svg+xml;utf8,"), "Preset must resolve to SVG data URI");
    assert.ok(presetSrc.includes("Alpine"), "Should contain archetype metadata or geometry");

    // 2. Procedural seed resolution
    const seedSrc = resolveAvatarSrc("seed:cool-coder");
    assert.ok(seedSrc.startsWith("data:image/svg+xml;utf8,"), "Seed must resolve to SVG data URI");

    // 3. Monogram resolution
    const monoSrc = resolveAvatarSrc("monogram:L", "Local Learner");
    assert.ok(monoSrc.startsWith("data:image/svg+xml;utf8,"), "Monogram must resolve to SVG data URI");
    assert.ok(decodeURIComponent(monoSrc).includes(">L<"), "Decoded monogram must contain initial letter");

    // 4. Custom HTTP URL
    const httpSrc = resolveAvatarSrc("https://example.com/avatar.png");
    assert.equal(httpSrc, "https://example.com/avatar.png");

    // 5. Fallback on null
    const fallbackSrc = resolveAvatarSrc(null, "Test User");
    assert.ok(fallbackSrc.startsWith("data:image/svg+xml;utf8,"), "Null must fall back to procedural SVG data URI");
  });
});
