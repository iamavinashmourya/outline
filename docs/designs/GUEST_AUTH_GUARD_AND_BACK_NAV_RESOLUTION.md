# Guest Auth Guard and Course Back Navigation Resolution

## Version
- **Document Version**: 1.0.0
- **Status**: Resolved & Ready for Implementation
- **Author**: Elephant (Synthesis Lead)
- **Date**: 2026-11-16

---

## 1. Synthesis of Goldfish Auditor & Critic Findings

The dual Goldfish reviews (`egm-design` and `egm-implementation-readiness`) audited `docs/designs/GUEST_AUTH_GUARD_AND_BACK_NAV_SPEC.md` against the live codebase. All findings and edge cases have been resolved into the following decisions:

### Finding 1: Defense-in-Depth Across the Entire SPA Lifecycle
- **Risk**: If route guards only reside in `navigateTo()`, browser history (`popstate`), initial app load, or direct hash changes could slip through and trigger `render()`.
- **Resolution**: Enforce a 4-tier client-side defense:
  1. `navigateTo(url, replace)`: Intercepts before pushing state. If unauthenticated and target is protected, redirects immediately to `/login?callbackUrl=...`.
  2. `loadCurrentRoute()`: Top-of-function check on `location.pathname`. If unauthenticated and protected, replaces state with `/login?callbackUrl=...`, aborts all private API fetching (`/api/dashboard`, `/api/notes`, `/api/inbox`), and renders `authPage()`.
  3. `render()`: Fail-safe router switch check. If `isProtectedRoute(pathname) && !state.session`, sets `markup = authPage()`.
  4. Protected page views (`myCoursesPage`, `dashboardPage`, `createCoursePage`, etc.): If `!state.session`, return `authPage()` rather than `appShell(...)`.

### Finding 2: History Loop Prevention (`history.replaceState`)
- **Risk**: Using `pushState` for auth redirects pushes `/login` on top of the forbidden route, trapping the user in a back-button loop when they press browser Back.
- **Resolution**: Always use `history.replaceState(null, "", loginUrl)` when redirecting to `/login` from a protected route. When the user presses the Back button on `/login`, they cleanly return to the public discovery page they came from (e.g. `/courses/:slug` or `/`).

### Finding 3: SPA-Safe Dynamic Course Back Navigation
- **Risk**: `document.referrer` does not update during client-side SPA navigation in browsers.
- **Resolution**: Track discovery origin in state:
  - When the user visits `/community`, set `state.lastDiscoveryRoute = "/community"`.
  - When the user visits `/` (or `/#courses`), set `state.lastDiscoveryRoute = "/#courses"`.
  - In `coursePage(course)`:
    - If `state.session`: `href = "/my-courses"`, `label = "Back to courses"`.
    - If `!state.session`: `href = state.lastDiscoveryRoute || "/#courses"`, `label = state.lastDiscoveryRoute === "/community" ? "Back to Community" : "Back to courses"`.

### Finding 4: Breadcrumbs & Public Footer Sanitization
- **Risk**: Breadcrumbs on course preview could render `{ label: "Workspace", href: "/dashboard" }` and `{ label: "My courses", href: "/my-courses" }`.
- **Resolution**: In `coursePage`, pass `breadcrumbs` to `appShell` only when `state.session` is active; public view uses standard header/footer without workspace breadcrumb leaks. In `footer()`, update "Build your first course" to point to `(state.session ? "/new" : "/login?callbackUrl=/new")`.

---

## 2. Concrete Implementation Plan

### 2.1 Route Guard Definition (`public/app.js`)
```javascript
function isProtectedRoute(pathname) {
  const normalized = (pathname || "").replace(/\/+$/, "") || "/";
  return [
    "/new",
    "/dashboard",
    "/my-courses",
    "/roadmaps",
    "/notes",
    "/inbox",
    "/settings",
    "/profile"
  ].includes(normalized) ||
    /^\/build\/[^/]+\/?$/.test(normalized) ||
    /^\/build\/[^/]+\/test\/?$/.test(normalized) ||
    /^\/courses\/[^/]+\/\d+\/?$/.test(normalized);
}
```

### 2.2 Updating `navigateTo()` & `loadCurrentRoute()`
```javascript
async function navigateTo(url, replace = false) {
  if (!url) return;
  const current = location.pathname + location.search + location.hash;
  if (url === current) return;

  try {
    const targetUrl = new URL(url, location.origin);
    if (!state.session && isProtectedRoute(targetUrl.pathname)) {
      const callback = targetUrl.pathname + targetUrl.search + targetUrl.hash;
      const loginUrl = "/login?callbackUrl=" + encodeURIComponent(callback);
      history.replaceState(null, "", loginUrl);
      window.scrollTo(0, 0);
      await loadCurrentRoute();
      return;
    }
  } catch {}

  if (replace) history.replaceState(null, "", url);
  else history.pushState(null, "", url);
  window.scrollTo(0, 0);
  await loadCurrentRoute();
}

async function loadCurrentRoute() {
  const pathname = location.pathname.replace(/\/+$/, "") || "/";
  if (!state.session && isProtectedRoute(pathname)) {
    const callback = location.pathname + location.search + location.hash;
    const loginUrl = "/login?callbackUrl=" + encodeURIComponent(callback);
    if (location.pathname !== "/login") {
      history.replaceState(null, "", loginUrl);
    }
    render();
    return;
  }
  // Track discovery origin for contextual back navigation
  if (pathname === "/" || location.hash === "#courses") state.lastDiscoveryRoute = "/#courses";
  else if (pathname === "/community") state.lastDiscoveryRoute = "/community";

  // Proceed with normal session route data loading...
```

### 2.3 Updating `coursePage()` Back Link
In `public/app.js`:
```javascript
const backHref = state.session ? "/my-courses" : (state.lastDiscoveryRoute || "/#courses");
const backLabel = !state.session && state.lastDiscoveryRoute === "/community" ? "Back to Community" : "Back to courses";
const backLinkMarkup = '<a class="course-back-link" href="' + escapeHTML(backHref) + '"><span aria-hidden="true">←</span><span>' + escapeHTML(backLabel) + '</span></a>';
```

### 2.4 Updating `footer()`
```javascript
'<a class="button button-primary button-small" href="' + (state.session ? '/new' : '/login?callbackUrl=/new') + '">Build your first course</a>'
```

---

## 3. Verification Commands
- `node scripts/test_runner.mjs` (All unit tests pass)
- `node scripts/test_live_server.mjs` (All live server integration tests pass)
- Puppeteer / Headless browser verification:
  1. Unauthenticated click on `← Back to courses` on `/courses/:slug` navigates to `/#courses`.
  2. Unauthenticated attempt to navigate to `/my-courses` or `/dashboard` redirects immediately to `/login?callbackUrl=...` with zero flash of workspace/sidebar.
- `graphify update .` to synchronize knowledge graph.
