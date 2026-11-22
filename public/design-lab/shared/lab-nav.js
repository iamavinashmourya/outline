/* CourseIt Design Lab — Universal Switcher Bar Component */
(function() {
  const currentPath = window.location.pathname;
  const isStage15 = currentPath.includes('stage1-5');

  let activeDir = 'hub';
  if (currentPath.includes('hero-option-1')) activeDir = 'opt1';
  else if (currentPath.includes('hero-option-2')) activeDir = 'opt2';
  else if (currentPath.includes('direction-a')) activeDir = 'a';
  else if (currentPath.includes('direction-b')) activeDir = 'b';
  else if (currentPath.includes('direction-c')) activeDir = 'c';
  else if (currentPath.includes('/stage1-5/')) activeDir = 'stage15-hub';

  const bar = document.createElement('div');
  bar.id = 'design-lab-switcher-bar';
  bar.innerHTML = `
    <style>
      #design-lab-switcher-bar {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        height: 42px;
        background: #11110E;
        color: #FAF6F0;
        z-index: 999999;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 1rem;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace;
        font-size: 12px;
        font-weight: 500;
        letter-spacing: 0.02em;
        border-bottom: 1px solid rgba(255, 255, 255, 0.12);
        box-sizing: border-box;
      }
      #design-lab-switcher-bar .brand-label {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        color: #FFF;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        flex-shrink: 0;
      }
      #design-lab-switcher-bar .brand-badge {
        background: #C03900;
        color: #FFF;
        font-size: 10px;
        padding: 2px 7px;
        border-radius: 4px;
        font-weight: 700;
      }
      #design-lab-switcher-bar .dir-links {
        display: flex;
        align-items: center;
        gap: 0.35rem;
        overflow-x: auto;
        white-space: nowrap;
        scrollbar-width: none;
        -webkit-overflow-scrolling: touch;
      }
      #design-lab-switcher-bar .dir-links::-webkit-scrollbar {
        display: none;
      }
      #design-lab-switcher-bar .dir-link {
        color: #A39E93;
        padding: 4px 8px;
        border-radius: 4px;
        text-decoration: none;
        transition: all 0.15s ease;
        font-size: 11.5px;
        flex-shrink: 0;
      }
      #design-lab-switcher-bar .dir-link:hover {
        color: #FFF;
        background: rgba(255, 255, 255, 0.08);
      }
      #design-lab-switcher-bar .dir-link.is-active {
        color: #FFF;
        background: #C03900;
        font-weight: 600;
      }
      #design-lab-switcher-bar .dir-sep {
        color: rgba(255, 255, 255, 0.2);
        margin: 0 4px;
        flex-shrink: 0;
      }
      #design-lab-switcher-bar .meta-info {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        color: #8C867A;
        font-family: monospace;
        font-size: 11px;
        flex-shrink: 0;
      }
      body {
        padding-top: 42px !important;
      }
      @media (max-width: 768px) {
        #design-lab-switcher-bar {
          height: 38px;
          padding: 0 0.5rem;
        }
        #design-lab-switcher-bar .meta-info {
          display: none;
        }
        #design-lab-switcher-bar .brand-label span:first-child {
          display: none;
        }
        body {
          padding-top: 38px !important;
        }
      }
    </style>
    <div class="brand-label">
      <span>CourseIt Design Lab</span>
      <span class="brand-badge">${isStage15 ? 'Stage 1.5' : 'Stage 1'}</span>
    </div>
    <div class="dir-links">
      <a class="dir-link ${activeDir === 'stage15-hub' ? 'is-active' : ''}" href="/design-lab/stage1-5/">Stage 1.5 Hub</a>
      <a class="dir-link ${activeDir === 'opt1' ? 'is-active' : ''}" href="/design-lab/stage1-5/hero-option-1/">Option 1 · Dynamic Studio</a>
      <a class="dir-link ${activeDir === 'opt2' ? 'is-active' : ''}" href="/design-lab/stage1-5/hero-option-2/">Option 2 · Widescreen Theatre</a>
      <span class="dir-sep">|</span>
      <a class="dir-link ${activeDir === 'hub' ? 'is-active' : ''}" href="/design-lab/">Stage 1 Archive</a>
    </div>
    <div class="meta-info">
      <span id="viewport-pill">1440×900</span>
    </div>
  `;
  document.body.prepend(bar);

  const pill = document.getElementById('viewport-pill');
  if (pill) {
    const updateSize = () => { pill.textContent = `${window.innerWidth}×${window.innerHeight}`; };
    window.addEventListener('resize', updateSize);
    updateSize();
  }
})();
