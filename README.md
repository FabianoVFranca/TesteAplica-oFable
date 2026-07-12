# Treino & Medidas

App frontend (React + Vite + TypeScript) para acompanhar treinos de academia e a evolução das medidas corporais. Roda no navegador, é hospedado no GitHub Pages e usa o Firebase (Auth + Firestore) como backend gerenciado, com login por conta Google e sincronização entre dispositivos.

## Funcionalidades

- **Login** com conta Google (Firebase Auth). Os dados ficam salvos por usuário no Firestore, com cache offline para usar na academia sem sinal.
- **Treino**
  - Criar treinos com exercícios de musculação (séries, reps, peso, descanso) e de cardio (duração e distância, ex.: corrida).
  - Iniciar uma sessão e ajustar os valores durante o treino (progressão de carga).
  - Timer de descanso em tela cheia com aviso sonoro e vibração ao terminar (musculação).
  - Ao finalizar, a sessão é salva no histórico e o app pergunta se você quer atualizar o template com os novos valores.
  - Histórico de sessões com detalhes e exportação em JSON.
- **Medidas**
  - Perfil (sexo, altura, nascimento, peso, atividade) pedido uma única vez.
  - Cálculo automático do percentual de gordura corporal pela fórmula da Marinha dos EUA.
  - Cartão de metas de dieta: calorias e macronutrientes calculados a partir do perfil.
  - Gráficos de evolução (Recharts) de gordura corporal e peso, com indicador de tendência.
  - Backup: exportar/importar todos os dados em JSON.

## Configurar o Firebase

1. Crie um projeto em [console.firebase.google.com](https://console.firebase.google.com).
2. Em **Authentication → Sign-in method**, ative o provedor **Google**.
3. Em **Authentication → Settings → Authorized domains**, adicione `localhost` e `<seu-usuario>.github.io`.
4. Crie um banco **Firestore** (modo produção).
5. Publique as regras do arquivo [`firestore.rules`](firestore.rules) (Firestore → Rules → colar → Publish).
6. Em **Project settings**, adicione um app **Web** e copie o `firebaseConfig`.
7. Cole os valores em [`src/firebase-config.ts`](src/firebase-config.ts) ou defina as variáveis `VITE_FIREBASE_*` (recomendado no CI, veja abaixo).

A `apiKey` do Firebase é pública por design — a segurança dos dados vem das security rules, não de esconder a chave.

## Desenvolvimento

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Deploy no GitHub Pages

1. Crie um repositório no GitHub e faça push do código na branch `main`.
2. Em **Settings → Pages**, defina o **Source** como **GitHub Actions**.
3. O workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) faz o build e publica automaticamente. Ele usa o nome do repositório como `base` do Vite (via `VITE_BASE`).
4. Em **Settings → Secrets and variables → Actions**, crie os secrets `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID` e `VITE_FIREBASE_APP_ID` (o workflow os injeta no build).
5. O app ficará em `https://<seu-usuario>.github.io/<nome-do-repo>/`.

> Para rodar o build local com o mesmo base do Pages: `VITE_BASE=/<nome-do-repo>/ npm run build`.

As decisões de design e os guardrails do projeto estão em [GUIDELINES.md](GUIDELINES.md).
