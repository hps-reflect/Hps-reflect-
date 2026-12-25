import { NavLink, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'

function Nav() {
  const { profile, signOut, isAdvisor } = useAuth()

  return (
    <nav className="nav">
      <Link to="/dashboard" className="nav-brand">
        <span className="nav-brand-hps">HPS</span>
        <span className="nav-brand-reflect">Reflect</span>
      </Link>

      <NavLink to="/dashboard">Dashboard</NavLink>
      <NavLink to="/reflect/new">Neue Situation</NavLink>
      <NavLink to="/reflect/history">Verlauf</NavLink>
      <NavLink to="/goals">Ziele</NavLink>
      <NavLink to="/progress">Fortschritt</NavLink>
      <NavLink to="/profile">Mein Profil</NavLink>
      {isAdvisor && <NavLink to="/admin">Berater</NavLink>}

      <div className="nav-user">
        {profile?.full_name && (
          <span className="nav-username">{profile.full_name}</span>
        )}
        <button className="nav-signout" onClick={signOut}>
          Abmelden
        </button>
      </div>
    </nav>
  )
}

export default Nav
