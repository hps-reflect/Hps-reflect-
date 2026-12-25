import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../contexts/AuthContext.jsx'
import RatingDots from '../components/RatingDots.jsx'

function formatDate(iso) {
  const d = new Date(iso)
  return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function SituationCard({ situation }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className={`situation-card${expanded ? ' situation-card--open' : ''}`}>
      <div className="situation-card-header" onClick={() => setExpanded(v => !v)}>
        <div className="situation-card-meta">
          <span className="situation-date">{formatDate(situation.created_at)}</span>
          {situation.rolle && (
            <span className="rolle-badge">{situation.rolle.split('\n')[0].slice(0, 30)}</span>
          )}
        </div>
        <div className="situation-card-right">
          {situation.bewertung && <RatingDots value={situation.bewertung} />}
          <span className="expand-icon">{expanded ? '▲' : '▼'}</span>
        </div>
      </div>

      <p className="situation-title">
        {situation.was_passiert
          ? situation.was_passiert.slice(0, 100) + (situation.was_passiert.length > 100 ? ' …' : '')
          : '(keine Beschreibung)'}
      </p>

      {expanded && (
        <div className="situation-detail">
          {situation.was_passiert && (
            <div className="detail-block">
              <p className="detail-label">Was ist passiert?</p>
              <p className="detail-text">{situation.was_passiert}</p>
            </div>
          )}
          {situation.rolle && (
            <div className="detail-block">
              <p className="detail-label">Meine Rolle</p>
              <p className="detail-text">{situation.rolle}</p>
            </div>
          )}
          {situation.reaktion && (
            <div className="detail-block">
              <p className="detail-label">Meine Reaktion</p>
              <p className="detail-text">{situation.reaktion}</p>
            </div>
          )}
          {situation.herausforderung && (
            <div className="detail-block">
              <p className="detail-label">Größte Herausforderung</p>
              <p className="detail-text">{situation.herausforderung}</p>
            </div>
          )}
          {situation.anders_machen && (
            <div className="detail-block">
              <p className="detail-label">Beim nächsten Mal anders</p>
              <p className="detail-text">{situation.anders_machen}</p>
            </div>
          )}
          {situation.mitnehmen && (
            <div className="detail-block detail-block--highlight">
              <p className="detail-label">Mitgenommen</p>
              <p className="detail-text">💡 {situation.mitnehmen}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function ReflectHistory() {
  const { user } = useAuth()
  const [situations, setSituations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!user) return
    loadSituations()
  }, [user])

  async function loadSituations() {
    setLoading(true)
    setError(null)

    const { data, error: fetchError } = await supabase
      .from('reflections')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (fetchError) {
      setError('Verlauf konnte nicht geladen werden.')
    } else {
      setSituations(data || [])
    }
    setLoading(false)
  }

  if (loading) return <div className="loading-state">Verlauf wird geladen …</div>

  return (
    <div className="page">
      <div className="history-header">
        <div>
          <h2>Verlauf</h2>
          <p className="subline">{situations.length} dokumentierte Situation{situations.length !== 1 ? 'en' : ''}</p>
        </div>
      </div>

      {error && <div className="error-box" style={{ marginBottom: '1rem' }}>{error}</div>}

      {situations.length === 0 && !error ? (
        <div className="info-box">
          Noch keine Situationen dokumentiert. Starte mit "Neue Situation".
        </div>
      ) : (
        <div className="situation-list">
          {situations.map(s => (
            <SituationCard key={s.id} situation={s} />
          ))}
        </div>
      )}
    </div>
  )
}

export default ReflectHistory
