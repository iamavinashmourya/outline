/* Outline Studio — companion public marketing, company, trust and legal pages.
 * Integrates into the existing SPA. No API, data model or authenticated route changes.
 */
const e = (s='') => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ico = (name, size=19) => {
  const paths = {
    arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
    check: '<path d="M5 12l4 4L19 6"/>',
    play: '<path d="m8 5 12 7-12 7z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-2 2"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 1 0 7 7l2-2"/>',
    note: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6m-6 4h6m-6 4h4"/>',
    book: '<path d="M12 6C9 4 5 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    branch: '<circle cx="6" cy="5" r="2"/><circle cx="18" cy="7" r="2"/><circle cx="18" cy="18" r="2"/><path d="M8 5h4a6 6 0 0 1 6 6v5M6 7v14"/>',
    close: '<path d="M5 5l14 14M19 5 5 19"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    spark: '<path d="m12 2 2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3L12 2Z"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    history: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    refresh: '<path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>'
  };
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.arrow}</svg>`;
};
const logo = () => `<a class="ci-logo" href="/" aria-label="Outline homepage"><img src="/assets/outline-logo.png" alt="Outline" class="ci-logo-img ci-logo-light" width="122" height="35" /><img src="/assets/outline-logo-dark.png" alt="Outline" class="ci-logo-img ci-logo-dark" width="122" height="35" /></a>`;
const startPath = session => session ? '/new' : '/login?callbackUrl=%2Fnew';
const navigation = [
  ['/#ci-how', 'How it works'],
  ['/#ci-experience', 'Features'],
  ['/#ci-access', 'Pricing']
];

function topNav(path, session) {
  const launchHref = session ? '/new' : '/login?callbackUrl=%2Fnew';
  return `<header class="ci-header"><div class="ci-container ci-header-inner">${logo()}<nav class="ci-nav" id="ci-nav" aria-label="Main navigation">${navigation.map(([url, label]) => {
    const isActive = path === url || (url === '/#ci-access' && path === '/pricing');
    return `<a href="${url}" ${isActive ? 'class="is-active" aria-current="page"' : ''}>${label}</a>`;
  }).join('')}</nav><div class="ci-header-actions"><a class="ci-signin" href="${session ? '/dashboard' : '/login'}">${session ? 'My workspace' : 'Log in'}</a><a class="ci-header-cta" href="${launchHref}" aria-label="Make a course">Make a course <span>${ico('arrow', 16)}</span></a></div><button type="button" class="ci-menu-toggle" id="ci-menu" aria-label="Open navigation" aria-expanded="false" aria-controls="ci-nav">${ico('menu', 24)}</button></div></header>`;
}

function bottom(session) {
  const launchHref = session ? '/new' : '/login?callbackUrl=%2Fnew';
  return `<section class="ci-outro" aria-labelledby="ci-outro-title">
    <div class="ci-container ci-outro-inner">
      <div class="ci-outro-art" aria-hidden="true">
        <span class="ci-outro-ring ring-a"></span>
        <span class="ci-outro-ring ring-b"></span>
        <span class="ci-outro-spark">✳</span>
      </div>
      <div class="ci-outro-content">
        <span class="ci-outro-overline">READY WHEN YOU ARE</span>
        <h2 id="ci-outro-title">That video you've been<br>meaning to finish?</h2>
        <p>Let's turn it into something you'll remember.</p>
        <a href="${launchHref}" class="ci-outro-button">Make your first course <span>${ico('arrow', 20)}</span></a>
      </div>
      <span class="ci-outro-counter">FROM PLAY TO PROGRESS ↗</span>
    </div>
  </section>
  <footer class="ci-footer">
    <div class="ci-container ci-footer-top">
      <div class="ci-footer-brand-col">
        <a class="ci-logo ci-footer-logo" href="/" aria-label="Outline homepage"><img src="/assets/outline-logo.png" alt="Outline" class="ci-logo-img ci-logo-light" width="128" height="37" /><img src="/assets/outline-logo-dark.png" alt="Outline" class="ci-logo-img ci-logo-dark" width="128" height="37" /></a>
        <p class="ci-footer-desc">Turn any educational YouTube video or playlist into an interactive study workspace. <strong>NVIDIA Nemotron</strong> models transcripts into structured chapters, timestamp-anchored notes, retrieval quizzes, and a daily plan.</p>
        <div class="ci-footer-nvidia">
          <span class="ci-nvidia-label">Powered by</span>
          <img src="/assets/nvidia-logo-transparent.png" alt="NVIDIA" class="ci-nvidia-logo" width="94" height="20" />
        </div>
      </div>
      <div class="ci-footer-links">
        <div class="ci-footer-col">
          <span class="ci-footer-heading">Product</span>
          <a href="/#ci-experience">Features</a>
          <a href="/#ci-how">How it works</a>
          <a href="/placement-test">Placement test</a>
          <a href="/community?tab=roadmaps">Roadmaps</a>
          <a href="/community">Community</a>
          <a href="/#ci-access">Pricing</a>
        </div>
        <div class="ci-footer-col">
          <span class="ci-footer-heading">Company</span>
          <a href="/about">About us</a>
          <a href="/contact">Contact</a>
          <a href="/faq">Help & FAQ</a>
          <a href="/changelog">Changelog</a>
        </div>
        <div class="ci-footer-col">
          <span class="ci-footer-heading">Legal & Trust</span>
          <a href="/privacy">Privacy policy</a>
          <a href="/terms">Terms of service</a>
          <a href="/cookies">Cookie policy</a>
          <a href="/security">Security disclosure</a>
        </div>
      </div>
    </div>
    <div class="ci-container ci-footer-base">
      <div class="ci-footer-base-left">
        <span class="ci-footer-copy">© ${new Date().getFullYear()} Outline. From play to progress.</span>
        <span class="ci-footer-yt-note">Videos play in YouTube's own player. Creators keep their views.</span>
      </div>
      <div class="ci-footer-base-links">
        <a href="/privacy#cookies">Cookies</a>
        <span class="ci-dot-sep">·</span>
        <a href="/privacy#security">Security</a>
        <span class="ci-dot-sep">·</span>
        <a href="#ci-top">Back to top ↑</a>
      </div>
    </div>
  </footer>`;
}

function shell(path, session, main) {
  return `<div class="ci mx" id="ci-top">${topNav(path, session)}${main}${bottom(session)}</div>`;
}

const pageIntro = (n, heading, desc, extra = '') => `<div class="mx-container mx-page-intro"><span class="mx-page-index">${n}</span><div><h1>${heading}</h1><p>${desc}</p>${extra}</div></div>`;
const primary = (text, href) => `<a class="mx-primary" href="${href}">${text}${ico('arrow', 18)}</a>`;
const link = (text, href) => `<a class="mx-inline-link" href="${href}">${text}${ico('arrow', 17)}</a>`;

export { topNav, bottom, shell, ico, logo, navigation };

function lessonArt() {
  return `<div class="mx-lesson-art"><div class="mx-art-window"><div class="mx-art-top"><span class="mx-window-dots"><i></i><i></i><i></i></span><strong>My learning / JavaScript essentials</strong><span>⌕</span></div><div class="mx-art-grid"><div class="mx-art-rail"><span class="mx-rail-active">${ico('book', 16)}</span><span>${ico('note', 16)}</span><span>${ico('clock', 16)}</span></div><div class="mx-art-content"><div class="mx-art-eyebrow">YOUR COURSE</div><h3>A better way to<br><em>make it stick.</em></h3><div class="mx-art-progressline"><span>Learning progress</span><b>42%</b></div><div class="mx-art-progress"><span></span></div><div class="mx-art-row is-done"><span>01</span><b>Getting started</b><em>Completed</em></div><div class="mx-art-row is-done"><span>02</span><b>Variables & values</b><em>Completed</em></div><div class="mx-art-row is-current"><span>03</span><b>Functions & scope</b><em>Continue →</em></div><div class="mx-art-row"><span>04</span><b>Build something</b><em>Up next</em></div></div></div></div><div class="mx-art-floating"><span class="mx-art-fl-icon">${ico('note', 19)}</span><div><small>LINKED NOTE · 08:24</small><strong>Scope belongs to a function.</strong><span>One thought, exactly where you need it.</span></div>${ico('check', 17)}</div></div>`;
}

function featurePage(session) {
  return shell('/features', session, `<main id="main" class="mx-main">
<section class="mx-feature-opening">${pageIntro('01 / THE PLATFORM', 'Everything you need<br>to <em>keep learning.</em>', 'Your videos already have the information. Outline gives them a place to become lessons, practice, notes, and a plan that makes sense.', `<div class="mx-intro-actions">${primary('Start with a video', startPath(session))}${link('See the whole process', '/how-it-works')}</div>`)}<div class="mx-container mx-feature-visual">${lessonArt()}<div class="mx-feature-side"><span class="mx-side-no">THE LEARNING SPACE / 01</span><h2>Not another playlist.<br>An actual place to learn.</h2><p>One connected workspace, from the first chapter to the moment you realize you understand it.</p><a href="/how-it-works">Watch the workflow ${ico('arrow', 17)}</a></div></div></section>
<section class="mx-feature-story"><div class="mx-container mx-feature-story-head"><span class="mx-section-index">02 / WHAT MAKES IT DIFFERENT</span><h2>All the little things<br>that make learning <em>work.</em></h2></div>
<div class="mx-container mx-feature-row"><div class="mx-feature-detail"><span class="mx-counter">01 — PLAN</span><h3>Turn a long video into<br>the next small step.</h3><p>Outline creates an organized lesson sequence and a daily plan based on the time you have. Your progress stays visible, even across long playlists.</p>${link('Explore the process', '/how-it-works')}</div><div class="mx-schedule-art"><div class="mx-sched-heading"><span>YOUR WEEK, YOUR PACE</span><b>30 min / day</b></div><div class="mx-sched-week">${[['MON', 'Completed', 100], ['TUE', 'Completed', 100], ['WED', 'Keep going', 65], ['THU', 'Next lesson', 0], ['FRI', 'On your plan', 0]].map(([day, status, n]) => `<div class="mx-sched-day"><b>${day}</b><span><i style="width:${n}%"></i></span><small>${status}</small></div>`).join('')}</div><div class="mx-sched-footer">An illustration of a daily-paced study plan. <span>↗</span></div></div></div>
<div class="mx-container mx-feature-row mx-feature-row-flip"><div class="mx-feature-detail"><span class="mx-counter">02 — REMEMBER</span><h3>Notes that know<br>where they came from.</h3><p>Keep the useful explanation and its video moment together. Revisit the specific part of a lesson instead of scrubbing through an entire recording.</p>${link('How notes and quizzes work', '/how-it-works')}</div><div class="mx-note-art"><div class="mx-note-video"><span>08:24</span><div class="mx-note-code">function <i>greet</i>(name) {<br>&nbsp; return 'Hello, ' + name;<br>}</div><span class="mx-note-timeline"><i></i></span></div><div class="mx-note-sheet"><span class="mx-note-time">↗ AT 08:24 IN YOUR LESSON</span><h4>Parameters make functions reusable.</h4><p>Pass a value in. The same function can work with different names, numbers, or inputs.</p><div>Saved in your lesson notes ${ico('check', 15)}</div></div></div></div>
<div class="mx-container mx-feature-row"><div class="mx-feature-detail"><span class="mx-counter">03 — KNOW WHAT YOU KNOW</span><h3>Check your understanding,<br>not just the progress bar.</h3><p>Lesson quizzes help you practice what you just studied. An optional course placement test can help identify material you already know.</p>${link('Explore the placement test', '/placement-test')}</div><div class="mx-check-art"><span>QUICK CHECK / QUESTION 02</span><h4>Where can a function's local variable be accessed?</h4><div class="mx-answer muted">Anywhere in the program <span>A</span></div><div class="mx-answer correct">Inside its function <span>${ico('check', 17)}</span></div><div class="mx-answer muted">Only inside an HTML file <span>C</span></div><div class="mx-check-footer">✓ That's right. You're ready for what's next.</div></div></div></section>
<section class="mx-feature-join"><div class="mx-container mx-join-grid"><div><span class="mx-section-index">04 / KEEP EXPLORING</span><h2>Keep the ideas.<br><em>Share the journey.</em></h2></div><div><p>Create your own courses, discover public collections, or organize several subjects into one learning roadmap.</p><div class="mx-link-stack">${link('Explore community courses', '/community')}${link('See learning roadmaps', '/community?tab=roadmaps')}</div></div></div></section></main>`);
}

const howScenes = [
  { n: '01', label: 'Bring a video', head: 'It begins with a link.', body: 'Paste a public YouTube video or playlist. Outline uses available video information and transcripts to start building a learning path.', line: 'YOUR SOURCE', lesson: ['01 / YouTube source', '02 / Playlist & transcript', '03 / Ready for structure'] },
  { n: '02', label: 'Find the lessons', head: 'A big subject becomes smaller.', body: 'The course builder organizes the source into lessons, with an ordered plan that helps you pick up from where you left off.', line: 'YOUR CURRICULUM', lesson: ['01 / Meet the concepts', '02 / Functions & scope', '03 / Put it into practice'] },
  { n: '03', label: 'Learn & practice', head: 'Make room to understand.', body: 'Study with the video, keep timestamp-connected notes, and answer lesson quizzes to check what you remember.', line: 'YOUR STUDY SPACE', lesson: ['08:24 / Note saved', '12:06 / Quiz checkpoint', '18:40 / Lesson recap'] },
  { n: '04', label: 'Keep a rhythm', head: 'A little each day adds up.', body: 'Choose a daily study pace and follow the plan. Your course becomes a series of manageable sessions, not an endless watch-later list.', line: 'YOUR NEXT DAYS', lesson: ['Monday / Getting started ✓', 'Tuesday / Functions & scope', 'Wednesday / Your next lesson'] }
];

function howPage(session) {
  return shell('/how-it-works', session, `<main id="main"><section class="mx-how-hero">${pageIntro('02 / THE WAY IT WORKS', 'From watch later<br>to <em>learned.</em>', 'Bring something worth watching. We help turn it into something worth finishing.')}
<div class="mx-container"><div class="mx-how-stage"><div class="mx-how-steps" role="tablist" aria-label="Steps from video to course">${howScenes.map((s, i) => `<button type="button" role="tab" aria-selected="${i === 0}" class="mx-how-step${i === 0 ? ' is-active' : ''}" data-mx-how="${i}"><small>${s.n}</small><span>${s.label}</span></button>`).join('')}</div><div class="mx-how-workspace"><div class="mx-how-explain"><span id="mx-how-caption">STEP 01 / 04</span><h2 id="mx-how-title">${howScenes[0].head}</h2><p id="mx-how-body">${howScenes[0].body}</p><div class="mx-how-actions"><button type="button" data-mx-how-prev aria-label="Previous step">←</button><button type="button" data-mx-how-next>Next step ${ico('arrow', 16)}</button></div></div><div class="mx-how-visual" aria-live="polite"><div class="mx-how-mini-window"><div class="mx-how-mini-head"><span class="mx-window-dots"><i></i><i></i><i></i></span><span id="mx-how-line">${howScenes[0].line}</span><span>Outline</span></div><div class="mx-how-video"><div class="mx-how-video-play">${ico('play', 23)}</div><div><span>FROM YOUR PLAYLIST</span><b>JavaScript essentials</b><small>Video lesson · Learning example</small></div></div><div class="mx-how-lesson-list" id="mx-how-items">${howScenes[0].lesson.map((t, i) => `<div><span>0${i + 1}</span><b>${e(t)}</b>${ico('chevron', 15)}</div>`).join('')}</div><div class="mx-how-bottom"><span>THE VIDEO BECOMES A COURSE</span><span class="mx-pulse"></span></div></div><div class="mx-how-flower">✳</div></div></div></div></div></section>
<section class="mx-faq-section"><div class="mx-container mx-faq-layout"><div><span class="mx-section-index">GOOD TO KNOW</span><h2>Before you<br>get started.</h2><p>No complex setup. No need to rewatch everything from the beginning.</p></div><div class="mx-faq-stack"><details><summary>Can I use a YouTube playlist? <span>+</span></summary><p>Yes, when Outline can access the source content. Both public videos and supported playlists can be turned into courses.</p></details><details><summary>Will Outline make a study plan for me? <span>+</span></summary><p>Yes. Your course can be arranged into daily sessions with an adjustable study pace.</p></details><details><summary>Can I skip topics I already know? <span>+</span></summary><p>Outline includes an optional placement test for eligible generated courses, so you can review and choose which lessons to skip.</p></details><details><summary>What if an AI-generated note is wrong? <span>+</span></summary><p>AI-generated content can make mistakes. Use the linked original video and trusted resources to verify important information.</p></details></div></div></section></main>`);
}

const questions = [
  { q: 'Which value is available only inside the function where it is declared?', choices: ['A globally declared constant', 'A function-local variable', 'A browser cookie'], correct: 1, why: 'A locally declared variable belongs to its function scope.' },
  { q: 'What does a return statement do in a JavaScript function?', choices: ['Sends a value back to the caller', 'Runs the function forever', 'Creates a new HTML element'], correct: 0, why: 'A return statement ends that call and optionally passes a value back.' },
  { q: 'Why is breaking a long course into shorter sessions useful?', choices: ['It guarantees perfect memory', 'It makes the original video shorter', 'It makes study time easier to schedule'], correct: 2, why: 'A manageable study schedule is easier to fit into everyday life.' }
];

function assessmentPage(session) {
  return shell('/placement-test', session, `<main id="main" class="mx-assess-main"><section class="mx-assess-hero"><div class="mx-container mx-assess-intro"><span class="mx-section-index">03 / KNOW YOUR STARTING POINT</span><h1>You might know more<br>than you <em>think.</em></h1><p>Already comfortable with the basics? Outline's optional placement test helps you review what you know before committing to every lesson.</p><div class="mx-intro-actions">${primary('Build a course to take the test', startPath(session))}<a class="ci-secondary-action" href="#mx-assess-showcase">Try the sample assessment ${ico('arrow', 15)}</a></div></div></section>
<section class="mx-assess-showcase" id="mx-assess-showcase"><div class="mx-container mx-assess-cols"><div class="mx-assess-copy"><span class="mx-counter">THE EXPERIENCE / 01</span><h2>Start where<br>you are.</h2><p>Answer a short set of questions about your generated course. When the test is finished, you can review the suggested starting point and adjust the lessons in your plan.</p><div class="mx-annotation"><span>✳</span><p>This is an interactive sample, not a real placement attempt. To save results, open the placement test from one of your courses.</p></div></div><div class="mx-assess-demo" data-mx-assess><div class="mx-assess-demo-head"><span class="mx-window-dots"><i></i><i></i><i></i></span><b>PLACEMENT / INTERACTIVE EXAMPLE</b><span>03 QUESTIONS</span></div><div class="mx-assess-demo-body"><div class="mx-assess-topline"><span id="mx-test-counter">Question 01 of 03</span><span>JavaScript essentials</span></div><div class="mx-assess-progress"><i id="mx-test-progress"></i></div><h3 id="mx-test-question">${questions[0].q}</h3><div class="mx-assess-options" id="mx-test-choices">${questions[0].choices.map((c, i) => `<button type="button" data-mx-answer="${i}" aria-pressed="false"><span>${String.fromCharCode(65 + i)}</span>${c}</button>`).join('')}</div><div class="mx-test-feedback" id="mx-test-feedback" aria-live="polite"></div><div class="mx-assess-bottom"><button type="button" data-mx-skip>Skip question</button><button type="button" data-mx-check disabled>Check answer ${ico('arrow', 16)}</button></div></div></div></div></section>
<section class="mx-assess-after" id="mx-test-details"><div class="mx-container mx-after-grid"><div class="mx-after-heading"><span class="mx-section-index">AFTER THE TEST</span><h2>A learning plan<br>that starts with <em>you.</em></h2><p>Outline's actual placement flow can suggest lessons to skip. You review the result before applying the changes to your course plan.</p></div><div class="mx-after-route"><div class="mx-after-top">SAMPLE COURSE ROUTE <span>YOUR PATH</span></div><div class="mx-after-line"><span class="mx-route-step done">${ico('check', 17)}</span><div><small>LESSON 01</small><b>Introducing JavaScript</b><span>Already familiar</span></div><em>Review / skip</em></div><div class="mx-after-line"><span class="mx-route-step done">${ico('check', 17)}</span><div><small>LESSON 02</small><b>Variables and values</b><span>Already familiar</span></div><em>Review / skip</em></div><div class="mx-after-line is-next"><span class="mx-route-step">03</span><div><small>LESSON 03</small><b>Functions & scope</b><span>Your suggested next lesson</span></div><em>Start here →</em></div><div class="mx-after-line"><span class="mx-route-step">04</span><div><small>LESSON 04</small><b>Building something real</b><span>Coming up in your plan</span></div><em>Up next</em></div></div></div></section></main>`);
}

function learningPage(session) {
  return shell('/learning-paths', session, `<main id="main" class="mx-learning"><section>${pageIntro('04 / SEE THE BIGGER PICTURE', 'One course is a start.<br><em>Connect the rest.</em>', 'Learning rarely follows a straight line. Outline roadmaps help organize several courses and milestones into a path you can return to.', `<div class="mx-intro-actions">${primary('Explore public roadmaps', '/community?tab=roadmaps')}${link('Discover courses', '/community')}</div>`)}</section><section class="mx-roadmap-feature"><div class="mx-container mx-roadmap-frame"><div class="mx-map-title"><div><span>AN EXAMPLE LEARNING ROADMAP</span><h2>From curious to capable.</h2></div><span class="mx-map-total">4 stages / your own pace</span></div><div class="mx-roadmap-timeline">${[['01', 'The foundations', 'Understand the language and essential ideas.', 'Begin here'], ['02', 'The building blocks', 'Practice with small projects and focused courses.', 'Next stage'], ['03', 'Go a little deeper', 'Connect concepts and work on harder problems.', 'Keep exploring'], ['04', 'Build your own thing', 'Apply what you have learned in a real project.', 'Make it yours']].map((v, i) => `<div class="mx-map-row ${i === 0 ? 'is-first' : ''}"><div class="mx-map-node">${v[0]}</div><div><small>STAGE ${v[0]}</small><h3>${v[1]}</h3><p>${v[2]}</p></div><span>${v[3]} ${ico('arrow', 16)}</span></div>`).join('')}</div><div class="mx-map-foot">Roadmaps can group courses into multi-stage learning journeys. The example above is illustrative. ${link('Browse shared roadmaps', '/community?tab=roadmaps')}</div></div></section><section class="mx-learning-bottom"><div class="mx-container mx-learning-bottom-inner"><span class="mx-section-index">LEARN TOGETHER</span><h2>The path is yours.<br>The ideas can be shared.</h2><p>Explore learning paths other people have shared, or create one from your own courses when you sign in.</p></div></section></main>`);
}

function pricingPage(session, limits) {
  const { builds = 5, monthlyHours = 30, courseHours = 10 } = limits || {};
  return shell('/pricing', session, `<main id="main" class="mx-pricing"><section class="mx-pricing-hero">${pageIntro('05 / SIMPLE, ON PURPOSE', 'A place to learn.<br><em>No checkout required.</em>', 'Outline currently provides its learner features without a paid subscription. Usage limits help keep the course builder available to everyone.')}</section><section class="mx-pricing-body"><div class="mx-container mx-pricing-grid"><div class="mx-pricing-left"><span>THE OUTLINE PLAN</span><h2>Everything you need<br>to get going.</h2><div class="mx-price"><strong>Free</strong><span>No payment method</span></div>${primary(session ? 'Open your workspace' : 'Start learning', startPath(session))}</div><div class="mx-pricing-right"><div class="mx-pricing-row"><span>Make courses from supported YouTube links</span>${ico('check', 21)}</div><div class="mx-pricing-row"><span>Structured lessons and daily pacing</span>${ico('check', 21)}</div><div class="mx-pricing-row"><span>Notes, lesson quizzes, and placement tests</span>${ico('check', 21)}</div><div class="mx-pricing-row"><span>Personal roadmaps and progress tracking</span>${ico('check', 21)}</div><div class="mx-pricing-row"><span>Community courses and shared roadmaps</span>${ico('check', 21)}</div><div class="mx-pricing-usage"><div><small>BUILD STARTS</small><strong>${e(builds)}</strong><span>per rolling 30 days</span></div><div><small>VIDEO HOURS</small><strong>${e(monthlyHours)}h</strong><span>per rolling 30 days</span></div><div><small>SOURCE LIMIT</small><strong>${e(courseHours)}h</strong><span>per source</span></div></div><p class="mx-pricing-annotation">These figures come from this deployment's configured fair-use limits and may be changed by the operator.</p></div></div></section><section class="mx-faq-section"><div class="mx-container mx-faq-layout"><div><span class="mx-section-index">QUESTIONS ABOUT ACCESS</span><h2>Keep your questions<br>coming.</h2></div><div class="mx-faq-stack"><details><summary>Do I need a credit card? <span>+</span></summary><p>No. This deployment has no checkout or payment collection.</p></details><details><summary>What happens when I reach a usage limit? <span>+</span></summary><p>Fair-use limits protect the service's generation capacity. Existing courses remain available, subject to the operator's deployment settings.</p></details><details><summary>Are placement tests and notes included? <span>+</span></summary><p>Yes. Placement tests, course notes, quizzes, learning roadmaps, and the community catalog are part of the free learner experience.</p></details><details><summary>Does Outline host YouTube videos? <span>+</span></summary><p>Videos play through YouTube's embedded player, and remain subject to YouTube's terms and availability.</p></details></div></div></section></main>`);
}

/* ==========================================================================
   COMPANY & PRODUCT PAGES: /about, /contact, /faq, /changelog, /terms, /privacy
   ========================================================================== */

function aboutPage(session) {
  return shell('/about', session, `<main id="main" class="mx-about">
<section class="mx-about-hero">
  ${pageIntro('COMPANY / OUR MISSION', 'Good learning deserves<br>a little <em>structure.</em>', 'Outline transforms passive video watching into active, structured, and permanent comprehension. We build companion study workspaces around the world’s best open educational videos.')}
  <div class="mx-container mx-about-art">
    <div class="mx-about-big">
      <span>WATCH</span>
      <span class="mx-about-arr" aria-hidden="true">${ico('arrow', 24)}</span>
      <span>PRACTICE</span>
      <span class="mx-about-arr" aria-hidden="true">${ico('arrow', 24)}</span>
      <span>MASTER</span>
    </div>
    <div class="mx-about-art-aside">
      <span>THE CENTRAL IDEA</span>
      <p>People don’t need another endless watch-later queue. They need an achievable daily pace, instant retrieval practice, and notes that know the exact second they belong to.</p>
    </div>
  </div>
</section>

<section class="mx-about-compare-section">
  <div class="mx-container">
    <div class="mx-section-index">THE SHIFT</div>
    <div class="mx-about-compare-grid">
      <div class="mx-about-compare-col is-passive">
        <span class="mx-compare-badge">Passive Video Consumption</span>
        <h3>The endless watch-later queue</h3>
        <ul class="mx-compare-list">
          <li><strong>Disjointed tabs:</strong> Bookmarking 10-hour tutorials that gather digital dust.</li>
          <li><strong>Scrubbing fatigue:</strong> Spending 20 minutes scrubbing to find a 30-second formula.</li>
          <li><strong>The illusion of mastery:</strong> Nodding along with the creator, only to draw a blank 48 hours later.</li>
          <li><strong>No continuity:</strong> Losing your place when life interrupts your study session.</li>
        </ul>
      </div>
      <div class="mx-about-compare-col is-active">
        <span class="mx-compare-badge">Outline Active Workspace</span>
        <h3>Intelligent learning that sticks</h3>
        <ul class="mx-compare-list">
          <li><strong>Structured curriculum:</strong> Automated lesson chapters with clear completion milestones.</li>
          <li><strong>Time-linked notes:</strong> Every thought anchored to the exact video timestamp with instant replay.</li>
          <li><strong>Formative quizzes:</strong> Active recall checks that test understanding, not superficial recognition.</li>
          <li><strong>Daily micro-pacing:</strong> Multi-hour tutorials scheduled into manageable 20-minute daily steps.</li>
        </ul>
      </div>
    </div>
  </div>
</section>

<section class="mx-about-values">
  <div class="mx-container">
    <div class="mx-section-index">CORE GUIDING PRINCIPLES</div>
    <div class="mx-about-value-grid">
      <div class="mx-about-value">
        <span class="mx-about-val-num">01</span>
        <h3>Respect the creator & source material.</h3>
        <p>Outline is built to celebrate educational creators, not replace them. We do not rehost or alter video files. Playback runs via official YouTube players, ensuring creators receive their rightful views, watch time, and credit.</p>
      </div>
      <div class="mx-about-value">
        <span class="mx-about-val-num">02</span>
        <h3>Active practice over passive watch time.</h3>
        <p>Cognitive science confirms that retention requires retrieval. By pairing each lesson with diagnostic checkpoints, code notes, and self-testing, Outline turns transient viewing into lasting neural wiring.</p>
      </div>
      <div class="mx-about-value">
        <span class="mx-about-val-num">03</span>
        <h3>Micro-pacing & sustainable learning habits.</h3>
        <p>A 15-hour video course intimidates even ambitious learners. Divided into a realistic daily study target—15, 30, or 45 minutes—it becomes an achievable, rewarding 30-day streak.</p>
      </div>
    </div>
  </div>
</section>

<section class="mx-about-arch">
  <div class="mx-container mx-about-arch-inner">
    <div class="mx-about-arch-header">
      <span class="mx-section-index">ARCHITECTURE & DATA SOVEREIGNTY</span>
      <h2>Built with AI. Grounded in transparency.</h2>
      <p>Outline combines modern language models with a local-first storage philosophy.</p>
    </div>
    <div class="mx-about-tech-grid">
      <div class="mx-about-tech-card">
        <span class="mx-tech-card-icon">${ico('spark', 22)}</span>
        <h4>Hybrid Synthesis Pipeline</h4>
        <p>Transcript extraction and curriculum modeling powered by Nvidia NIM Nemotron and OpenAI models, tuned specifically for educational sequencing.</p>
      </div>
      <div class="mx-about-tech-card">
        <span class="mx-tech-card-icon">${ico('shield', 22)}</span>
        <h4>Local Data Sovereignty</h4>
        <p>Your notes, progress, and quiz history are saved directly to your instance’s local SQLite database. We do not broker or sell learner data.</p>
      </div>
      <div class="mx-about-tech-card">
        <span class="mx-tech-card-icon">${ico('link', 22)}</span>
        <h4>Universal Markdown Export</h4>
        <p>Your learning notes belong to you forever. Export your notes and curriculum summaries into clean, portable Markdown whenever you wish.</p>
      </div>
    </div>
  </div>
</section>

<section class="mx-about-team">
  <div class="mx-container mx-about-team-box">
    <div class="mx-about-team-copy">
      <span class="mx-section-index">THE MAKERS</span>
      <h2>Crafted for curious minds.</h2>
      <p>Outline was created by independent software engineers who got tired of losing track of incredible YouTube lectures and tutorials. We built the tool we needed to study better. Browse shared courses in our <a href="/community" class="mx-inline-anchor">community library</a> or see what’s new in our <a href="/changelog" class="mx-inline-anchor">product changelog</a>.</p>
    </div>
    <div class="mx-about-cta-wrap">
      <a class="mx-primary-btn" href="${startPath(session)}">
        <span>Make your first course</span>
        ${ico('arrow', 18)}
      </a>
    </div>
  </div>
</section>
</main>`);
}

function contactPage(session, config) {
  const user = session || {};
  const supportEmail = config?.supportEmail || 'support@outline.app';
  return shell('/contact', session, `<main id="main" class="mx-contact">
<section class="mx-contact-hero">
  ${pageIntro('SUPPORT & REACH OUT', 'We’re here to help<br><em>you keep learning.</em>', 'Have questions about course generation, encountered an issue with a playlist, or have feedback? Send us a message or reach out through our direct channels.')}
</section>

<section class="mx-contact-section">
  <div class="mx-container mx-contact-grid">
    <div class="mx-contact-channels">
      <div class="mx-contact-card">
        <span class="mx-contact-card-icon">${ico('mail', 22)}</span>
        <h3>Direct Support</h3>
        <p>For help with course generation, account questions, or platform inquiries.</p>
        <a class="mx-contact-link" href="mailto:${e(supportEmail)}">${e(supportEmail)} <span>${ico('arrow', 14)}</span></a>
        <small class="mx-contact-card-note">Typical response within 24–48 hours</small>
      </div>

      <div class="mx-contact-card">
        <span class="mx-contact-card-icon">${ico('code', 22)}</span>
        <h3>Open Source & Bugs</h3>
        <p>Found a bug or want to propose a technical improvement? Open an issue on our tracker.</p>
        <a class="mx-contact-link" href="https://github.com" target="_blank" rel="noopener">GitHub Discussions <span>${ico('arrow', 14)}</span></a>
        <small class="mx-contact-card-note">Public bug reports and community RFCs</small>
      </div>

      <div class="mx-contact-card">
        <span class="mx-contact-card-icon">${ico('spark', 22)}</span>
        <h3>Creator Collaborations</h3>
        <p>Are you a YouTube educator interested in custom course roadmaps or verified playlists?</p>
        <a class="mx-contact-link" href="mailto:partners@outline.app">partners@outline.app <span>${ico('arrow', 14)}</span></a>
        <small class="mx-contact-card-note">Channel and educational partnerships</small>
      </div>

      <div class="mx-contact-faq-callout">
        <span>${ico('help', 20)}</span>
        <div>
          <strong>Looking for fast answers?</strong>
          <p>Check our frequently asked questions about daily pacing, quizzes, quotas, and YouTube video limits.</p>
          <a href="/faq">Visit the Help & FAQ guide →</a>
        </div>
      </div>
    </div>

    <div class="mx-contact-form-wrap">
      <div class="mx-contact-form-card">
        <div class="mx-contact-form-header">
          <span class="mx-section-index">SEND A MESSAGE</span>
          <h2>Direct Dispatch</h2>
          <p>Fill out the form below. Messages are logged directly to our support desk.</p>
        </div>

        <form id="contact-form" class="mx-contact-form" novalidate>
          <div class="mx-form-group">
            <label for="contact-name">Your Name</label>
            <input type="text" id="contact-name" name="name" required placeholder="Alex Rivera" value="${e(user.displayName || '')}">
          </div>

          <div class="mx-form-group">
            <label for="contact-email">Email Address</label>
            <input type="email" id="contact-email" name="email" required placeholder="alex@example.com" value="${e(user.email || '')}">
          </div>

          <div class="mx-form-group">
            <label for="contact-category">Subject Category</label>
            <select id="contact-category" name="category" required>
              <option value="general">General Question</option>
              <option value="bug">Bug Report / Build Failure</option>
              <option value="creator">Creator & Content Feedback</option>
              <option value="feedback">Feature Request & Suggestions</option>
            </select>
          </div>

          <div class="mx-form-group">
            <label for="contact-message">Message</label>
            <textarea id="contact-message" name="message" rows="5" required minlength="10" placeholder="Please describe what you need assistance with... (at least 10 characters)"></textarea>
          </div>

          <div id="contact-status" class="mx-form-status" role="status" aria-live="polite" hidden></div>

          <button type="submit" id="contact-submit" class="mx-primary-btn">
            <span>Send Message</span>
            ${ico('arrow', 18)}
          </button>
        </form>
      </div>
    </div>
  </div>
</section>
</main>`);
}

function faqPage(session, config) {
  const { builds = 5, monthlyHours = 30, courseHours = 10 } = config?.freeLimits || {};
  return shell('/faq', session, `<main id="main" class="mx-faq">
<section class="mx-faq-hero">
  ${pageIntro('03 / HELP & KNOWLEDGE BASE', 'Everything you need<br>to know about <em>Outline.</em>', 'Search topics below or browse questions organized by course creation, daily pacing, placement tests, limits, and privacy.')}
  <div class="mx-container mx-faq-search-bar">
    <div class="mx-faq-search-box">
      <span class="mx-faq-search-icon">${ico('search', 20)}</span>
      <input type="search" id="faq-search-input" placeholder="Search questions (e.g. 'playlist', 'limits', 'notes', 'quizzes', 'privacy')..." autocomplete="off" aria-label="Search FAQ questions">
    </div>
  </div>
</section>

<section class="mx-faq-content-section">
  <div class="mx-container">
    <div class="mx-faq-grid">
      <!-- Category 1 -->
      <div class="mx-faq-category" data-faq-cat="creation">
        <div class="mx-faq-cat-head">
          <span class="mx-section-index">CATEGORY 01</span>
          <h2>Course Creation & Source Videos</h2>
        </div>
        <div class="mx-faq-stack">
          <details class="mx-faq-item">
            <summary>How does Outline turn a YouTube video into a structured course? <span class="mx-faq-toggle">+</span></summary>
            <div class="mx-faq-answer">
              <p>Outline accesses the publicly available metadata, chapter points, and transcript text from your provided YouTube video or playlist. Our AI pipeline synthesizes this material into a logical curriculum of bite-sized lessons, complete with timestamped notes, key takeaways, and formative quiz questions.</p>
            </div>
          </details>
          <details class="mx-faq-item">
            <summary>What types of YouTube links are supported? <span class="mx-faq-toggle">+</span></summary>
            <div class="mx-faq-answer">
              <p>You can paste any standard public YouTube video URL (including <code>youtube.com/watch?v=...</code>, <code>youtu.be/...</code>) or public playlist URL (<code>youtube.com/playlist?list=...</code>). Private videos and videos requiring age-gate verification or login are not supported.</p>
            </div>
          </details>
          <details class="mx-faq-item">
            <summary>What should I do if a course build fails? <span class="mx-faq-toggle">+</span></summary>
            <div class="mx-faq-answer">
              <p>Builds can fail if the video has disabled captions/subtitles, is geo-restricted, or exceeds maximum duration limits. You can inspect the step-by-step diagnostic trace in your Studio Ledger at <a href="/inbox">/inbox</a>. If you continue experiencing issues, reach out through our <a href="/contact">Contact page</a>.</p>
            </div>
          </details>
          <details class="mx-faq-item">
            <summary>Can I customize course titles or pacing after generation? <span class="mx-faq-toggle">+</span></summary>
            <div class="mx-faq-answer">
              <p>Yes. You can edit course settings, adjust your daily study minutes, reorder lessons in custom roadmaps, and toggle course visibility between private and community at any time.</p>
            </div>
          </details>
        </div>
      </div>

      <!-- Category 2 -->
      <div class="mx-faq-category" data-faq-cat="pacing">
        <div class="mx-faq-cat-head">
          <span class="mx-section-index">CATEGORY 02</span>
          <h2>Learning Mechanics & Daily Pacing</h2>
        </div>
        <div class="mx-faq-stack">
          <details class="mx-faq-item">
            <summary>How does daily study pacing work? <span class="mx-faq-toggle">+</span></summary>
            <div class="mx-faq-answer">
              <p>When you start a course, you select a daily study pace (e.g. 15, 30, or 60 minutes). Outline calculates your projected completion date and maps each lesson into your daily calendar. If you skip a day or study extra, your schedule adjusts automatically.</p>
            </div>
          </details>
          <details class="mx-faq-item">
            <summary>How do timestamp-anchored notes work? <span class="mx-faq-toggle">+</span></summary>
            <div class="mx-faq-answer">
              <p>When you write a note during a lesson, Outline automatically tags it with the current playback timestamp. When reviewing your notes later, clicking any timestamp immediately seeks the video player to that exact explanation.</p>
            </div>
          </details>
          <details class="mx-faq-item">
            <summary>What is the consistency heatmap? <span class="mx-faq-toggle">+</span></summary>
            <div class="mx-faq-answer">
              <p>Similar to software contribution graphs, the Outline consistency heatmap records every day you complete a lesson, write a study note, or pass a quiz. It helps you maintain a tangible learning streak over months.</p>
            </div>
          </details>
        </div>
      </div>

      <!-- Category 3 -->
      <div class="mx-faq-category" data-faq-cat="assessments">
        <div class="mx-faq-cat-head">
          <span class="mx-section-index">CATEGORY 03</span>
          <h2>Placement Tests & Lesson Quizzes</h2>
        </div>
        <div class="mx-faq-stack">
          <details class="mx-faq-item">
            <summary>What is the placement test and when should I take it? <span class="mx-faq-toggle">+</span></summary>
            <div class="mx-faq-answer">
              <p>When generating a new course, Outline offers an optional diagnostic placement test covering the key concepts. If you already have background knowledge in the earlier modules, the test suggests lessons you can safely skip so you can focus on new material.</p>
            </div>
          </details>
          <details class="mx-faq-item">
            <summary>Can I retake quizzes or replay video moments? <span class="mx-faq-toggle">+</span></summary>
            <div class="mx-faq-answer">
              <p>Yes. If you answer a quiz question incorrectly, Outline provides the explanation and a “Replay video moment” button that seeks the video directly to the exact segment where that concept was taught.</p>
            </div>
          </details>
          <details class="mx-faq-item">
            <summary>Are placement test results permanent? <span class="mx-faq-toggle">+</span></summary>
            <div class="mx-faq-answer">
              <p>No. You can unskip lessons, review skipped content, or retake quizzes at any time without penalty.</p>
            </div>
          </details>
        </div>
      </div>

      <!-- Category 4 -->
      <div class="mx-faq-category" data-faq-cat="limits">
        <div class="mx-faq-cat-head">
          <span class="mx-section-index">CATEGORY 04</span>
          <h2>Limits, Quotas & Free Tier</h2>
        </div>
        <div class="mx-faq-stack">
          <details class="mx-faq-item">
            <summary>Is Outline really free to use? <span class="mx-faq-toggle">+</span></summary>
            <div class="mx-faq-answer">
              <p>Yes. Outline is an educational platform providing core features without subscription fees, credit card requirements, or paywalls.</p>
            </div>
          </details>
          <details class="mx-faq-item">
            <summary>What are the current generation limits? <span class="mx-faq-toggle">+</span></summary>
            <div class="mx-faq-answer">
              <p>To preserve server capacity for all learners, the platform enforces generous fair-use limits: up to <strong>${e(builds)} course builds</strong> and <strong>${e(monthlyHours)} total video hours</strong> per rolling 30-day window, with a maximum of <strong>${e(courseHours)} hours</strong> per individual video or playlist.</p>
            </div>
          </details>
          <details class="mx-faq-item">
            <summary>What happens when I reach my monthly limit? <span class="mx-faq-toggle">+</span></summary>
            <div class="mx-faq-answer">
              <p>You can continue learning, studying, taking notes, and completing quizzes on all existing courses without interruption. Generation of new courses resumes as your rolling 30-day window clears.</p>
            </div>
          </details>
        </div>
      </div>

      <!-- Category 5 -->
      <div class="mx-faq-category" data-faq-cat="privacy">
        <div class="mx-faq-cat-head">
          <span class="mx-section-index">CATEGORY 05</span>
          <h2>Privacy, Security & Data Sovereignty</h2>
        </div>
        <div class="mx-faq-stack">
          <details class="mx-faq-item">
            <summary>Where is my learning data stored? <span class="mx-faq-toggle">+</span></summary>
            <div class="mx-faq-answer">
              <p>All your courses, progress markers, notes, and quiz results are stored locally in your instance’s SQLite database. We do not sell your personal information or profile your activity for ad networks.</p>
            </div>
          </details>
          <details class="mx-faq-item">
            <summary>Does Outline host or store YouTube videos? <span class="mx-faq-toggle">+</span></summary>
            <div class="mx-faq-answer">
              <p>No. Videos are streamed directly through the official YouTube embedded player in compliance with YouTube’s Developer Terms. Creator views and analytics remain fully intact on YouTube.</p>
            </div>
          </details>
          <details class="mx-faq-item">
            <summary>Can I export or delete my account? <span class="mx-faq-toggle">+</span></summary>
            <div class="mx-faq-answer">
              <p>Yes. In your <a href="/settings">Settings</a>, you can download your complete notes archive or permanently delete your account and all associated database records with one click.</p>
            </div>
          </details>
        </div>
      </div>
    </div>

    <div id="faq-empty-state" class="mx-faq-empty" hidden>
      <span class="mx-empty-icon">${ico('search', 32)}</span>
      <h3>No matching questions found</h3>
      <p>Try searching with different keywords, or reach out to our team directly.</p>
      <a class="mx-inline-link" href="/contact">Contact Support ${ico('arrow', 16)}</a>
    </div>

    <div class="mx-faq-footer-callout">
      <div>
        <h3>Still have a question?</h3>
        <p>Our team is available to assist with any questions or technical support.</p>
      </div>
      <a class="mx-primary-btn" href="/contact">
        <span>Get in touch</span>
        ${ico('arrow', 16)}
      </a>
    </div>
  </div>
</section>
</main>`);
}

function changelogPage(session) {
  const releases = [
    {
      version: 'v2.4',
      badge: 'Current Release',
      date: 'November 2026',
      title: 'The Living Course & Enterprise Foundation',
      tags: ['Design System', 'Living Hero', 'Contact Portal', 'Knowledge Base'],
      summary: 'Complete brand redesign with Outline Studio aesthetics, warm paper foundation, real-time transformation hero, dedicated contact desk, and searchable FAQ.',
      items: [
        'Outline Studio Design Language: Consolidated typography with Space Grotesk headings, DM Sans body, warm paper backgrounds (#FAF8F2), and burnt orange accents (#C03900).',
        'Living Course Interactive Hero: Multi-stage real-time transformation visual demonstrating video extraction, chapter segmentation, and study workspace completion.',
        'Direct Support Portal: Built-in contact form with rate-limited submission, SQLite support ticket persistence, and validation.',
        'Knowledge Base & FAQ: Searchable accordion knowledge base covering pacing, quizzes, fair-use limits, and data privacy.',
        'GDPR & CCPA Transparency: Comprehensive privacy policy including full cookie and localStorage inventory.'
      ]
    },
    {
      version: 'v2.3',
      badge: 'Milestone',
      date: 'November 2026',
      title: 'Roadmap Architect & Consistency Heatmap',
      tags: ['Curriculum', 'Habit Tracking', 'Community'],
      summary: 'Introduced multi-stage learning roadmaps, 52-week activity heatmap, and community roadmap sharing.',
      items: [
        'Learning Roadmaps: Combine multiple courses into structured multi-stage career paths with stage progression.',
        'Study Consistency Heatmap: GitHub-style 52-week visual tracker for lessons, notes, and quiz completions with floating craft HUD.',
        'Community Sharing: Public directory for roadmaps and community-generated courses with full-text search.'
      ]
    },
    {
      version: 'v2.2',
      badge: 'Feature Update',
      date: 'November 2026',
      title: 'Custom Native Video Controller & Time-Linked Notes',
      tags: ['Video Engine', 'Study UX', 'Accessibility'],
      summary: 'Engineered an accessible custom player overlay with ambient back-glow, keyboard navigation, and instant timestamp bookmarks.',
      items: [
        'Keyboard Navigation: J/K/L seek and toggle playback, Spacebar pause, Arrow keys volume control, and Mute shortcuts.',
        'Ambient Backlight: Dynamic ambient glow matching active video scenes for reduced eye strain during late-night study sessions.',
        'Time-Linked Notes: Every study note captured in the workspace links directly to the exact video frame for instantaneous recall.'
      ]
    },
    {
      version: 'v2.1',
      badge: 'AI Update',
      date: 'November 2026',
      title: 'Diagnostic Placement Engine & Adaptive Skip',
      tags: ['AI Diagnostics', 'Personalization'],
      summary: 'Integrated pre-course diagnostic assessments that evaluate existing knowledge and recommend lessons to skip.',
      items: [
        'Curriculum Pre-Test: Generates targeted 5-question diagnostic assessments from transcript topics.',
        'Adaptive Skip Recommendations: Automatically identifies modules the learner has mastered, shortening time to completion.',
        'Course Pace Overrides: Set custom daily study paces per course independent of your global account pace.'
      ]
    },
    {
      version: 'v2.0',
      badge: 'Architecture',
      date: 'October 2026',
      title: 'Multi-Model AI Pipeline & Studio Ledger',
      tags: ['AI Engine', 'Resilience', 'Infrastructure'],
      summary: 'Rebuilt the background generation engine with asynchronous jobs, dual LLM support, and live progress streaming.',
      items: [
        'Dual LLM Backend: Seamless integration of Nvidia NIM Nemotron and OpenAI models for educational synthesis.',
        'Studio Ledger (/inbox): Asynchronous build queue with real-time SSE progress streaming and failure diagnostic traces.',
        'Robust Transcript Extraction: Automated fallback to Supadata when YouTube native transcripts are missing.'
      ]
    }
  ];

  return shell('/changelog', session, `<main id="main" class="mx-changelog">
<section class="mx-changelog-hero">
  ${pageIntro('04 / PRODUCT HISTORY', 'Every update, release,<br>and <em>refinement.</em>', 'A chronological record of new features, architectural milestones, and design improvements to Outline.')}
</section>

<section class="mx-changelog-timeline">
  <div class="mx-container">
    <div class="mx-timeline-track">
      ${releases.map((rel, index) => `
        <article class="mx-changelog-card ${index === 0 ? 'is-latest' : ''}">
          <div class="mx-changelog-aside">
            <span class="mx-changelog-ver">${rel.version}</span>
            <span class="mx-changelog-date">${rel.date}</span>
            <span class="mx-changelog-badge">${rel.badge}</span>
          </div>
          <div class="mx-changelog-body">
            <h2>${rel.title}</h2>
            <p class="mx-changelog-summary">${rel.summary}</p>
            <div class="mx-changelog-tags">
              ${rel.tags.map(t => `<span class="mx-tag">${e(t)}</span>`).join('')}
            </div>
            <ul class="mx-changelog-list">
              ${rel.items.map(item => `<li>${e(item)}</li>`).join('')}
            </ul>
          </div>
        </article>
      `).join('')}
    </div>
  </div>
</section>
</main>`);
}

function termsPage(session, config) {
  return shell('/terms', session, `<main id="main" class="mx-legal-rich">
<section class="mx-legal-hero">
  ${pageIntro('05 / TERMS OF SERVICE', 'Terms of Service', 'Effective Date: November 22, 2026 · Version 2.4 · Outline Independent Learning Platform')}
  <div class="mx-container mx-legal-nav-wrap">
    <nav class="mx-legal-subnav" aria-label="Terms of service sections">
      <a href="#acceptance">1. Acceptance</a>
      <a href="#service">2. Educational Service</a>
      <a href="#youtube-api">3. YouTube API & Video</a>
      <a href="#ai-disclaimer">4. AI Disclaimers</a>
      <a href="#acceptable-use">5. Acceptable Use</a>
      <a href="#accounts">6. Accounts</a>
      <a href="#intellectual-property">7. Intellectual Property</a>
      <a href="#liability">8. Liability</a>
      <a href="#general">9. Governing Law</a>
    </nav>
  </div>
</section>

<section class="mx-legal-body-section">
  <div class="mx-container mx-legal-layout">
    <article class="mx-legal-article">
      <section id="acceptance" class="mx-legal-block">
        <span class="mx-legal-num">SECTION 01</span>
        <h2>1. Acceptance of Terms</h2>
        <p>By accessing, browsing, or using Outline ("we," "us," "our," or the "Service"), you agree to be bound by these Terms of Service ("Terms") and our Privacy Policy. If you do not agree with any portion of these Terms, you must not use or access Outline.</p>
      </section>

      <section id="service" class="mx-legal-block">
        <span class="mx-legal-num">SECTION 02</span>
        <h2>2. Educational Service & Workspace Scope</h2>
        <p>Outline is an independent companion platform designed to transform publicly accessible educational YouTube videos and playlists into structured learning courses with daily pacing, timestamp-indexed study notes, and diagnostic self-assessments.</p>
        <p>Outline is provided for personal, educational, and non-commercial learning purposes. We reserve the right to modify, adjust, or discontinue aspects of the service or generation capabilities at our discretion to maintain system stability and fair resource access.</p>
      </section>

      <section id="youtube-api" class="mx-legal-block">
        <span class="mx-legal-num">SECTION 03</span>
        <h2>3. YouTube API Services & Third-Party Content</h2>
        <p>Outline utilizes YouTube API Services to access public video metadata and embed video playback. By using Outline, you also agree to be bound by the <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener">YouTube Terms of Service</a> and acknowledge the <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Google Privacy Policy</a>.</p>
        <div class="mx-legal-callout">
          <strong>Notice Regarding Video Ownership & Playback:</strong>
          <p>Outline does NOT host, download, duplicate, re-encode, or rehost YouTube video stream files. All video playback occurs strictly through official YouTube IFrame embedded players. Video creator view metrics, YouTube advertising, and channel ownership remain wholly intact and governed by YouTube’s platform policies.</p>
        </div>
      </section>

      <section id="ai-disclaimer" class="mx-legal-block">
        <span class="mx-legal-num">SECTION 04</span>
        <h2>4. AI Synthesis & Educational Accuracy Disclaimers</h2>
        <p>Course summaries, lesson outlines, formative quiz questions, and study explanations are generated using artificial intelligence (including Nvidia NIM Nemotron and OpenAI models) analyzing video transcripts.</p>
        <p>While we tune our models for instructional accuracy, AI-generated content may occasionally contain factual errors, misinterpret spoken phrases, or omit nuance. Outline study aids are assistive tools and should not be treated as authoritative medical, legal, financial, or certified engineering guidance. Learners should verify important information against the original video and trusted reference materials.</p>
      </section>

      <section id="acceptable-use" class="mx-legal-block">
        <span class="mx-legal-num">SECTION 05</span>
        <h2>5. Acceptable Use Policy</h2>
        <p>You agree to use Outline only for lawful purposes. You specifically agree not to:</p>
        <ul>
          <li>Circumvent, disable, or tamper with fair-use build limits, rate limits, or access controls.</li>
          <li>Use automated scripts, bots, scrapers, or crawlers to extract courses, user notes, or platform assets without authorization.</li>
          <li>Submit YouTube URLs containing unlawful, defamatory, hateful, abusive, or sexually explicit content.</li>
          <li>Attempt to reverse engineer, decompile, or compromise the integrity of our backend services or connected SQLite databases.</li>
          <li>Use the platform in any manner that infringes upon copyright, trademark, or intellectual property rights.</li>
        </ul>
      </section>

      <section id="accounts" class="mx-legal-block">
        <span class="mx-legal-num">SECTION 06</span>
        <h2>6. Learner Accounts & Session Security</h2>
        <p>You may use Outline by authenticating via supported third-party identity providers (Google, GitHub, X). You are responsible for maintaining the confidentiality of your session tokens and login credentials. You agree to notify us immediately of any unauthorized access to your account.</p>
      </section>

      <section id="intellectual-property" class="mx-legal-block">
        <span class="mx-legal-num">SECTION 07</span>
        <h2>7. Intellectual Property & Learner Notes</h2>
        <p><strong>Your Notes & Roadmaps:</strong> You retain complete ownership of all notes, summaries, and learning roadmaps that you author within Outline. You grant Outline only the limited license necessary to store, render, and display your notes back to you (or publicly if you explicitly toggle community sharing).</p>
        <p><strong>Platform IP:</strong> The Outline design system, interface layouts, interactive animations, logos, and underlying code are the intellectual property of Outline and are protected by applicable copyright and trademark laws.</p>
      </section>

      <section id="liability" class="mx-legal-block">
        <span class="mx-legal-num">SECTION 08</span>
        <h2>8. Limitation of Liability & Warranty Disclaimer</h2>
        <p>Outline is provided on an "AS IS" and "AS AVAILABLE" basis without warranties of any kind, whether express or implied. We do not warrant that the service will be uninterrupted, error-free, or permanently available.</p>
        <p>To the maximum extent permitted by applicable law, Outline and its contributors shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use of or inability to use the service.</p>
      </section>

      <section id="general" class="mx-legal-block">
        <span class="mx-legal-num">SECTION 09</span>
        <h2>9. Modifications, Termination & Governing Law</h2>
        <p>We may revise these Terms from time to time. If we make material modifications, we will update the "Effective Date" at the top of this document. Continued use of Outline following such notice constitutes your acceptance of the updated Terms.</p>
        <p>You may terminate your agreement with Outline at any time by ceasing use and deleting your account via Settings. These Terms shall be governed by and construed in accordance with applicable governing law without regard to conflict of law principles.</p>
      </section>
    </article>
  </div>
</section>
</main>`);
}

function privacyPage(session, config) {
  return shell('/privacy', session, `<main id="main" class="mx-legal-rich">
<section class="mx-legal-hero">
  ${pageIntro('06 / PRIVACY & DATA SOVEREIGNTY', 'Privacy Policy', 'Effective Date: November 22, 2026 · Version 2.4 · GDPR & CCPA Compliant')}
  <div class="mx-container mx-legal-nav-wrap">
    <nav class="mx-legal-subnav" aria-label="Privacy policy sections">
      <a href="#philosophy">1. Philosophy</a>
      <a href="#information">2. Data We Collect</a>
      <a href="#usage">3. How We Use Data</a>
      <a href="#security">4. Storage & Security</a>
      <a href="#cookies">5. Cookie Inventory</a>
      <a href="#third-parties">6. Third Parties</a>
      <a href="#rights">7. Learner Rights</a>
      <a href="#contact">8. Contact Us</a>
    </nav>
  </div>
</section>

<section class="mx-legal-body-section">
  <div class="mx-container mx-legal-layout">
    <article class="mx-legal-article">
      <section id="philosophy" class="mx-legal-block">
        <span class="mx-legal-num">SECTION 01</span>
        <h2>1. Our Privacy Philosophy</h2>
        <p>At Outline, we believe learning data is personal. You should never have your study habits, notes, or quiz attempts tracked across the web, brokered to data merchants, or analyzed for targeted advertising. We adhere to data minimization, local sovereignty, and radical transparency.</p>
      </section>

      <section id="information" class="mx-legal-block">
        <span class="mx-legal-num">SECTION 02</span>
        <h2>2. Information We Collect</h2>
        <p>We collect only the minimum information necessary to provide your learning workspace:</p>
        <ul>
          <li><strong>Authentication Information:</strong> When signing in with Google, GitHub, or X, we receive your account identifier, email address, and display name. We never receive or store your third-party account password.</li>
          <li><strong>Learning Activity & Notes:</strong> Courses you build or enroll in, completed lesson checkpoints, time-anchored notes, quiz submission scores, and study streak timestamps.</li>
          <li><strong>Technical Diagnostics:</strong> Temporary IP addresses and rate-limit counters strictly used to prevent denial-of-service attacks and enforce rolling build quotas.</li>
        </ul>
      </section>

      <section id="usage" class="mx-legal-block">
        <span class="mx-legal-num">SECTION 03</span>
        <h2>3. How We Use Your Information</h2>
        <p>We use your information exclusively to:</p>
        <ul>
          <li>Authenticate your account and maintain active workspace sessions.</li>
          <li>Calculate your daily pacing schedules, estimated completion timelines, and streak heatmaps.</li>
          <li>Store and retrieve your timestamped study notes and personal learning roadmaps.</li>
          <li>Enforce fair-use generation limits to ensure equal server access for all learners.</li>
        </ul>
      </section>

      <section id="security" class="mx-legal-block">
        <span class="mx-legal-num">SECTION 04</span>
        <h2>4. Storage, Security Architecture & Local Data Sovereignty</h2>
        <p>Outline implements strict data protection measures:</p>
        <ul>
          <li><strong>Local Database Sovereignty:</strong> Learner records, course curricula, and notes are stored within a local SQLite database instance on the application host. Records are isolated from external analytics pipelines.</li>
          <li><strong>Session Encryption:</strong> Authentication tokens are stored in secure, HTTP-only cookies and validated against cryptographically salted SHA-256 hashes.</li>
          <li><strong>Transport Security:</strong> All client-server communications are encrypted in transit using standard HTTPS / TLS protocols.</li>
        </ul>
      </section>

      <section id="cookies" class="mx-legal-block">
        <span class="mx-legal-num">SECTION 05</span>
        <h2>5. Cookie & Local Storage Inventory</h2>
        <p>Outline uses strictly necessary cookies and local storage tokens for authentication and interface preferences. We do NOT use third-party advertising cookies, Facebook pixels, or tracking beacons.</p>
        
        <div class="mx-table-wrap">
          <table class="mx-legal-table">
            <thead>
              <tr>
                <th>Identifier</th>
                <th>Storage Type</th>
                <th>Duration</th>
                <th>Purpose</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>session</code></td>
                <td>HTTP Cookie (HttpOnly, Secure)</td>
                <td>30 days</td>
                <td>Maintains authenticated user session state.</td>
              </tr>
              <tr>
                <td><code>outline-universal-pace</code></td>
                <td>localStorage</td>
                <td>Persistent</td>
                <td>Remembers your preferred daily study minutes (e.g. 30 min).</td>
              </tr>
              <tr>
                <td><code>outline-autoplay-next</code></td>
                <td>localStorage</td>
                <td>Persistent</td>
                <td>Saves toggle preference for auto-advancing to the next lesson.</td>
              </tr>
              <tr>
                <td><code>outline-local-sidebar-collapsed</code></td>
                <td>localStorage</td>
                <td>Persistent</td>
                <td>Remembers collapsed or expanded workspace drawer state.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section id="third-parties" class="mx-legal-block">
        <span class="mx-legal-num">SECTION 06</span>
        <h2>6. Third-Party Integrations & Sub-processors</h2>
        <p>To deliver specific features, Outline interacts with trusted external services:</p>
        <ul>
          <li><strong>YouTube IFrame Player:</strong> Provides embedded video playback under YouTube’s terms and Google’s privacy policy.</li>
          <li><strong>OAuth Providers (Google, GitHub, X):</strong> Facilitate secure sign-in without storing passwords.</li>
          <li><strong>AI Inference APIs (Nvidia NIM, OpenAI):</strong> Used strictly for curriculum generation and quiz synthesis from public video transcripts. Your personal notes and identities are not sent to model trainers.</li>
          <li><strong>Email Dispatch (Resend):</strong> If configured by the operator, used solely to deliver support ticket notifications.</li>
        </ul>
      </section>

      <section id="rights" class="mx-legal-block">
        <span class="mx-legal-num">SECTION 07</span>
        <h2>7. Your Learner Rights (GDPR & CCPA)</h2>
        <p>Regardless of your geographic location, Outline respects your full rights over your data:</p>
        <ul>
          <li><strong>Right of Access & Portability:</strong> You can export all your course notes in clean, open Markdown format at any time.</li>
          <li><strong>Right of Rectification:</strong> You can edit your notes, change your profile name, and update course details.</li>
          <li><strong>Right of Erasure ("Right to be Forgotten"):</strong> You can permanently delete your account and all associated records directly in <a href="/settings">Settings</a>. Deletion cascades immediately across all SQLite tables.</li>
        </ul>
      </section>

      <section id="contact" class="mx-legal-block">
        <span class="mx-legal-num">SECTION 08</span>
        <h2>8. Contact Our Data Protection Team</h2>
        <p>If you have any questions about this Privacy Policy, your rights, or our security architecture, please reach out to us:</p>
        <p><strong>Email:</strong> <a href="mailto:privacy@outline.app">privacy@outline.app</a> or via our <a href="/contact">Contact Page</a>.</p>
      </section>
    </article>
  </div>
</section>
</main>`);
}

const videoCover = (course) => {
  const id = String(course.videoId || '');
  const title = (course.title || 'Course').replace(/[\u{1F300}-\u{1FAFF}]/gu, '').split(/[:|–\-]/)[0].trim().slice(0, 45);
  const art = `<span class="mx-cover-art"><small>OUTLINE / COMMUNITY</small><strong>${e(title)}</strong><b aria-hidden="true">✳</b></span>`;
  return art + (/^[\w-]{11}$/.test(id) ? `<img loading="lazy" src="https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg" alt="">` : '');
};

function courseTile(course, i) {
  const title = course.title || 'Untitled course', slug = course.slug || '', author = course.creator || course.creatorName || 'Video creator';
  return `<article class="mx-course-tile ${i === 0 ? 'mx-course-lead' : ''}" data-community-card data-search-text="${e([title, author, 'course', course.sourceKind || ''].join(' ').toLowerCase())}"><a href="/courses/${encodeURIComponent(slug)}" class="mx-course-image"><span class="mx-course-image-inner">${videoCover(course)}</span><span class="mx-course-image-icon">${ico('arrow', 20)}</span></a><div class="mx-course-meta"><span>${e(course.lessonCount ? course.lessonCount + ' lessons' : 'YouTube course')}</span><span>${e(course.duration || 'Learn at your pace')}</span></div><a class="mx-course-title" href="/courses/${encodeURIComponent(slug)}">${e(title)}</a><p>From ${e(author)}</p><a class="mx-course-open" href="/courses/${encodeURIComponent(slug)}">Preview the course ${ico('arrow', 16)}</a></article>`;
}

function roadmapTile(roadmap, i) {
  const name = roadmap.name || 'Learning roadmap', rid = roadmap.id || '', stages = roadmap.stages || [], count = Number(roadmap.courseCount ?? roadmap.courses?.length ?? 0);
  return `<article class="mx-roadmap-tile" data-community-card data-search-text="${e([name, roadmap.ownerName, ...(roadmap.courses || []).map(c => c.title || '')].join(' ').toLowerCase())}"><div class="mx-roadmap-tile-head"><span>PATH ${String(i + 1).padStart(2, '0')}</span><span>${ico('branch', 23)}</span></div><h3>${e(name)}</h3><p>${e(roadmap.description || 'A shared sequence of courses to learn at your own pace.')}</p><div class="mx-roadmap-tile-track"><i></i><i></i><i></i><i></i></div><div class="mx-roadmap-tile-foot"><span>${stages.length ? stages.length + ' stages · ' : ''}${count} courses</span><a href="/roadmaps/${encodeURIComponent(rid)}">View path ${ico('arrow', 15)}</a></div></article>`;
}

function communityPage(session, courses, roadmaps, tab) {
  const onRoadmaps = tab === 'roadmaps';
  const list = onRoadmaps ? (roadmaps || []).map(roadmapTile) : (courses || []).map(courseTile);
  const canShare = session ? '/new' : '/login?callbackUrl=%2Fnew';
  return shell('/community', session, `<main id="main" class="mx-community"><section class="mx-community-head"><div class="mx-container mx-community-title-grid"><div><span class="mx-section-index">07 / THE COMMUNITY</span><h1>Curiosity is<br><em>contagious.</em></h1></div><div><p>Good learning finds a way to travel. Discover courses and roadmaps other people have chosen to share, then make the journey your own.</p></div></div><div class="mx-container mx-community-rule"><span>THE LIBRARY IS OPEN</span><span>MADE BY LEARNERS, FOR LEARNERS ↗</span></div></section><section class="mx-library-section"><div class="mx-container"><div class="mx-library-head"><div><h2>Explore the library.</h2><p>Real courses and learning paths from the Outline community.</p></div><div class="mx-community-count">${onRoadmaps ? (roadmaps || []).length : (courses || []).length}<span>SHARED ${onRoadmaps ? 'ROADMAPS' : 'COURSES'}</span></div></div><div class="mx-library-tools"><div class="mx-library-tabs"><a href="/community" ${!onRoadmaps ? 'aria-current="page"' : ''}>Courses <span>${(courses || []).length}</span></a><a href="/community?tab=roadmaps" ${onRoadmaps ? 'aria-current="page"' : ''}>Roadmaps <span>${(roadmaps || []).length}</span></a></div><label class="mx-library-search">${ico('search', 18)}<span class="mx-sr">Search community ${onRoadmaps ? 'roadmaps' : 'courses'}</span><input type="search" data-community-search placeholder="Search ${onRoadmaps ? 'roadmaps' : 'courses'} or creators…" autocomplete="off"></label></div><div class="mx-community-grid ${onRoadmaps ? 'mx-community-roadmaps' : ''}" data-community-grid>${list.length ? list.join('') : `<div class="mx-empty" data-empty-default><span>✳</span><h3>Nothing shared here yet.</h3><p>${onRoadmaps ? 'The first public roadmap hasn’t been shared yet.' : 'No public generated courses have been shared yet.'}</p><a href="${canShare}">Be the first to share ${ico('arrow', 16)}</a></div>`}</div><div class="mx-library-footnote">Only content shared publicly by its owner appears here. Videos remain hosted by their original creators.</div></div></section></main>`);
}

export function renderStudioPage(path, { session = null, config = null, courses = [], roadmaps = [], tab = 'courses', limits = null } = {}) {
  const mergedLimits = limits || config?.freeLimits || null;
  switch (path) {
    case '/features':
      return featurePage(session);
    case '/how-it-works':
      return howPage(session);
    case '/placement-test':
      return assessmentPage(session);
    case '/learning-paths':
      return learningPage(session);
    case '/community':
      return communityPage(session, courses, roadmaps, tab);
    case '/pricing':
      return pricingPage(session, mergedLimits);
    case '/about':
      return aboutPage(session);
    case '/contact':
      return contactPage(session, config);
    case '/faq':
      return faqPage(session, config);
    case '/changelog':
      return changelogPage(session);
    case '/terms':
      return termsPage(session, config);
    case '/privacy':
      return privacyPage(session, config);
    default:
      return '';
  }
}

export function mountStudioPages() {
  const root = document.querySelector('.ci.mx');
  if (!root) return;

  root.querySelectorAll('.mx-course-image img').forEach(img => {
    const hide = () => { img.hidden = true; };
    img.addEventListener('error', hide);
    if (img.complete && !img.naturalWidth) hide();
  });

  const menu = root.querySelector('#ci-menu') || root.querySelector('[data-mx-menu]'),
    nav = root.querySelector('#ci-nav') || root.querySelector('#mx-nav');
  menu?.addEventListener('click', () => {
    const opened = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(opened));
    menu.setAttribute('aria-label', opened ? 'Close navigation' : 'Open navigation');
    nav?.classList.toggle('is-open', opened);
    menu.innerHTML = ico(opened ? 'close' : 'menu', 24);
  });
  nav?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('is-open');
    menu?.setAttribute('aria-expanded', 'false');
    if (menu) menu.innerHTML = ico('menu', 24);
  }));

  // How-it-works interactive steps
  let step = 0;
  const how = root.querySelector('.mx-how-stage');
  function updateHow(index) {
    step = (index + howScenes.length) % howScenes.length;
    const s = howScenes[step];
    const cap = root.querySelector('#mx-how-caption');
    const tit = root.querySelector('#mx-how-title');
    const bod = root.querySelector('#mx-how-body');
    const lin = root.querySelector('#mx-how-line');
    const itm = root.querySelector('#mx-how-items');
    if (cap) cap.textContent = `STEP ${s.n} / 04`;
    if (tit) tit.textContent = s.head;
    if (bod) bod.textContent = s.body;
    if (lin) lin.textContent = s.line;
    if (itm) itm.innerHTML = s.lesson.map((t, i) => `<div><span>0${i + 1}</span><b>${e(t)}</b>${ico('chevron', 15)}</div>`).join('');
    how?.querySelectorAll('[data-mx-how]').forEach((b, i) => {
      b.classList.toggle('is-active', i === step);
      b.setAttribute('aria-selected', String(i === step));
    });
    if (how) how.dataset.current = step;
  }
  how?.querySelectorAll('[data-mx-how]').forEach(b => b.addEventListener('click', () => updateHow(Number(b.dataset.mxHow))));
  how?.querySelector('[data-mx-how-next]')?.addEventListener('click', () => updateHow(step + 1));
  how?.querySelector('[data-mx-how-prev]')?.addEventListener('click', () => updateHow(step - 1));

  // Community search
  const search = root.querySelector('[data-community-search]'), grid = root.querySelector('[data-community-grid]');
  if (search && grid) {
    search.addEventListener('input', () => {
      const tokens = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      let shown = 0;
      grid.querySelectorAll('[data-community-card]').forEach(card => {
        const body = card.dataset.searchText || '';
        const matches = tokens.every(token => body.includes(token));
        card.hidden = !matches;
        if (matches) shown++;
      });
      let noResults = grid.querySelector('.mx-search-empty');
      if (tokens.length && shown === 0) {
        if (!noResults) {
          noResults = document.createElement('div');
          noResults.className = 'mx-search-empty';
          noResults.innerHTML = '<h3>No matches yet.</h3><p>Try another course, topic, or creator.</p>';
          grid.appendChild(noResults);
        }
      } else noResults?.remove();
    });
  }

  // Interactive sample placement test
  const test = root.querySelector('[data-mx-assess]');
  if (test) {
    let ix = 0, answer = null, checked = false, correct = 0;
    const q = root.querySelector('#mx-test-question'), opts = root.querySelector('#mx-test-choices'), counter = root.querySelector('#mx-test-counter'), bar = root.querySelector('#mx-test-progress'), feedback = root.querySelector('#mx-test-feedback'), next = root.querySelector('[data-mx-check]'), skip = root.querySelector('[data-mx-skip]');
    function draw() {
      if (ix >= questions.length) {
        if (q) q.textContent = 'You’ve finished the example.';
        if (counter) counter.textContent = 'EXAMPLE COMPLETE';
        if (bar) bar.style.width = '100%';
        if (opts) opts.innerHTML = `<div class="mx-test-result"><strong>${correct} / ${questions.length}</strong><p>This short demo shows how questions can help you think about what you know. Your actual Outline test is generated from a course and results are reviewed there.</p></div>`;
        if (feedback) feedback.textContent = '';
        if (next) { next.innerHTML = `Try again ${ico('arrow', 16)}`; next.disabled = false; }
        if (skip) skip.hidden = true;
        return;
      }
      const item = questions[ix];
      if (q) q.textContent = item.q;
      if (counter) counter.textContent = `Question ${String(ix + 1).padStart(2, '0')} of 03`;
      if (bar) bar.style.width = `${ix / questions.length * 100}%`;
      if (opts) opts.innerHTML = item.choices.map((c, i) => `<button type="button" data-mx-answer="${i}" aria-pressed="false"><span>${String.fromCharCode(65 + i)}</span>${e(c)}</button>`).join('');
      if (feedback) feedback.textContent = '';
      if (next) { next.disabled = true; next.innerHTML = `Check answer ${ico('arrow', 16)}`; }
      answer = null;
      checked = false;
    }
    opts?.addEventListener('click', ev => {
      const b = ev.target.closest('[data-mx-answer]');
      if (!b || checked) return;
      answer = Number(b.dataset.mxAnswer);
      opts.querySelectorAll('[data-mx-answer]').forEach(x => {
        x.classList.toggle('is-selected', x === b);
        x.setAttribute('aria-pressed', String(x === b));
      });
      if (next) next.disabled = false;
    });
    next?.addEventListener('click', () => {
      if (ix >= questions.length) {
        ix = 0; correct = 0; if (skip) skip.hidden = false; draw(); return;
      }
      if (!checked) {
        if (answer === null) return;
        checked = true;
        const good = answer === questions[ix].correct;
        correct += Number(good);
        opts?.querySelectorAll('[data-mx-answer]').forEach(b => {
          const val = Number(b.dataset.mxAnswer);
          b.classList.toggle('is-correct', val === questions[ix].correct);
          b.classList.toggle('is-wrong', val === answer && !good);
        });
        if (feedback) {
          feedback.textContent = (good ? 'Correct. ' : 'Not quite. ') + questions[ix].why;
          feedback.classList.toggle('is-good', good);
        }
        if (next) next.innerHTML = `${ix === questions.length - 1 ? 'See the result' : 'Next question'} ${ico('arrow', 16)}`;
      } else {
        ix++;
        draw();
      }
    });
    skip?.addEventListener('click', () => { ix++; draw(); });
    draw();
  }

  // Contact Form Submission Interactivity
  const contactForm = root.querySelector('#contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', async event => {
      event.preventDefault();
      const statusEl = root.querySelector('#contact-status');
      const submitBtn = root.querySelector('#contact-submit');
      const nameInput = root.querySelector('#contact-name');
      const emailInput = root.querySelector('#contact-email');
      const categorySelect = root.querySelector('#contact-category');
      const messageInput = root.querySelector('#contact-message');

      const name = (nameInput?.value || '').trim();
      const email = (emailInput?.value || '').trim();
      const category = (categorySelect?.value || 'general').trim();
      const message = (messageInput?.value || '').trim();

      if (!name) {
        showStatus('Please enter your name.', 'error');
        nameInput?.focus();
        return;
      }
      if (!email || !email.includes('@')) {
        showStatus('Please enter a valid email address.', 'error');
        emailInput?.focus();
        return;
      }
      if (!message || message.length < 10) {
        showStatus('Please provide a message of at least 10 characters.', 'error');
        messageInput?.focus();
        return;
      }

      function showStatus(text, type = 'info') {
        if (!statusEl) return;
        statusEl.hidden = false;
        statusEl.className = `mx-form-status is-${type}`;
        statusEl.textContent = text;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<span>Sending...</span> ${ico('refresh', 16)}`;
      }

      try {
        const response = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, category, message })
        });
        const result = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(result.error || 'Failed to submit contact message. Please try again.');
        }

        showStatus(result.message || 'Thank you for reaching out! We’ve received your message and will respond within 24–48 hours.', 'success');
        if (messageInput) messageInput.value = '';
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = `<span>Sent Successfully</span> ${ico('check', 16)}`;
          setTimeout(() => {
            if (submitBtn) submitBtn.innerHTML = `<span>Send Message</span> ${ico('arrow', 18)}`;
          }, 4000);
        }
      } catch (err) {
        showStatus(err.message || 'An error occurred while dispatching your message.', 'error');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = `<span>Try Again</span> ${ico('arrow', 18)}`;
        }
      }
    });
  }

  // FAQ Search Filter Interactivity
  const faqSearch = root.querySelector('#faq-search-input');
  if (faqSearch) {
    faqSearch.addEventListener('input', () => {
      const q = faqSearch.value.trim().toLowerCase();
      const items = root.querySelectorAll('.mx-faq-item');
      const cats = root.querySelectorAll('.mx-faq-category');
      const emptyState = root.querySelector('#faq-empty-state');
      let visibleCount = 0;

      items.forEach(item => {
        const summary = item.querySelector('summary')?.textContent.toLowerCase() || '';
        const answer = item.querySelector('.mx-faq-answer')?.textContent.toLowerCase() || '';
        const match = !q || summary.includes(q) || answer.includes(q);
        item.hidden = !match;
        if (match) {
          visibleCount++;
          if (q.length > 2) item.open = true;
        } else {
          item.open = false;
        }
      });

      cats.forEach(cat => {
        const catItems = cat.querySelectorAll('.mx-faq-item:not([hidden])');
        cat.hidden = catItems.length === 0;
      });

      if (emptyState) emptyState.hidden = visibleCount > 0;
    });
  }
}

export function renderStudioAuth({ providerHtml = '', demoEnabled = false, error = '', returnTo = '/dashboard', terms = '/terms', privacy = '/privacy' } = {}) {
  return `<div class="ci mx mx-auth" id="ci-top"><main id="main" class="mx-auth-main"><div class="mx-container mx-auth-layout"><section class="mx-auth-art"><a class="ci-logo mx-auth-brand" href="/" aria-label="Outline homepage"><img src="/assets/outline-logo.png" alt="Outline" class="ci-logo-img ci-logo-light" width="136" height="39" /><img src="/assets/outline-logo-dark.png" alt="Outline" class="ci-logo-img ci-logo-dark" width="136" height="39" /></a><span class="mx-section-index">FROM PLAY TO PROGRESS</span><h1>Good to have<br>you <em>back.</em></h1><p>One place for the lessons you've started, the notes you've kept, and whatever you want to learn next.</p><div class="mx-auth-paper"><div class="mx-auth-paper-head"><span>YOUR WEEK IN LEARNING</span><span>${ico('spark', 17)}</span></div><div class="mx-auth-paper-title">Small steps. Real progress.</div><div class="mx-auth-paper-bar"><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div><div class="mx-auth-paper-days"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div><div class="mx-auth-paper-bottom"><span>YOUR PLAN, AT YOUR PACE</span><span>↗</span></div></div><span class="mx-auth-art-foot">FROM PLAY TO PROGRESS</span></section><section class="mx-auth-form"><span class="mx-section-index">SIGN IN / OUTLINE</span><h2>Pick up where<br>you left off.</h2><p>Sign in to open your courses and save your learning progress.</p>${error ? `<div class="mx-auth-error" role="alert">${e(error)}</div>` : ''}<div class="mx-auth-providers">${providerHtml}</div>${demoEnabled ? `<div class="mx-auth-divider"><span>FOR LOCAL DEVELOPMENT ONLY</span></div><button type="button" class="mx-auth-demo auth-demo">Continue with demo learner ${ico('arrow', 17)}</button><p class="mx-auth-demo-note">Demo sign-in is disabled in production.</p>` : ''}<div class="mx-auth-legal">By continuing, you agree to the <a href="${e(terms)}">Terms</a> and <a href="${e(privacy)}">Privacy policy</a>.</div><div class="mx-auth-back"><a class="ci-auth-back-link" href="/">← Back to Outline</a></div><div class="mx-auth-notice" id="auth-notice" role="status" hidden></div></section></div></main></div>`;
}
