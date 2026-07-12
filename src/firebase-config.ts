// Config do Firebase (pública por design; a segurança vem das security rules).
//
// Como preencher:
// 1. Crie um projeto em https://console.firebase.google.com
// 2. Adicione um app Web e copie o objeto firebaseConfig aqui, OU
// 3. Defina as variáveis de ambiente VITE_FIREBASE_* (ex.: no build do CI).
//
// Enquanto os valores estiverem como "COLE_...", o app mostra instruções na
// tela de login em vez de tentar autenticar.

const env = import.meta.env;

// Usamos || (e não ??) de propósito: no GitHub Actions, um secret inexistente
// vira string vazia (""), que deve cair no valor real abaixo.
export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyB3e64sVPXnZAzbv_MnyQS92KGo_q-hGa0',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'testefable.firebaseapp.com',
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'testefable',
  storageBucket:
    env.VITE_FIREBASE_STORAGE_BUCKET || 'testefable.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '349621014925',
  appId:
    env.VITE_FIREBASE_APP_ID || '1:349621014925:web:5b46278d1f2edcea7dedc4',
};

export const isFirebaseConfigured = !firebaseConfig.apiKey.startsWith('COLE_');
