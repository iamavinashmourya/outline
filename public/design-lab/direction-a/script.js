/* Direction A · Immersive Product Theatre Interactions */

document.addEventListener('DOMContentLoaded', () => {

  // 1. Preset Course Data
  const courseData = {
    dsa: {
      title: "Strivers A2Z-DSA Course · Complete Placement Guide",
      poster: "https://i.ytimg.com/vi/0bHoB32fuj0/maxresdefault.jpg",
      chapter: "Chapter 03: Asymptotic Analysis & Big-O Invariants",
      time: "04:12",
      duration: "18:45",
      progress: 32,
      transcript: '"When we say an algorithm is O(N), we are not describing wall-clock seconds. We are establishing an upper bound on operations as N approaches infinity..."'
    },
    distributed: {
      title: "MIT 6.824: Distributed Systems · Raft Consensus & State Replication",
      poster: "https://i.ytimg.com/vi/S0E1Ix67qbc/maxresdefault.jpg",
      chapter: "Chapter 02: Leader Election & Heartbeat Quorum",
      time: "08:30",
      duration: "45:10",
      progress: 48,
      transcript: '"In Raft, a leader remains authoritative only as long as it can send periodic AppendEntries heartbeats to a majority quorum before election timeouts expire..."'
    },
    react: {
      title: "React 19 Deep Dive · Concurrent Rendering & Server Actions",
      poster: "https://i.ytimg.com/vi/ERCMXc8x7mc/maxresdefault.jpg",
      chapter: "Chapter 04: Fiber Reconciliation & Work-in-Progress Trees",
      time: "11:15",
      duration: "32:00",
      progress: 65,
      transcript: '"The Fiber architecture decomposes monolithic tree traversal into cooperative units of work that can be paused, yielded, and aborted..."'
    }
  };

  // Preset pill switching
  const pills = document.querySelectorAll('.preset-pill');
  pills.forEach(pill => {
    pill.addEventListener('click', () => {
      pills.forEach(p => p.classList.remove('is-active'));
      pill.classList.add('is-active');
      const c = courseData[pill.dataset.course];
      if (c) {
        document.getElementById('wb-course-title').textContent = c.title;
        document.getElementById('wb-poster').src = c.poster;
        document.getElementById('wb-chapter-label').textContent = c.chapter;
        document.getElementById('wb-current-time').textContent = c.time;
        document.getElementById('wb-duration').textContent = c.duration;
        document.querySelector('.scrubber-progress').style.width = c.progress + '%';
        document.querySelector('.scrubber-handle').style.left = c.progress + '%';
        document.querySelector('.transcript-quote').textContent = c.transcript;
      }
    });
  });

  // 2. Interactive Scrubber Bar
  const scrubWrap = document.getElementById('wb-scrub-wrap');
  if (scrubWrap) {
    let isScrubbing = false;
    const updateScrub = (e) => {
      const rect = scrubWrap.getBoundingClientRect();
      const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
      const pct = (x / rect.width) * 100;
      document.querySelector('.scrubber-progress').style.width = pct + '%';
      document.querySelector('.scrubber-handle').style.left = pct + '%';

      // update seconds
      const totalSec = 18 * 60 + 45;
      const currentSec = Math.round((pct / 100) * totalSec);
      const m = Math.floor(currentSec / 60).toString().padStart(2, '0');
      const s = (currentSec % 60).toString().padStart(2, '0');
      document.getElementById('wb-current-time').textContent = `${m}:${s}`;
    };

    scrubWrap.addEventListener('mousedown', (e) => {
      isScrubbing = true;
      updateScrub(e);
    });
    window.addEventListener('mousemove', (e) => {
      if (isScrubbing) updateScrub(e);
    });
    window.addEventListener('mouseup', () => {
      isScrubbing = false;
    });
  }

  // 3. Quiz Options Click
  const quizBtns = document.querySelectorAll('.quiz-option-btn');
  quizBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      quizBtns.forEach(b => b.classList.remove('is-correct', 'is-wrong'));
      if (btn.dataset.choice === 'correct') {
        btn.classList.add('is-correct');
      } else {
        btn.classList.add('is-wrong');
      }
    });
  });

  // 4. Anchor Item Jumps
  const anchorItems = document.querySelectorAll('.anchor-item');
  anchorItems.forEach(item => {
    item.addEventListener('click', () => {
      anchorItems.forEach(a => a.classList.remove('is-active'));
      item.classList.add('is-active');
      const timeTag = item.querySelector('.anchor-time').textContent;
      document.getElementById('wb-current-time').textContent = timeTag;
      document.querySelector('.note-time-ref').textContent = `Anchored to ${timeTag}`;
      document.querySelector('.note-slate-title').textContent = item.querySelector('.anchor-name').textContent;
    });
  });

  // 5. Daily Pacing Slider
  const slider = document.getElementById('pacing-slider');
  const displayVal = document.getElementById('budget-display-val');
  if (slider && displayVal) {
    slider.addEventListener('input', () => {
      const val = slider.value;
      displayVal.textContent = `${val} Minutes / Day`;
      const daysCount = Math.ceil(420 / val);
      document.querySelector('.sh-title').textContent = `Optimized Study Route · ${daysCount} Days`;
    });
  }

  // 6. Form Submission
  const launcherForm = document.getElementById('workbench-launcher');
  if (launcherForm) {
    launcherForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('workbench-url-input');
      if (input && input.value) {
        window.location.href = `/login?callbackUrl=${encodeURIComponent('/new?url=' + input.value.trim())}`;
      }
    });
  }

});
