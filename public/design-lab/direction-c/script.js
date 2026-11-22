/* Direction C · Contemporary Design Studio Interactions */

document.addEventListener('DOMContentLoaded', () => {

  const sampleData = {
    dsa: {
      duration: "26h 40m",
      chapters: "70 Lessons",
      quizzes: "142 Questions",
      inputVal: "https://www.youtube.com/playlist?list=PLu0W_9lII9agwh1XjRt242xIpHhPT2llg",
      noteTitle: "Monotonic Search Space Reduction",
      noteCode: `int low = 0, high = n - 1;
while (low <= high) {
    int mid = low + (high - low) / 2; // Invariant: prevents overflow
    if (nums[mid] >= target) high = mid - 1;
    else low = mid + 1;
}
return low; // Lowest index satisfying predicate`
    },
    distributed: {
      duration: "18h 15m",
      chapters: "32 Lessons",
      quizzes: "84 Questions",
      inputVal: "https://www.youtube.com/watch?v=S0E1Ix67qbc",
      noteTitle: "Raft Quorum Heartbeats & AppendEntries",
      noteCode: `type AppendEntriesArgs struct {
    Term         int
    LeaderId     int
    PrevLogIndex int
    PrevLogTerm  int
    Entries      []LogEntry
    LeaderCommit int
}`
    },
    cs50: {
      duration: "24h 00m",
      chapters: "48 Lessons",
      quizzes: "120 Questions",
      inputVal: "https://www.youtube.com/watch?v=LBqE4YOvhyc",
      noteTitle: "Memory Allocation & Heap Pointer Arithmetic",
      noteCode: `node *n = malloc(sizeof(node));
if (n == NULL) return 1;
n->number = 1;
n->next = NULL;
list = n;`
    }
  };

  // Sample Switcher
  const sampleBtns = document.querySelectorAll('.sample-btn');
  sampleBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      sampleBtns.forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      const data = sampleData[btn.dataset.course];
      if (data) {
        document.getElementById('tm-duration').textContent = data.duration;
        document.getElementById('tm-chapters').textContent = data.chapters;
        document.getElementById('tm-quizzes').textContent = data.quizzes;
        document.getElementById('swiss-url-input').value = data.inputVal;
        document.querySelector('.tablet-heading').textContent = data.noteTitle;
        document.querySelector('.code-slate pre code').textContent = data.noteCode;
      }
    });
  });

  // Curriculum Row Click Updates Tablet
  const rows = document.querySelectorAll('.c-row');
  rows.forEach(row => {
    row.addEventListener('click', () => {
      rows.forEach(r => r.classList.remove('is-active'));
      row.classList.add('is-active');
      const title = row.querySelector('.c-lesson-title').textContent;
      document.querySelector('.tablet-heading').textContent = title;
      const idx = row.querySelector('.c-col-index').textContent;
      document.querySelector('.th-topic').textContent = `LESSON ${idx} // CONCEPT NOTE`;
    });
  });

  // Quiz Choice Handlers
  const quizChoices = document.querySelectorAll('.qb-choice-btn');
  quizChoices.forEach(btn => {
    btn.addEventListener('click', () => {
      quizChoices.forEach(b => b.classList.remove('is-correct', 'is-wrong'));
      if (btn.dataset.choice === 'correct') {
        btn.classList.add('is-correct');
      } else {
        btn.classList.add('is-wrong');
      }
    });
  });

  // Form Submission
  const launcher = document.getElementById('swiss-launcher');
  if (launcher) {
    launcher.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('swiss-url-input');
      if (input && input.value) {
        window.location.href = `/login?callbackUrl=${encodeURIComponent('/new?url=' + input.value.trim())}`;
      }
    });
  }

});
