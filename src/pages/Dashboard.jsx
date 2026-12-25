import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../contexts/AuthContext.jsx'
import RatingDots from '../components/RatingDots.jsx'

function formatDate(iso) {
  const d = new Date(iso)
  return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function calcStreak(reflections) {
  const dates = [...new Set(reflections.map(r => r.created_at.slice(0, 10)))].sort().reverse()
  if (dates.length === 0) return 0
  const today = new Date().toISOString().slice(0, 10)
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
  if (dates[0] !== today && dates[0] !== yesterday) return 0
  let streak = 0
  let check = dates[0]
  for (const d of dates) {
    if (d === check) {
      streak++
      const prev = new Date(check)
      prev.setDate(prev.getDate() - 1)
      check = prev.toISOString().slice(0, 10)
    } else break
  }
  return streak
}

function calcWeekRatings(reflections) {
  const result = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const ds = d.toISOString().slice(0, 10)
    const dayR = reflections.filter(r => r.created_at.slice(0, 10) === ds && r.bewertung)
    const avg = dayR.length > 0
      ? Math.round(dayR.reduce((s, r) => s + r.bewertung, 0) / dayR.length)
      : null
    result.push({ date: ds, rating: avg, day: d.toLocaleDateString('de-DE', { weekday: 'short' }) })
  }
  return result
}

function MiniBarChart({ data }) {
  const w = 240
  const h = 56
  const barW = 24
  const gap = (w - 7 * barW) / 6
  const maxH = 40

  return (
    <svg viewBox={`0 0 ${w} ${h + 16}`} width="100%" style={{ display: 'block', marginTop: '8px' }}>
      {data.map((item, i) => {
        const x = i * (barW + gap)
        const barH = item.rating ? Math.max(6, (item.rating / 5) * maxH) : 4
        const y = maxH - barH
        const color = !item.rating
          ? 'rgba(255,255,255,0.08)'
          : item.rating >= 4
            ? '#C9A84C'
            : item.rating === 3
              ? 'rgba(201,168,76,0.5)'
              : 'rgba(201,168,76,0.25)'
        return (
          <g key={item.date}>
            <rect x={x} y={y} width={barW} height={barH} rx="2" fill={color} />
            {item.rating && (
              <text x={x + barW / 2} y={y - 4} textAnchor="middle" fontSize="8" fill="rgba(244,241,236,0.5)" fontFamily="Satoshi,sans-serif">
                {item.rating}
              </text>
            )}
            <text x={x + barW / 2} y={maxH + 14} textAnchor="middle" fontSize="9" fill="rgba(244,241,236,0.35)" fontFamily="Satoshi,sans-serif">
              {item.day.slice(0, 2)}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

const CHECKIN_LABELS = ['Schwierig', 'Anstrengend', 'Ok', 'Gut', 'Sehr gut']
const CHECKIN_COLORS = ['#E94560', '#d4714f', '#C9A84C', '#7ab648', '#4caf50']

function getTypFromScores(s) {
  if (!s) return null
  const stability = 100 - s.neuroticism
  if (s.conscientiousness >= 65 && stability >= 65) return 'Analytisch-Stabiler Typ'
  if (s.extraversion >= 65 && s.agreeableness >= 65) return 'Kommunikativer Team-Typ'
  if (s.openness >= 65 && s.conscientiousness >= 65) return 'Strategisch-Kreativer Typ'
  if (stability >= 65 && s.conscientiousness >= 65) return 'Zuverlässiger Leistungsträger'
  if (s.openness >= 65 && s.extraversion >= 65) return 'Visionär-Innovativer Typ'
  if (s.agreeableness >= 65 && stability >= 65) return 'Ausgleichender Anker-Typ'
  return 'Ausgewogener Typ'
}

function Dashboard() {
  const { user, profile } = useAuth()
  const [lastReflection, setLastReflection] = useState(null)
  const [activeGoalsCount, setActiveGoalsCount] = useState(0)
  const [firstReflectionDate, setFirstReflectionDate] = useState(null)
  const [streak, setStreak] = useState(0)
  const [weekRatings, setWeekRatings] = useState([])
  const [todayCheckin, setTodayCheckin] = useState(null)
  const [checkinSaving, setCheckinSaving] = useState(false)
  const [personalityResult, setPersonalityResult] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    loadDashboardData()
  }, [user])

  async function loadDashboardData() {
    setLoading(true)
    const today = new Date().toISOString().slice(0, 10)

    const [reflRes, goalsRes, checkinRes, persRes] = await Promise.all([
      supabase
        .from('reflections')
        .select('id, was_passiert, bewertung, mitnehmen, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('goals')
        .select('id', { count: 'exact' })
        .eq('user_id', user.id)
        .eq('status', 'active'),
      supabase
        .from('daily_checkins')
        .select('rating, date')
        .eq('user_id', user.id)
        .eq('date', today)
        .maybeSingle(),
      supabase
        .from('personality_results')
        .select('openness, conscientiousness, extraversion, agreeableness, neuroticism')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ])

    const allRefl = reflRes.data || []
    setLastReflection(allRefl[0] || null)
    setActiveGoalsCount(goalsRes.count || 0)
    setStreak(calcStreak(allRefl))
    setWeekRatings(calcWeekRatings(allRefl))
    setTodayCheckin(checkinRes.data || null)
    setPersonalityResult(persRes.data || null)

    if (allRefl.length > 0) {
      setFirstReflectionDate(new Date(allRefl[allRefl.length - 1].created_at))
    }

    setLoading(false)
  }

  async function handleCheckin(rating) {
    setCheckinSaving(true)
    const today = new Date().toISOString().slice(0, 10)
    const { data } = await supabase
      .from('daily_checkins')
      .upsert({ user_id: user.id, rating, date: today }, { onConflict: 'user_id,date' })
      .select()
      .maybeSingle()
    setTodayCheckin({ rating, date: today })
    setCheckinSaving(false)
  }

  const daysSinceStart = firstReflectionDate
    ? Math.max(1, Math.floor((new Date() - firstReflectionDate) / (1000 * 60 * 60 * 24)) + 1)
    : 0
  const progress = Math.min(100, Math.round((daysSinceStart / 90) * 100))
  const displayName = profile?.full_name || user?.email || 'Willkommen'

  if (loading) return <div className="loading-state">Dashboard wird geladen …</div>

  return (
    <div className="dashboard">

      {/* Header */}
      <div className="dashboard-header">
        <div>
          <h2>Willkommen, {displayName}</h2>
          {profile?.role && (
            <p className="subline">{profile.role === 'advisor' ? 'Berater' : 'Teilnehmer'}</p>
          )}
        </div>
      </div>

      {/* 90-Tage-Fortschritt */}
      <div className="progress-card">
        <div className="progress-meta">
          <span className="progress-phase">90-Tage-Entwicklungsprogramm</span>
          <span className="progress-days">
            Tag <strong>{daysSinceStart}</strong> von 90
          </span>
        </div>
        <div className="progress-bar-track">
          <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
        </div>
        <p className="progress-pct">{progress} %</p>
      </div>

      {/* Karten-Grid */}
      <div className="dashboard-grid">

        {/* Ziele */}
        <div className="card">
          <p className="card-label">Aktive Entwicklungsziele</p>
          <p className="card-value" style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--accent)', fontFamily: 'Playfair Display, serif' }}>
            {activeGoalsCount}
          </p>
          <p className="card-meta">
            <Link to="/goals" style={{ color: 'var(--accent)', fontSize: '0.8rem' }}>
              Ziele verwalten →
            </Link>
          </p>
        </div>

        {/* Streak */}
        <div className="card">
          <p className="card-label">Reflexions-Streak</p>
          <p className="card-value" style={{ fontSize: '2rem', fontWeight: 700, color: streak > 0 ? 'var(--accent)' : 'var(--muted)', fontFamily: 'Playfair Display, serif' }}>
            {streak > 0 ? `${streak} ${streak >= 3 ? '🔥' : ''}` : '–'}
          </p>
          <p className="card-meta">{streak > 0 ? `Tag${streak > 1 ? 'e' : ''} in Folge` : 'Noch keine Streak'}</p>
        </div>

        {/* Letzte Reflexion */}
        {lastReflection ? (
          <div className="card">
            <p className="card-label">Letzte Reflexion</p>
            <p className="card-value">
              {lastReflection.was_passiert
                ? lastReflection.was_passiert.slice(0, 80) + (lastReflection.was_passiert.length > 80 ? ' …' : '')
                : '(ohne Text)'}
            </p>
            <div className="card-row">
              <p className="card-meta">{formatDate(lastReflection.created_at)}</p>
              {lastReflection.bewertung && <RatingDots value={lastReflection.bewertung} />}
            </div>
            {lastReflection.mitnehmen && (
              <p className="card-meta card-meta--learn">
                💡 {lastReflection.mitnehmen.slice(0, 100)}
                {lastReflection.mitnehmen.length > 100 ? ' …' : ''}
              </p>
            )}
          </div>
        ) : (
          <div className="card">
            <p className="card-label">Letzte Reflexion</p>
            <p className="card-value" style={{ color: 'var(--muted)' }}>Noch keine dokumentiert</p>
            <p className="card-meta">
              <Link to="/reflect/new" style={{ color: 'var(--accent)', fontSize: '0.8rem' }}>
                Erste Situation erfassen →
              </Link>
            </p>
          </div>
        )}

        {/* Persönlichkeitsprofil */}
        {personalityResult ? (
          <div className="card">
            <p className="card-label">Persönlichkeitsprofil</p>
            <p className="card-value" style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--accent)', fontFamily: 'Playfair Display, serif' }}>
              {getTypFromScores(personalityResult)}
            </p>
            <p className="card-meta" style={{ marginTop: '0.5rem' }}>
              <Link to="/profile" style={{ color: 'var(--accent)', fontSize: '0.8rem' }}>
                Profil ansehen →
              </Link>
            </p>
          </div>
        ) : (
          <div className="card">
            <p className="card-label">Persönlichkeitsprofil</p>
            <p className="card-value" style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>Noch nicht erstellt</p>
            <p className="card-meta">
              <Link to="/personality/test" style={{ color: 'var(--accent)', fontSize: '0.8rem' }}>
                Test starten (5 Min.) →
              </Link>
            </p>
          </div>
        )}

      </div>

      {/* Stimmungsverlauf – volle Breite */}
      <div className="card" style={{ marginTop: '1rem' }}>
        <p className="card-label">Stimmungsverlauf – letzte 7 Tage</p>
        {weekRatings.some(d => d.rating !== null) ? (
          <MiniBarChart data={weekRatings} />
        ) : (
          <p className="card-meta" style={{ marginTop: '8px' }}>
            Noch keine Reflexionen mit Bewertung vorhanden.{' '}
            <Link to="/reflect/new" style={{ color: 'var(--accent)' }}>Jetzt erfassen →</Link>
          </p>
        )}
      </div>

      {/* Tages-Check-in */}
      <div className="card" style={{ marginTop: '1rem' }}>
        <p className="card-label">Tages-Check-in</p>
        {todayCheckin ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '8px' }}>
            <span style={{ fontSize: '1.4rem', fontWeight: 700, color: CHECKIN_COLORS[todayCheckin.rating - 1] }}>
              {todayCheckin.rating}/5
            </span>
            <span style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>
              {CHECKIN_LABELS[todayCheckin.rating - 1]} · Heute eingestempelt ✓
            </span>
          </div>
        ) : (
          <>
            <p style={{ fontSize: '0.88rem', color: 'rgba(244,241,236,0.5)', margin: '8px 0 12px' }}>
              Wie geht's dir heute?
            </p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {[1, 2, 3, 4, 5].map(val => (
                <button
                  key={val}
                  onClick={() => handleCheckin(val)}
                  disabled={checkinSaving}
                  title={CHECKIN_LABELS[val - 1]}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '4px',
                    border: `1px solid ${CHECKIN_COLORS[val - 1]}40`,
                    background: 'transparent',
                    color: CHECKIN_COLORS[val - 1],
                    fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer',
                    transition: 'all 0.15s',
                  }}
                  onMouseOver={e => e.currentTarget.style.background = `${CHECKIN_COLORS[val - 1]}15`}
                  onMouseOut={e => e.currentTarget.style.background = 'transparent'}
                >
                  {val} · {CHECKIN_LABELS[val - 1]}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Schnellzugriff */}
      <div className="card" style={{ marginTop: '1rem' }}>
        <p className="card-label">Schnellzugriff</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.25rem' }}>
          <Link to="/reflect/new" style={{ fontSize: '0.875rem', color: 'var(--accent)' }}>
            + Neue Situation erfassen
          </Link>
          <Link to="/reflect/history" style={{ fontSize: '0.875rem', color: 'var(--muted)' }}>
            Alle Situationen ansehen
          </Link>
          <Link to="/progress" style={{ fontSize: '0.875rem', color: 'var(--muted)' }}>
            Meinen Fortschritt sehen
          </Link>
          <Link to="/profile" style={{ fontSize: '0.875rem', color: 'var(--muted)' }}>
            Mein Profil & Persönlichkeit
          </Link>
        </div>
      </div>

    </div>
  )
}

export default Dashboard
