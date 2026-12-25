import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../contexts/AuthContext.jsx'

const QUESTIONS = [
  { id: 1, text: 'Ich probiere gerne neue Dinge aus und bin offen für ungewöhnliche Ideen.', dimension: 'openness' },
  { id: 2, text: 'Ich beschäftige mich gerne mit komplexen oder theoretischen Konzepten.', dimension: 'openness' },
  { id: 3, text: 'Kreativität und neue Perspektiven spielen in meinem Alltag eine wichtige Rolle.', dimension: 'openness' },
  { id: 4, text: 'Ich erledige Aufgaben gründlich und halte Deadlines zuverlässig ein.', dimension: 'conscientiousness' },
  { id: 5, text: 'Ich plane voraus und strukturiere meine Arbeit systematisch.', dimension: 'conscientiousness' },
  { id: 6, text: 'Ich bin diszipliniert und halte mich konsequent an meine Ziele.', dimension: 'conscientiousness' },
  { id: 7, text: 'Ich schöpfe Energie aus sozialen Kontakten und bin gerne unter Menschen.', dimension: 'extraversion' },
  { id: 8, text: 'Ich bringe mich aktiv in Gespräche ein und spreche gerne viel.', dimension: 'extraversion' },
  { id: 9, text: 'Ich suche nach Abwechslung und bin lieber aktiv als allein zuhause.', dimension: 'extraversion' },
  { id: 10, text: 'Ich bin empathisch und nehme Rücksicht auf die Gefühle anderer.', dimension: 'agreeableness' },
  { id: 11, text: 'Ich vertraue grundsätzlich anderen Menschen und gehe gerne auf sie zu.', dimension: 'agreeableness' },
  { id: 12, text: 'Bei Konflikten suche ich eher nach Kompromissen als nach meiner eigenen Lösung.', dimension: 'agreeableness' },
  { id: 13, text: 'Unter Druck gerate ich schnell in Stress und fühle mich überfordert.', dimension: 'neuroticism' },
  { id: 14, text: 'Ich mache mir häufig Sorgen und grübele viel über Probleme nach.', dimension: 'neuroticism' },
  { id: 15, text: 'Meine Stimmung schwankt stark und ich reagiere emotional auf Rückschläge.', dimension: 'neuroticism' },
]

const LABELS = ['Stimme gar nicht zu', 'Stimme eher nicht zu', 'Neutral', 'Stimme eher zu', 'Stimme voll zu']

function PersonalityTest() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [answers, setAnswers] = useState({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const answered = Object.keys(answers).length
  const progress = (answered / QUESTIONS.length) * 100

  function setAnswer(questionId, value) {
    setAnswers(prev => ({ ...prev, [questionId]: value }))
  }

  function calcScore(dimension) {
    const qs = QUESTIONS.filter(q => q.dimension === dimension)
    const sum = qs.reduce((acc, q) => acc + (answers[q.id] || 0), 0)
    return Math.round((sum / (qs.length * 5)) * 100)
  }

  async function handleSubmit() {
    if (answered < QUESTIONS.length) {
      setError('Bitte beantworte alle 15 Fragen.')
      return
    }
    setSaving(true)
    setError(null)

    const scores = {
      openness: calcScore('openness'),
      conscientiousness: calcScore('conscientiousness'),
      extraversion: calcScore('extraversion'),
      agreeableness: calcScore('agreeableness'),
      neuroticism: calcScore('neuroticism'),
    }

    // Altes Ergebnis löschen – nur aktuellstes behalten
    await supabase.from('personality_results').delete().eq('user_id', user.id)

    const { error: saveError } = await supabase.from('personality_results').insert({
      user_id: user.id,
      ...scores,
      answers,
    })

    if (saveError) {
      setError('Fehler beim Speichern. Bitte erneut versuchen.')
      setSaving(false)
      return
    }

    navigate('/profile')
  }

  return (
    <div className="page">
      <div style={{ maxWidth: '640px', margin: '0 auto' }}>

        <p style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.25em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: '8px' }}>
          Big Five Persönlichkeitstest
        </p>
        <h2 style={{ fontFamily: 'Playfair Display, serif', fontSize: '2rem', color: 'var(--white)', marginBottom: '8px' }}>
          Lern dich kennen.
        </h2>
        <p style={{ color: 'var(--muted)', fontSize: '0.88rem', marginBottom: '28px' }}>
          15 Aussagen · ca. 5 Minuten · wissenschaftlich fundiert (Big Five)
        </p>

        {/* Fortschrittsbalken */}
        <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: '4px', height: '4px', marginBottom: '40px' }}>
          <div style={{ background: 'var(--accent)', height: '4px', borderRadius: '4px', width: `${progress}%`, transition: 'width 0.3s' }} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
          {QUESTIONS.map((q, i) => (
            <div key={q.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '24px' }}>
              <p style={{ fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: '8px' }}>
                {i + 1} / {QUESTIONS.length}
              </p>
              <p style={{ fontSize: '0.95rem', color: 'var(--light)', lineHeight: 1.65, marginBottom: '14px' }}>
                {q.text}
              </p>
              <div style={{ display: 'flex', gap: '8px' }}>
                {[1, 2, 3, 4, 5].map(val => (
                  <button
                    key={val}
                    onClick={() => setAnswer(q.id, val)}
                    title={LABELS[val - 1]}
                    style={{
                      width: '44px', height: '44px',
                      borderRadius: '4px',
                      border: answers[q.id] === val
                        ? '2px solid var(--accent)'
                        : '1px solid rgba(255,255,255,0.12)',
                      background: answers[q.id] === val
                        ? 'rgba(201,168,76,0.12)'
                        : 'transparent',
                      color: answers[q.id] === val ? 'var(--accent)' : 'rgba(244,241,236,0.4)',
                      fontWeight: 700, fontSize: '0.95rem', cursor: 'pointer',
                      transition: 'all 0.15s',
                    }}
                  >
                    {val}
                  </button>
                ))}
              </div>
              {answers[q.id] && (
                <p style={{ fontSize: '0.72rem', color: 'var(--accent)', marginTop: '6px' }}>
                  {LABELS[answers[q.id] - 1]}
                </p>
              )}
            </div>
          ))}
        </div>

        {error && <div className="error-box" style={{ marginTop: '24px' }}>{error}</div>}

        <button
          onClick={handleSubmit}
          disabled={saving || answered < QUESTIONS.length}
          className="btn-primary"
          style={{ marginTop: '36px', width: '100%', opacity: answered < QUESTIONS.length ? 0.4 : 1 }}
        >
          {saving ? 'Wird gespeichert …' : 'Ergebnis anzeigen →'}
        </button>
        <p style={{ fontSize: '0.75rem', color: 'var(--muted)', textAlign: 'center', marginTop: '10px' }}>
          {QUESTIONS.length - answered > 0
            ? `Noch ${QUESTIONS.length - answered} Fragen offen`
            : '✓ Alle Fragen beantwortet'}
        </p>
      </div>
    </div>
  )
}

export default PersonalityTest
