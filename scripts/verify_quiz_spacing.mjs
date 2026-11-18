import { readFileSync } from 'fs';

// Verify CSS syntax integrity
const styles = readFileSync('public/styles.css', 'utf8').replace(/\r\n/g, '\n');

console.log('--- CSS Syntax Verification ---');
if (styles.includes('aper-2); color: var(--color-accent); }')) {
  console.error('FAIL: Orphaned debris still present in styles.css');
  process.exit(1);
} else {
  console.log('PASS: Orphaned debris successfully removed.');
}

if (!styles.includes('@keyframes spin {\n  to { transform: rotate(360deg); }\n}')) {
  console.error('FAIL: @keyframes spin body missing or malformed');
  process.exit(1);
} else {
  console.log('PASS: @keyframes spin properly defined.');
}

if (!styles.includes('width: min(100% - var(--space-8), 44rem);')) {
  console.error('FAIL: .placement-page container constraint missing');
  process.exit(1);
} else {
  console.log('PASS: .placement-page properly constrained to 44rem.');
}

console.log('--- JS Template Verification ---');
const appJs = readFileSync('public/app.js', 'utf8').replace(/\r\n/g, '\n');

if (!appJs.includes('placement-back-btn') || !appJs.includes('polyline points="15 18 9 12 15 6"')) {
  console.error('FAIL: Back button vector SVG icon missing');
  process.exit(1);
} else {
  console.log('PASS: Back button vector SVG icon present.');
}

if (!appJs.includes('role="radiogroup"') || !appJs.includes('role="radio"')) {
  console.error('FAIL: ARIA radiogroup/radio roles missing');
  process.exit(1);
} else {
  console.log('PASS: ARIA radiogroup and radio attributes verified.');
}

if (!appJs.includes('placement-hint') || !appJs.includes('circle cx="12" cy="12" r="10"')) {
  console.error('FAIL: Hint vector SVG icon missing');
  process.exit(1);
} else {
  console.log('PASS: Hint vector SVG icon present.');
}

console.log('\nALL VERIFICATION CHECKS PASSED 100%!');
