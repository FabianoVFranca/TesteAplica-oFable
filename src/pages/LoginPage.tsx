import { useAuth } from '../auth';

export default function LoginPage() {
  const { signIn, configured } = useAuth();

  return (
    <div className="page login-page">
      <div className="login-hero">
        <div className="login-logo">🏋️</div>
        <h1>Treino &amp; Medidas</h1>
        <p>
          Monte seus treinos, acompanhe a progressão de carga e a evolução das
          suas medidas. Seus dados ficam salvos na sua conta e sincronizam entre
          os dispositivos.
        </p>
      </div>

      {configured ? (
        <button className="btn-primary btn-block" onClick={signIn}>
          Entrar com Google
        </button>
      ) : (
        <div className="card">
          <h2>Configuração pendente</h2>
          <p>
            O login ainda não foi configurado. Crie um projeto no Firebase,
            ative o login com Google e preencha as chaves em{' '}
            <code>src/firebase-config.ts</code> (ou nas variáveis{' '}
            <code>VITE_FIREBASE_*</code>). As instruções estão no{' '}
            <code>README.md</code>.
          </p>
        </div>
      )}
    </div>
  );
}
