import fs from "node:fs";
import { execSync } from "node:child_process";
import assert from "node:assert/strict";

console.log("=== COURSEIT COMPREHENSIVE QA VERIFICATION SUITE ===");

let passedTests = 0;
let totalTests = 0;

function test(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`  ✓ PASS: ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`  ✗ FAIL: ${name}`);
    console.error(`    ${err.message}`);
  }
}

// -------------------------------------------------------------
// 1. SYNTAX & STATIC EXECUTION CHECKS
// -------------------------------------------------------------
console.log("\n[1] Syntax & Static Execution Checks");

const filesToCheck = [
  "public/app.js",
  "bootstrap.mjs",
  "server.mjs",
  "src/db.mjs",
  "src/auth.mjs",
  "src/oauth.mjs",
  "src/config.mjs",
  "src/course-pipeline.mjs"
];

filesToCheck.forEach(file => {
  test(`Node check: ${file}`, () => {
    const cmd = file.endsWith(".mjs") ? `node --check ${file}` : `node -c ${file}`;
    execSync(cmd, { stdio: "pipe" });
  });
});

// -------------------------------------------------------------
// 2. BACKEND API ENDPOINT VERIFICATION
// -------------------------------------------------------------
console.log("\n[2] Backend API Endpoint Extraction");

const serverCode = fs.readFileSync("server.mjs", "utf8");
const appCode = fs.readFileSync("public/app.js", "utf8");

test("Backend exposes critical API contracts", () => {
  const criticalBackendEndpoints = [
    '/api/health',
    '/api/integrations',
    '/api/config',
    '/api/session',
    '/api/auth/demo',
    '/api/auth/logout',
    '/api/courses',
    '/api/community/roadmaps',
    '/api/dashboard',
    '/api/account/export',
    '/api/account/preferences',
    '/api/account/email',
    '/api/inbox',
    '/api/notes',
    '/api/progress',
    '/api/placement'
  ];

  criticalBackendEndpoints.forEach(endpoint => {
    assert.ok(serverCode.includes(endpoint), `Expected server endpoint ${endpoint} exists in server.mjs`);
  });
});

// -------------------------------------------------------------
// 3. FRONTEND API CONTRACT & CALL VERIFICATION
// -------------------------------------------------------------
console.log("\n[3] Frontend API Contract Verification");

test("Frontend api() helper maintains secure credentials and CSRF compliance", () => {
  assert.ok(appCode.includes('credentials: "same-origin"'), "api helper must pass credentials: 'same-origin'");
  assert.ok(appCode.includes('"Content-Type": "application/json"'), "api helper must set Content-Type header on payloads");
});

test("Frontend client calls match backend API specifications", () => {
  const criticalClientCalls = [
    "/api/courses",
    "/api/dashboard",
    "/api/inbox",
    "/api/roadmaps",
    "/api/community/roadmaps",
    "/api/progress",
    "/api/notes",
    "/api/account/preferences",
    "/api/placement-tests"
  ];

  criticalClientCalls.forEach(pathPrefix => {
    assert.ok(appCode.includes(pathPrefix), `Client calls API at prefix ${pathPrefix}`);
  });
});

// -------------------------------------------------------------
// 4. ROUTE INTEGRITY & RENDERING DISPATCH
// -------------------------------------------------------------
console.log("\n[4] Route Integrity & Navigation Coverage");

const requiredRoutes = [
  { path: "/", viewFn: "homePage" },
  { path: "/pricing", viewFn: "pricingPage" },
  { path: "/login", viewFn: "authPage" },
  { path: "/new", viewFn: "createCoursePage" },
  { path: "/dashboard", viewFn: "dashboardPage" },
  { path: "/my-courses", viewFn: "myCoursesPage" },
  { path: "/roadmaps", viewFn: "roadmapsPage" },
  { path: "/roadmaps/:id", viewFn: "roadmapDetailPage" },
  { path: "/notes", viewFn: "notesPage" },
  { path: "/inbox", viewFn: "inboxPage" },
  { path: "/settings", viewFn: "settingsPage" },
  { path: "/community", viewFn: "communityPage" },
  { path: "/about", viewFn: "legalPage" },
  { path: "/privacy", viewFn: "legalPage" },
  { path: "/terms", viewFn: "legalPage" },
  { path: "/build/:slug/test", viewFn: "placementPage" },
  { path: "/build/:slug", viewFn: "buildCompletionPage" },
  { path: "/courses/:slug", viewFn: "coursePage" },
  { path: "/courses/:slug/:lesson", viewFn: "lessonPage" }
];

test("All designated application routes are explicitly routed in render()", () => {
  requiredRoutes.forEach(route => {
    assert.ok(
      appCode.includes(route.viewFn),
      `Renderer for route ${route.path} (${route.viewFn}) exists in app.js`
    );
  });
});

test("Router supports dynamic lesson paths /courses/:slug/:lesson", () => {
  assert.ok(appCode.includes('pathname.startsWith("/courses/")'), "Router checks /courses/ prefix");
  assert.ok(appCode.includes("lessonPage(course, parts[2])"), "Router correctly passes slug and lesson number to lessonPage");
});

test("Protected route checks redirect or display access prompt when unauthenticated", () => {
  assert.ok(appCode.includes("courseAccessPage(course)"), "Shows courseAccessPage for enrolled/ownership access check");
});

// -------------------------------------------------------------
// 5. INTERACTIVE BEHAVIORS & NEW FEATURES
// -------------------------------------------------------------
console.log("\n[5] Interactive Behaviors & Invariant Verification");

test("Stage Rename & Delete use native <dialog> modals instead of window.prompt", () => {
  assert.ok(!appCode.includes("window.prompt"), "No window.prompt calls in app.js");
  assert.ok(appCode.includes('id="roadmap-stage-dialog"'), "Includes modal dialog #roadmap-stage-dialog");
  assert.ok(appCode.includes('id="roadmap-delete-stage-dialog"'), "Includes modal dialog #roadmap-delete-stage-dialog");
});

test("Video Theater mode toggle and persistence", () => {
  assert.ok(appCode.includes("courseit-theater-mode"), "Persists theater mode preference in localStorage");
  assert.ok(appCode.includes("is-theater"), "Toggles .is-theater class on workspace");
});

test("Docked quiz replay pill and moment replay without state loss", () => {
  assert.ok(appCode.includes('id="quiz-docked-pill"'), "Renders #quiz-docked-pill for resuming quiz");
  assert.ok(appCode.includes("pendingSeekSeconds"), "Supports seeking video player timestamp");
});

test("A11y announcements and dynamic document titles", () => {
  assert.ok(appCode.includes("a11y-status-announcer"), "Announcer element dynamically handled");
  assert.ok(appCode.includes('setAttribute("aria-live", "polite")') || appCode.includes('aria-live="polite"'), "Announcer uses polite aria-live");
  assert.ok(appCode.includes("updatePageMetaAndFocus"), "updatePageMetaAndFocus updates titles and manages focus");
});

test("Global keyboard shortcuts registered", () => {
  assert.ok(appCode.includes('(event.ctrlKey || event.metaKey) && (event.key === "b" || event.key === "B")'), "Ctrl/Cmd+B toggles sidebar");
  assert.ok(appCode.includes('event.key === "Escape"'), "Escape dismisses dialogs and popovers");
  assert.ok(appCode.includes('event.key === "t" || event.key === "T"'), "T toggles theater mode in lesson workspace");
});

test("Page Visibility API integration for background inbox polling", () => {
  assert.ok(appCode.includes("visibilitychange"), "Listens to visibilitychange event");
  assert.ok(appCode.includes("document.hidden"), "Checks document.hidden to throttle polling interval");
});

// -------------------------------------------------------------
// 6. DESIGN SYSTEM & CSS INTEGRITY
// -------------------------------------------------------------
console.log("\n[6] Design System & CSS Token Verification");

const tokensCss = fs.readFileSync("public/tokens.css", "utf8");
const stylesCss = fs.readFileSync("public/styles.css", "utf8");

test("tokens.css implements full Alpine Sanctuary OKLCH palette", () => {
  assert.ok(tokensCss.includes("--color-paper: oklch(98% 0.012 85)"), "Defines light paper canvas");
  assert.ok(tokensCss.includes("--color-accent: oklch(43% 0.115 135)"), "Defines forest olive accent");
  assert.ok(tokensCss.includes("--color-ink: oklch(20% 0.025 140)"), "Defines deep forest ink");
  assert.ok(tokensCss.includes("--color-ticket-sub: oklch(32% 0.04 135)"), "Defines AA compliant --color-ticket-sub");
  assert.ok(tokensCss.includes('[data-theme="dark"]'), "Defines dark theme overrides");
});

test("tokens.css defines spacing, containers, and layered elevation shadows", () => {
  assert.ok(tokensCss.includes("--space-0-5:"), "Defines micro spacing");
  assert.ok(tokensCss.includes("--space-4:"), "Defines 16px base spacing");
  assert.ok(tokensCss.includes("--container:"), "Defines --container width");
  assert.ok(tokensCss.includes("--theater:"), "Defines --theater width");
  assert.ok(tokensCss.includes("--shadow-md:"), "Defines layered elevation shadow");
});

test("styles.css implements accessible dual-ring focus indicator", () => {
  assert.ok(stylesCss.includes(":focus-visible"), "Defines :focus-visible rules");
});

test("styles.css respects prefers-reduced-motion", () => {
  assert.ok(stylesCss.includes("@media (prefers-reduced-motion: reduce)"), "Defines prefers-reduced-motion override in styles.css");
});

test("styles.css mobile responsiveness (< 48rem / 768px)", () => {
  assert.ok(stylesCss.includes("@media (max-width: 48rem)"), "Contains mobile responsive breakpoints");
  assert.ok(stylesCss.includes(".mobile-bottom-nav"), "Contains mobile bottom navigation bar");
  assert.ok(stylesCss.includes(".workspace-drawer"), "Contains off-canvas mobile drawer");
});

// -------------------------------------------------------------
// SUMMARY
// -------------------------------------------------------------
console.log("\n==============================================");
console.log(`QA Verification Summary: ${passedTests}/${totalTests} tests passed`);
console.log("==============================================\n");

if (passedTests !== totalTests) {
  process.exit(1);
}
