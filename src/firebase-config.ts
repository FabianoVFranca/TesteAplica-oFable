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

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY ?? 'COLE_SUA_API_KEY',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN ?? 'COLE_SEU_PROJETO.firebaseapp.com',
  projectId: env.VITE_FIREBASE_PROJECT_ID ?? 'COLE_SEU_PROJECT_ID',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET ?? 'COLE_SEU_PROJETO.appspot.com',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? 'COLE_SEU_SENDER_ID',
  appId: env.VITE_FIREBASE_APP_ID ?? 'COLE_SEU_APP_ID',
};

export const isFirebaseConfigured = !firebaseConfig.apiKey.startsWith('COLE_');
