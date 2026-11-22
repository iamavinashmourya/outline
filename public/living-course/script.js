/* ==========================================================================
   COURSEIT — THE LIVING COURSE INTERACTION SCRIPT
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

  const stage = document.getElementById('living-stage');
  const statusText = document.getElementById('storyboard-status-text');
  const stepperTabs = document.querySelectorAll('.stepper-tab');
  const playBtn = document.getElementById('btn-play-storyboard');
  const resetBtn = document.getElementById('btn-reset-storyboard');
  const presetChips = document.querySelectorAll('.preset-chip');
  const launcherForm = document.getElementById('launcher-form');
  const launcherInput = document.getElementById('launcher-input');
  const journeyTabs = document.querySelectorAll('.journey-tab-card');
  const phaseViews = document.querySelectorAll('.phase-view');

  let autoTimer = null;
  let isPlaying = false;

  const momentDescriptions = {
    1: "Moment 1: Raw Input Ingestion & Cadence Scan",
    2: "Moment 2: Syllabus & Chapter Boundary Extraction",
    3: "Moment 3: Timestamped Notes & Active Recall Formulation",
    4: "Moment 4: Complete CourseIt Study Workspace Active"
  };

  // Set active storyboard moment (1 to 4)
  function setMoment(momentNum) {
    if (!stage) return;
    stage.setAttribute('data-moment', momentNum);

    stepperTabs.forEach(tab => {
      const tabNum = parseInt(tab.getAttribute('data-moment'), 10);
      const isActive = tabNum === momentNum;
      tab.classList.toggle('is-active', isActive);
      tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    if (statusText) {
      statusText.textContent = momentDescriptions[momentNum] || "";
    }
  }

  // Stepper tab click
  stepperTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      stopAutoPlay();
      const momentNum = parseInt(tab.getAttribute('data-moment'), 10);
      setMoment(momentNum);
    });
  });

  // Auto-play continuous transformation sequence
  function startAutoPlay() {
    isPlaying = true;
    if (playBtn) {
      playBtn.innerHTML = `<span class="play-icon">⏸</span><span class="play-label">Pause Transformation</span>`;
    }

    let current = parseInt(stage.getAttribute('data-moment') || '1', 10);
    if (current >= 4) {
      current = 0;
    }

    autoTimer = setInterval(() => {
      current++;
      setMoment(current);
      if (current >= 4) {
        stopAutoPlay();
        if (playBtn) {
          playBtn.innerHTML = `<span class="play-icon">↻</span><span class="play-label">Replay Transformation</span>`;
        }
      }
    }, 1800);
  }

  function stopAutoPlay() {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
    isPlaying = false;
    if (playBtn) {
      playBtn.innerHTML = `<span class="play-icon">▶</span><span class="play-label">Play Continuous Transformation</span>`;
    }
  }

  if (playBtn) {
    playBtn.addEventListener('click', () => {
      if (isPlaying) {
        stopAutoPlay();
      } else {
        startAutoPlay();
      }
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      stopAutoPlay();
      setMoment(1);
    });
  }

  // Preset Course Data
  const coursePresets = {
    'binary-search': {
      url: "https://www.youtube.com/watch?v=S0E1Ix67qbc",
      title: "DSA Patterns: Binary Search Space Invariants",
      duration: "18m 45s · MIT OpenCourseWare",
      image: "assets/lecture-binary-search.svg",
      noteHead: "Monotonic Predicate Invariant",
      noteText: "Binary search does not strictly require a sorted array. It requires a boolean predicate P(x) that is monotonic over the search domain.",
      codeHeader: "C++20 IMPLEMENTATION · SAFE MIDPOINT",
      codeBody: "int mid = low + (high - low) / 2;\nif (predicate(nums[mid])) high = mid - 1;\nelse low = mid + 1;",
      quizQuestion: "Why must mid be written as low + (high - low) / 2 in 32-bit systems?",
      choices: [
        { key: "A", text: "To enable CPU branch prediction optimization.", correct: false },
        { key: "B", text: "To prevent signed 32-bit integer overflow when low + high exceeds 2^31 - 1.", correct: true },
        { key: "C", text: "To force memory alignment in cache lines.", correct: false }
      ],
      feedback: "Correct. Standard (low + high) / 2 overflows when sum exceeds 2,147,483,647."
    },
    'python-architecture': {
      url: "https://www.youtube.com/watch?v=ERCMXc8x7mc",
      title: "Python Architecture: Memory Allocation & Generators",
      duration: "22m 10s · Stanford Engineering",
      image: "assets/lecture-python.svg",
      noteHead: "Memory References & Generator Invariants",
      noteText: "Lazy evaluation yields items on demand, preventing full heap pre-allocation and optimizing streaming pipelines.",
      codeHeader: "CPYTHON 3.12 GENERATOR PIPELINE",
      codeBody: "def process_stream(records):\n    for item in records:\n        if item.score >= 42:\n            yield transform(item)",
      quizQuestion: "What is the primary memory advantage of a Python generator over a list comprehension?",
      choices: [
        { key: "A", text: "Generators compile directly to LLVM machine code.", correct: false },
        { key: "B", text: "Generators yield elements lazily with O(1) memory instead of materializing the full array.", correct: true },
        { key: "C", text: "Generators disable Python garbage collection entirely.", correct: false }
      ],
      feedback: "Correct. Generators retain single-element execution state, avoiding massive RAM spikes on large datasets."
    },
    'algorithms-6006': {
      url: "https://www.youtube.com/watch?v=0bHoB32fuj0",
      title: "MIT 6.006: Asymptotic Analysis & Recurrences",
      duration: "26m 30s · MIT OpenCourseWare",
      image: "assets/lecture-binary-search.svg",
      noteHead: "Master Theorem Divide & Conquer Invariant",
      noteText: "Recurrence relations of the form T(n) = aT(n/b) + O(n^d) partition runtime into root-heavy, leaf-heavy, or balanced work.",
      codeHeader: "ALGORITHM ANALYSIS FORMULA",
      codeBody: "T(n) = 2*T(n/2) + O(n) // Balanced tree -> O(n log n)\nT(n) = 4*T(n/2) + O(n) // Leaf heavy -> O(n^2)",
      quizQuestion: "When does the Master Theorem Case 2 apply (balanced tree)?",
      choices: [
        { key: "A", text: "When log_b(a) equals d, yielding runtime Θ(n^d * log n).", correct: true },
        { key: "B", text: "When the work at the root dominates all child subproblems.", correct: false },
        { key: "C", text: "When the recursion tree depth is strictly bounded by O(1).", correct: false }
      ],
      feedback: "Correct. When work per level is invariant across depth, total complexity is depth × level work = O(n^d log n)."
    }
  };

  // Load preset course
  function loadPreset(courseKey) {
    const data = coursePresets[courseKey];
    if (!data) return;

    if (launcherInput) launcherInput.value = data.url;

    const sourceTitle = document.getElementById('source-lecture-title');
    const sourceDur = document.getElementById('source-lecture-duration');
    const stageImg = document.getElementById('stage-lecture-img');
    const wsTitle = document.getElementById('ws-title-display');
    const wsPoster = document.getElementById('ws-poster-img');

    if (sourceTitle) sourceTitle.textContent = data.title;
    if (sourceDur) sourceDur.textContent = data.duration;
    if (stageImg) stageImg.src = data.image;
    if (wsTitle) wsTitle.textContent = data.title;
    if (wsPoster) wsPoster.src = data.image;

    // Update Note Tile
    const noteHead = document.getElementById('org-note-head');
    const noteP = document.getElementById('org-note-p');
    const codeBody = document.getElementById('org-code-body');
    if (noteHead) noteHead.textContent = data.noteHead;
    if (noteP) noteP.textContent = data.noteText;
    if (codeBody) codeBody.textContent = data.codeBody;

    // Update Quiz Tile
    const quizQ = document.getElementById('org-quiz-q');
    const quizContainer = document.getElementById('quiz-options-container');
    const quizFeedback = document.getElementById('quiz-feedback-box');

    if (quizQ) quizQ.textContent = data.quizQuestion;
    if (quizFeedback) {
      quizFeedback.classList.remove('is-visible');
      const fbText = quizFeedback.querySelector('.fb-text');
      if (fbText) fbText.textContent = data.feedback;
    }

    if (quizContainer) {
      quizContainer.innerHTML = data.choices.map(c => `
        <button type="button" class="quiz-opt-btn" data-choice="${c.correct ? 'correct' : 'wrong'}">
          <span class="opt-key">${c.key}</span>
          <span>${c.text}</span>
        </button>
      `).join('');
      bindQuizEvents();
    }
  }

  presetChips.forEach(chip => {
    chip.addEventListener('click', () => {
      presetChips.forEach(c => c.classList.remove('is-active'));
      chip.classList.add('is-active');
      const courseKey = chip.getAttribute('data-course');
      loadPreset(courseKey);
    });
  });

  // Bind Quiz Options
  function bindQuizEvents() {
    const quizBtns = document.querySelectorAll('.quiz-opt-btn');
    const quizFeedback = document.getElementById('quiz-feedback-box');

    quizBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const choice = btn.getAttribute('data-choice');
        quizBtns.forEach(b => b.classList.remove('is-correct', 'is-wrong'));

        if (choice === 'correct') {
          btn.classList.add('is-correct');
          if (quizFeedback) quizFeedback.classList.add('is-visible');
        } else {
          btn.classList.add('is-wrong');
          if (quizFeedback) quizFeedback.classList.remove('is-visible');
        }
      });
    });
  }

  bindQuizEvents();

  // Jump to Note Timestamp Demonstration
  const jumpNoteBtn = document.getElementById('btn-jump-note');
  if (jumpNoteBtn) {
    jumpNoteBtn.addEventListener('click', () => {
      jumpNoteBtn.style.transform = 'scale(0.95)';
      setTimeout(() => {
        jumpNoteBtn.style.transform = 'scale(1)';
        const timeReadout = document.querySelector('.stream-state-msg');
        if (timeReadout) {
          const original = timeReadout.textContent;
          timeReadout.textContent = "⏱ Playhead jumped to 04:12 (Monotonic Predicate Invariant)";
          setTimeout(() => { timeReadout.textContent = original; }, 2500);
        }
      }, 150);
    });
  }

  // Supporting Section Journey Tabs
  journeyTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const phaseNum = tab.getAttribute('data-phase');
      journeyTabs.forEach(t => {
        const isActive = t === tab;
        t.classList.toggle('is-active', isActive);
        t.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });

      phaseViews.forEach(v => {
        v.classList.toggle('is-active', v.id === `phase-view-${phaseNum}`);
      });
    });
  });

  // Launcher Form Submission
  if (launcherForm) {
    launcherForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = launcherInput?.value?.trim();
      const submitBtn = document.getElementById('launcher-submit-btn');

      if (!val) return;

      if (submitBtn) {
        const origHtml = submitBtn.innerHTML;
        submitBtn.innerHTML = `<span>Synthesizing...</span>`;
        submitBtn.disabled = true;

        setTimeout(() => {
          submitBtn.innerHTML = origHtml;
          submitBtn.disabled = false;
          // Trigger storyboard sequence to show transformation
          setMoment(1);
          startAutoPlay();
        }, 500);
      }
    });
  }

});
