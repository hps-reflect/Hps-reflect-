import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../contexts/AuthContext.jsx'

function Progress() {
  const { user } = useAuth()
  const [reflections, setReflections] = useState([])
  const [goals, setGoals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!user) return
    loadData()
  }, [user])

  async function loadData() {
    setLoading(true)
    setError(null)

    const [reflRes, goalRes] = await Promise.all([
      supabase
        .from('reflections')
        .select('id, bewertung, rolle, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true }),
      supabase
        .from('goals')
        .select('id, title, progress, status, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
    ])

    if (reflRes.error || goalRes.error) {
      setError('Daten konnten nicht geladen werden.')
    } else {
      setReflections(reflRes.data || [])
      setGoals(goalRes.data || [])
    }
    setLoading(false)
  }

  if (loading) return <div className="loading-state">Daten werden geladen …</div>
  if (error) return <div className="error-box">{error}</div>

  // ── A) 90-Tage-Übersicht ──────────────────────
  const now = new Date()
  const firstReflDate = reflections.length > 0 ? new Date(reflections[0].created_at) : null
  const daysSinceStart = firstReflDate
    ? Math.max(1, Math.floor((now - firstReflDate) / (1000 * 60 * 60 * 24)) + 1)
    : 0

  const activeDays = reflections.length > 0
    ? new Set(reflections.map(r => r.created_at.slice(0, 10))).size
    : 0

  const activeGoals = goals.filter(g => g.status === 'active').length
  const completedGoals = goals.filter(g => g.status === 'completed').length

  // ── B) Bewertungs-Verlauf (neueste zuerst) ────
  const trendItems = [...reflections].reverse().slice(0, 20)

  // ── C) Häufige Rollen ─────────────────────────
  const rolleCounts = {}
  reflections.forEach(r => {
    if (!r.rolle) return
    // nimm nur die erste Zeile / erste 40 Zeichen als Kurzform
    const key = r.rolle.split('\n')[0].slice(0, 40).trim()
    if (!key) return
    rolleCounts[key] = (rolleCounts[key] || 0) + 1
  })
  const rollenSorted = Object.entries(rolleCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
  const maxRolleCount = rollenSorted.length > 0 ? rollenSorted[0][1] : 1

  function formatDate(iso) {
    const d = new Date(iso)
    return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' })
  }

  return (
    <div className="page">
      <div className="progress-page-header">
        <h2>Mein Fortschritt</h2>
        <p className="subline">Deine Entwicklung auf einen Blick</p>
      </div>

      <div className="progress-sections">

        {/* A) 90-Tage-Übersicht */}
        <div className="progress-section">
          <p className="progress-section-title">90-Tage-Übersicht</p>
          <div className="progress-stats-grid">
            <div className="progress-stat">
              <span className="progress-stat-value">{daysSinceStart}</span>
              <span className="progress-stat-label">Tage seit Start</span>
            </div>
            <div className="progress-stat">
              <span className="progress-stat-value">{reflections.length}</span>
              <span className="progress-stat-label">Reflexionen gesamt</span>
            </div>
            <div className="progress-stat">
              <span className="progress-stat-value">{activeDays}</span>
              <span className="progress-stat-label">Aktive Tage</span>
            </div>
            <div className="progress-stat">
              <span className="progress-stat-value">{activeGoals}</span>
              <span className="progress-stat-label">Aktive Ziele</span>
            </div>
            <div className="progress-stat">
              <span className="progress-stat-value">{completedGoals}</span>
              <span className="progress-stat-label">Ziele erreicht</span>
            </div>
          </div>
        </div>

        {/* B) Bewertungs-Verlauf */}
        <div className="progress-section">
          <p className="progress-section-title">Bewertungs-Verlauf</p>
          {trendItems.length === 0 ? (
            <p className="form-hint">Noch keine Reflexionen vorhanden.</p>
          ) : (
            <div className="trend-list">
              {trendItems.map(r => (
                <div key={r.id} className="trend-item">
                  <span className="trend-date">{formatDate(r.created_at)}</span>
                  <div className="trend-bar-track">
                    <div
                      className="trend-bar-fill"
                      style={{ width: `${(r.bewertung / 5) * 100}%` }}
                    />
                  </div>
                  <span className="trend-value">{r.bewertung}/5</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* C) Häufige Rollen */}
        <div className="progress-section">
          <p className="progress-section-title">Häufige Rollen</p>
          {rollenSorted.length === 0 ? (
            <p className="form-hint">Noch keine Rollen dokumentiert.</p>
          ) : (
            <div className="rollen-list">
              {rollenSorted.map(([rolle, count]) => (
                <div key={rolle} className="rollen-item">
                  <span className="rollen-name" title={rolle}>{rolle}</span>
                  <div className="rollen-bar-track">
                    <div
                      className="rollen-bar-fill"
                      style={{ width: `${(count / maxRolleCount) * 100}%` }}
                    />
                  </div>
                  <span className="rollen-count">{count}×</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* D) Ziel-Fortschritt */}
        <div className="progress-section">
          <p className="progress-section-title">Ziel-Fortschritt</p>
          {goals.filter(g => g.status === 'active').length === 0 ? (
            <p className="form-hint">Noch keine aktiven Ziele.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {goals.filter(g => g.status === 'active').map(g => (
                <div key={g.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <span style={{ fontSize: '0.875rem', color: 'var(--light)', fontWeight: 600 }}>
                    {g.title}
                  </span>
                  <div className="goal-progress">
                    <div className="goal-progress-track">
                      <div className="goal-progress-fill" style={{ width: `${g.progress}%` }} />
                    </div>
                    <span className="goal-progress-pct">{g.progress} %</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  )
}

export default Progress
