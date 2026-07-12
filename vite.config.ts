import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serve o app em https://<usuario>.github.io/<repo>/
// Ajuste o nome do repositorio abaixo (ou defina a env VITE_BASE no build).
// Ex.: para o repo "dieta-e-treino" -> '/dieta-e-treino/'
const base = process.env.VITE_BASE ?? '/dieta-e-treino/';

export default defineConfig({
  base,
  plugins: [react()],
});
