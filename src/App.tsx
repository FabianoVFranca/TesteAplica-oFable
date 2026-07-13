import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import WorkoutPage from './pages/WorkoutPage';
import DietPage from './pages/DietPage';
import MeasuresPage from './pages/MeasuresPage';
import AgendaPage from './pages/AgendaPage';
import { useAuth } from './auth';
import { useStore } from './store';

export default function App() {
  const { user, logout } = useAuth();
  const { loading } = useStore();

  const firstName = user?.displayName?.split(' ')[0] ?? 'Atleta';

  return (
    <div className="app">
      <header className="topbar">
        <span className="muted">Olá, {firstName}</span>
        <button className="btn-ghost btn-sm" onClick={logout}>
          Sair
        </button>
      </header>

      {loading ? (
        <div className="empty">Sincronizando seus dados…</div>
      ) : (
        <Routes>
          <Route path="/" element={<Navigate to="/treino" replace />} />
          <Route path="/treino" element={<WorkoutPage />} />
          <Route path="/dieta" element={<DietPage />} />
          <Route path="/medidas" element={<MeasuresPage />} />
          <Route path="/agenda" element={<AgendaPage />} />
          <Route path="*" element={<Navigate to="/treino" replace />} />
        </Routes>
      )}

      <nav className="nav">
        <NavLink to="/treino">
          <span className="nav-icon">🏋️</span>
          Treino
        </NavLink>
        <NavLink to="/dieta">
          <span className="nav-icon">🍽️</span>
          Dieta
        </NavLink>
        <NavLink to="/medidas">
          <span className="nav-icon">📏</span>
          Medidas
        </NavLink>
        <NavLink to="/agenda">
          <span className="nav-icon">📋</span>
          Agenda
        </NavLink>
      </nav>
    </div>
  );
}
