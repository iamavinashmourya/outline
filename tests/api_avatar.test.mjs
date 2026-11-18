import { test, describe } from "node:test";
import assert from "node:assert/strict";

describe("Avatar API Endpoints", () => {
  const baseUrl = "http://127.0.0.1:4174";

  test("GET /api/avatars/presets returns 12 archetypes with rendered SVG data URIs", async () => {
    const res = await fetch(`${baseUrl}/api/avatars/presets`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(Array.isArray(data.presets), "Should return presets array");
    assert.equal(data.presets.length, 12, "Should return exactly 12 presets");
    const first = data.presets[0];
    assert.ok(first.id, "Preset must have id");
    assert.ok(first.name, "Preset must have name");
    assert.ok(first.src.startsWith("data:image/svg+xml;utf8,"), "Preset src must be SVG data URI");
  });

  test("POST /api/account/avatar updates avatar preset and returns updated user", async () => {
    // 1. Sign in via demo session
    const demoRes = await fetch(`${baseUrl}/api/auth/demo`, { method: "POST" });
    assert.equal(demoRes.status, 200);
    const cookie = demoRes.headers.get("set-cookie");
    assert.ok(cookie, "Should return session cookie");

    // 2. Select preset:alpine-wanderer
    const updateRes = await fetch(`${baseUrl}/api/account/avatar`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Cookie": cookie
      },
      body: JSON.stringify({ presetId: "alpine-wanderer" })
    });
    assert.equal(updateRes.status, 200);
    const updated = await updateRes.json();
    assert.equal(updated.user.avatarUrl, "preset:alpine-wanderer");

    // 3. Roll a fresh avatar
    const rollRes = await fetch(`${baseUrl}/api/account/avatar`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Cookie": cookie
      },
      body: JSON.stringify({ roll: true })
    });
    assert.equal(rollRes.status, 200);
    const rolled = await rollRes.json();
    assert.ok(rolled.user.avatarUrl.startsWith("seed:"), "Rolled avatar should start with seed:");

    // 4. Reject oversized or invalid payload
    const badRes = await fetch(`${baseUrl}/api/account/avatar`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Cookie": cookie
      },
      body: JSON.stringify({ customUrl: "javascript:alert(1)" })
    });
    assert.equal(badRes.status, 400);
  });
});
