# Stageshow Detailed UI Polish Resolution & Code Blueprint

**Status**: APPROVED IMPLEMENTATION BLUEPRINT  
**Target Files**: `public/app.js`, `public/styles.css`  

---

## 1. Blueprint for `public/app.js`

### A. Update `modePlaceholders` Dictionary (Lines 6025–6029)
```javascript
  const modePlaceholders = {
    full: "Paste YouTube link or playlist (e.g. https://youtube.com/...)",
    placement: "Paste link to test & skip known concepts...",
    paced: "Paste link to build a daily study habit..."
  };
```

### B. Launcher Tabs and Starters (Lines 987–1025)
- Tab 3 text: `Daily Paced`
- Tab 3 badge: `15-30m/d`
- Input placeholder: `Paste YouTube link or playlist (e.g. https://youtube.com/...)`
- Remove `.grid-triad` class if present on `.starter-chips-cluster` and let `.starter-chips-cluster` use its native flexbox layout with wrap.

---

## 2. Blueprint for `public/styles.css`

### A. Footer Containment & Void Elimination
```css
/* Replace contain: strict and remove content-visibility: auto */
.site-footer.editorial-footer.motion-footer {
  contain: content !important;
  overflow: hidden !important;
  padding: 3.5rem 1.5rem 2rem !important;
}
```

### B. Launcher Command Console, Tabs & Input Collision Prevention
```css
/* Command Console & Input Bar */
.studio-command-bar {
  display: flex !important;
  align-items: center !important;
  position: relative !important;
  gap: 0.5rem !important;
  padding: 0.35rem 0.4rem 0.35rem 0.95rem !important;
}

.studio-command-input {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  padding-right: 0.5rem !important;
}

.studio-command-submit {
  flex-shrink: 0 !important;
  height: 2.75rem !important;
  white-space: nowrap !important;
}

/* Mode Tabs Responsive Grid & Wrap */
.launcher-mode-tabs {
  display: grid !important;
  grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
  gap: 0.5rem !important;
  width: 100% !important;
  box-sizing: border-box !important;
}

.launcher-mode-tab {
  min-width: 0 !important;
}

.mode-tab-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 840px) {
  .launcher-mode-tabs {
    display: flex !important;
    flex-wrap: wrap !important;
  }
  .launcher-mode-tab {
    flex: 1 1 calc(50% - 0.25rem) !important;
  }
}

@media (max-width: 520px) {
  .launcher-mode-tab {
    flex: 1 1 100% !important;
  }
}

/* Curated Starters Chips */
.starter-chips-cluster {
  display: flex !important;
  align-items: center !important;
  gap: 0.5rem !important;
  flex-wrap: wrap !important;
}

.starter-chip {
  min-width: 0 !important;
}

.starter-chip-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
```

### C. Header Right Action Pills, Touch Targets & Semantic Tokens
```css
.header-icon-button.theme-toggle {
  width: 2.125rem !important;
  height: 2.125rem !important;
  border-radius: 9999px !important;
  background: var(--color-paper-2) !important;
  border: 1px solid var(--color-rule) !important;
  color: var(--color-ink) !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  position: relative !important;
}

.header-icon-button.theme-toggle::after,
.header-avatar-btn::after {
  content: "";
  position: absolute;
  inset: -5px;
  border-radius: inherit;
}

.header-icon-button.theme-toggle:focus-visible,
.header-avatar-btn:focus-visible {
  border-radius: 9999px !important;
  outline: 2px solid var(--color-focus) !important;
  outline-offset: 2px !important;
}

/* Avatar button: capsule pill for header with username */
.site-header .header-avatar-btn,
.header-avatar-btn:has(.header-user-name) {
  height: 2.125rem !important;
  width: auto !important;
  padding: 0.2rem 0.75rem 0.2rem 0.3rem !important;
  border-radius: 9999px !important;
  background: var(--color-paper-2) !important;
  border: 1px solid var(--color-rule) !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 0.45rem !important;
  position: relative !important;
}

/* Avatar button: 1:1 circle for workspace topbar (no username) */
.workspace-top-header .header-avatar-btn:not(:has(.header-user-name)) {
  width: 2.125rem !important;
  height: 2.125rem !important;
  padding: 0 !important;
  border-radius: 9999px !important;
}

.header-user-name {
  max-width: 7rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--color-ink);
}

@media (max-width: 640px) {
  .header-user-name {
    display: none !important;
  }
  .site-header .header-avatar-btn {
    width: 2.125rem !important;
    padding: 0 !important;
    justify-content: center !important;
  }
}
```

### D. Profile Hero Card Typography & Layout
```css
.profile-hero-name {
  font-family: var(--font-sans, "Plus Jakarta Sans", system-ui, sans-serif) !important;
  font-size: 1.5rem !important;
  font-weight: 700 !important;
  letter-spacing: -0.01em !important;
  text-transform: none !important;
}

.profile-hero-top {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: var(--space-6) !important;
  width: 100% !important;
  flex-wrap: wrap !important;
}

.profile-badges-row.profile-hero-metrics {
  display: grid !important;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)) !important;
  gap: var(--space-2) !important;
  width: 100% !important;
  margin-top: var(--space-4) !important;
  padding-top: var(--space-4) !important;
  border-top: 1px solid var(--color-rule) !important;
}
```

### E. Avatar Studio Category Tabs (2x2 Segmented Matrix) & Custom Photo Form
```css
.avatar-category-tabs {
  display: grid !important;
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  gap: 4px !important;
  padding: 4px !important;
  background: var(--color-paper-2) !important;
  border: 1px solid var(--color-rule) !important;
  border-radius: var(--radius-lg, 12px) !important;
  width: 100% !important;
  box-sizing: border-box !important;
}

.avatar-category-tab {
  flex: none !important;
  width: 100% !important;
  min-height: 36px !important;
  padding: 0.4rem 0.6rem !important;
  border-radius: var(--radius-md, 8px) !important;
  font-size: var(--text-xs) !important;
  font-weight: 600 !important;
  color: var(--color-muted) !important;
  border: none !important;
  background: transparent !important;
  cursor: pointer !important;
  text-align: center !important;
  white-space: nowrap !important;
  transition: all 0.15s ease !important;
}

.avatar-category-tab.is-active {
  background: var(--color-paper) !important;
  color: var(--color-ink) !important;
  box-shadow: 0 1px 3px var(--color-shadow) !important;
}

/* Custom Photo URL Form */
.avatar-custom-form {
  display: flex !important;
  flex-direction: column !important;
  gap: 0.5rem !important;
  padding: 0.875rem 1rem !important;
  background: var(--color-paper-2) !important;
  border: 1px solid var(--color-rule) !important;
  border-radius: var(--radius-lg, 12px) !important;
}

.avatar-custom-header {
  display: flex !important;
  flex-direction: column !important;
  align-items: flex-start !important;
  gap: 2px !important;
  width: 100% !important;
  margin-bottom: 0.25rem !important;
}

.avatar-custom-title-group {
  display: flex !important;
  align-items: center !important;
  gap: 0.4rem !important;
}

.avatar-custom-title {
  font-size: 0.8125rem !important;
  font-weight: 600 !important;
  color: var(--color-ink) !important;
}

.avatar-custom-hint {
  font-size: 0.6875rem !important;
  color: var(--color-muted) !important;
}

.avatar-custom-input-row {
  display: flex !important;
  gap: 0.5rem !important;
  align-items: center !important;
}

.avatar-custom-input-row input {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  height: 2.25rem !important;
  padding: 0 0.75rem !important;
  border-radius: var(--radius-md, 8px) !important;
  border: 1px solid var(--color-rule) !important;
  background: var(--color-white) !important;
  color: var(--color-ink) !important;
  font-size: var(--text-xs) !important;
}

.avatar-custom-btn {
  height: 2.25rem !important;
  padding: 0 1rem !important;
  white-space: nowrap !important;
  border-radius: var(--radius-md, 8px) !important;
  font-size: var(--text-xs) !important;
  flex-shrink: 0 !important;
}
```
