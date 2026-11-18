import { Window, Stage, type Act } from '../../kit'
import './player.css'

// CourseIt Video Player & Module Completion Showcase
// Adheres strictly to Stageshow principles & CourseIt Alpine/Terracotta Design System:
// - Authentic uncropped 16:9 code lecture viewport (VS Code terminal unclipped)
// - Translucent floating controls bar with frosted glass backdrop blur & drop shadows
// - Smooth auto-hide cycle revealing 100% of the editor and terminal
// - Transition to editorial "Module Completed" modal card upon section finish

interface PlayerState {
  playing: boolean
  progress: number // 0 to 100
  timeText: string
  controlsVisible: boolean
  moduleCompleted: boolean
  nextClicked: boolean
}

const initial: PlayerState = {
  playing: true,
  progress: 48,
  timeText: '2:55 / 6:09',
  controlsVisible: true,
  moduleCompleted: false,
  nextClicked: false,
}

// Poster frame for static contact sheets & video thumbnails
const poster: PlayerState = {
  playing: false,
  progress: 100,
  timeText: '6:09 / 6:09',
  controlsVisible: false,
  moduleCompleted: true,
  nextClicked: false,
}

async function script(a: Act<PlayerState>) {
  // Beat 1 (0-1.4s): Active playback, player controls visible over uncropped lecture
  await a.wait(700)
  a.mark('playing-start')
  await a.wait(700)

  // Beat 2 (1.4-3.6s): Inactivity auto-hide. Controls smoothly fade out, revealing full terminal
  a.mark('auto-hide')
  await a.move({ wide: { x: 670, y: 120 }, compact: { x: 320, y: 120 } })
  a.put({ controlsVisible: false })
  await a.wait(1500)

  // Beat 3 (3.6-5.4s): Cursor moves back into player viewport, waking translucent controls
  a.mark('reveal-controls')
  await a.move({ wide: { x: 420, y: 340 }, compact: { x: 220, y: 340 } })
  a.put({ controlsVisible: true })
  await a.wait(1200)

  // Beat 4 (5.4-7.4s): Video concludes at 6:09. Transition to Module Completed card
  a.mark('module-complete')
  a.put({
    playing: false,
    progress: 100,
    timeText: '6:09 / 6:09',
    controlsVisible: false,
    moduleCompleted: true,
  })
  await a.wait(1400)

  // Beat 5 (7.4-12.0s): Learner clicks "Next lesson →" button, holding the completed payoff
  a.mark('click-next')
  await a.click({ at: 'next-btn', x: 0.5, y: 0.5 })
  a.put({ nextClicked: true })

  // Hold payoff frame for 2.8s for the viewer to absorb the completion state
  await a.move({ wide: { x: 580, y: 390 }, compact: { x: 310, y: 390 } })
  await a.wait(2800)
}

export default function CourseItPlayer() {
  return (
    <Stage
      width={720}
      height={440}
      compact={{ below: 600, width: 358, height: 440 }}
      initial={initial}
      poster={poster}
      script={script}
      play="once"
      cursor={{ at: { x: 650, y: 360 } }}
      className="cp-stage"
    >
      {(s) => (
        <Window
          url="courseit.local/courses/python-complete/1"
          chrome="glass"
          className="cp-window"
          style={{ position: 'absolute', left: 16, top: 12, width: 688, height: 416 }}
          body={{ className: 'cp-window-body', 'data-crop': true }}
        >
          {/* Main Uncropped Viewport */}
          <div className="cp-viewport" data-target="player-viewport">
            {/* VS Code File Explorer Sidebar */}
            <div className="cp-sidebar">
              <span className="cp-sidebar-head">Explorer</span>
              <div className="cp-file-tree">
                <div className="cp-file-item is-active">
                  <span className="cp-file-icon">🐍</span>
                  <span>main.py</span>
                </div>
                <div className="cp-file-item">
                  <span className="cp-file-icon">📄</span>
                  <span>utils.py</span>
                </div>
                <div className="cp-file-item">
                  <span className="cp-file-icon">⚙️</span>
                  <span>config.json</span>
                </div>
              </div>
            </div>

            {/* Code Editor Area & Integrated Terminal */}
            <div className="cp-editor-area">
              <div className="cp-tab-bar">
                <div className="cp-tab">
                  <span>main.py</span>
                </div>
              </div>

              <div className="cp-code-lines">
                <div className="cp-code-line">
                  <span className="cp-line-num">1</span>
                  <span><span className="cp-syntax-kw">def</span> <span className="cp-syntax-fn">greet_learner</span>(name: <span className="cp-syntax-kw">str</span>):</span>
                </div>
                <div className="cp-code-line">
                  <span className="cp-line-num">2</span>
                  <span>    <span className="cp-syntax-cmt"># First principles thinking in Python</span></span>
                </div>
                <div className="cp-code-line">
                  <span className="cp-line-num">3</span>
                  <span>    message = <span className="cp-syntax-str">f"Welcome to CourseIt, &#123;name&#125;!"</span></span>
                </div>
                <div className="cp-code-line">
                  <span className="cp-line-num">4</span>
                  <span>    <span className="cp-syntax-fn">print</span>(message)</span>
                </div>
                <div className="cp-code-line">
                  <span className="cp-line-num">5</span>
                  <span></span>
                </div>
                <div className="cp-code-line">
                  <span className="cp-line-num">6</span>
                  <span>greet_learner(<span className="cp-syntax-str">"Senior Engineer"</span>)</span>
                </div>
              </div>

              {/* Bottom Integrated Terminal - Completely Uncut & Visible */}
              <div className="cp-terminal-panel">
                <div className="cp-terminal-tabs">
                  <span>Problems</span>
                  <span>Output</span>
                  <span>Debug Console</span>
                  <span className="cp-term-tab is-active">Terminal</span>
                </div>
                <div className="cp-terminal-output">
                  <div><span className="cp-term-prompt">&gt; python main.py</span></div>
                  <div><span className="cp-term-success">Welcome to CourseIt, Senior Engineer!</span></div>
                  <div>Process finished with exit code 0</div>
                </div>
              </div>
            </div>

            {/* Instructor Picture-in-Picture Avatar */}
            <div className="cp-instructor-pip">
              <div className="cp-instructor-avatar">
                <span>PY</span>
              </div>
            </div>
          </div>

          {/* Translucent Floating Player Controls Bar */}
          <div
            className={`cp-controls-bar ${s.controlsVisible ? '' : 'is-idle'}`}
            aria-hidden={!s.controlsVisible}
          >
            {/* Scrubber Progress Bar */}
            <div className="cp-scrubber" role="progressbar" aria-valuenow={s.progress} aria-valuemin={0} aria-valuemax={100}>
              <div className="cp-scrubber-progress" style={{ width: `${s.progress}%` }}>
                <span className="cp-scrubber-thumb" />
              </div>
            </div>

            {/* Actions Row */}
            <div className="cp-actions-row">
              <div className="cp-actions-left">
                {/* Play/Pause Button */}
                <button
                  type="button"
                  className="cp-btn"
                  data-target="play-btn"
                  aria-label={s.playing ? 'Pause' : 'Play'}
                >
                  {s.playing ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                      <rect x="5" y="4" width="4" height="16" rx="1" />
                      <rect x="15" y="4" width="4" height="16" rx="1" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                  )}
                </button>

                {/* Rewind 10s (Secondary: hidden on mobile) */}
                <button type="button" className="cp-btn cp-secondary-btn" aria-label="Rewind 10 seconds">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 17a6 6 0 1 1 5-2.7L20 18" />
                    <text x="11" y="14" fontSize="7" fill="currentColor" fontWeight="bold" textAnchor="middle">10</text>
                  </svg>
                </button>

                {/* Forward 10s (Secondary: hidden on mobile) */}
                <button type="button" className="cp-btn cp-secondary-btn" aria-label="Forward 10 seconds">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M13 17a6 6 0 1 0-5-2.7L4 18" />
                    <text x="13" y="14" fontSize="7" fill="currentColor" fontWeight="bold" textAnchor="middle">10</text>
                  </svg>
                </button>

                {/* Volume Button */}
                <button type="button" className="cp-btn" aria-label="Volume">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                  </svg>
                </button>

                {/* Timestamp */}
                <span className="cp-time">{s.timeText}</span>
              </div>

              <div className="cp-actions-right">
                {/* CC / Subtitles Button */}
                <button type="button" className="cp-btn" aria-label="Subtitles">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="M7 15h2a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2H7v6zM15 15h2a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2h-2v6z" />
                  </svg>
                </button>

                {/* Settings Gear */}
                <button type="button" className="cp-btn" aria-label="Settings">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                  </svg>
                </button>

                {/* Miniplayer (Secondary: hidden on mobile) */}
                <button type="button" className="cp-btn cp-secondary-btn" aria-label="Miniplayer">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <rect x="12" y="12" width="8" height="6" rx="1" />
                  </svg>
                </button>

                {/* Fullscreen */}
                <button type="button" className="cp-btn" aria-label="Fullscreen">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* Module Completed Modal Card (Overlays on Completion) */}
          {s.moduleCompleted && (
            <div className="cp-modal-overlay" role="dialog" aria-labelledby="cp-modal-title">
              <div className="cp-completed-card" data-crop="true">
                {/* Eyebrow Badge */}
                <div className="cp-badge-wrap">
                  <span className="cp-badge-check" aria-hidden="true">✔</span>
                  <span>MODULE COMPLETED</span>
                </div>

                {/* Editorial Serif Title */}
                <h3 id="cp-modal-title" className="cp-modal-title">
                  Writing and Running Your First Python Program
                </h3>

                {/* Subtitle */}
                <p className="cp-modal-sub">
                  You’ve mastered this section. Keep your study momentum going strong.
                </p>

                {/* Action Buttons */}
                <div className="cp-modal-actions">
                  <button
                    type="button"
                    className="cp-btn-replay"
                    data-target="replay-btn"
                  >
                    <span>↺</span>
                    <span>Replay module</span>
                  </button>

                  <button
                    type="button"
                    className={`cp-btn-next ${s.nextClicked ? 'is-active' : ''}`}
                    data-target="next-btn"
                  >
                    <span>Next lesson</span>
                    <span>→</span>
                  </button>
                </div>

                {/* Toast Chip */}
                <div className="cp-toast-chip">
                  <span>Lesson complete.</span>
                </div>
              </div>
            </div>
          )}
        </Window>
      )}
    </Stage>
  )
}
