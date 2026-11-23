/* CourseIt Studio · Public marketing experience
   Renders inside the existing CourseIt SPA. No backend / authenticated UI changes. */
const esc = (value='') => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon = (name, size=20) => {
 const paths = {
   arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
   play:'<path d="m9 6 10 6-10 6z"/>',
   check:'<path d="m5 12 4 4L19 6"/>',
   link:'<path d="M10 13a5 5 0 0 0 7.5.5l3-3A5 5 0 0 0 13.5 3.5l-2 2"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l2-2"/>',
   clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
   book:'<path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14"/>',
   note:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6m-6 4h6m-6 4h3"/>',
   spark:'<path d="m12 2 1.8 8.2L22 12l-8.2 1.8L12 22l-1.8-8.2L2 12l8.2-1.8L12 2Z"/>',
   chart:'<path d="M3 17 9 11l4 3 8-9"/><path d="M16 5h5v5"/>',
   chevron:'<path d="m9 18 6-6-6-6"/>',
   menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
   close:'<path d="M5 5 19 19M19 5 5 19"/>',
   refresh:'<path d="M3 11a9 9 0 0 1 15-6l3 3M21 3v5h-5M21 13a9 9 0 0 1-15 6l-3-3M3 21v-5h5"/>'
 };
 return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]||paths.arrow}</svg>`;
};
const youtube = (value) => {
 try {
  const u = new URL(value.trim());
  if (!['http:', 'https:'].includes(u.protocol)) return false;
  const host = u.hostname.toLowerCase();
  if (host === 'youtu.be') return /^\/[A-Za-z0-9_-]{11}$/.test(u.pathname);
  if (!['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com'].includes(host)) return false;
  return (u.pathname === '/watch' && (/^[A-Za-z0-9_-]{11}$/.test(u.searchParams.get('v')||'') || !!u.searchParams.get('list'))) ||
   (u.pathname === '/playlist' && !!u.searchParams.get('list')) || /^\/(shorts|live)\/[A-Za-z0-9_-]{11}\/?$/.test(u.pathname);
 } catch { return false; }
};
const demoCourses = [
 { title:'Python Tutorial for Beginners',creator:'CodeWithHarry',slug:'python-tutorial-for-beginners-in-hindi-complete-python-3dcv',videoId:'UrsmFxEIp5k',duration:'10h 54m',lessonCount:58 },
 { title:'Python for AI — Full Beginner Course',creator:'Dave Ebbelaar',slug:'python-for-ai-full-beginner-course-np4k',videoId:'ygXn5nV5qFc',duration:'Learn at your pace',lessonCount:0 },
 { title:'Complete Agentic AI Course',creator:'Krish Naik',slug:'complete-agentic-ai-course-in-10-hours-langchain-langgraph-vm72',videoId:'rV3HJ4LEZ7k',duration:'10 hours',lessonCount:0 },
 { title:'Learn Excel from Basic to Advanced',creator:'Satish Dhawale',slug:'learn-full-excel-course-from-basic-to-advanced-with-ai-we33',videoId:'wGBKI6B945w',duration:'15h 07m',lessonCount:79 }
];
const courseCard = (course,i) => {
 const title = String(course.title||'');
 const abbr = /excel/i.test(title) ? 'XL' : /python/i.test(title) ? 'PY' : /javascript|react|frontend/i.test(title) ? 'JS' : /agent|artificial|machine|ai/i.test(title) ? 'AI' : /data|dsa|algorithm/i.test(title) ? 'DS' : 'ED';
 const href = course.slug ? `/courses/${encodeURIComponent(course.slug)}` : '/community';
 return `<a class="ci-library-item ${i===0?'ci-library-featured':''}" href="${href}">
  <div class="ci-library-cover ci-cover-${i%4}"><div class="ci-poster-art" aria-hidden="true"><span class="ci-poster-small">OUTLINE / COMMUNITY SELECTS</span><span class="ci-poster-letter">${esc(abbr)}</span><span class="ci-poster-geometry"><i></i><i></i><i></i></span><span class="ci-poster-bottom">LEARN SOMETHING / NEW</span></div>
  <span class="ci-cover-index">0${i+1} / CURATED LEARNING</span><span class="ci-cover-play">${icon('arrow',21)}</span></div>
  <div class="ci-library-meta"><div><span class="ci-library-author">${esc(course.creator||'Community')}</span><h3>${esc(course.title)}</h3></div><span class="ci-library-arrow" aria-hidden="true">${icon('arrow',19)}</span></div>
  <p>${esc(course.duration||'Learn at your pace')}${course.lessonCount ? ` <span aria-hidden="true"> · </span> ${esc(course.lessonCount)} lessons`:''}</p>
 </a>`;
};
export function renderCourseItHome({courses=[],session=null,limits=null}={}) {
 const publicCourses = courses.filter(c => c && (c.visibility==='public'||c.inCommunity));
 const chosen = publicCourses.length ? [...publicCourses.slice(0,4),...demoCourses].slice(0,4) : demoCourses;
 const launchHref = session ? '/new' : '/login?callbackUrl=/new';
 const startHref = session ? '/dashboard' : '/login?callbackUrl=/new';
 const buildsAllowed = Number(limits?.builds);
 const accessCopy = Number.isFinite(buildsAllowed) && buildsAllowed > 0 ? `Your free access currently includes up to ${buildsAllowed.toLocaleString('en-IN')} course builds. Check your workspace for other usage limits.` : 'Explore Outline. Your available course-building limits are shown in your workspace.';
 return `<div class="ci" id="ci-top">
 <a class="ci-skip" href="#ci-main">Skip to content</a>
 <header class="ci-header"><div class="ci-container ci-header-inner">
   <a class="ci-logo" href="/" aria-label="Outline homepage"><img src="/assets/outline-logo.png" alt="Outline" class="ci-logo-img ci-logo-light" width="122" height="35" /><img src="/assets/outline-logo-dark.png" alt="Outline" class="ci-logo-img ci-logo-dark" width="122" height="35" /></a>
   <nav class="ci-nav" id="ci-nav" aria-label="Main navigation"><a href="#ci-how">How it works</a><a href="#ci-experience">Features</a><a href="#ci-access">Pricing</a></nav>
   <div class="ci-header-actions"><a class="ci-signin" href="${session?'/dashboard':'/login'}">${session?'My workspace':'Log in'}</a><a class="ci-header-cta" href="${launchHref}" aria-label="Make a course">Make a course <span>${icon('arrow',16)}</span></a></div>
   <button class="ci-menu-toggle" id="ci-menu" type="button" aria-expanded="false" aria-controls="ci-nav" aria-label="Open navigation">${icon('menu',24)}</button>
 </div></header>
 <main id="ci-main">
  <section class="ci-hero" aria-labelledby="ci-hero-title"><div class="ci-container ci-hero-grid">
   <div class="ci-hero-copy">
     <div class="ci-hero-badge">
       <img src="/assets/nvidia-logo-transparent.png" alt="NVIDIA" class="ci-hero-badge-logo" width="70" height="15" />
       <span class="ci-hero-badge-sep" aria-hidden="true"></span>
       <span class="ci-hero-badge-text">Powered by NVIDIA Nemotron</span>
     </div>
     <h1 id="ci-hero-title">Your videos.<br><span class="ci-headline-shift">Your <i>way</i> to</span><br>learn.</h1>
     <p class="ci-hero-deck">All those brilliant YouTube tutorials. Finally, a way to make them stick. Turn any video or playlist into a course with lessons, notes, quizzes, and a study plan made for you.</p>
     <form class="ci-launcher" id="ci-launcher" novalidate><label for="ci-url" class="ci-visually-hidden">YouTube video or playlist link</label><span class="ci-launch-icon">${icon('link',20)}</span><input id="ci-url" type="url" required autocomplete="url" placeholder="Paste a YouTube video or playlist link"/><button type="submit" aria-label="Build my course">Build my course ${icon('arrow',17)}</button></form>
     <p class="ci-error" id="ci-error" aria-live="polite" hidden></p>
     <div class="ci-hero-under"><span>Don't have a link handy?</span><button id="ci-try-demo" type="button">See how it works <span>${icon('arrow',15)}</span></button></div>
     <div class="ci-hero-footnote"><span class="ci-footnote-squiggle" aria-hidden="true">✳</span><span>Less scrolling through videos.<br>More actually knowing things.</span></div>
   </div>
   <div class="ci-visual-wrap"><div class="ci-visual" id="ci-visual" data-stage="2" aria-label="Interactive illustration showing a video becoming a structured course">
     <div class="ci-visual-grid" aria-hidden="true"></div><div class="ci-orbit ci-orbit-one" aria-hidden="true"></div><div class="ci-orbit ci-orbit-two" aria-hidden="true"></div>
     <div class="ci-scene-topline"><span>THE OUTLINE EFFECT</span><span class="ci-scene-count"><b id="ci-stage-number">02</b> / 03</span></div>
     <svg class="ci-connection" viewBox="0 0 700 560" fill="none" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path class="ci-connection-base" d="M119 171 C102 260 171 273 265 271 S460 305 473 381"/><path class="ci-connection-lit" d="M119 171 C102 260 171 273 265 271 S460 305 473 381"/></svg>
     <div class="ci-source-card" id="ci-source"><div class="ci-source-thumb"><span class="ci-source-play">${icon('play',18)}</span><div class="ci-source-drawing"><span>function</span><b>learn() {</b><em>&nbsp; curiosity++;</em><b>}</b></div></div><div class="ci-source-desc"><span class="ci-source-label">YOUR SOURCE</span><strong>JavaScript · Full Course</strong><span>Video / playlist</span></div></div>
     <div class="ci-source-mini-tag" aria-hidden="true">01 / THE VIDEO</div>
     <div class="ci-workspace" id="ci-workspace"><div class="ci-workspace-head"><div class="ci-workspace-brand"><img src="/assets/outline-logo-mark.png" alt="" width="16" height="18" style="vertical-align:middle;margin-right:6px;" /><b>outline</b><i>/</i><b>My learning</b></div><span class="ci-workspace-profile">AL</span></div>
       <div class="ci-workspace-body"><div class="ci-workspace-rail"><span class="is-on">${icon('book',17)}</span><span>${icon('note',17)}</span><span>${icon('chart',17)}</span></div><div class="ci-workspace-content">
         <div class="ci-workspace-eyebrow"><span class="ci-live-dot"></span> YOUR PERSONAL COURSE</div>
         <div class="ci-workspace-title">JavaScript,<br>made manageable<span>.</span></div>
         <div class="ci-workspace-progress"><span>Course progress</span><strong id="ci-progress-label">24%</strong></div><div class="ci-progress-track"><span id="ci-progress-fill"></span></div>
         <div class="ci-chapter-area" id="ci-chapter-area">
           <div class="ci-chapter is-done"><span>01</span><b>Meet JavaScript</b><em>${icon('check',14)}</em></div>
           <div class="ci-chapter is-done"><span>02</span><b>Variables &amp; data</b><em>${icon('check',14)}</em></div>
           <div class="ci-chapter is-current"><span>03</span><b>Functions &amp; scope</b><em>In progress</em></div>
           <div class="ci-chapter"><span>04</span><b>Build something real</b><em>Next up</em></div>
         </div>
       </div></div>
     </div>
     <div class="ci-note-pop"><div class="ci-note-pop-icon">${icon('note',18)}</div><div><small>NOTE SAVED</small><strong>Functions have scope.</strong><span>Linked to 08:24 in your lesson</span></div><div class="ci-note-check">${icon('check',15)}</div></div>
     <div class="ci-visual-bottom"><span><span class="ci-visual-status-dot"></span><span id="ci-stage-caption">A course, ready for you</span></span><span>MADE FROM YOUR VIDEO ↗</span></div>
   </div>
    <div class="ci-stage-nav" aria-label="Explore the Outline process"><div class="ci-stage-caption-left">SEE THE TRANSFORMATION <span aria-hidden="true">↗</span></div><div class="ci-stage-buttons" role="group" aria-label="Transformation steps"><button data-ci-stage="1" type="button" aria-pressed="false">01 <span>Video</span></button><button data-ci-stage="2" class="is-active" type="button" aria-pressed="true">02 <span>Organize</span></button><button data-ci-stage="3" type="button" aria-pressed="false">03 <span>Learn</span></button></div><button class="ci-stage-replay" id="ci-play-sequence" type="button" aria-label="Replay video to course transformation">${icon('refresh',17)}</button></div>
   </div>
  </div><div class="ci-hero-baseline" aria-hidden="true"><span>01</span><span>FROM PLAY TO PROGRESS.</span><span>SCROLL TO EXPLORE ↓</span></div></section>
  <section class="ci-manifesto" id="ci-how" aria-labelledby="ci-manifesto-title"><div class="ci-container ci-manifesto-inner"><div class="ci-manifesto-aside"><span class="ci-index">01 — THE IDEA</span><span class="ci-manifesto-flower" aria-hidden="true">✳</span></div><div class="ci-manifesto-main"><h2 id="ci-manifesto-title">YouTube has the <span>knowledge.</span><br>We bring the <span>direction.</span></h2><div class="ci-manifesto-bottom"><p>One great video can spark something big. But a hundred open tabs, a forgotten playlist, and a half-finished tutorial? That's where learning gets lost.</p><p>Outline connects the dots—so what you watch becomes what you understand, practice, and remember.</p></div></div></div></section>
  <section class="ci-experience" id="ci-experience" aria-labelledby="ci-experience-title"><div class="ci-container"><div class="ci-section-heading"><div><span class="ci-index">02 — INSIDE THE EXPERIENCE</span><h2 id="ci-experience-title">A little less watching.<br><em>A lot more learning.</em></h2></div><p>Not another tab to keep open. A place to pick up where you left off, whenever you're ready.</p></div>
   <div class="ci-demo-frame"><div class="ci-demo-head"><div class="ci-demo-windowdots"><span></span><span></span><span></span></div><div class="ci-demo-breadcrumb">My courses <span>/</span> JavaScript from scratch <span>/</span> Lesson 03</div><div class="ci-demo-pill">YOUR STUDY SPACE</div></div>
    <div class="ci-demo-content"><div class="ci-demo-video-pane"><div class="ci-demo-video"><div class="ci-demo-video-content"><span class="ci-code-visual"><span>const <b>future</b> = {</span><span>&nbsp;&nbsp;you: <em>'learning'</em>,</span><span>&nbsp;&nbsp;progress: <em>true</em></span><span>};</span></span><span class="ci-demo-video-play">${icon('play',27)}</span></div><div class="ci-video-bottom"><span>03 / 12&nbsp;&nbsp; FUNCTIONS &amp; SCOPE</span><span>08:24 / 21:40</span></div></div>
      <div class="ci-demo-lesson-list"><span class="ci-demo-list-title">IN THIS LESSON</span><button class="ci-timestamp" data-ci-time="02:16" type="button"><b>02:16</b><span>Declaring a function</span></button><button class="ci-timestamp is-current" data-ci-time="08:24" type="button"><b>08:24</b><span>Understanding scope</span></button><button class="ci-timestamp" data-ci-time="15:08" type="button"><b>15:08</b><span>Putting it together</span></button></div>
     </div><div class="ci-demo-note-pane"><div class="ci-pane-tabs" role="tablist" aria-label="Learning tools"><button type="button" role="tab" aria-selected="true" class="is-on" data-ci-pane="notes">My notes</button><button type="button" role="tab" aria-selected="false" data-ci-pane="quiz">Quick check <span>✳</span></button></div>
      <div class="ci-pane-notes" id="ci-pane-notes"><div class="ci-note-meta"><span class="ci-note-anchor">${icon('link',14)} <b id="ci-active-time">08:24</b> IN THE VIDEO</span><span class="ci-note-saved">${icon('check',13)} Saved</span></div><h3 id="ci-note-title">Scope is where a variable lives.</h3><p id="ci-note-copy">Variables declared inside a function stay inside it. Think of scope like rooms in a house—what's inside isn't automatically available everywhere.</p><div class="ci-note-rule"></div><div class="ci-note-takeaway"><span>THE THING TO REMEMBER</span><p id="ci-note-takeaway">A function creates its own local scope.</p></div><button class="ci-note-link" id="ci-note-jump" type="button">Jump to this moment ${icon('arrow',17)}</button></div>
      <div class="ci-pane-quiz" id="ci-pane-quiz" hidden><div class="ci-quiz-meta">01 / 01 <span>CHECK YOUR UNDERSTANDING</span></div><h3>Where can you use a variable declared with <code>let</code> inside a function?</h3><div class="ci-quiz-choices"><button data-ci-correct="false" type="button">Anywhere in the whole program</button><button data-ci-correct="true" type="button">Inside that function's scope</button><button data-ci-correct="false" type="button">Only in the HTML file</button></div><p class="ci-quiz-result" id="ci-quiz-result" role="status" aria-live="polite">Pick an answer to see how it works.</p></div>
     </div></div><div class="ci-demo-footer"><span><span class="ci-demo-circle"></span> One video. Everything together.</span><span>YOUR LEARNING, IN SYNC</span></div>
   </div></div></section>
  <section class="ci-test-spotlight" id="ci-test" aria-labelledby="ci-test-title">
   <div class="ci-container ci-test-grid">
    <div class="ci-test-main"><span class="ci-index">03 — FIND YOUR STARTING POINT</span><h2 id="ci-test-title">Already know some of it?<br><em>Start where it matters.</em></h2><p>Not every learner starts from zero. Outline can offer an optional placement test inside a course, helping you see which concepts deserve your time. Explore an example before making your own.</p><a class="ci-feature-link" href="/placement-test">Try the placement-test demo ${icon('arrow',20)}</a></div>
    <div class="ci-test-sample" aria-label="Example placement-test question"><div class="ci-test-sample-top"><span class="ci-test-asterisk">✳</span><span>KNOW WHAT YOU KNOW</span><span>01 / 03</span></div><div class="ci-test-sample-content"><small>AN EXAMPLE QUESTION</small><h3>Which concept lets a function keep its variables private?</h3><div class="ci-test-option"><span>A</span> Hoisting</div><div class="ci-test-option is-good"><span>B</span> Local scope <b>${icon('check',16)}</b></div><div class="ci-test-option"><span>C</span> DOM events</div></div><div class="ci-test-sample-bottom"><span>Understand what you know.</span><span>Learn what comes next →</span></div></div>
   </div>
  </section>
  <section class="ci-path" id="ci-journey" aria-labelledby="ci-path-title"><div class="ci-container ci-path-grid"><div class="ci-path-copy"><span class="ci-index">03 — A PLAN THAT FITS</span><h2 id="ci-path-title">Big things happen<br>in <span>small sessions.</span></h2><p>You don't need eight free hours. You just need a starting point. Set your daily pace and Outline turns a long playlist into days you can actually show up for.</p><div class="ci-pace-control"><div class="ci-pace-control-top"><label for="ci-pace-range">Time you have each day</label><strong><span id="ci-pace-number">30</span> min</strong></div><input id="ci-pace-range" type="range" min="15" max="90" step="15" value="30"/><div class="ci-pace-range-labels"><span>15 min</span><span>90 min</span></div></div><p class="ci-pace-hint">Try changing the pace. Your learning plan adjusts with you.</p></div>
   <div class="ci-path-art"><div class="ci-path-art-top"><span>YOUR OWN PACE</span><span class="ci-path-estimate"><b id="ci-estimate">18</b> study days</span></div><div class="ci-path-days" id="ci-path-days"></div><div class="ci-path-bottom"><div><span class="ci-sun-symbol">◒</span><p>Progress isn't a race.<br><strong>It's a rhythm.</strong></p></div><span>BASED ON A 9-HOUR PLAYLIST</span></div></div>
  </div></section>
  <section class="ci-roadmaps" id="ci-roadmaps" aria-labelledby="ci-roadmap-title"><div class="ci-container ci-roadmap-grid"><div class="ci-roadmap-copy"><span class="ci-index">05 — FOLLOW THE CONNECTIONS</span><h2 id="ci-roadmap-title">One idea leads<br>to <em>another.</em></h2><p>Some subjects take more than one course. Learning roadmaps connect the steps, giving you a clearer view of what you've learned and where to go next.</p><a class="ci-feature-link" href="/community?tab=roadmaps">Explore shared roadmaps ${icon('arrow',20)}</a></div><div class="ci-roadmap-graphic" aria-label="Illustration of a learning path connecting foundations to real projects"><div class="ci-roadmap-graphic-head"><span>YOUR LEARNING PATH</span><span>FOUNDATIONS → APPLICATION</span></div><div class="ci-roadmap-line"></div><div class="ci-roadmap-stop"><span class="ci-rm-node is-done">${icon('check',16)}</span><div><small>START HERE</small><strong>Understand the fundamentals</strong><span>Build confidence with your first lessons</span></div><b>01</b></div><div class="ci-roadmap-stop"><span class="ci-rm-node is-now">02</span><div><small>UP NEXT</small><strong>Connect the core concepts</strong><span>Practice, take notes, and keep moving</span></div><b>02</b></div><div class="ci-roadmap-stop"><span class="ci-rm-node">03</span><div><small>KEEP EXPLORING</small><strong>Make something of your own</strong><span>Turn what you learned into real progress</span></div><b>03</b></div><div class="ci-roadmap-graphic-foot">A learning journey, at your own pace <span>↗</span></div></div></div></section>
  <section class="ci-library" id="ci-library" aria-labelledby="ci-library-title"><div class="ci-container"><div class="ci-library-heading"><div><span class="ci-index">04 — MADE TO BE SHARED</span><h2 id="ci-library-title">Someone's already<br>learning something <em>good.</em></h2></div><a href="/community" class="ci-text-link">Explore the course library ${icon('arrow',19)}</a></div><div class="ci-library-grid">${chosen.map(courseCard).join('')}</div></div></section>
  <section class="ci-access" id="ci-access" aria-labelledby="ci-access-title"><div class="ci-container ci-access-grid"><div><span class="ci-index">06 — OPEN TO CURIOUS MINDS</span><h2 id="ci-access-title">A place to learn.<br><em>Free to start.</em></h2></div><div class="ci-access-details"><p>${esc(accessCopy)}</p><div class="ci-access-points"><span>${icon('check',17)} Build courses from videos</span><span>${icon('check',17)} Notes, quizzes &amp; progress</span><span>${icon('check',17)} Explore community courses</span></div><a class="ci-feature-link" href="${launchHref}">Create your first course ${icon('arrow',20)}</a></div></div></section>
  <section class="ci-answers" id="ci-questions" aria-labelledby="ci-answers-title"><div class="ci-container ci-answers-grid"><div><span class="ci-index">A FEW GOOD QUESTIONS</span><h2 id="ci-answers-title">Curious?<br>We like that.</h2><p>Here's what people usually want to know before they get started.</p></div><div class="ci-faq-items"><details><summary>What kind of YouTube videos can I use?<span>+</span></summary><p>Public YouTube videos and playlists can be used when Outline can access the content needed to create lessons. Some videos may not be supported.</p></details><details><summary>Do I have to follow a fixed schedule?<span>+</span></summary><p>No. Set a daily learning pace that works for you, and adjust it whenever your routine changes.</p></details><details><summary>Can I keep notes while watching?<span>+</span></summary><p>Yes. Notes can stay connected to their moments in the lesson, helping you revisit a concept without hunting through the video.</p></details><details><summary>Can I discover courses other people made?<span>+</span></summary><p>Explore the community course library to find structured learning journeys from videos others have shared.</p></details></div></div></section>
  <section class="ci-about" id="ci-about" aria-labelledby="ci-about-title"><div class="ci-container ci-about-grid"><span class="ci-index">ABOUT OUTLINE</span><h2 id="ci-about-title">The best learning material is already out there.<br><em>It deserves a better way to learn.</em></h2><div><p>We built Outline for anyone who's saved a great tutorial, opened too many tabs, or lost their place in a long playlist. The goal is simple: make independent learning feel more structured, more personal, and easier to keep up with.</p><a class="ci-feature-link" href="#ci-top">Start exploring ${icon('arrow',19)}</a></div></div></section>
  <section class="ci-outro" aria-labelledby="ci-outro-title"><div class="ci-container ci-outro-inner"><div class="ci-outro-art" aria-hidden="true"><span class="ci-outro-ring ring-a"></span><span class="ci-outro-ring ring-b"></span><span class="ci-outro-spark">✳</span></div><div class="ci-outro-content"><span class="ci-outro-overline">READY WHEN YOU ARE</span><h2 id="ci-outro-title">That video you've been<br>meaning to finish?</h2><p>Let's turn it into something you'll remember.</p><a href="${launchHref}" class="ci-outro-button">Make your first course <span>${icon('arrow',20)}</span></a></div><span class="ci-outro-counter">FROM PLAY TO PROGRESS ↗</span></div></section>
  </main><footer class="ci-footer">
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
          <a href="#ci-experience">Features</a>
          <a href="#ci-how">How it works</a>
          <a href="/placement-test">Placement test</a>
          <a href="/community?tab=roadmaps">Roadmaps</a>
          <a href="/community">Community</a>
          <a href="#ci-access">Pricing</a>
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
  </footer>
 </div>`;
}

const notes = {
 '02:16':{title:'Functions are reusable instructions.',copy:'A function wraps a set of steps into one named action. Define it once, then call it whenever you need that behavior.',takeaway:'A function only runs when it is called.'},
 '08:24':{title:'Scope is where a variable lives.',copy:"Variables declared inside a function stay inside it. Think of scope like rooms in a house—what's inside isn't automatically available everywhere.",takeaway:'A function creates its own local scope.'},
 '15:08':{title:'Parameters make functions flexible.',copy:'Pass values into a function instead of repeating the same logic. Return a result to use it elsewhere in your program.',takeaway:'Inputs go in as parameters; useful values come back as returns.'}
};
export function mountCourseItHome({session=null,navigate=null}={}) {
 const root = document.querySelector('.ci');if(!root || root.dataset.bound==='1')return;
 root.dataset.bound='1';
 // Async rendering means native hash scrolling can fire before these sections exist.
 if (location.pathname === '/' && location.hash.startsWith('#ci-')) {
   requestAnimationFrame(() => requestAnimationFrame(() => {
     const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
     target?.scrollIntoView({behavior:'instant',block:'start'});
   }));
 }

 root.querySelectorAll('.ci-library-cover img').forEach(img=>img.addEventListener('error',()=>{img.hidden=true;}));
 const menu = root.querySelector('#ci-menu'), nav=root.querySelector('#ci-nav');
 menu?.addEventListener('click',()=>{const on=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(on));menu.setAttribute('aria-label',on?'Close navigation':'Open navigation');nav.classList.toggle('is-open',on);menu.innerHTML=icon(on?'close':'menu',24);});
 nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('is-open');menu.setAttribute('aria-expanded','false');menu.innerHTML=icon('menu',24);}));
 const form=root.querySelector('#ci-launcher'),input=root.querySelector('#ci-url'),err=root.querySelector('#ci-error');
 form?.addEventListener('submit',ev=>{ev.preventDefault();const url=input.value.trim();if(!youtube(url)){err.textContent='Please enter a valid YouTube video or playlist link.';err.hidden=false;input.setAttribute('aria-invalid','true');input.focus();return;}
 err.hidden=true;input.removeAttribute('aria-invalid');const path='/new?url='+encodeURIComponent(url);const dest=session?path:'/login?callbackUrl='+encodeURIComponent(path);if(typeof navigate==='function')navigate(dest);else location.assign(dest);
 });
 input?.addEventListener('input',()=>{err.hidden=true;input.removeAttribute('aria-invalid')});
 const visual=root.querySelector('#ci-visual'),tabs=[...root.querySelectorAll('[data-ci-stage]')];let sequence=[];
 const setStage=n=>{visual.dataset.stage=String(n);root.querySelector('#ci-stage-number').textContent=String(n).padStart(2,'0');root.querySelector('#ci-stage-caption').textContent=({1:'It starts with a video',2:'A course, ready for you',3:'A learning journey you can finish'})[n];
 root.querySelector('#ci-progress-label').textContent=({1:'0%',2:'24%',3:'72%'})[n];root.querySelector('#ci-progress-fill').style.width=({1:'0%',2:'24%',3:'72%'})[n];tabs.forEach(t=>{const on=Number(t.dataset.ciStage)===n;t.classList.toggle('is-active',on);t.setAttribute('aria-pressed',String(on));});};
 const stop=()=>{sequence.forEach(clearTimeout);sequence=[];};
 const play=()=>{stop();setStage(1);sequence.push(setTimeout(()=>setStage(2),950),setTimeout(()=>setStage(3),2150));};
 tabs.forEach(t=>t.addEventListener('click',()=>{stop();setStage(Number(t.dataset.ciStage))}));root.querySelector('#ci-play-sequence')?.addEventListener('click',play);
 root.querySelector('#ci-try-demo')?.addEventListener('click',()=>{play();visual.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});});
 const time=root.querySelector('#ci-active-time');let activeTime='08:24';
 root.querySelectorAll('.ci-timestamp').forEach(btn=>btn.addEventListener('click',()=>{root.querySelectorAll('.ci-timestamp').forEach(b=>b.classList.remove('is-current'));btn.classList.add('is-current');activeTime=btn.dataset.ciTime;const note=notes[activeTime];time.textContent=activeTime;root.querySelector('#ci-note-title').textContent=note.title;root.querySelector('#ci-note-copy').textContent=note.copy;root.querySelector('#ci-note-takeaway').textContent=note.takeaway;root.querySelector('.ci-demo-video-play').classList.add('is-pulsed');setTimeout(()=>root.querySelector('.ci-demo-video-play')?.classList.remove('is-pulsed'),500);}));
 root.querySelector('#ci-note-jump')?.addEventListener('click',()=>{const b=root.querySelector(`.ci-timestamp[data-ci-time="${activeTime}"]`);b?.focus();b?.classList.add('is-highlight');setTimeout(()=>b?.classList.remove('is-highlight'),950)});
 const paneTabs=root.querySelectorAll('[data-ci-pane]');paneTabs.forEach(btn=>btn.addEventListener('click',()=>{const on=btn.dataset.ciPane;paneTabs.forEach(t=>{t.classList.toggle('is-on',t===btn);t.setAttribute('aria-selected',String(t===btn));});root.querySelector('#ci-pane-notes').hidden=on!=='notes';root.querySelector('#ci-pane-quiz').hidden=on!=='quiz';}));
 root.querySelectorAll('[data-ci-correct]').forEach(btn=>btn.addEventListener('click',()=>{const correct=btn.dataset.ciCorrect==='true';root.querySelectorAll('[data-ci-correct]').forEach(x=>x.classList.remove('is-correct','is-incorrect'));btn.classList.add(correct?'is-correct':'is-incorrect');root.querySelector('#ci-quiz-result').textContent=correct?'Exactly. Variables declared there belong to that function’s local scope.':'Not quite. Think about where the variable was declared, then try again.';}));
 const pace=root.querySelector('#ci-pace-range'),days=root.querySelector('#ci-path-days');
 const renderPace=()=>{let mins=Number(pace.value)||30,total=540,number=Math.ceil(total/mins);root.querySelector('#ci-pace-number').textContent=mins;root.querySelector('#ci-estimate').textContent=number;pace.style.setProperty('--ci-fill',`${(mins-15)/75*100}%`);const visible=Math.min(number,7);days.innerHTML=Array.from({length:visible},(_,i)=>{const used=Math.min(mins,total-i*mins),last=i===visible-1&&number<=7;return `<div class="ci-path-day ${i===0?'is-today':''}"><div class="ci-path-day-top"><span>DAY ${String(i+1).padStart(2,'0')}</span><span>${i===0?'TODAY':last?'FINISH':' '}</span></div><div class="ci-path-day-track"><span style="width:${Math.max(20,used/mins*100)}%"></span></div><strong>${used} min</strong><span class="ci-path-day-small">${i===0?'Let’s begin':'Keep going'}</span></div>`;}).join('')+(number>7?`<div class="ci-path-rest"><strong>+${number-7}</strong><span>more days<br>at your pace</span></div>`:'');};pace?.addEventListener('input',renderPace);renderPace();
 const observer=typeof IntersectionObserver!=='undefined' ? new IntersectionObserver((entries)=>{entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('ci-inview');observer.unobserve(e.target);}})},{threshold:.08,rootMargin:'0px 0px -30px 0px'}):null;
 root.querySelectorAll('.ci-manifesto,.ci-experience,.ci-test-spotlight,.ci-path,.ci-roadmaps,.ci-library,.ci-access,.ci-answers,.ci-about').forEach(el=>{if(observer)observer.observe(el);else el.classList.add('ci-inview');});
}
