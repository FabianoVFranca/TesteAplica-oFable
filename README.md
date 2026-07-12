# Treino & Medidas

App para acompanhar treinos, alimentação e medidas corporais. React + Vite + TypeScript, hospedado no GitHub Pages, com login Google e dados por usuário no Firestore (funciona offline na academia).

**App no ar:** https://FabianoVFranca.github.io/TesteAplica-oFable/

## Páginas

- **Treino**: cards de treino (musculação e cardio separados), catálogo de ~130 exercícios com grupos musculares, sessão com timer de descanso, histórico e estatísticas (dias por grupo muscular e recordes).
- **Dieta**: registro diário de alimentos (tabela TACO embutida + Open Food Facts para embalados) com barras de progresso contra as metas.
- **Medidas**: gordura corporal (fórmula da Marinha), gráficos de evolução por medida e metas de calorias/macros por massa magra (Katch-McArdle).

## Rodar localmente

```bash
npm install
npm run dev
```

## Configuração do Firebase

1. Crie um projeto em [console.firebase.google.com](https://console.firebase.google.com).
2. **Authentication → Sign-in method**: ative o provedor **Google**.
3. **Authentication → Settings → Authorized domains**: adicione `localhost` e `<seu-usuario>.github.io`.
4. Crie o **Firestore** (modo produção) e publique as regras de [`firestore.rules`](firestore.rules).
5. **Project settings → Your apps**: registre um app Web e cole a config em [`src/firebase-config.ts`](src/firebase-config.ts).

A `apiKey` do Firebase é pública por design — a segurança vem das security rules.

### IA para importar planos de treino (opcional)

O botão "Criar cards a partir de um texto (IA)" usa o **Gemini via Firebase AI Logic**:

1. No console do Firebase, abra **AI Logic** (seção Build) e clique em **Get started**.
2. Escolha **Gemini Developer API** (tem camada gratuita).

Nenhuma chave vai para o código. Sem essa ativação o app funciona normalmente; apenas o botão de IA avisa que o serviço não está ativo.

## Deploy no GitHub Pages

Push na `main` dispara o workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). Em **Settings → Pages**, o Source deve ser **GitHub Actions**.

## Documentos

- [GUIDELINES.md](GUIDELINES.md) — decisões de arquitetura e guardrails
- [TREINO.md](TREINO.md) — plano de treino sugerido (3 upper / 2 lower)
- [DIETA.md](DIETA.md) — guia de dieta com calorias e macros
