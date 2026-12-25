import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../contexts/AuthContext.jsx'
import { Navigate } from 'react-router-dom'

function formatDate(iso) {
  if (!iso) return '–'
  const d = new Date(iso)
  return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function daysSince(iso) {
  if (!iso) return null
  return Math.floor((new Date() - new Date(iso)) / (1000 * 60 * 60 * 24))
}

function activityStatus(days) {
  if (days === null) return { label: 'Keine Aktivität', mod: 'status--inactive' }
  if (days <= 7) return { label: 'Aktiv', mod: 'status--active' }
  if (days <= 14) return { label: `${days} Tage`, mod: 'status--warn' }
  return { label: `${days} Tage inaktiv`, mod: 'status--inactive' }
}

function ClientCard({ client }) {
  const [expanded, setExpanded] = useState(false)
  const days = daysSince(client.last_activity)
  const status = activityStatus(days)

  return (
    <div className="client-card" onClick={() => setExpanded(v => !v)}>
      <div className="client-card-header">
        <div>
          <p className="client-name">{client.full_name}</p>
          <p className="client-role">Klient</p>
        </div>
        <span className={`activity-status ${status.mod}`}>{status.label}</span>
      </div>

      <div className="client-stats">
        <span>{client.reflection_count} Reflexion{client.reflection_count !== 1 ? 'en' : ''}</span>
        {client.last_activity && (
          <span className="client-last-situation">
            Letzte Aktivität: {formatDate(client.last_activity)}
          </span>
        )}
        <span style={{ color: 'var(--muted)', fontSize: '0.75rem', marginLeft: 'auto' }}>
          {expanded ? '▲ Einklappen' : '▼ Letzte Reflexionen'}
        </span>
      </div>

      {expanded && client.recent_reflections && client.recent_reflections.length > 0 && (
        <div className="client-reflections" onClick={e => e.stopPropagation()}>
          {client.recent_reflections.map(r => (
            <div key={r.id} className="client-reflection-item">
              <span className="client-reflection-date">{formatDate(r.created_at)}</span>
              <p className="client-reflection-text">
                {r.was_passiert
                  ? r.was_passiert.slice(0, 150) + (r.was_passiert.length > 150 ? ' …' : '')
                  : '(kein Text)'}
              </p>
              {r.mitnehmen && (
                <p style={{ fontSize: '0.78rem', color: 'var(--accent)', marginTop: '0.2rem' }}>
                  💡 {r.mitnehmen.slice(0, 100)}{r.mitnehmen.length > 100 ? ' …' : ''}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {expanded && (!client.recent_reflections || client.recent_reflections.length === 0) && (
        <div className="client-reflections" onClick={e => e.stopPropagation()}>
          <p style={{ fontSize: '0.85rem', color: 'var(--muted)', padding: '0.5rem 0' }}>
            Noch keine Reflexionen vorhanden.
          </p>
        </div>
      )}
    </div>
  )
}

function Admin() {
  const { isAdvisor, loading: authLoading } = useAuth()
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!isAdvisor) return
    loadClients()
  }, [isAdvisor])

  async function loadClients() {
    setLoading(true)
    setError(null)

    // Alle Profile mit role='client' laden
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, full_name, role, created_at')
      .eq('role', 'client')
      .order('created_at', { ascending: false })

    if (profilesError) {
      setError('Klientenliste konnte nicht geladen werden.')
      setLoading(false)
      return
    }

    if (!profiles || profiles.length === 0) {
      setClients([])
      setLoading(false)
      return
    }

    // Pro Client: letzte Aktivität + Anzahl Reflexionen + letzte 3 Reflexionen
    const enriched = await Promise.all(
      profiles.map(async (p) => {
        const [countRes, recentRes] = await Promise.all([
          supabase
            .from('reflections')
            .select('id', { count: 'exact' })
            .eq('user_id', p.id),
          supabase
            .from('reflections')
            .select('id, was_passiert, mitnehmen, created_at')
            .eq('user_id', p.id)
            .order('created_at', { ascending: false })
            .limit(3),
        ])

        const lastActivity = recentRes.data?.[0]?.created_at || null

        return {
          ...p,
          reflection_count: countRes.count || 0,
          last_activity: lastActivity,
          recent_reflections: recentRes.data || [],
        }
      })
    )

    setClients(enriched)
    setLoading(false)
  }

  if (authLoading) return <div className="loading-state">Laden …</div>
  if (!isAdvisor) return <Navigate to="/dashboard" replace />
  if (loading) return <div className="loading-state">Klientendaten werden geladen …</div>

  return (
    <div className="page">

      <div className="admin-header">
        <div>
          <h2>Berater-Bereich</h2>
          <p className="subline">{clients.length} Klient{clients.length !== 1 ? 'en' : ''} im System</p>
        </div>
      </div>

      <div className="admin-notice">
        Sichtbar sind ausschließlich Daten der Klient:innen. Kein Zugriff auf andere Berater-Konten.
      </div>

      {error && <div className="error-box" style={{ marginBottom: '1rem' }}>{error}</div>}

      {clients.length === 0 ? (
        <div className="info-box">Noch keine Klienten registriert.</div>
      ) : (
        <div className="client-list">
          {clients.map(c => (
            <ClientCard key={c.id} client={c} />
          ))}
        </div>
      )}

    </div>
  )
}

export default Admin
