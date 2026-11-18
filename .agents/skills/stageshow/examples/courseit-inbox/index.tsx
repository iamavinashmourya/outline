import React from 'react'
import { Stage, Window, Bar, type Act } from '../../kit'
import './inbox.css'

// CourseIt Studio Ledger (Inbox) Showcase
// Designed according to Stageshow principles:
// - Authentic Alpine Sanctuary palette & Newsreader / Inter typography
// - High-density horizontal card architecture with 6-segment micro-stepper
// - 5-beat choreography: Arrival -> Filter Switch -> Diagnostic Inspection -> Retry Action -> Payoff
// - Scoped under .cin- namespace and 3-7 real string budget

export interface InboxShowcaseState {
  activeFilter: 'all' | 'running' | 'completed' | 'failed'
  diagnosticOpen: boolean
  retrying: boolean
  retryQueued: boolean
  stepProgress: number
}

export const initial: InboxShowcaseState = {
  activeFilter: 'all',
  diagnosticOpen: false,
  retrying: false,
  retryQueued: false,
  stepProgress: 68,
}

export const poster: InboxShowcaseState = {
  activeFilter: 'failed',
  diagnosticOpen: true,
  retrying: false,
  retryQueued: true,
  stepProgress: 0,
}

async function script(a: Act<InboxShowcaseState>) {
  await a.wait(700)
  a.mark('view-all')

  // Beat 2: Cursor moves to and clicks "Needs Attention (1)" tab
  await a.click({ at: 'cin-tab-failed', x: 0.5, y: 0.5 })
  a.put({ activeFilter: 'failed' })

  await a.wait(850)
  a.mark('open-diag')

  // Beat 3: Cursor clicks "Diagnostics ▾" on the failed card
  await a.click({ at: 'cin-diag-btn', x: 0.5, y: 0.5 })
  a.put({ diagnosticOpen: true })

  await a.wait(900)
  a.mark('click-retry')

  // Beat 4: Cursor moves to and clicks "Retry in Studio ↻"
  await a.click({ at: 'cin-retry-btn', x: 0.5, y: 0.5 })
  a.put({ retrying: true })

  await a.wait(400)
  a.mark('payoff-transform')

  // Beat 5: Card transitions to Queued for AI Transcription
  a.put({ retrying: false, retryQueued: true, stepProgress: 10 })

  // Hold payoff before clean loop seam
  await a.wait(2200)
  a.put(initial)
}

export default function CourseItInboxShowcase() {
  return (
    <Stage
      width={760}
      height={440}
      initial={initial}
      poster={poster}
      script={script}
      className="cin-stage"
      aria-label="CourseIt Studio Ledger & Build Inbox"
    >
      {(state: InboxShowcaseState) => {
        const isAll = state.activeFilter === 'all'
        const isFailed = state.activeFilter === 'failed'

        return (
          <Window title="CourseIt — Studio Ledger" className="cin-window">
            <div className="cin-header">
              <span className="cin-eyebrow">Studio Ledger</span>
              <div className="cin-title">
                Build Activity & <em>Transformations.</em>
              </div>
              <div className="cin-desc">
                Track YouTube transcript parsing, AI lesson synthesis, and completed study plans.
              </div>
              <div className="cin-metric-strip">
                <div className="cin-metric-pill">
                  <strong>3</strong> Total Builds
                </div>
                <div className="cin-metric-pill is-active">
                  <span className="cin-beacon" />
                  <strong>{state.retryQueued ? 2 : 1}</strong> In Progress
                </div>
                <div className="cin-metric-pill">
                  <strong style={{ color: '#059669' }}>✓ 1</strong> Ready to Learn
                </div>
                <div className="cin-metric-pill is-failed">
                  <strong style={{ color: '#b91c1c' }}>⚠ {state.retryQueued ? 0 : 1}</strong> Needs Attention
                </div>
              </div>
            </div>

            {/* Filter Navigation */}
            <div className="cin-filter-bar" role="tablist">
              <button
                type="button"
                className={`cin-filter-tab ${isAll ? 'is-active' : ''}`}
                data-target="cin-tab-all"
              >
                All Activity <span className="cin-tab-count">(3)</span>
              </button>
              <button
                type="button"
                className="cin-filter-tab"
                data-target="cin-tab-running"
              >
                In Progress <span className="cin-tab-count">({state.retryQueued ? 2 : 1})</span>
              </button>
              <button
                type="button"
                className="cin-filter-tab"
                data-target="cin-tab-completed"
              >
                Ready to Learn <span className="cin-tab-count">(1)</span>
              </button>
              <button
                type="button"
                className={`cin-filter-tab ${isFailed ? 'is-active' : ''}`}
                data-target="cin-tab-failed"
              >
                Needs Attention <span className="cin-tab-count">({state.retryQueued ? 0 : 1})</span>
              </button>
            </div>

            {/* Ledger List */}
            <div className="cin-list">
              {/* Card 1: Active Transforming (Visible when All) */}
              {isAll && (
                <div className="cin-card cin-card-running">
                  <div className="cin-card-main">
                    <div className="cin-thumb">
                      <div className="cin-thumb-tag">55h 33m</div>
                      <Bar width={48} height={28} />
                    </div>
                    <div className="cin-card-body">
                      <div className="cin-card-header-row">
                        <div className="cin-card-title">Java Full Course 2026</div>
                        <span className="cin-badge cin-badge-running">
                          ● Transforming ({state.stepProgress}%)
                        </span>
                      </div>
                      <div className="cin-meta-row">
                        <span>just now</span>
                        <span>·</span>
                        <span>141 lessons</span>
                        <span>·</span>
                        <Bar width={64} height={8} />
                      </div>
                      <div className="cin-stepper">
                        <div className="cin-dots">
                          <span className="cin-dot is-done" />
                          <span className="cin-line is-done" />
                          <span className="cin-dot is-done" />
                          <span className="cin-line is-done" />
                          <span className="cin-dot is-done" />
                          <span className="cin-line is-active" />
                          <span className="cin-dot is-active" />
                          <span className="cin-line" />
                          <span className="cin-dot" />
                          <span className="cin-line" />
                          <span className="cin-dot" />
                        </div>
                        <span className="cin-stepper-label">Synthesizing modules…</span>
                      </div>
                    </div>
                    <div className="cin-actions">
                      <button type="button" className="cin-btn cin-btn-quiet">
                        Live Studio →
                      </button>
                      <button type="button" className="cin-diag-btn">
                        Diagnostics ▾
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Card 2: Failed or Recovered Card */}
              <div
                className={`cin-card ${
                  state.retryQueued ? 'cin-card-running' : 'cin-card-failed'
                }`}
              >
                <div className="cin-card-main">
                  <div className="cin-thumb">
                    <div className="cin-thumb-tag">12h 40m</div>
                    <Bar width={44} height={24} />
                  </div>
                  <div className="cin-card-body">
                    <div className="cin-card-header-row">
                      <div className="cin-card-title">Distributed Systems with Go</div>
                      {state.retryQueued ? (
                        <span className="cin-badge cin-badge-running">
                          ● Queued for AI Transcription
                        </span>
                      ) : (
                        <span className="cin-badge cin-badge-failed">
                          ⚠ Needs Attention
                        </span>
                      )}
                    </div>
                    <div className="cin-meta-row">
                      <span>2h ago</span>
                      <span>·</span>
                      <span>32 lessons</span>
                      <span>·</span>
                      <Bar width={50} height={8} />
                    </div>
                    <div className="cin-stepper">
                      <div className="cin-dots">
                        <span className="cin-dot is-done" />
                        <span className="cin-line is-done" />
                        <span className="cin-dot is-done" />
                        <span
                          className={`cin-line ${
                            state.retryQueued ? 'is-active' : ''
                          }`}
                        />
                        <span
                          className={`cin-dot ${
                            state.retryQueued ? 'is-active' : 'is-failed'
                          }`}
                        />
                        <span className="cin-line" />
                        <span className="cin-dot" />
                        <span className="cin-line" />
                        <span className="cin-dot" />
                        <span className="cin-line" />
                        <span className="cin-dot" />
                      </div>
                      <span className="cin-stepper-label">
                        {state.retryQueued
                          ? 'Queued with AI speech-to-text fallback'
                          : 'Failed at transcripts'}
                      </span>
                    </div>
                  </div>
                  <div className="cin-actions">
                    {state.retryQueued ? (
                      <button type="button" className="cin-btn cin-btn-quiet">
                        View Queue →
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="cin-btn cin-btn-primary"
                        data-target="cin-retry-btn"
                        style={{
                          transform: state.retrying ? 'scale(0.96)' : 'none',
                        }}
                      >
                        Retry in Studio ↻
                      </button>
                    )}
                    <button
                      type="button"
                      className="cin-diag-btn"
                      data-target="cin-diag-btn"
                    >
                      {state.diagnosticOpen ? 'Hide Trace ▴' : 'Diagnostics ▾'}
                    </button>
                  </div>
                </div>

                {/* Diagnostic Drawer */}
                {state.diagnosticOpen && (
                  <div className="cin-drawer">
                    <div className="cin-error-box">
                      <strong>Cause:</strong> YouTube closed captions restricted.
                      AI transcription fallback available.
                    </div>
                    <div className="cin-timeline-mini">
                      <div className="cin-timeline-row">
                        <span style={{ color: '#059669' }}>✓</span> Step 1: Validate URL
                      </div>
                      <div className="cin-timeline-row">
                        <span style={{ color: '#059669' }}>✓</span> Step 2: Metadata Loaded
                      </div>
                      <div className="cin-timeline-row">
                        <span style={{ color: '#b91c1c' }}>✕</span> Step 3: Closed Captions Unavailable
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Card 3: Completed Ready to Learn (Visible when All) */}
              {isAll && (
                <div className="cin-card cin-card-completed">
                  <div className="cin-card-main">
                    <div className="cin-thumb">
                      <div className="cin-thumb-tag">18h 15m</div>
                      <Bar width={48} height={26} />
                    </div>
                    <div className="cin-card-body">
                      <div className="cin-card-header-row">
                        <div className="cin-card-title">Fullstack React & Node Architecture</div>
                        <span className="cin-badge cin-badge-completed">
                          ✓ Ready to Learn
                        </span>
                      </div>
                      <div className="cin-meta-row">
                        <span>1d ago</span>
                        <span>·</span>
                        <span>48 lessons</span>
                        <span>·</span>
                        <Bar width={56} height={8} />
                      </div>
                      <div className="cin-stepper">
                        <div className="cin-dots">
                          <span className="cin-dot is-done" />
                          <span className="cin-line is-done" />
                          <span className="cin-dot is-done" />
                          <span className="cin-line is-done" />
                          <span className="cin-dot is-done" />
                          <span className="cin-line is-done" />
                          <span className="cin-dot is-done" />
                          <span className="cin-line is-done" />
                          <span className="cin-dot is-done" />
                          <span className="cin-line is-done" />
                          <span className="cin-dot is-done" />
                        </div>
                        <span className="cin-stepper-label">All 6 pipeline steps completed</span>
                      </div>
                    </div>
                    <div className="cin-actions">
                      <button type="button" className="cin-btn cin-btn-primary">
                        Study Now →
                      </button>
                      <button type="button" className="cin-diag-btn">
                        Diagnostics ▾
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </Window>
        )
      }}
    </Stage>
  )
}
