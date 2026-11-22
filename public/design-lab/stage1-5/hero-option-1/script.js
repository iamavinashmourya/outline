/* Hero Option 1 · Dynamic Transformation Studio Script */

document.addEventListener('DOMContentLoaded', () => {

  const stage = document.getElementById('theatre-stage');
  const statusText = document.getElementById('stage-status-text');
  const stepBtns = document.querySelectorAll('.step-btn');
  let autoTimer = null;

  const stepMeta = {
    1: "STAGE 1: THE RAW YOUTUBE VIDEO (UNSTRUCTURED)",
    2: "STAGE 2: SEMANTIC CONCEPT CHAPTERS EXTRACTED",
    3: "STAGE 3: TIMESTAMPTED STUDY NOTES & ACTIVE RECALL CHECKPOINTS",
    4: "STAGE 4: COMPLETED COURSE WORKSPACE & DAILY PACING SCHEDULE"
  };

  function setStep(stepNum) {
    if (!stage) return;
    stage.setAttribute('data-current-step', stepNum);
    stepBtns.forEach(btn => {
      btn.classList.toggle('is-active', btn.getAttribute('data-step') === String(stepNum));
    });
    if (statusText) {
      statusText.innerHTML = `<span class="pill-dot"></span><span class="pill-label">${stepMeta[stepNum]}</span>`;
    }
  }

  // Stepper clicks
  stepBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      if (autoTimer) clearInterval(autoTimer);
      const step = parseInt(btn.getAttribute('data-step'), 10);
      setStep(step);
    });
  });

  // Play full transformation animation
  const playBtn = document.getElementById('btn-auto-play');
  const resetBtn = document.getElementById('btn-reset');

  if (playBtn) {
    playBtn.addEventListener('click', () => {
      if (autoTimer) clearInterval(autoTimer);
      let current = 1;
      setStep(1);
      autoTimer = setInterval(() => {
        current++;
        if (current > 4) {
          clearInterval(autoTimer);
          autoTimer = null;
        } else {
          setStep(current);
        }
      }, 1600);
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (autoTimer) clearInterval(autoTimer);
      setStep(1);
    });
  }

  // Preset Course Switcher
  const courseData = {
    dsa: {
      title: "Strivers A2Z-DSA Course | Complete Placement Prep",
      duration: "26 Hours · 50 Videos",
      poster: "https://i.ytimg.com/vi/0bHoB32fuj0/maxresdefault.jpg",
      chapter: "Chapter 02: Binary Search Boundaries",
      time: "04:12"
    },
    distributed: {
      title: "MIT 6.824: Distributed Systems · Raft Consensus",
      duration: "18 Hours · 24 Lectures",
      poster: "https://i.ytimg.com/vi/S0E1Ix67qbc/maxresdefault.jpg",
      chapter: "Chapter 03: Leader Heartbeats & State Machine",
      time: "08:45"
    },
    react: {
      title: "React 19 Deep Dive · Concurrent Rendering & Server Actions",
      duration: "14 Hours · 32 Lessons",
      poster: "https://i.ytimg.com/vi/ERCMXc8x7mc/maxresdefault.jpg",
      chapter: "Chapter 04: Fiber Reconciliation & Work-in-Progress",
      time: "12:30"
    }
  };

  const chips = document.querySelectorAll('.chip-btn');
  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      chips.forEach(c => c.classList.remove('is-active'));
      chip.classList.add('is-active');
      const data = courseData[chip.dataset.course];
      if (data) {
        document.getElementById('card-video-title').textContent = data.title;
        document.getElementById('card-video-duration').textContent = data.duration;
        document.getElementById('stage-poster-img').src = data.poster;
        document.getElementById('video-chapter-label').textContent = data.chapter;
        document.getElementById('video-current-time').textContent = data.time;
      }
    });
  });

  // Interactive Quiz Choices
  const choiceBtns = document.querySelectorAll('.choice-row-btn');
  choiceBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      choiceBtns.forEach(b => b.classList.remove('is-correct', 'is-wrong'));
      if (btn.dataset.choice === 'correct') {
        btn.classList.add('is-correct');
        const fb = document.getElementById('quiz-feedback');
        if (fb) fb.style.display = 'flex';
      } else {
        btn.classList.add('is-wrong');
      }
    });
  });

  // Journey Section Tab Switcher
  const journeyData = {
    1: {
      tag: "STEP 1 OF 4",
      title: "Parse Captions & Speech Structure",
      desc: "Paste any YouTube video or multi-hour playlist. CourseIt retrieves high-fidelity transcripts, identifies natural concept boundaries, and separates long lectures into logical, focused modules.",
      takeaways: [
        "✓ Identifies topic shifts and formula demonstrations",
        "✓ Preserves original YouTube video playback & timestamps",
        "✓ Works with single lectures or 100+ video playlists"
      ],
      mockupHtml: `
        <div class="mini-video-player">
          <img src="https://i.ytimg.com/vi/0bHoB32fuj0/maxresdefault.jpg" alt="Video preview" class="mini-poster">
          <div class="mini-play-icon">▶</div>
          <div class="mini-caption-bubble">"Let's look at binary search boundary conditions..."</div>
        </div>
        <div class="mini-stats-grid">
          <div class="stat-card"><strong>26h 40m</strong><span>Duration</span></div>
          <div class="stat-card"><strong>50 Videos</strong><span>Source Content</span></div>
          <div class="stat-card"><strong>100% Free</strong><span>Open Access</span></div>
        </div>`
    },
    2: {
      tag: "STEP 2 OF 4",
      title: "Divide Into Bite-Sized Lessons",
      desc: "Instead of facing an intimidating 3-hour video, CourseIt segments the footage into concise 15–25 minute lessons. Each lesson represents a single coherent topic with measurable progress.",
      takeaways: [
        "✓ Clean lesson syllabus with exact durations",
        "✓ Clear prerequisites so you know what to study first",
        "✓ Track completion percentage as you finish each topic"
      ],
      mockupHtml: `
        <div style="display:flex; flex-direction:column; gap:0.5rem;">
          <div style="background:#201E1B; padding:0.75rem; border-radius:6px; display:flex; justify-content:space-between; align-items:center;">
            <div><strong>1. Asymptotic Analysis</strong><div style="font-size:0.75rem; color:#8C867A;">14 mins · 3 quiz questions</div></div>
            <span style="color:#48BB78; font-weight:700; font-size:0.75rem;">100%</span>
          </div>
          <div style="background:#25221E; border:1px solid #C03900; padding:0.75rem; border-radius:6px; display:flex; justify-content:space-between; align-items:center;">
            <div><strong>2. Binary Search Space</strong><div style="font-size:0.75rem; color:#8C867A;">18 mins · Active lesson</div></div>
            <span style="color:#C03900; font-weight:800; font-size:0.75rem;">UP NEXT</span>
          </div>
          <div style="background:#201E1B; padding:0.75rem; border-radius:6px; display:flex; justify-content:space-between; align-items:center;">
            <div><strong>3. Two-Pointer Invariants</strong><div style="font-size:0.75rem; color:#8C867A;">22 mins · Scheduled tomorrow</div></div>
            <span style="color:#8C867A; font-size:0.75rem;">DAY 2</span>
          </div>
        </div>`
    },
    3: {
      tag: "STEP 3 OF 4",
      title: "Timestamp-Connected Study Notes",
      desc: "Never scrub backwards trying to locate when the professor explained a theorem. CourseIt creates structured notes anchored to the exact video second. Click any formula or note to jump the video directly.",
      takeaways: [
        "✓ Key formulas and code blocks extracted automatically",
        "✓ Millisecond-accurate video anchor links",
        "✓ Add your personal insights alongside AI study notes"
      ],
      mockupHtml: `
        <div style="background:#1F1D1A; border:1px solid #332F2A; border-radius:8px; padding:1rem;">
          <div style="display:flex; justify-content:space-between; font-size:0.75rem; margin-bottom:0.5rem;">
            <span style="color:#FFF; font-weight:700;">Monotonic Predicate Rule</span>
            <span style="color:#FF8552; font-family:var(--font-code);">[04:12]</span>
          </div>
          <p style="font-size:0.82rem; color:#C2BCB0; line-height:1.4; margin-bottom:0.75rem;">
            If P(x) is true for x >= target and false for x < target, binary search converges in O(log N).
          </p>
          <div style="background:#141312; padding:0.5rem 0.75rem; border-radius:4px; font-family:var(--font-code); font-size:0.72rem; color:#FF8552;">
            low + (high - low) / 2; // Prevents overflow
          </div>
        </div>`
    },
    4: {
      tag: "STEP 4 OF 4",
      title: "Active Recall Quizzes & Daily Pacing",
      desc: "Reading notes creates an illusion of competence. CourseIt generates active recall quizzes after each lesson to verify real understanding, and schedules lessons across your chosen daily study pace.",
      takeaways: [
        "✓ Self-testing questions synthesized from video concepts",
        "✓ Instant feedback with video replay for missed questions",
        "✓ Choose 30, 45, or 60 min/day — calendar recalibrates"
      ],
      mockupHtml: `
        <div style="display:flex; flex-direction:column; gap:0.75rem;">
          <div style="background:#201E1B; padding:0.85rem; border-radius:8px; border:1px solid #36322C;">
            <div style="font-size:0.75rem; color:#FF8552; font-weight:700; margin-bottom:0.35rem;">ACTIVE RECALL CHECKPOINT</div>
            <div style="font-size:0.82rem; color:#FFF; font-weight:600; margin-bottom:0.5rem;">Why is low + (high - low) / 2 safer?</div>
            <div style="background:rgba(46,125,50,0.2); border:1px solid #2E7D32; color:#81C784; padding:0.35rem 0.65rem; border-radius:4px; font-size:0.75rem;">
              ✓ Prevents 32-bit signed integer overflow.
            </div>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; background:#1C1A18; padding:0.5rem 0.85rem; border-radius:6px; font-size:0.78rem;">
            <span>Daily Budget: <strong>45 mins</strong></span>
            <span style="color:#FF8552; font-weight:700;">14-Day Streak</span>
          </div>
        </div>`
    }
  };

  const journeyTabs = document.querySelectorAll('.journey-tab');
  const jTag = document.getElementById('journey-tag');
  const jTitle = document.getElementById('journey-title');
  const jDesc = document.getElementById('journey-desc');
  const jTakeaways = document.getElementById('journey-takeaways');
  const jMockup = document.getElementById('mockup-body');

  journeyTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      journeyTabs.forEach(t => t.classList.remove('is-active'));
      tab.classList.add('is-active');
      const stageId = tab.dataset.stage;
      const data = journeyData[stageId];
      if (data) {
        jTag.textContent = data.tag;
        jTitle.textContent = data.title;
        jDesc.textContent = data.desc;
        jTakeaways.innerHTML = data.takeaways.map(t => `<div class="takeaway-item">${t}</div>`).join('');
        jMockup.innerHTML = data.mockupHtml;
      }
    });
  });

  // Launcher Submission
  const form = document.getElementById('launcher-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('hero-input');
      if (input && input.value) {
        window.location.href = `/login?callbackUrl=${encodeURIComponent('/new?url=' + input.value.trim())}`;
      }
    });
  }

});
