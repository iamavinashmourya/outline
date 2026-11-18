import { Collapse, Window, Stage, type Act } from '../../kit'
import './quiz.css'

// CourseIt Lesson Quiz Module
// Designed according to Stageshow principles:
// - Authentic editorial serif header and Alpine Sanctuary palette
// - Tactile multiple-choice option cards with instant feedback and replay cues
// - Live reactive score counter rolling as answers are validated
// - Completed payoff state with checkmark badge

interface QuizState {
  q1: number | null
  q2: number | null
  score: number
  complete: boolean
}

const initial: QuizState = {
  q1: null,
  q2: null,
  score: 0,
  complete: false,
}

const poster: QuizState = {
  q1: 1,
  q2: 1,
  score: 2,
  complete: true,
}

const Q1_OPTIONS = [
  'Rote memorization of syntax',
  'First principles thinking',
  'Copying code without understanding',
  'Skipping practice exercises',
]

const Q2_OPTIONS = [
  'Like junior engineers',
  'Like senior engineers',
  'Like managers',
]

async function script(a: Act<QuizState>) {
  await a.wait(600)
  a.mark('pick-q1')
  // Cursor moves to Question 1: "First principles thinking"
  await a.click({ at: 'q1-opt-1', x: 0.35, y: 0.5 })
  a.put({ q1: 1, score: 1 })

  await a.wait(850)
  a.mark('pick-q2')
  // Cursor moves to Question 2: "Like senior engineers"
  await a.click({ at: 'q2-opt-1', x: 0.35, y: 0.5 })
  a.put({ q2: 1, score: 2 })

  await a.wait(800)
  a.mark('submit')
  // Cursor moves to Check answers / Submit button
  await a.click({ at: 'submit-btn', x: 0.5, y: 0.5 })
  a.put({ complete: true })

  // Hold payoff frame for the viewer to absorb the completed quiz
  await a.move({ wide: { x: 590, y: 530 }, compact: { x: 320, y: 530 } })
  await a.wait(2600)
}

export default function CourseItQuiz() {
  return (
    <Stage
      width={720}
      height={600}
      compact={{ below: 600, width: 358, height: 600 }}
      initial={initial}
      poster={poster}
      script={script}
      play="once"
      cursor={{ at: { x: 620, y: 540 } }}
      className="cq-stage"
    >
      {(s) => (
        <Window
          url="courseit.local/courses/javascript/1"
          chrome="glass"
          className="cq-window"
          style={{ position: 'absolute', left: 24, top: 16, width: 672, height: 680 }}
          body={{ className: 'cq-window-body', 'data-crop': true }}
        >
          <div className="cq-scrim">
            <div className="cq-dialog" role="dialog" aria-labelledby="cq-title" data-crop="true">
              {/* Header */}
              <div className="cq-header">
                <div className="cq-header-row">
                  <div>
                    <p className="cq-eyebrow">Lesson 1</p>
                    <h2 id="cq-title" className="cq-title">Quiz</h2>
                  </div>
                  <button type="button" className="cq-close" aria-label="Close quiz">
                    ×
                  </button>
                </div>
                <p className="cq-prompt">
                  Get one wrong and we’ll replay the exact moment that explains it.
                </p>
                <div className="cq-score-row">
                  <span className="cq-score-val">{s.score} / 3</span>
                  <span className="cq-score-label">right</span>
                </div>
              </div>

              {/* Body Cards */}
              <div className="cq-body" data-crop="true">
                {/* Question 1 */}
                <div className={`cq-card ${s.q1 !== null ? 'is-answered' : ''}`}>
                  <p className="cq-q-title">
                    <span className="cq-q-num">1.</span> What learning approach does the instructor emphasize throughout this series?
                  </p>
                  <div className="cq-options" role="listbox" aria-label="Question 1 options">
                    {Q1_OPTIONS.map((opt, idx) => {
                      const isSelected = s.q1 === idx
                      return (
                        <div
                          key={idx}
                          role="option"
                          aria-selected={isSelected}
                          data-target={`q1-opt-${idx}`}
                          className={`cq-option ${isSelected ? 'is-selected' : ''}`}
                        >
                          <div className="cq-radio">
                            <div className="cq-radio-dot" />
                          </div>
                          <span className="cq-option-text">{opt}</span>
                        </div>
                      )
                    })}
                  </div>
                  <Collapse open={s.q1 === 1} reveal="drop">
                    <div className="cq-explanation">
                      <span className="cq-explanation-text">✓ First principles thinking is emphasized over rote memorization.</span>
                      <button type="button" className="cq-replay-btn">
                        <span>↺ Replay 0:40</span>
                      </button>
                    </div>
                  </Collapse>
                </div>

                {/* Question 2 */}
                <div className={`cq-card ${s.q2 !== null ? 'is-answered' : ''}`}>
                  <p className="cq-q-title">
                    <span className="cq-q-num">2.</span> How does the instructor want learners to think by the end of the series?
                  </p>
                  <div className="cq-options" role="listbox" aria-label="Question 2 options">
                    {Q2_OPTIONS.map((opt, idx) => {
                      const isSelected = s.q2 === idx
                      return (
                        <div
                          key={idx}
                          role="option"
                          aria-selected={isSelected}
                          data-target={`q2-opt-${idx}`}
                          className={`cq-option ${isSelected ? 'is-selected' : ''}`}
                        >
                          <div className="cq-radio">
                            <div className="cq-radio-dot" />
                          </div>
                          <span className="cq-option-text">{opt}</span>
                        </div>
                      )
                    })}
                  </div>
                  <Collapse open={s.q2 === 1} reveal="drop">
                    <div className="cq-explanation">
                      <span className="cq-explanation-text">✓ Learners will be trained to think like senior engineers.</span>
                      <button type="button" className="cq-replay-btn">
                        <span>↺ Replay 1:05</span>
                      </button>
                    </div>
                  </Collapse>
                </div>

                {/* Submit Action */}
                <div className="cq-footer">
                  <button
                    type="button"
                    data-target="submit-btn"
                    className={`cq-submit-btn ${s.complete ? 'is-complete' : ''}`}
                  >
                    {s.complete ? '✓ Quiz Complete' : 'Check answers'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </Window>
      )}
    </Stage>
  )
}
