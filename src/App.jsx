import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Nav from './components/Nav.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import ReflectNew from './pages/ReflectNew.jsx'
import ReflectHistory from './pages/ReflectHistory.jsx'
import Goals from './pages/Goals.jsx'
import Progress from './pages/Progress.jsx'
import Admin from './pages/Admin.jsx'
import PersonalityTest from './pages/PersonalityTest.jsx'
import PersonalityProfile from './pages/PersonalityProfile.jsx'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <div className="app">
                  <Nav />
                  <main className="app-main">
                    <Routes>
                      <Route path="/" element={<Navigate to="/dashboard" replace />} />
                      <Route path="/dashboard" element={<Dashboard />} />
                      <Route path="/reflect/new" element={<ReflectNew />} />
                      <Route path="/reflect/history" element={<ReflectHistory />} />
                      <Route path="/goals" element={<Goals />} />
                      <Route path="/progress" element={<Progress />} />
                      <Route path="/profile" element={<PersonalityProfile />} />
                      <Route path="/personality/test" element={<PersonalityTest />} />
                      <Route path="/admin" element={<Admin />} />
                    </Routes>
                  </main>
                </div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
