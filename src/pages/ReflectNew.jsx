import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../contexts/AuthContext.jsx'

const INITIAL_STATE = {
  wasPassiert: '',
  rolle: '',
  reaktion: '',
  herausforderung: '',
  bewertung: null,
  andersMachen: '',
  mitnehmen: '',
}

function ReflectNew() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState(INITIAL_STATE)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  function handleChange(field, value) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.bewertung) {
      setError('Bitte wähle eine Bewertung (1–5).')
      return
    }

    setLoading(true)
    setError(null)

    const { error: insertError } = await supabase.from('reflections').insert({
      user_id: user.id,
      was_passiert: form.wasPassiert,
      rolle: form.rolle,
      reaktion: form.reaktion,
      herausforderung: form.herausforderung,
      bewertung: form.bewertung,
      anders_machen: form.andersMachen,
      mitnehmen: form.mitnehmen,
    })

    setLoading(false)

    if (insertError) {
      setError('Speichern fehlgeschlagen: ' + insertError.message)
      return
    }

    navigate('/reflect/history')
  }

  return (
    <div className="page">
      <h2>Situation dokumentieren</h2>
      <p className="subline" style={{ marginBottom: '2rem' }}>
        Beschreibe eine reale Führungssituation aus deinem Alltag.
      </p>

      <form className="reflect-form" onSubmit={handleSubmit} noValidate>

        <div className="form-field">
          <label htmlFor="wasPassiert">
            <span className="field-num">1</span> Was ist passiert?
          </label>
          <textarea
            id="wasPassiert"
            value={form.wasPassiert}
            onChange={e => handleChange('wasPassiert', e.target.value)}
            placeholder="Beschreibe die Situation so konkret wie möglich."
            rows={4}
          />
        </div>

        <div className="form-field">
          <label htmlFor="rolle">
            <span className="field-num">2</span> Welche Rolle hattest du in der Situation?
          </label>
          <textarea
            id="rolle"
            value={form.rolle}
            onChange={e => handleChange('rolle', e.target.value)}
            placeholder="z. B. Entscheider, Vermittler, Beobachter …"
            rows={3}
          />
        </div>

        <div className="form-field">
          <label htmlFor="reaktion">
            <span className="field-num">3</span> Wie hast du reagiert?
          </label>
          <textarea
            id="reaktion"
            value={form.reaktion}
            onChange={e => handleChange('reaktion', e.target.value)}
            placeholder="Was hast du konkret gesagt oder getan?"
            rows={3}
          />
        </div>

        <div className="form-field">
          <label htmlFor="herausforderung">
            <span className="field-num">4</span> Was war die größte Herausforderung?
          </label>
          <textarea
            id="herausforderung"
            value={form.herausforderung}
            onChange={e => handleChange('herausforderung', e.target.value)}
            placeholder="Was hat dich am meisten gefordert?"
            rows={3}
          />
        </div>

        <div className="form-field">
          <label as="p">
            <span className="field-num">5</span> Wie beurteilst du deine Reaktion?
          </label>
          <div className="scale-widget">
            <div className="scale-options">
              {[1, 2, 3, 4, 5].map(n => (
                <label
                  key={n}
                  className={`scale-btn${form.bewertung === n ? ' scale-btn--active' : ''}`}
                >
                  <input
                    type="radio"
                    name="bewertung"
                    value={n}
                    checked={form.bewertung === n}
                    onChange={() => handleChange('bewertung', n)}
                  />
                  {n}
                </label>
              ))}
            </div>
            <div className="scale-anchors">
              <span>1 – Würde ich genauso wieder machen</span>
              <span>5 – Würde ich komplett anders machen</span>
            </div>
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="andersMachen">
            <span className="field-num">6</span> Was würdest du beim nächsten Mal anders machen?
          </label>
          <textarea
            id="andersMachen"
            value={form.andersMachen}
            onChange={e => handleChange('andersMachen', e.target.value)}
            placeholder="Konkrete Verhaltensänderung oder andere Herangehensweise."
            rows={3}
          />
        </div>

        <div className="form-field">
          <label htmlFor="mitnehmen">
            <span className="field-num">7</span> Was möchtest du aus der Situation mitnehmen?
          </label>
          <textarea
            id="mitnehmen"
            value={form.mitnehmen}
            onChange={e => handleChange('mitnehmen', e.target.value)}
            placeholder="Erkenntnis, Lernpunkt oder Entwicklungsimpuls."
            rows={3}
          />
        </div>

        {error && <div className="error-box">{error}</div>}

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Speichern …' : 'Situation speichern'}
          </button>
        </div>

      </form>
    </div>
  )
}

export default ReflectNew
