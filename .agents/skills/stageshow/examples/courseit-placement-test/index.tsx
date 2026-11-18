import { Stage, Window, Swap, type Act } from '../../kit'
import './placement.css'

interface PlacementTestState {
  questionIndex: number
  selectedOption: number | null
  isSkipped: boolean
  isNextActive: boolean
}

const initial: PlacementTestState = {
  questionIndex: 0,
  selectedOption: null,
  isSkipped: false,
  isNextActive: false,
}

const poster: PlacementTestState = {
  questionIndex: 1,
  selectedOption: 1,
  isSkipped: false,
  isNextActive: true,
}

const QUESTIONS = [
  {
    lesson: 'Lesson 255 · Understanding await inside async Functions',
    title: 'What is the first step in the project described after the async/await explanation?',
    options: [
      'Creating index.html, style.css, and script.js files',
      'Deploying to a server',
      'Writing a SQL query',
      'Installing a framework',
    ],
  },
  {
    lesson: 'Lesson 256 · Error Handling in Async Functions',
    title: 'Which keyword pauses async function execution until the promise settles?',
    options: [
      'yield',
      'await',
      'defer',
      'pause',
    ],
  },
]

async function script(a: Act<PlacementTestState>) {
  await a.wait(700)
  a.mark('hover-opt-0')
  await a.move({ wide: { x: 360, y: 310 }, compact: { x: 180, y: 320 } })
  await a.wait(400)

  a.mark('click-opt-0')
  await a.click({ at: 'cpt-opt-0', x: 0.4, y: 0.5 })
  await a.set({ selectedOption: 0, isSkipped: false, isNextActive: true })
  await a.wait(900)

  a.mark('click-next-1')
  await a.click({ at: 'cpt-next-btn', x: 0.5, y: 0.5 })
  await a.set({ questionIndex: 1, selectedOption: null, isSkipped: false, isNextActive: false })
  await a.wait(900)

  a.mark('click-opt-1')
  await a.click({ at: 'cpt-opt-1', x: 0.35, y: 0.5 })
  await a.set({ selectedOption: 1, isSkipped: false, isNextActive: true })

  // Hold payoff state for viewer review
  await a.move({ wide: { x: 570, y: 550 }, compact: { x: 310, y: 570 } })
  await a.wait(2800)
}

export default function CourseItPlacementTest() {
  return (
    <Stage
      width={720}
      height={600}
      compact={{ below: 600, width: 358, height: 620 }}
      initial={initial}
      poster={poster}
      script={script}
      play="once"
      cursor={{ at: { x: 580, y: 120 } }}
      className="cpt-stage"
    >
      {(s) => {
        const q = QUESTIONS[s.questionIndex]
        return (
          <Window
            url="courseit.local/build/javascript/test"
            chrome="glass"
            className="cpt-window"
            style={{ position: 'absolute', left: 24, top: 16, width: 672, height: 640 }}
            body={{ className: 'cpt-window-body', 'data-crop': true }}
          >
            <div className="cpt-viewport">
              {/* Topbar */}
              <header className="cpt-topbar">
                <div className="cpt-btn cpt-btn-quiet">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"/></svg>
                  <span>Back</span>
                </div>
                <div className="cpt-topbar-center">
                  <span className="cpt-kicker">Placement Test</span>
                  <span className="cpt-course-title">JavaScript Full Course</span>
                </div>
                <div className="cpt-btn cpt-btn-quiet">
                  <span>Skip</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"/></svg>
                </div>
              </header>

              {/* Card Container */}
              <main className="cpt-card" role="main">
                <div className="cpt-meta">
                  <span className="cpt-pill">Step 2 of 2 · Q{s.questionIndex + 1} of 10</span>
                  <span className="cpt-lesson-badge">{q.lesson}</span>
                </div>

                {/* Progress bar */}
                <div className="cpt-progress">
                  {Array.from({ length: 10 }, (_, i) => (
                    <span
                      key={i}
                      className={`cpt-progress-segment ${i < s.questionIndex ? 'is-done' : i === s.questionIndex ? 'is-current' : ''}`}
                    />
                  ))}
                </div>

                <Swap target={String(s.questionIndex)}>
                  <h2 className="cpt-question-title">{q.title}</h2>
                  <div className="cpt-answers" role="radiogroup">
                    {q.options.map((opt, idx) => {
                      const isSel = s.selectedOption === idx
                      return (
                        <div
                          key={idx}
                          role="radio"
                          aria-checked={isSel}
                          data-target={`cpt-opt-${idx}`}
                          className={`cpt-option ${isSel ? 'is-selected' : ''}`}
                        >
                          <span className="cpt-option-letter">{String.fromCharCode(65 + idx)}</span>
                          <span className="cpt-option-text">{opt}</span>
                        </div>
                      )
                    })}
                    <div
                      role="radio"
                      aria-checked={s.isSkipped}
                      data-target="cpt-opt-skip"
                      className={`cpt-option cpt-option-skip ${s.isSkipped ? 'is-selected' : ''}`}
                    >
                      <span className="cpt-option-letter">?</span>
                      <span className="cpt-option-text">Skip this question</span>
                    </div>
                  </div>
                </Swap>

                {/* Footer */}
                <footer className="cpt-footer">
                  <div className="cpt-hint">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                    <span>No score to beat. Skipping keeps this lesson.</span>
                  </div>
                  <div
                    data-target="cpt-next-btn"
                    className={`cpt-next-btn ${s.isNextActive ? 'is-active' : 'is-disabled'}`}
                  >
                    <span>Next question</span>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><polyline points="9 18 15 12 9 6"/></svg>
                  </div>
                </footer>
              </main>
            </div>
          </Window>
        )
      }}
    </Stage>
  )
}
