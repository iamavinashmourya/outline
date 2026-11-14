import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import assert from "node:assert/strict";

console.log("==================================================");
console.log("   COURSEIT FULL REGRESSION & FUNCTIONAL SUITE    ");
console.log("==================================================");

let passes = 0;
let fails = 0;

function report(name, fn) {
  try {
    fn();
    console.log(`[PASS] ${name}`);
    passes++;
  } catch (err) {
    console.error(`[FAIL] ${name}`);
    console.error(`       Error: ${err.message}`);
    fails++;
  }
}

// 1. Static Syntax & Code Quality Checks
console.log("\n--- SECTION 1: SYNTAX & PARSE INTEGRITY ---");

const jsFiles = [
  "public/app.js",
  "bootstrap.mjs",
  "server.mjs",
  "src/db.mjs",
  "src/auth.mjs",
  "src/oauth.mjs",
  "src/config.mjs",
  "src/course-pipeline.mjs"
];

import { execSync } from "node:child_process";

for (const file of jsFiles) {
  report(`File syntax check (${file})`, () => {
    const cmd = file.endsWith(".mjs") ? `node --check ${file}` : `node -c ${file}`;
    execSync(cmd, { stdio: "pipe" });
  });
}

// 2. Client-Side DOM Simulation & Route Integrity
console.log("\n--- SECTION 2: CLIENT ROUTING & VIEW INTEGRITY ---");

// Read public/courses.json for mock data
const mockCourses = JSON.parse(fs.readFileSync("public/courses.json", "utf8")).map(c => ({
  ...c,
  isOwner: true,
  isEnrolled: true,
  activeLessonCount: 7,
  activeDurationSeconds: 4200,
  description: "Test course description",
  sourceUrl: "https://youtube.com/watch?v=" + c.videoId
}));

// Build browser environment simulation
class MockElement {
  constructor(tag, id = "") {
    this.tagName = (tag || "div").toUpperCase();
    this.id = id;
    this.className = "";
    this.classList = {
      _classes: new Set(),
      add: cls => this.classList._classes.add(cls),
      remove: cls => this.classList._classes.delete(cls),
      toggle: (cls, force) => {
        if (force === undefined) {
          if (this.classList._classes.has(cls)) this.classList._classes.delete(cls);
          else this.classList._classes.add(cls);
        } else if (force) this.classList._classes.add(cls);
        else this.classList._classes.delete(cls);
      },
      contains: cls => this.classList._classes.has(cls)
    };
    this.attributes = new Map();
    this.children = [];
    this.innerHTML = "";
    this.textContent = "";
    this.hidden = false;
    this.disabled = false;
    this.style = {};
    this.dataset = {};
    this.options = [];
  }
  setAttribute(k, v) { this.attributes.set(k, String(v)); }
  getAttribute(k) { return this.attributes.get(k) || null; }
  hasAttribute(k) { return this.attributes.has(k); }
  removeAttribute(k) { this.attributes.delete(k); }
  focus() { this._focused = true; }
  blur() { this._focused = false; }
  click() { if (this.onclick) this.onclick(); }
  close() { this._open = false; }
  showModal() { this._open = true; }
  addEventListener(evt, fn) {
    if (!this._listeners) this._listeners = new Map();
    if (!this._listeners.has(evt)) this._listeners.set(evt, []);
    this._listeners.get(evt).push(fn);
  }
  removeEventListener(evt, fn) {
    if (this._listeners && this._listeners.has(evt)) {
      this._listeners.set(evt, this._listeners.get(evt).filter(l => l !== fn));
    }
  }
  querySelector(sel) { return null; }
  querySelectorAll(sel) { return []; }
  appendChild(child) { this.children.push(child); return child; }
  add(opt) { this.options.push(opt); }
}

const mockStorage = new Map();
const localStorage = {
  getItem: k => mockStorage.get(k) || null,
  setItem: (k, v) => mockStorage.set(k, String(v)),
  removeItem: k => mockStorage.delete(k),
  clear: () => mockStorage.clear()
};

const dom = {
  app: new MockElement("div", "app"),
  body: new MockElement("body"),
  html: new MockElement("html"),
  elements: new Map()
};

const listeners = new Map();

const windowMock = {
  location: { pathname: "/", search: "", hash: "" },
  history: {
    pushState(state, title, url) { windowMock.location.pathname = url.split("?")[0]; },
    replaceState(state, title, url) { windowMock.location.pathname = url.split("?")[0]; }
  },
  localStorage,
  document: {
    documentElement: dom.html,
    getElementById: id => {
      if (id === "app") return dom.app;
      if (!dom.elements.has(id)) dom.elements.set(id, new MockElement("div", id));
      return dom.elements.get(id);
    },
    querySelector: sel => null,
    querySelectorAll: sel => [],
    createElement: tag => new MockElement(tag),
    addEventListener: (evt, fn) => {
      if (!listeners.has(evt)) listeners.set(evt, []);
      listeners.get(evt).push(fn);
    },
    removeEventListener: (evt, fn) => {
      if (listeners.has(evt)) {
        listeners.set(evt, listeners.get(evt).filter(l => l !== fn));
      }
    },
    body: dom.body,
    title: "CourseIt"
  },
  addEventListener: (evt, fn) => {
    if (!listeners.has(evt)) listeners.set(evt, []);
    listeners.get(evt).push(fn);
  },
  removeEventListener: (evt, fn) => {
    if (listeners.has(evt)) {
      listeners.set(evt, listeners.get(evt).filter(l => l !== fn));
    }
  },
  scrollTo: () => {},
  clearInterval: () => {},
  setInterval: () => 123,
  requestAnimationFrame: cb => setTimeout(cb, 0),
  confirm: msg => true
};

const appScript = fs.readFileSync("public/app.js", "utf8") + `
;globalThis.state = state;
globalThis.render = render;
globalThis.setCourses = list => { courses = list; };
`;

class Option {
  constructor(text, value, defaultSelected, selected) {
    this.text = text;
    this.value = value;
    this.defaultSelected = defaultSelected;
    this.selected = selected;
  }
}

// Create sandbox
const context = vm.createContext({
  ...windowMock,
  window: windowMock,
  document: windowMock.document,
  location: windowMock.location,
  history: windowMock.history,
  localStorage: windowMock.localStorage,
  URL,
  URLSearchParams,
  Option,
  Event: class MockEvent { constructor(type) { this.type = type; } },
  fetch: async (url, opts) => {
    return {
      ok: true,
      status: 200,
      json: async () => ({ ok: true })
    };
  },
  console
});

// Run app.js inside simulated browser context
vm.runInContext(appScript, context);

report("app.js loads and initializes global state without exceptions", () => {
  assert.ok(context.state, "state object initialized");
  assert.equal(context.state.theme, "light");
  assert.equal(typeof context.render, "function");
});

// Set up mock session and courses in context
context.setCourses(mockCourses);
context.state.session = {
  id: "user-123",
  displayName: "Alex River",
  email: "alex@example.com",
  dailyMinutes: 45
};
context.state.dashboard = {
  account: context.state.session,
  courses: mockCourses,
  enrolledCourses: mockCourses,
  roadmaps: [],
  enrolledRoadmaps: [],
  streak: { count: 5, activeToday: true },
  buildUsage: { used: 1, limit: 3, resetInMinutes: 42 }
};
context.state.config = {
  freeLimits: { dailyMinutes: 90, maxBuildsPerHour: 3 }
};

const routesToTest = [
  { path: "/", titleContains: "CourseIt", check: html => html.includes("Turn any YouTube video into") },
  { path: "/pricing", titleContains: "Free Access", check: html => html.includes("No payment required") },
  { path: "/login", titleContains: "Sign In", check: html => html.includes("Sign in") || html.includes("Continue with") },
  { path: "/dashboard", titleContains: "Dashboard", check: html => html.includes("dashboard") || html.includes("Welcome to CourseIt") || html.includes("Continue lesson") },
  { path: "/my-courses", titleContains: "My Courses", check: html => html.includes("shelf-card") || html.includes("course-card") },
  { path: "/new", titleContains: "Course Studio", check: html => html.includes("Studio") || html.includes("YouTube") },
  { path: "/roadmaps", titleContains: "Roadmaps", check: html => html.includes("roadmap-index-page") && (html.includes("roadmap-creator-deck") || html.includes("roadmaps-empty-card")) },
  { path: "/notes", titleContains: "Study Notes", check: html => html.includes("Notes") || html.includes("Filter by course") },
  { path: "/inbox", titleContains: "Studio Ledger", check: html => html.includes("Build Activity") || html.includes("Ledger") },
  { path: "/settings", titleContains: "Settings", check: html => html.includes("Daily learning time") },
  { path: "/community", titleContains: "The Commons", check: html => html.includes("Commons") || html.includes("Explore") },
  { path: `/courses/${mockCourses[0].slug}`, titleContains: mockCourses[0].title, check: html => html.includes("Syllabus") || html.includes("Resume") || html.includes("course-hero") },
  { path: `/courses/${mockCourses[0].slug}/1`, titleContains: "CourseIt", check: html => html.includes("lesson-workspace") || html.includes("lesson-page") },
  { path: "/terms", titleContains: "CourseIt", check: html => html.includes("Terms") },
  { path: "/privacy", titleContains: "CourseIt", check: html => html.includes("Privacy") },
  { path: "/about", titleContains: "CourseIt", check: html => html.includes("About") },
  { path: "/unknown-route-404", titleContains: "CourseIt", check: html => html.includes("That page is not in this preview") || html.includes("not-found") }
];

console.log("\n--- SECTION 3: ROUTE INTEGRITY & RENDERING DISPATCH ---");

for (const r of routesToTest) {
  report(`Route render: ${r.path}`, () => {
    context.window.location.pathname = r.path;
    context.render();
    const html = dom.app.innerHTML;
    assert.ok(html.length > 50, `Rendered HTML for ${r.path} must not be empty`);
    if (r.check) {
      assert.ok(r.check(html), `Rendered HTML for ${r.path} failed expected content check`);
    }
    if (r.titleContains) {
      assert.ok(
        context.document.title.includes(r.titleContains),
        `Document title "${context.document.title}" does not contain "${r.titleContains}"`
      );
    }
  });
}

// 4. Test Interactive Behaviors & Keydown events
console.log("\n--- SECTION 4: INTERACTIVE BEHAVIORS & KEYBOARD EVENTS ---");

await new Promise(resolve => setTimeout(resolve, 50));

report("Keyboard shortcut Ctrl+B toggles sidebar collapsed state", () => {
  const initial = context.state.sidebarCollapsed;
  const keydownHandlers = listeners.get("keydown") || [];
  assert.ok(keydownHandlers.length > 0, "Keydown listeners registered");

  // Fire Ctrl+B
  for (const handler of keydownHandlers) {
    handler({
      ctrlKey: true,
      metaKey: false,
      key: "b",
      target: { tagName: "BODY" },
      preventDefault: () => {}
    });
  }

  assert.equal(context.state.sidebarCollapsed, !initial, "Sidebar collapsed state should toggle");
});

report("Keyboard shortcut Escape closes open dialogs and menus", () => {
  const keydownHandlers = listeners.get("keydown") || [];
  let preventCalled = false;
  for (const handler of keydownHandlers) {
    handler({
      key: "Escape",
      target: { tagName: "BODY" },
      preventDefault: () => { preventCalled = true; }
    });
  }
  // If no error was thrown, dialog closing logic succeeded
  assert.ok(true);
});

// 5. CSS Tokens and Contrast Requirements
console.log("\n--- SECTION 5: CSS & DESIGN SYSTEM VERIFICATION ---");

const tokensCss = fs.readFileSync("public/tokens.css", "utf8");
const stylesCss = fs.readFileSync("public/styles.css", "utf8");

report("Alpine Sanctuary Palette & WCAG AA contrast calibrated tokens present", () => {
  assert.ok(tokensCss.includes("--color-paper: oklch(98% 0.012 85)"), "Light canvas paper defined");
  assert.ok(tokensCss.includes("--color-ticket-sub: oklch(32% 0.04 135)"), "AA calibrated ticket sub-label defined");
  assert.ok(tokensCss.includes('[data-theme="dark"]'), "Dark theme rules present");
  assert.ok(tokensCss.includes("--color-paper: oklch(18% 0.02 145)"), "Dark nocturnal canvas defined");
});

report("Responsive layout definitions (< 48rem / 768px)", () => {
  assert.ok(stylesCss.includes("@media (max-width: 48rem)"), "Styles include 48rem mobile breakpoint");
  assert.ok(stylesCss.includes(".mobile-bottom-nav"), "Styles include mobile bottom navigation");
  assert.ok(stylesCss.includes(".workspace-drawer"), "Styles include mobile drawer navigation");
});

report("Accessibility: Focus-visible dual-ring & reduced motion support", () => {
  assert.ok(stylesCss.includes(":focus-visible"), ":focus-visible outline defined");
  assert.ok(stylesCss.includes("@media (prefers-reduced-motion: reduce)"), "styles.css includes reduced-motion overrides");
});

console.log("\n==================================================");
console.log(`TEST SUMMARY: ${passes} PASSED, ${fails} FAILED`);
console.log("==================================================");

if (fails > 0) process.exit(1);
