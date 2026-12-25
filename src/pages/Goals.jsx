import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../contexts/AuthContext.jsx'

function formatDate(iso) {
  const d = new Date(iso)
  return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function ActiveGoalCard({ goal, onProgressUpdate, onComplete }) {
  const [localProgress, setLocalProgress] = useState(goal.progress)
  const [saving, setSaving] = useState(false)

  async function saveProgress() {
    if (localProgress === goal.progress) return
    setSaving(true)
    await onProgressUpdate(goal.id, localProgress)
    setSaving(false)
  }

  return (
    <div className="goal-card">
      <div className="goal-card-top">
        <p className="goal-title">{goal.title}</p>
        <span className="goal-since">Seit {formatDate(goal.created_at)}</span>
      </div>

      {goal.description && (
        <p className="goal-notes">{goal.description}</p>
      )}

      <div className="goal-progress">
        <div className="goal-progress-track">
          <div className="goal-progress-fill" style={{ width: `${localProgress}%` }} />
        </div>
        <span className="goal-progress-pct">{localProgress} %</span>
      </div>

      <div className="goal-actions">
        <div className="goal-progress-input">
          <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>Fortschritt:</span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={localProgress}
            onChange={e => setLocalProgress(Number(e.target.value))}
            onMouseUp={saveProgress}
            onTouchEnd={saveProgress}
          />
        </div>
        {saving && <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Speichern …</span>}
        <button
          className="btn-danger"
          onClick={() => onComplete(goal.id)}
          style={{ marginLeft: 'auto' }}
        >
          Ziel abschließen
        </button>
      </div>
    </div>
  )
}

function CompletedGoalRow({ goal }) {
  return (
    <div className="goal-card goal-card--completed">
      <span className="goal-check">✓</span>
      <div className="goal-card-completed-body">
        <p className="goal-title">{goal.title}</p>
        <p className="goal-meta">
          Abgeschlossen {formatDate(goal.updated_at)}
        </p>
      </div>
    </div>
  )
}

function Goals() {
  const { user } = useAuth()
  const [goals, setGoals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    if (!user) return
    loadGoals()
  }, [user])

  async function loadGoals() {
    setLoading(true)
    setError(null)
    const { data, error: fetchError } = await supabase
      .from('goals')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (fetchError) {
      setError('Ziele konnten nicht geladen werden.')
    } else {
      setGoals(data || [])
    }
    setLoading(false)
  }

  async function handleCreate(e) {
    e.preventDefault()
    if (!newTitle.trim()) return
    setCreating(true)

    const { error: insertError } = await supabase.from('goals').insert({
      user_id: user.id,
      title: newTitle.trim(),
      description: newDesc.trim() || null,
      progress: 0,
      status: 'active',
    })

    if (insertError) {
      setError('Ziel konnte nicht erstellt werden.')
    } else {
      setNewTitle('')
      setNewDesc('')
      setShowForm(false)
      await loadGoals()
    }
    setCreating(false)
  }

  async function handleProgressUpdate(goalId, progress) {
    const { error: updateError } = await supabase
      .from('goals')
      .update({ progress, updated_at: new Date().toISOString() })
      .eq('id', goalId)

    if (!updateError) {
      setGoals(prev => prev.map(g => g.id === goalId ? { ...g, progress } : g))
    }
  }

  async function handleComplete(goalId) {
    const { error: updateError } = await supabase
      .from('goals')
      .update({ status: 'completed', progress: 100, updated_at: new Date().toISOString() })
      .eq('id', goalId)

    if (!updateError) {
      setGoals(prev => prev.map(g =>
        g.id === goalId ? { ...g, status: 'completed', progress: 100 } : g
      ))
    }
  }

  const activeGoals = goals.filter(g => g.status === 'active')
  const completedGoals = goals.filter(g => g.status === 'completed')

  if (loading) return <div className="loading-state">Ziele werden geladen …</div>

  return (
    <div className="page">

      <div className="goals-header">
        <div>
          <h2>Entwicklungsziele</h2>
          <p className="subline">
            {activeGoals.length} aktiv · {completedGoals.length} abgeschlossen
          </p>
        </div>
        <button
          className="btn-primary"
          onClick={() => setShowForm(v => !v)}
        >
          {showForm ? 'Abbrechen' : '+ Neues Ziel'}
        </button>
      </div>

      {error && <div className="error-box" style={{ marginBottom: '1rem' }}>{error}</div>}

      {showForm && (
        <form className="new-goal-form" onSubmit={handleCreate}>
          <h3>Neues Entwicklungsziel</h3>
          <input
            type="text"
            placeholder="Ziel (z. B. Delegationsverhalten verbessern)"
            value={newTitle}
            onChange={e => setNewTitle(e.target.value)}
            required
          />
          <textarea
            placeholder="Beschreibung / erster Schritt (optional)"
            value={newDesc}
            onChange={e => setNewDesc(e.target.value)}
            rows={2}
          />
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button type="submit" className="btn-primary" disabled={creating}>
              {creating ? 'Erstellen …' : 'Ziel erstellen'}
            </button>
          </div>
        </form>
      )}

      <section className="goals-section">
        <h3 className="goals-section-title">Aktuelle Ziele</h3>
        {activeGoals.length === 0 ? (
          <div className="info-box">Noch keine aktiven Ziele. Erstelle dein erstes Ziel.</div>
        ) : (
          <div className="goals-list">
            {activeGoals.map(g => (
              <ActiveGoalCard
                key={g.id}
                goal={g}
                onProgressUpdate={handleProgressUpdate}
                onComplete={handleComplete}
              />
            ))}
          </div>
        )}
      </section>

      {completedGoals.length > 0 && (
        <section className="goals-section">
          <h3 className="goals-section-title">Abgeschlossen</h3>
          <div className="goals-list goals-list--completed">
            {completedGoals.map(g => (
              <CompletedGoalRow key={g.id} goal={g} />
            ))}
          </div>
        </section>
      )}

    </div>
  )
}

export default Goals
