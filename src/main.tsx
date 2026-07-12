import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import LoginPage from './pages/LoginPage';
import { AuthProvider, useAuth } from './auth';
import { StoreProvider } from './store';
import './styles.css';

function Gate() {
  const { user, loading, configured } = useAuth();

  if (configured && loading) {
    return (
      <div className="app">
        <div className="empty">Carregando…</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="app">
        <LoginPage />
      </div>
    );
  }

  return (
    <StoreProvider uid={user.uid}>
      <HashRouter>
        <App />
      </HashRouter>
    </StoreProvider>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <Gate />
    </AuthProvider>
  </React.StrictMode>,
);
