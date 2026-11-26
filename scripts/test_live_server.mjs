import { spawn } from "node:child_process";
import http from "node:http";
import assert from "node:assert/strict";

console.log("=== COURSEIT LIVE SERVER INTEGRATION TEST ===");

const TEST_PORT = 49123;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

// Launch server process
const serverProcess = spawn("node", ["bootstrap.mjs"], {
  env: {
    ...process.env,
    PORT: String(TEST_PORT),
    APP_BASE_URL: BASE_URL,
    NODE_ENV: "development",
    ALLOW_DEMO_AUTH: "true"
  },
  stdio: ["pipe", "pipe", "pipe"]
});

serverProcess.stderr.on("data", data => {
  const errStr = data.toString();
  if (!errStr.includes("DeprecationWarning")) {
    console.error("Server stderr:", errStr);
  }
});

let serverStarted = false;
serverProcess.stdout.on("data", data => {
  const msg = data.toString();
  if (msg.includes("listening") || msg.includes("http")) {
    serverStarted = true;
  }
});

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function request(path, options = {}) {
  const url = new URL(path, BASE_URL);
  const payload = options.body !== undefined ? (typeof options.body === "string" ? options.body : JSON.stringify(options.body)) : null;
  const headers = {
    ...(options.headers || {})
  };
  if (payload !== null) {
    headers["Content-Length"] = Buffer.byteLength(payload);
  }
  return new Promise((resolve, reject) => {
    const req = http.request(url, {
      method: options.method || "GET",
      headers
    }, res => {
      let data = "";
      res.on("data", chunk => { data += chunk; });
      res.on("end", () => {
        let json = null;
        try { json = JSON.parse(data); } catch {}
        resolve({
          status: res.statusCode,
          headers: res.headers,
          data,
          json
        });
      });
    });
    req.on("error", reject);
    if (payload !== null) {
      req.write(payload);
    }
    req.end();
  });
}

async function run() {
  console.log("Waiting for server to start...");
  for (let i = 0; i < 30; i++) {
    try {
      const res = await request("/api/health");
      if (res.status === 200) {
        console.log("  ✓ Server is alive and healthy!");
        break;
      }
    } catch {
      await wait(300);
    }
  }

  let cookie = "";

  console.log("\n[1] Testing Static Asset Delivery");
  
  const staticFiles = [
    { path: "/", contentType: "text/html" },
    { path: "/tokens.css", contentType: "text/css" },
    { path: "/styles.css", contentType: "text/css" },
    { path: "/app.js", contentType: "javascript" },
    { path: "/courses.json", contentType: "application/json" }
  ];

  for (const file of staticFiles) {
    const res = await request(file.path);
    assert.equal(res.status, 200, `${file.path} returned status 200`);
    assert.ok(res.headers["content-type"].includes(file.contentType), `${file.path} has content-type ${file.contentType}`);
    assert.ok(res.data.length > 50, `${file.path} is not empty`);
    console.log(`  ✓ Static asset: ${file.path} (${res.data.length} bytes, 200 OK)`);
  }

  console.log("\n[2] Testing Security Headers");
  const rootRes = await request("/");
  assert.equal(rootRes.headers["x-content-type-options"], "nosniff");
  assert.equal(rootRes.headers["x-frame-options"], "DENY");
  assert.equal(rootRes.headers["cross-origin-opener-policy"], "same-origin");
  assert.equal(rootRes.headers["cross-origin-resource-policy"], "same-origin");
  console.log("  ✓ Security headers verified (nosniff, DENY, COOP, CORP)");

  console.log("\n[3] Testing Unauthenticated Session");
  const sessRes = await request("/api/session");
  assert.equal(sessRes.status, 200);
  assert.equal(sessRes.json.authenticated, false);
  assert.equal(sessRes.json.user, null);
  console.log("  ✓ Unauthenticated session state is null");

  // Verify protected routes redirect unauthenticated users to login
  const myCoursesGuestRes = await request("/my-courses");
  assert.equal(myCoursesGuestRes.status, 302);
  assert.equal(myCoursesGuestRes.headers.location, "/login?callbackUrl=%2Fmy-courses");
  console.log("  ✓ Unauthenticated GET /my-courses redirects (302) to /login?callbackUrl=%2Fmy-courses");

  const dashGuestRes = await request("/dashboard");
  assert.equal(dashGuestRes.status, 302);
  assert.equal(dashGuestRes.headers.location, "/login?callbackUrl=%2Fdashboard");
  console.log("  ✓ Unauthenticated GET /dashboard redirects (302) to /login?callbackUrl=%2Fdashboard");

  const dashSlashGuestRes = await request("/dashboard/");
  assert.equal(dashSlashGuestRes.status, 302);
  assert.equal(dashSlashGuestRes.headers.location, "/login?callbackUrl=%2Fdashboard%2F");
  console.log("  ✓ Unauthenticated GET /dashboard/ (with trailing slash) redirects (302) to /login?callbackUrl=%2Fdashboard%2F");

  console.log("\n[4] Testing Demo Authentication & Cookie Management");
  const authRes = await request("/api/auth/demo", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Origin": BASE_URL
    },
    body: {}
  });
  assert.equal(authRes.status, 200);
  assert.ok(authRes.json.user, "User created in demo auth");
  const setCookie = authRes.headers["set-cookie"];
  assert.ok(setCookie && setCookie.length > 0, "Set-Cookie header present");
  const cookieHeaders = Array.isArray(setCookie) ? setCookie : [setCookie];
  cookie = cookieHeaders.map(c => c.split(";")[0]).join("; ");
  const csrfToken = authRes.json.csrfToken;
  assert.ok(csrfToken, "CSRF token returned in demo response");
  console.log(`  ✓ Demo authenticated as ${authRes.json.user.displayName} (${authRes.json.user.email})`);

  console.log("\n[5] Testing CSRF Double-Submit Protection");
  const unverifiedMutation = await request("/api/account/preferences", {
    method: "PUT",
    headers: {
      Cookie: cookie,
      "Content-Type": "application/json",
      "Origin": BASE_URL
    },
    body: { dailyMinutes: 60 }
  });
  assert.equal(unverifiedMutation.status, 403, "Mutating request without X-CSRF-Token returns 403 Forbidden");
  console.log("  ✓ CSRF Protection verified: mutating request without X-CSRF-Token correctly rejected (403)");

  console.log("\n[6] Testing Authenticated API Endpoints");
  
  // Verify session with cookie
  const authSess = await request("/api/session", {
    headers: { Cookie: cookie }
  });
  assert.equal(authSess.json.authenticated, true);
  assert.equal(authSess.json.user.id, authRes.json.user.id);
  console.log("  ✓ Authenticated session validated with cookie");

  // Dashboard endpoint
  const dashRes = await request("/api/dashboard", {
    headers: { Cookie: cookie }
  });
  assert.equal(dashRes.status, 200);
  assert.ok(dashRes.json.account);
  assert.ok(dashRes.json.stats);
  assert.ok(dashRes.json.buildUsage);
  console.log(`  ✓ GET /api/dashboard returned stats, streak (${dashRes.json.stats.streakDays}d), buildUsage (${dashRes.json.buildUsage.buildsUsed}/${dashRes.json.buildUsage.buildsLimit})`);

  // Courses endpoint
  const coursesRes = await request("/api/courses", {
    headers: { Cookie: cookie }
  });
  assert.equal(coursesRes.status, 200);
  assert.ok(Array.isArray(coursesRes.json.courses));
  console.log(`  ✓ GET /api/courses returned ${coursesRes.json.courses.length} courses`);

  // Course status endpoint
  if (coursesRes.json.courses.length > 0) {
    const testSlug = coursesRes.json.courses[0].slug;
    const statusRes = await request(`/api/courses/${encodeURIComponent(testSlug)}/status`, {
      headers: { Cookie: cookie }
    });
    assert.equal(statusRes.status, 200);
    assert.ok(statusRes.json.buildStatus);
    console.log(`  ✓ GET /api/courses/${testSlug}/status returned buildStatus: ${statusRes.json.buildStatus}`);

    const prioRes = await request(`/api/courses/${encodeURIComponent(testSlug)}/prioritize-video`, {
      method: "POST",
      headers: { Cookie: cookie, "X-CSRF-Token": csrfToken, "Content-Type": "application/json" },
      body: JSON.stringify({ videoId: "sample_vid" })
    });
    if (statusRes.json.buildStatus === "completed") {
      assert.equal(prioRes.status, 404, "Completed course with no active build job returns 404");
      console.log(`  ✓ POST /api/courses/${testSlug}/prioritize-video correctly returned 404 for completed course`);
    } else {
      assert.equal(prioRes.status, 200);
      assert.equal(prioRes.json.prioritized, true);
      console.log(`  ✓ POST /api/courses/${testSlug}/prioritize-video accepted priority promotion`);
    }
  }

  // Inbox endpoint
  const inboxRes = await request("/api/inbox", {
    headers: { Cookie: cookie }
  });
  assert.equal(inboxRes.status, 200);
  assert.ok(Array.isArray(inboxRes.json.items));
  console.log(`  ✓ GET /api/inbox returned ${inboxRes.json.items.length} build jobs`);

  // Inbox lifecycle endpoints: clear-failed and delete-job
  const clearFailedRes = await request("/api/inbox/clear-failed", {
    method: "POST",
    headers: { Cookie: cookie, "X-CSRF-Token": csrfToken }
  });
  assert.equal(clearFailedRes.status, 200);
  assert.equal(clearFailedRes.json.ok, true);
  assert.equal(typeof clearFailedRes.json.clearedCount, "number");
  console.log(`  ✓ POST /api/inbox/clear-failed cleared ${clearFailedRes.json.clearedCount} failed jobs`);

  const deleteNonexistentJobRes = await request("/api/generation-jobs/nonexistent-job-xyz", {
    method: "DELETE",
    headers: { Cookie: cookie, "X-CSRF-Token": csrfToken }
  });
  assert.equal(deleteNonexistentJobRes.status, 404);
  console.log("  ✓ DELETE /api/generation-jobs/:id returned 404 for nonexistent job");

  // Notes endpoint
  const notesRes = await request("/api/notes", {
    headers: { Cookie: cookie }
  });
  assert.equal(notesRes.status, 200);
  assert.ok(Array.isArray(notesRes.json.notes));
  console.log(`  ✓ GET /api/notes returned ${notesRes.json.notes.length} notes`);

  // Roadmaps endpoint
  const roadmapsRes = await request("/api/roadmaps", {
    headers: { Cookie: cookie }
  });
  assert.equal(roadmapsRes.status, 200);
  assert.ok(Array.isArray(roadmapsRes.json.roadmaps));
  console.log(`  ✓ GET /api/roadmaps returned ${roadmapsRes.json.roadmaps.length} roadmaps`);

  console.log("\n[7] Testing Interactive State Mutation: Daily Cadence & Roadmaps");

  // Update Daily Minutes
  const prefRes = await request("/api/account/preferences", {
    method: "PUT",
    headers: {
      Cookie: cookie,
      "X-CSRF-Token": csrfToken,
      "Content-Type": "application/json",
      "Origin": BASE_URL
    },
    body: { dailyMinutes: 60 }
  });
  assert.equal(prefRes.status, 200);
  assert.equal(prefRes.json.account.dailyMinutes, 60);
  console.log("  ✓ PUT /api/account/preferences updated dailyMinutes to 60");

  // Create Roadmap
  const createRmRes = await request("/api/roadmaps", {
    method: "POST",
    headers: {
      Cookie: cookie,
      "X-CSRF-Token": csrfToken,
      "Content-Type": "application/json",
      "Origin": BASE_URL
    },
    body: { name: "QA Full Stack Track" }
  });
  assert.equal(createRmRes.status, 201);
  const createdRoadmap = createRmRes.json.roadmap;
  assert.equal(createdRoadmap.name, "QA Full Stack Track");
  console.log(`  ✓ POST /api/roadmaps created "${createdRoadmap.name}" (id: ${createdRoadmap.id})`);

  // Delete Roadmap
  const delRmRes = await request(`/api/roadmaps/${createdRoadmap.id}`, {
    method: "DELETE",
    headers: {
      Cookie: cookie,
      "X-CSRF-Token": csrfToken,
      "Content-Type": "application/json",
      "Origin": BASE_URL
    },
    body: {}
  });
  if (delRmRes.status !== 200) {
    console.error("delRmRes error:", delRmRes.status, "data:", delRmRes.data);
  }
  assert.equal(delRmRes.status, 200);
  assert.equal(delRmRes.json.deleted, true);
  console.log(`  ✓ DELETE /api/roadmaps/${createdRoadmap.id} cleanly removed roadmap`);

  console.log("\n[8] Testing Logout");
  const logoutRes = await request("/api/auth/logout", {
    method: "POST",
    headers: {
      Cookie: cookie,
      "X-CSRF-Token": csrfToken,
      "Content-Type": "application/json",
      "Origin": BASE_URL
    },
    body: {}
  });
  assert.equal(logoutRes.status, 200);
  assert.equal(logoutRes.json.authenticated, false);
  console.log("  ✓ POST /api/auth/logout successfully cleared session");

  console.log("\n[9] Testing Path Traversal Protections");
  const traversalBlocked = await request("/..%2fpackage.json");
  assert.ok(traversalBlocked.status === 400 || traversalBlocked.status === 403 || traversalBlocked.status === 404, "Traversal ..%2f blocked");
  const nullByteBlocked = await request("/tokens.css%00.html");
  assert.equal(nullByteBlocked.status, 400, "Null byte traversal blocked with 400");
  console.log("  ✓ Path traversal protection verified (.. and null byte attacks rejected)");

  console.log("\n==============================================");
  console.log("ALL LIVE SERVER INTEGRATION TESTS PASSED 100%!");
  console.log("==============================================\n");
}

run()
  .catch(err => {
    console.error("FATAL ERROR IN LIVE TEST:", err);
    process.exitCode = 1;
  })
  .finally(() => {
    serverProcess.kill();
  });
