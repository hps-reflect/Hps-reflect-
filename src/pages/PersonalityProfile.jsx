import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../contexts/AuthContext.jsx'

const DIMENSIONS = [
  {
    key: 'openness',
    label: 'Offenheit',
    desc: 'Neugier, Kreativität und Offenheit für neue Erfahrungen',
    high: 'Du bist neugierig und kreativ – offen für neue Ideen und ungewöhnliche Lösungen.',
    low: 'Du bevorzugst Bewährtes und strukturierte Vorgehensweisen.',
  },
  {
    key: 'conscientiousness',
    label: 'Gewissenhaftigkeit',
    desc: 'Zuverlässigkeit, Disziplin und Zielorientierung',
    high: 'Du bist diszipliniert, organisiert und zuverlässig – du hältst was du versprichst.',
    low: 'Du arbeitest flexibel und spontan, manchmal auf Kosten der Struktur.',
  },
  {
    key: 'extraversion',
    label: 'Extraversion',
    desc: 'Geselligkeit, Energie aus sozialen Kontakten',
    high: 'Du schöpfst Energie aus Menschen und Gesprächen – du bist präsent und durchsetzungsstark.',
    low: 'Du arbeitest lieber fokussiert und allein – Tiefe vor Breite.',
  },
  {
    key: 'agreeableness',
    label: 'Verträglichkeit',
    desc: 'Empathie, Kooperation und Hilfsbereitschaft',
    high: 'Du bist einfühlsam und kooperativ – Menschen vertrauen dir schnell.',
    low: 'Du bist direkt und lösungsorientiert – weniger Kompromisse, mehr Ergebnisse.',
  },
  {
    key: 'stability',
    label: 'Emotionale Stabilität',
    desc: 'Ruhe unter Druck, Belastbarkeit, Ausgeglichenheit',
    high: 'Du bleibst auch unter Druck ruhig und gefasst – hohe Belastbarkeit.',
    low: 'Du nimmst Dinge intensiv wahr – das macht dich sensibel, aber auch aufmerksam.',
  },
]

function getTyp(scores) {
  const s = scores
  if (s.conscientiousness >= 65 && s.stability >= 65) return 'Analytisch-Stabiler Typ'
  if (s.extraversion >= 65 && s.agreeableness >= 65) return 'Kommunikativer Team-Typ'
  if (s.openness >= 65 && s.conscientiousness >= 65) return 'Strategisch-Kreativer Typ'
  if (s.stability >= 65 && s.conscientiousness >= 65) return 'Zuverlässiger Leistungsträger'
  if (s.openness >= 65 && s.extraversion >= 65) return 'Visionär-Innovativer Typ'
  if (s.agreeableness >= 65 && s.stability >= 65) return 'Ausgleichender Anker-Typ'
  return 'Ausgewogener Typ'
}

// SVG Radar-Chart (5 Achsen)
function RadarChart({ scores, size = 260 }) {
  const cx = size / 2
  const cy = size / 2
  const r = size * 0.36
  const keys = ['openness', 'conscientiousness', 'extraversion', 'agreeableness', 'stability']
  const n = keys.length

  function pt(index, value, radius) {
    const angle = (Math.PI * 2 * index / n) - Math.PI / 2
    const dist = radius * (value / 100)
    return { x: cx + dist * Math.cos(angle), y: cy + dist * Math.sin(angle) }
  }

  function axPt(index, radius) {
    const angle = (Math.PI * 2 * index / n) - Math.PI / 2
    return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) }
  }

  const dataPoints = keys.map((k, i) => pt(i, scores[k] || 0, r))
  const dataPath = dataPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') + ' Z'
  const levels = [25, 50, 75, 100]
  const labelNames = ['Offenheit', 'Gewissen-\nhaftigkeit', 'Extraversion', 'Verträg-\nlichkeit', 'Em. Stabilität']

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ overflow: 'visible' }}>
      {/* Gitterlinien */}
      {levels.map(level => {
        const pts = keys.map((_, i) => axPt(i, r * level / 100))
        const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') + ' Z'
        return <path key={level} d={path} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
      })}

      {/* Achslinien */}
      {keys.map((_, i) => {
        const p = axPt(i, r)
        return <line key={i} x1={cx} y1={cy} x2={p.x.toFixed(1)} y2={p.y.toFixed(1)} stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
      })}

      {/* Datenfläche */}
      <path d={dataPath} fill="rgba(201,168,76,0.12)" stroke="#C9A84C" strokeWidth="2" />

      {/* Datenpunkte */}
      {dataPoints.map((p, i) => (
        <circle key={i} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r="4" fill="#C9A84C" />
      ))}

      {/* Beschriftung */}
      {labelNames.map((name, i) => {
        const p = axPt(i, r + 28)
        const lines = name.split('\n')
        return (
          <text key={i} x={p.x.toFixed(1)} y={p.y.toFixed(1)} textAnchor="middle" dominantBaseline="middle" fill="rgba(244,241,236,0.65)" fontSize="9.5" fontFamily="Satoshi, sans-serif" fontWeight="600">
            {lines.map((line, li) => (
              <tspan key={li} x={p.x.toFixed(1)} dy={li === 0 ? `${-(lines.length - 1) * 6}` : '13'}>{line}</tspan>
            ))}
          </text>
        )
      })}
    </svg>
  )
}

function PersonalityProfile() {
  const { user } = useAuth()
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    loadResult()
  }, [user])

  async function loadResult() {
    const { data } = await supabase
      .from('personality_results')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (data) {
      setResult({ ...data, stability: 100 - data.neuroticism })
    }
    setLoading(false)
  }

  if (loading) return <div className="loading-state">Profil wird geladen …</div>

  if (!result) {
    return (
      <div className="page" style={{ textAlign: 'center', paddingTop: '80px' }}>
        <p style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.25em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: '16px' }}>
          Kein Profil vorhanden
        </p>
        <h2 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.8rem', color: 'var(--white)', marginBottom: '12px' }}>
          Noch kein Test absolviert.
        </h2>
        <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: '32px' }}>
          Mach jetzt den Big Five Test – dauert ca. 5 Minuten.
        </p>
        <Link to="/personality/test" className="btn-primary">Test starten →</Link>
      </div>
    )
  }

  const typ = getTyp(result)

  return (
    <div className="page">
      <div style={{ maxWidth: '740px', margin: '0 auto' }}>

        {/* Header */}
        <p style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.25em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: '8px' }}>
          Dein Persönlichkeitsprofil · Big Five
        </p>
        <h2 style={{ fontFamily: 'Playfair Display, serif', fontSize: '2rem', color: 'var(--white)', marginBottom: '4px' }}>
          {typ}
        </h2>
        <p style={{ color: 'var(--muted)', fontSize: '0.82rem', marginBottom: '48px' }}>
          Erstellt am {new Date(result.created_at).toLocaleDateString('de-DE')}
        </p>

        {/* Chart + Balken */}
        <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: '48px', alignItems: 'center', marginBottom: '48px' }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <RadarChart scores={result} size={260} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {DIMENSIONS.map(dim => {
              const val = result[dim.key] || 0
              return (
                <div key={dim.key}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span style={{ fontSize: '0.82rem', color: 'var(--light)', fontWeight: 600 }}>{dim.label}</span>
                    <span style={{ fontSize: '0.82rem', color: 'var(--accent)', fontWeight: 700 }}>{val} %</span>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: '2px', height: '5px', marginBottom: '4px' }}>
                    <div style={{ background: 'var(--accent)', height: '5px', borderRadius: '2px', width: `${val}%`, transition: 'width 0.5s' }} />
                  </div>
                  <p style={{ fontSize: '0.72rem', color: 'rgba(244,241,236,0.4)' }}>
                    {val >= 60 ? dim.high : dim.low}
                  </p>
                </div>
              )
            })}
          </div>
        </div>

        {/* Footer */}
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <p style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
            Basiert auf dem wissenschaftlich validierten Big Five Modell (OCEAN)
          </p>
          <Link to="/personality/test" style={{ fontSize: '0.8rem', color: 'var(--accent)' }}>
            Test wiederholen →
          </Link>
        </div>
      </div>
    </div>
  )
}

export default PersonalityProfile
