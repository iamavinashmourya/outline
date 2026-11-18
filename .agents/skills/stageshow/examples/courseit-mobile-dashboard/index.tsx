import { Stage, Phone, type Act } from '../../kit'
import { Flame, Clock, BookOpen, Target, Play, Check, Menu, Bell, Moon, BookMarked, Compass, Inbox, Sun, PlusCircle } from 'lucide-react'
import './mobile.css'

interface MobileDashState {
  scrollY: number
  primaryPressed: boolean
  chipPressed: 'syllabus' | 'notes' | 'quiz' | null
  todayCompleted: boolean
}

const START: MobileDashState = {
  scrollY: 0,
  primaryPressed: false,
  chipPressed: null,
  todayCompleted: false,
}

const script = async (a: Act<MobileDashState>) => {
  // Beat 1 (0ms - 1500ms): Screen is resting at the top
  await a.wait(1200)

  // Beat 2 (1500ms - 3200ms): Touch taps "Continue lesson 4"
  a.mark('tap-continue')
  await a.click('continue-cta')
  a.put({ primaryPressed: true })
  await a.wait(350)
  a.put({ primaryPressed: false, todayCompleted: true })
  await a.wait(800)

  // Beat 3 (3200ms - 5500ms): Touch scroll down to reveal habit momentum & 2x2 metrics
  a.mark('scroll-down')
  await a.scroll('dash-scroll', 140, { duration: 900 })
  a.put({ scrollY: 140 })
  await a.wait(1100)

  // Beat 4 (5500ms - 7200ms): Touch taps the Syllabus action chip
  a.mark('tap-syllabus')
  await a.click('chip-syllabus')
  a.put({ chipPressed: 'syllabus' })
  await a.wait(400)
  a.put({ chipPressed: null })
  await a.wait(1200)

  // Beat 5 (7200ms - 8800ms): Scroll back up to the top and reset seamlessly
  a.mark('scroll-up')
  await a.scroll('dash-scroll', 0, { duration: 800 })
  a.put({ scrollY: 0 })
  await a.wait(600)
  await a.snap(START)
  await a.wait(300)
}

export default function CourseItMobileDashboard() {
  return (
    <Stage
      width={420}
      height={720}
      compact={{ below: 400, width: 358, height: 720 }}
      cursor={{ at: { x: 300, y: 350 }, style: 'touch' }}
      className="cmd-stage"
      initial={START}
      script={script}
      poster={{ ...START, todayCompleted: true }}
    >
      {(s) => (
        <Phone width={326} frame="pro" island dark={false} className="cmd-phone">
          <div className="cmd-viewport">
            {/* Sticky Frosted Glass Top Bar */}
            <div className="cmd-topbar">
              <div className="cmd-top-left">
                <div className="cmd-menu-btn" aria-hidden="true">
                  <Menu size={16} />
                </div>
                <div className="cmd-app-title">Today</div>
              </div>
              <div className="cmd-top-right">
                <div className="cmd-icon-btn" aria-hidden="true">
                  <Bell size={14} />
                </div>
                <div className="cmd-icon-btn" aria-hidden="true">
                  <Moon size={14} />
                </div>
                <div className="cmd-avatar">L</div>
              </div>
            </div>

            {/* Scrollable Mobile Dashboard Area */}
            <div id="dash-scroll" className="cmd-scroll" style={{ transform: `translateY(-${s.scrollY}px)`, transition: 'transform 0.4s ease' }}>
              {/* Compact Greeting Block */}
              <div className="cmd-greeting">
                <div className="cmd-kicker">MON, NOV 16</div>
                <div className="cmd-heading">Good afternoon, Local.</div>
                <div className="cmd-pace-chip">
                  <span className="cmd-beacon" aria-hidden="true" />
                  <span><strong>3d streak</strong> · Daily pace: <strong>60m</strong></span>
                </div>
              </div>

              {/* Hero Action Card ("Jump Back In") */}
              <div className="cmd-focus-card">
                <div className="cmd-focus-head">
                  <span className="cmd-focus-kicker">CURRENT FOCUS · DAY 1 OF 20</span>
                  <span className="cmd-badge">In Progress</span>
                </div>

                <div className="cmd-course-title">Python Language Full Course (2026)</div>
                <div className="cmd-course-author">By Shradha Khapra</div>

                <div className="cmd-target-box">
                  <div className="cmd-target-row">
                    <div className="cmd-play-icon-wrap" aria-hidden="true">
                      <Play size={12} fill="currentColor" />
                    </div>
                    <div className="cmd-target-meta">
                      <span className="cmd-target-sublabel">Next up · Lesson 4</span>
                      <span className="cmd-target-title">Printing Output and Basic Expressions</span>
                    </div>
                  </div>
                  <div className="cmd-progress-bar">
                    <div className="cmd-progress-fill" style={{ width: s.todayCompleted ? '5%' : '3%' }} />
                  </div>
                  <div className="cmd-progress-label">
                    <span>3 of 114 lessons finished</span>
                    <strong>{s.todayCompleted ? '4%' : '3%'}</strong>
                  </div>
                </div>

                <div className="cmd-actions">
                  <button
                    data-target="continue-cta"
                    id="continue-cta"
                    className="cmd-primary-cta"
                    data-active={s.primaryPressed ? 'true' : undefined}
                    type="button"
                  >
                    <Play size={14} fill="currentColor" />
                    <span>Continue lesson 4 · 5m</span>
                  </button>

                  <div className="cmd-action-chips">
                    <button
                      data-target="chip-syllabus"
                      id="chip-syllabus"
                      className="cmd-chip"
                      data-active={s.chipPressed === 'syllabus' ? 'true' : undefined}
                      type="button"
                    >
                      <BookOpen size={12} />
                      <span>Syllabus</span>
                    </button>
                    <button
                      className="cmd-chip"
                      data-active={s.chipPressed === 'notes' ? 'true' : undefined}
                      type="button"
                    >
                      <BookMarked size={12} />
                      <span>Notes</span>
                    </button>
                    <button
                      className="cmd-chip"
                      data-active={s.chipPressed === 'quiz' ? 'true' : undefined}
                      type="button"
                    >
                      <Target size={12} />
                      <span>Quiz</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* 7-Day Consistency Habit Tracker */}
              <div className="cmd-habit-card">
                <div className="cmd-habit-head">
                  <span className="cmd-habit-kicker">MOMENTUM & STREAK</span>
                  <span className="cmd-streak-pill">
                    <Flame size={12} fill="currentColor" /> 3 days
                  </span>
                </div>

                <div className="cmd-week-dots">
                  {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, idx) => {
                    const isDone = idx === 0 || s.todayCompleted
                    const isToday = idx === 0
                    return (
                      <div key={idx} className="cmd-day-col">
                        <span className="cmd-day-name">{day}</span>
                        <div className={`cmd-day-dot ${isDone ? 'is-done' : ''} ${isToday ? 'is-today' : ''}`}>
                          {isDone ? <Check size={10} strokeWidth={3} /> : '·'}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* 2x2 Metric Grid */}
              <div className="cmd-metrics-grid">
                <div className="cmd-metric-tile">
                  <div className="cmd-metric-top">
                    <Flame size={14} color="#ea580c" />
                    <span className="cmd-metric-lbl">STREAK</span>
                  </div>
                  <div className="cmd-metric-num">3 days</div>
                  <span className="cmd-metric-lbl">Today on track</span>
                </div>

                <div className="cmd-metric-tile">
                  <div className="cmd-metric-top">
                    <Clock size={14} color="#0284c7" />
                    <span className="cmd-metric-lbl">THIS WEEK</span>
                  </div>
                  <div className="cmd-metric-num">17m</div>
                  <span className="cmd-metric-lbl">Video time</span>
                </div>

                <div className="cmd-metric-tile">
                  <div className="cmd-metric-top">
                    <BookOpen size={14} color="#16a34a" />
                    <span className="cmd-metric-lbl">LESSONS</span>
                  </div>
                  <div className="cmd-metric-num">7</div>
                  <span className="cmd-metric-lbl">Completed</span>
                </div>

                <div className="cmd-metric-tile">
                  <div className="cmd-metric-top">
                    <Target size={14} color="#7c3aed" />
                    <span className="cmd-metric-lbl">QUIZ</span>
                  </div>
                  <div className="cmd-metric-num">45%</div>
                  <span className="cmd-metric-lbl">3 attempts</span>
                </div>
              </div>
            </div>

            {/* Mobile Bottom Navigation */}
            <div className="cmd-bottom-nav">
              <div className="cmd-nav-item is-active">
                <Sun size={15} />
                <span>Today</span>
              </div>
              <div className="cmd-nav-item">
                <Compass size={15} />
                <span>Courses</span>
              </div>
              <div className="cmd-nav-item">
                <PlusCircle size={15} />
                <span>New</span>
              </div>
              <div className="cmd-nav-item">
                <BookOpen size={15} />
                <span>Roadmaps</span>
              </div>
              <div className="cmd-nav-item">
                <Inbox size={15} />
                <span>Inbox</span>
              </div>
            </div>
          </div>
        </Phone>
      )}
    </Stage>
  )
}
