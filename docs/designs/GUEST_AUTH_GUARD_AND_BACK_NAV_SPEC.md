# Guest Auth Guard and Course Back Navigation Specification

## Version
- **Document Version**: 1.1.0 (Fully Resolved & Approved)
- **Status**: Approved for Implementation
- **Author**: Elephant (Context & Drafting Lead)
- **Reviewers**: `egm-design` (Critic Goldfish), `egm-implementation-readiness` (Auditor Goldfish)
- **Date**: 2026-11-16

---

## 1. Problem Statement & Root Cause Analysis

### 1.1 Problem Description
When an unauthenticated guest user visits the application:
1. They browse a starter course from the frontend landing page catalog (e.g. `/courses/course-plqearhbv9gafut-27k64l7-hv7q0fr9zx7-0933c289`).
2. At the top of the course overview page, there is a back navigation link: `← Back to courses`.
3. When clicked, instead of returning to the starter catalog or home page, the guest is routed to `/my-courses`.
4. In `/my-courses`, the application renders the complete authenticated workspace shell (`appShell`), displaying "Local Learner", "Free plan", and the learning workspace navigation.
5. From the sidebar or bottom navigation, the user can click "Today" to enter the private dashboard (`/dashboard`) without having signed in.

### 1.2 Root Cause Analysis
1. **Hardcoded Course Overview Back Link**:
   In `public/app.js` (line 3496):
   ```javascript
   '<a class="course-back-link" href="/my-courses"><span aria-hidden="true">←</span><span>Back to courses</span></a>'
   ```
   The anchor tag unconditionally points to `/my-courses` regardless of whether `state.session` is authenticated or null.
2. **Missing Client-Side SPA Authentication Guards**:
   While `server.mjs` enforces SSR redirects for unauthenticated HTTP requests (`isProtectedRoute(pathname)` -> 302 to `/login?callbackUrl=...`), the client-side single page application (`public/app.js`) has no corresponding route guard in `navigateTo()`, `loadCurrentRoute()`, or `render()`.
3. **Unconditional `appShell` Fallback Rendering**:
   Functions like `myCoursesPage()` and `dashboardPage()` invoke `appShell(...)` unconditionally. In the absence of an active session, `appShell` falls back to `"Local Learner"` and renders the workspace sidebar, navigation, and quota trackers, leaking access to private views without authentication.

---

## 2. Architecture & Design Requirements (Post-Review Resolved)

### 2.1 Symmetrical Route Protection (`isProtectedRoute`)
Both `server.mjs` and `public/app.js` normalize trailing slashes identically:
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

### 2.2 Lifecycle & Zero-FOUC Auth Guard Execution
1. **Session Lifecycle Tracking**:
   `state.sessionResolved` is initialized to `false`. It is set to `true` inside `startApp()` once `/api/session` completes (or fails).
   Route guards wait for `state.sessionResolved` before executing redirect decisions to avoid false-positive guest kicks during startup.

2. **Authoritative Route Guard in `loadCurrentRoute()`**:
   ```javascript
   const pathname = location.pathname.replace(/\/+$/, "") || "/";
   if (state.sessionResolved && !state.session && isProtectedRoute(pathname)) {
     const callbackUrl = location.pathname + location.search + location.hash;
     const loginUrl = "/login?callbackUrl=" + encodeURIComponent(callbackUrl);
     history.replaceState(null, "", loginUrl);
     render();
     return;
   }
   ```
   *Strict Rule*: Always use `history.replaceState` for unauthorized redirects to prevent infinite back-button loops.

3. **Target URL Parsing in `navigateTo(url, replace)`**:
   Extract clean pathname via `new URL(url, location.origin)` to prevent query/hash bypasses:
   ```javascript
   const target = new URL(url, location.origin);
   if (state.sessionResolved && !state.session && isProtectedRoute(target.pathname)) {
     const callbackUrl = target.pathname + target.search + target.hash;
     const loginUrl = "/login?callbackUrl=" + encodeURIComponent(callbackUrl);
     state.previousPath = location.pathname;
     history.replaceState(null, "", loginUrl);
     if (!target.hash) window.scrollTo(0, 0);
     await loadCurrentRoute();
     return;
   }
   ```

4. **Inert Fail-Safe in `render()` and Protected Views**:
   If `!state.session && isProtectedRoute(pathname)`, `render()` renders `authPage()`.
   `myCoursesPage()`, `dashboardPage()`, `createCoursePage()`, etc. fail closed by returning `authPage()` if `!state.session`.

### 2.3 Contextual Course Back Navigation (SPA-Safe)
`state.previousPath` is recorded on every `navigateTo` call.
```javascript
function getCourseBackNavigation() {
  if (state.session) {
    return { href: "/my-courses", label: "Back to courses" };
  }
  if (state.previousPath === "/community" || state.lastDiscoveryRoute === "/community") {
    return { href: "/community", label: "Back to Community" };
  }
  return { href: "/#courses", label: "Back to courses" };
}
```

### 2.4 Sticky Header Scroll-Margin-Top & Scroll Handling
In `public/styles.css`:
```css
#courses,
#features,
#how-it-works,
#tour {
  scroll-margin-top: 6rem;
}
```
When navigating to hash targets, do not execute `window.scrollTo(0, 0)`.

### 2.5 Public Footer Alignment
In `footer()`:
```javascript
'<a class="button button-primary button-small" href="' + (state.session ? '/new' : '/login?callbackUrl=/new') + '">Build your first course</a>'
```

---

## 3. Verification & Testing Plan
1. Unit tests in `scripts/test_runner.mjs`:
   - Expose `globalThis.isProtectedRoute = isProtectedRoute;`
   - Test unauthenticated attempts to access `/my-courses`, `/dashboard`, etc.
2. Server tests in `scripts/test_live_server.mjs`:
   - Test 302 redirects for `/dashboard/`, `/my-courses/`, and query-string variants.
3. Live browser verification across desktop and mobile.
4. Synchronize knowledge graph via `graphify update .`.
