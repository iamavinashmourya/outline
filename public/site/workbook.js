const paths = {
  book: '<path d="M12 6.3c-3.2-2-6.1-2.2-9-1v13.4c2.9-1.2 5.8-1 9 1 3.2-2 6.1-2.2 9-1V5.3c-2.9-1.2-5.8-1-9 1ZM12 6.3v13.4"/>',
  link: '<path d="m10 14 4-4M8 16l-1 1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0m2 8a3.5 3.5 0 0 0 5 0l4-4a3.5 3.5 0 0 0-5-5l-1 1" transform="translate(0 -1)"/>',
  leaf: '<path d="M19.5 3.5c-6-.2-13 .8-14 7.1-.6 3.3 1.2 6.8 5.2 7.1 6 .6 8.1-6.4 8.8-14.2Z"/><path d="M4 21c1.8-4.1 5.7-8.8 10.2-12.8"/>',
  note: '<path d="M4 4.5h14.3c.9 0 1.7.8 1.7 1.7v14H5.7c-.9 0-1.7-.8-1.7-1.7V4.5Z"/><path d="M8 3v4m5-4v4m-5 4h8m-8 4h5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-14 5h3"/>',
  bookmark: '<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z"/>',
  check: '<path d="m4.5 12.5 4.5 4.5L19.5 6.5"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  play: '<path d="m8 4 12 8-12 8Z"/>'
};

export function gardenIcon(name) {
  return '<svg class="garden-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths[name] + '</svg>';
}

const lessons = [
  {
    title: 'How leaves capture light', time: '0:00',
    note: 'Chlorophyll absorbs much of the red and blue light reaching a leaf. More green light is reflected, which is why many leaves look green.',
    question: 'Which pigment gives most leaves their green color?',
    options: ['Chlorophyll', 'Carotene', 'Anthocyanin'], correct: 0,
    explanation: 'Chlorophyll reflects more green light than it absorbs.'
  },
  {
    title: 'Water on the move', time: '2:15',
    note: 'A leaf’s veins carry water from the stem. Water moves to the cells that use it during photosynthesis.',
    question: 'Which part of a leaf brings water from the stem?',
    options: ['The waxy cuticle', 'The veins', 'The stomata'], correct: 1,
    explanation: 'The veins contain vessels that carry water into the leaf.'
  },
  {
    title: 'A leaf in autumn', time: '4:40',
    note: 'As chlorophyll breaks down in many deciduous leaves, yellow and orange pigments that were already present become easier to see.',
    question: 'Why do yellow pigments become easier to see in autumn?',
    options: ['Veins absorb all the light', 'The leaf grows more stomata', 'Chlorophyll breaks down'], correct: 2,
    explanation: 'As the green pigment fades, other colors become visible.'
  }
];

const tabs = [['outline', 'Lesson plan'], ['notes', 'Study notes'], ['quiz', 'Quiz']];

export function workbookPreview() {
  const controls = tabs.map(([id, label], i) => '<button type="button" role="tab" id="preview-tab-' + id + '" data-preview-tab="' + id + '" aria-controls="preview-panel-' + id + '" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '">' + label + '</button>').join('');
  const rows = lessons.map((lesson, i) => '<li><button type="button" data-preview-lesson="' + i + '"><span class="workbook-time">' + lesson.time + '</span><span>' + lesson.title + '</span>' + gardenIcon('chevron') + '</button></li>').join('');
  return '<section class="workbook" id="how-it-works" aria-label="Interactive example course" data-workbook>' +
    '<div class="workbook-bar"><div class="workbook-caption">' + gardenIcon('book') + '<span>Sample course</span></div><div class="workbook-tabs" role="tablist" aria-label="Explore the sample course">' + controls + '</div></div>' +
    '<div class="workbook-spread"><figure class="workbook-art"><img src="/site/leaf-study.webp" width="700" height="480" alt="Watercolor study of an oak sprig, an olive twig, and a fern"><figcaption>Botany field notes</figcaption></figure>' +
    '<div class="workbook-pages"><section id="preview-panel-outline" role="tabpanel" aria-labelledby="preview-tab-outline" tabindex="0"><h2>A closer look at leaves</h2><p>Choose a lesson to read its notes.</p><ol class="workbook-lessons">' + rows + '</ol></section>' +
    '<section id="preview-panel-notes" role="tabpanel" aria-labelledby="preview-tab-notes" tabindex="0" hidden></section>' +
    '<section id="preview-panel-quiz" role="tabpanel" aria-labelledby="preview-tab-quiz" tabindex="0" hidden></section></div></div></section>';
}

export function bindWorkbook(root) {
  if (!root) return;
  const buttons = [...root.querySelectorAll('[role="tab"]')];
  const panels = [...root.querySelectorAll('[role="tabpanel"]')];
  const notes = root.querySelector('#preview-panel-notes');
  const quiz = root.querySelector('#preview-panel-quiz');
  const saved = new Set();
  const answers = new Map();
  let current = 0;

  function pinLabel() {
    const pinned = saved.has(current);
    return gardenIcon(pinned ? 'check' : 'bookmark') + (pinned ? 'Note pinned at ' : 'Pin note at ') + lessons[current].time;
  }
  function renderLesson() {
    const lesson = lessons[current];
    notes.innerHTML = '<h2>' + lesson.title + '</h2><p class="workbook-study-note">' + lesson.note + '</p><button type="button" class="workbook-pin" data-preview-pin aria-pressed="' + saved.has(current) + '">' + pinLabel() + '</button>';
    quiz.innerHTML = '<h2>' + lesson.question + '</h2><div class="workbook-options" role="group" aria-label="Choose an answer">' +
      lesson.options.map((option, i) => '<button type="button" data-preview-answer="' + i + '" aria-pressed="false">' + option + '</button>').join('') +
      '</div><p class="workbook-answer" data-preview-feedback role="status"></p>';
    updateAnswer();
  }
  function updateAnswer() {
    const choice = answers.get(current);
    for (const button of quiz.querySelectorAll('[data-preview-answer]')) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.previewAnswer) === choice));
    }
    const feedback = quiz.querySelector('[data-preview-feedback]');
    if (choice === undefined) {
      feedback.textContent = '';
      return;
    }
    const correct = choice === lessons[current].correct;
    feedback.dataset.correct = String(correct);
    feedback.textContent = correct ? 'Correct. ' + lessons[current].explanation : 'Try again, or check the study notes for a hint.';
  }
  function showTab(active, moveFocus = false) {
    for (let i = 0; i < buttons.length; i++) {
      const selected = buttons[i] === active;
      buttons[i].setAttribute('aria-selected', String(selected));
      buttons[i].tabIndex = selected ? 0 : -1;
      panels[i].hidden = !selected;
    }
    if (moveFocus) active.focus({ preventScroll: true });
  }
  renderLesson();
  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-preview-tab')) showTab(button);
    if (button.hasAttribute('data-preview-lesson')) {
      current = Number(button.dataset.previewLesson);
      renderLesson();
      showTab(buttons[1], true);
    }
    if (button.hasAttribute('data-preview-pin')) {
      if (saved.has(current)) saved.delete(current);
      else saved.add(current);
      button.setAttribute('aria-pressed', String(saved.has(current)));
      button.innerHTML = pinLabel();
    }
    if (button.hasAttribute('data-preview-answer')) {
      answers.set(current, Number(button.dataset.previewAnswer));
      updateAnswer();
    }
  });
  root.querySelector('[role="tablist"]').addEventListener('keydown', event => {
    const i = buttons.indexOf(event.target);
    if (i < 0) return;
    const next = { ArrowRight: (i + 1) % buttons.length, ArrowLeft: (i + buttons.length - 1) % buttons.length, Home: 0, End: buttons.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    showTab(buttons[next], true);
  });
}
