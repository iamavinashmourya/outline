/* Hero Option 2 · Widescreen Transformation Theatre Interactive Script */

document.addEventListener('DOMContentLoaded', () => {

  const canvas = document.getElementById('theatre-canvas');
  const stepBtns = document.querySelectorAll('.track-step-btn');
  const playBtn = document.getElementById('btn-play-theatre');
  const resetBtn = document.getElementById('btn-reset-theatre');
  const sampleChips = document.querySelectorAll('.sample-chip');
  const quizBtns = document.querySelectorAll('.quiz-c-btn');
  const quizFeedback = document.getElementById('theatre-quiz-fb');
  const launcherForm = document.getElementById('wide-launcher-form');
  const urlInput = document.getElementById('wide-url-input');

  let autoTimer = null;
  let isPlaying = false;

  // Course sample datasets
  const courseDatabase = {
    dsa: {
      url: "https://www.youtube.com/watch?v=0bHoB32fuj0",
      title: "Strivers A2Z-DSA Course · Complete Placement Guide",
      duration: "26 Hours · 50 Videos",
      poster: "https://i.ytimg.com/vi/0bHoB32fuj0/maxresdefault.jpg",
      chapter: "Chapter 02: Monotonic Search Space Reduction",
      currentTime: "04:12",
      totalTime: "18:45",
      noteTitle: "Monotonic Predicate Invariant",
      noteBody: "Binary search does not strictly require a sorted array. It requires a boolean predicate P(x) that is monotonic over the search domain.",
      codeHeader: "C++20 IMPLEMENTATION",
      codeSnippet: `int mid = low + (high - low) / 2;\nif (P(nums[mid])) high = mid - 1;\nelse low = mid + 1;`,
      quizQuestion: "Why must mid be written as <code>low + (high - low) / 2</code>?",
      choices: [
        { text: "To enable branch prediction in the CPU loop.", correct: false },
        { text: "To prevent signed 32-bit integer overflow.", correct: true },
        { text: "To force compiler register allocation.", correct: false }
      ],
      feedbackText: "Verified. Prevents arithmetic overflow when array size exceeds 1B elements."
    },
    distributed: {
      url: "https://www.youtube.com/watch?v=S0E1Ix67qbc",
      title: "MIT 6.824: Distributed Systems · Raft Consensus Protocol",
      duration: "18 Hours · 24 Lectures",
      poster: "https://i.ytimg.com/vi/S0E1Ix67qbc/maxresdefault.jpg",
      chapter: "Chapter 03: Leader Election & Heartbeat Timing",
      currentTime: "08:35",
      totalTime: "24:10",
      noteTitle: "Raft Leader Election State Machine",
      noteBody: "When election timeout elapses without receiving AppendEntries heartbeat, follower increments currentTerm and transitions to Candidate state.",
      codeHeader: "GO RAFT PROTOCOL IMPLEMENTATION",
      codeSnippet: `rf.currentTerm++\nrf.votedFor = rf.me\nrf.state = Candidate\ngo rf.startElection()`,
      quizQuestion: "What guarantees split votes do not cause permanent election deadlocks?",
      choices: [
        { text: "Deterministic round-robin priority among nodes.", correct: false },
        { text: "Randomized election timeouts between 150ms-300ms.", correct: true },
        { text: "Automatic failover to centralized NTP timestamp.", correct: false }
      ],
      feedbackText: "Verified. Randomized timeout prevents synchronized split-vote cycles."
    },
    react: {
      url: "https://www.youtube.com/watch?v=ERCMXc8x7mc",
      title: "React 19 Deep Dive · Concurrent Rendering & Server Actions",
      duration: "14 Hours · 32 Lessons",
      poster: "https://i.ytimg.com/vi/ERCMXc8x7mc/maxresdefault.jpg",
      chapter: "Chapter 04: Fiber Reconciliation & Work-in-Progress",
      currentTime: "12:18",
      totalTime: "22:50",
      noteTitle: "Fiber Node Cooperative Scheduling",
      noteBody: "Fiber reconciler splits rendering work into discrete work-in-progress units yielding execution to the browser main thread via MessageChannel.",
      codeHeader: "REACT 19 RECONCILER CORE",
      codeSnippet: `const nextUnit = performUnitOfWork(wip);\nif (!nextUnit && wipRoot) commitRoot();\nrequestHostCallback(workLoop);`,
      quizQuestion: "What is the primary benefit of React Server Actions?",
      choices: [
        { text: "Compiles client components to WebAssembly automatically.", correct: false },
        { text: "Seamless server-side mutations without manual fetch boilerplate.", correct: true },
        { text: "Bypasses the virtual DOM completely for direct DOM patching.", correct: false }
      ],
      feedbackText: "Verified. Server actions execute asynchronous RPC mutations with progressive enhancement."
    }
  };

  let activeCourseKey = 'dsa';

  function setStage(stageNum) {
    if (!canvas) return;
    canvas.setAttribute('data-stage', stageNum);

    stepBtns.forEach(btn => {
      const stepVal = parseInt(btn.getAttribute('data-step'), 10);
      btn.classList.toggle('is-active', stepVal === stageNum);
    });

    const unstructuredPill = document.getElementById('stage-unstructured-pill');
    if (unstructuredPill) {
      if (stageNum === 1) {
        unstructuredPill.textContent = "Unstructured Video Stream";
        unstructuredPill.style.background = "rgba(192, 57, 0, 0.12)";
        unstructuredPill.style.color = "#C03900";
      } else {
        unstructuredPill.textContent = `Structured · Stage 0${stageNum}`;
        unstructuredPill.style.background = "rgba(22, 101, 52, 0.12)";
        unstructuredPill.style.color = "#166534";
      }
    }
  }

  // Stepper buttons
  stepBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      stopAutoPlay();
      const stepNum = parseInt(btn.getAttribute('data-step'), 10);
      setStage(stepNum);
    });
  });

  // Play / Pause Transformation sequence
  function startAutoPlay() {
    isPlaying = true;
    if (playBtn) {
      playBtn.classList.add('is-playing');
      playBtn.innerHTML = `<span class="play-ico">⏸</span><span>Playing Transformation...</span>`;
    }

    let current = parseInt(canvas.getAttribute('data-stage') || '1', 10);
    if (current >= 4) current = 0;

    autoTimer = setInterval(() => {
      current++;
      setStage(current);
      if (current >= 4) {
        stopAutoPlay();
        if (playBtn) {
          playBtn.innerHTML = `<span class="play-ico">↻</span><span>Replay Transformation</span>`;
        }
      }
    }, 1700);
  }

  function stopAutoPlay() {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
    isPlaying = false;
    if (playBtn) {
      playBtn.classList.remove('is-playing');
      playBtn.innerHTML = `<span class="play-ico">▶</span><span>Watch Transformation</span>`;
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
      setStage(1);
    });
  }

  // Course preset switching
  function loadCourse(courseKey) {
    const data = courseDatabase[courseKey];
    if (!data) return;
    activeCourseKey = courseKey;

    if (urlInput) urlInput.value = data.url;

    const titleEl = document.getElementById('stage-title');
    const durEl = document.getElementById('stage-duration');
    const posterEl = document.getElementById('theatre-poster');
    const chapEl = document.getElementById('stage-chapter');
    const curTimeEl = document.getElementById('theatre-current-time');
    const totTimeEl = document.getElementById('theatre-total-time');

    if (titleEl) titleEl.textContent = data.title;
    if (durEl) durEl.textContent = data.duration;
    if (posterEl) posterEl.src = data.poster;
    if (chapEl) chapEl.textContent = data.chapter;
    if (curTimeEl) curTimeEl.textContent = data.currentTime;
    if (totTimeEl) totTimeEl.textContent = data.totalTime;

    // Update Note pane
    const noteEl = document.querySelector('.pane-notes-content');
    if (noteEl) {
      noteEl.innerHTML = `
        <h4 class="note-head">${data.noteTitle}</h4>
        <p class="note-p">${data.noteBody}</p>
        <div class="note-code-snippet">
          <div class="code-header">${data.codeHeader}</div>
          <pre><code>${data.codeSnippet}</code></pre>
        </div>
      `;
    }

    // Update Quiz pane
    const quizContent = document.querySelector('.pane-quiz-content');
    if (quizContent) {
      quizContent.innerHTML = `
        <p class="quiz-p">${data.quizQuestion}</p>
        <div class="quiz-choices-stack">
          ${data.choices.map((c, i) => `
            <button type="button" class="quiz-c-btn ${c.correct ? 'is-correct-target' : ''}" data-choice="${c.correct ? 'correct' : 'wrong'}">
              <span class="q-k">${String.fromCharCode(65 + i)}</span>
              <span>${c.text}</span>
            </button>
          `).join('')}
        </div>
        <div class="quiz-verification-msg" id="theatre-quiz-fb" style="display: none;">
          <span class="v-ico">✓</span>
          <span>${data.feedbackText}</span>
        </div>
      `;
      setupQuizButtons();
    }
  }

  sampleChips.forEach(chip => {
    chip.addEventListener('click', () => {
      sampleChips.forEach(c => c.classList.remove('is-active'));
      chip.classList.add('is-active');
      const courseKey = chip.getAttribute('data-course');
      loadCourse(courseKey);
    });
  });

  // Setup interactive quiz choice handlers
  function setupQuizButtons() {
    const freshQuizBtns = document.querySelectorAll('.quiz-c-btn');
    const freshFb = document.getElementById('theatre-quiz-fb');
    freshQuizBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const choiceType = btn.getAttribute('data-choice');
        freshQuizBtns.forEach(b => {
          b.classList.remove('is-correct', 'is-wrong');
        });
        if (choiceType === 'correct') {
          btn.classList.add('is-correct');
          if (freshFb) {
            freshFb.style.display = 'flex';
          }
        } else {
          btn.classList.add('is-wrong');
          if (freshFb) {
            freshFb.style.display = 'none';
          }
        }
      });
    });
  }

  setupQuizButtons();

  // Launcher form submit simulation
  if (launcherForm) {
    launcherForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const submitBtn = launcherForm.querySelector('.wide-submit-btn');
      if (submitBtn) {
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = `<span>Synthesizing...</span>`;
        submitBtn.disabled = true;

        setTimeout(() => {
          submitBtn.innerHTML = originalText;
          submitBtn.disabled = false;
          setStage(1);
          startAutoPlay();
        }, 600);
      }
    });
  }

});
