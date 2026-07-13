# Guidelines e Guardrails — App de Treino e Medidas

Documento de decisões de design. Toda mudança futura deve respeitar estas regras, ou atualizar este arquivo primeiro.

## Visão geral

Aplicação frontend estática (SPA) hospedada no GitHub Pages, com login por conta Google e duas páginas:

1. **Treino** — criar treinos pré-definidos (templates) com exercícios de musculação e de cardio (corrida etc.), executar sessões (timer de descanso na musculação; duração/distância no cardio) e salvar o histórico de sessões.
2. **Medidas** — registrar medidas corporais, ver em gráficos a evolução do percentual de gordura corporal (fórmula da Marinha dos EUA) e consultar as metas de dieta (calorias e macronutrientes) calculadas a partir do perfil.

Os dados são salvos por usuário no Firestore (nuvem), com cache offline para uso na academia sem sinal.

## Decisões técnicas (guardrails)

| Decisão | Escolha | Motivo |
| --- | --- | --- |
| Stack | React 18 + Vite + TypeScript | Escolha do usuário; deploy via GitHub Actions |
| Roteamento | `HashRouter` (react-router-dom) | Evita 404 no refresh do GitHub Pages sem precisar de hack de `404.html` |
| Autenticação | Firebase Auth com Google via `signInWithPopup` | Redirect quebra no github.io por bloqueio de cookies de terceiros |
| Persistência | Firestore por usuário (`users/{uid}` + subcoleções) com cache offline | Sincroniza entre dispositivos; funciona offline na academia |
| Backup | Exportar/importar JSON | Continua disponível como backup manual e migração |
| Gráficos | Recharts | Biblioteca declarativa padrão para React, ideal para poucos pontos de dados |
| Estilo | CSS puro com variáveis (tema escuro, mobile-first) | App usado na academia pelo celular; sem dependência de framework CSS |
| Deploy | GitHub Actions (`actions/deploy-pages@v4`) publicando `dist/` | Fluxo oficial recomendado pela Vite |
| `base` no `vite.config.ts` | `'/<nome-do-repo>/'` | Obrigatório para assets funcionarem em `usuario.github.io/<repo>/` |
| Idioma da UI | Português (pt-BR) | Usuário brasileiro |

### Regras que NÃO devem ser violadas

- **Nunca** rodar servidor próprio: backend apenas via serviço gerenciado (Firebase). Toda a lógica roda no navegador.
- **Nunca** ler/gravar dados de outro usuário: caminho sempre sob `users/{uid}` e protegido por security rules (`request.auth.uid == userId`).
- A config do Firebase (`apiKey` etc.) é pública por design; a segurança vem das security rules, não de esconder a chave.
- Dados versionados: `schemaVersion` no doc do usuário para permitir migração futura.
- Nenhuma sessão de treino concluída pode ser sobrescrita ou apagada silenciosamente.
- **Progressão automática**: ao finalizar uma sessão, o template é atualizado automaticamente com pesos, reps, nº de séries e dados de cardio da sessão — assim o próximo treino já começa dos últimos valores (decisão do usuário em 12/07/2026, substitui o confirm antigo).

## Armazenamento no Firestore

```
users/{uid}                       // doc: { schemaVersion, profile }
users/{uid}/templates/{id}        // um doc por WorkoutTemplate
users/{uid}/sessions/{id}         // um doc por WorkoutSession
users/{uid}/measurements/{id}     // um doc por Measurement
users/{uid}/foodLogs/{YYYY-MM-DD} // um doc por dia de alimentação (FoodDayLog)
users/{uid}/customFoods/{id}      // alimentos criados pelo usuário (CustomFood)
users/{uid}/customExercises/{id}  // exercícios criados pelo usuário (CustomExercise)
users/{uid}/todos/{id}            // compromissos da agenda (TodoItem)
```

Subcoleções (em vez de um único doc) porque as sessões acumulam ao longo do tempo e ultrapassariam o limite de 1 MB por documento. O cliente usa `initializeFirestore` com `persistentLocalCache` (offline) e `ignoreUndefinedProperties: true`.

## Modelo de dados

```ts
type ExerciseType = 'strength' | 'cardio';

// Exercício dentro de um template
// Classificação muscular (do catálogo estático em src/exerciseCatalog.ts)
type MuscleGroup = 'peito' | 'costas' | 'ombros' | 'biceps' | 'triceps'
  | 'antebraco' | 'quadriceps' | 'posterior' | 'gluteos' | 'panturrilha'
  | 'core' | 'cardio';

interface MuscleRef { group: MuscleGroup; subgroup: string }

interface ExerciseMuscles {
  primary: MuscleRef;      // grupo mais usado no movimento
  secondary: MuscleRef[];  // auxiliares (ex: supino ativa tríceps e ombro)
}

interface ExerciseTemplate {
  id: string;
  name: string;          // ex: "Supino reto" ou "Corrida na esteira"
  type: ExerciseType;
  muscles?: ExerciseMuscles; // snapshot do catálogo (ou escolha manual)
  // musculação
  sets: number;
  reps: number;
  restSeconds: number;
  weight?: number;       // kg (sugestão / último peso)
  // cardio
  durationMin?: number;  // duração planejada
  distanceKm?: number;   // distância planejada (opcional)
}

interface WorkoutTemplate {
  id: string;
  name: string;
  exercises: ExerciseTemplate[];
  createdAt: string;     // ISO 8601
  updatedAt: string;
}

// Sessão executada (histórico)
interface SessionExercise {
  exerciseId: string;
  name: string;
  type: ExerciseType;
  muscles?: ExerciseMuscles; // copiado do template ao iniciar a sessão
  restSeconds: number;
  sets: {                // musculação (vazio no cardio)
    plannedReps: number;
    actualReps: number | null;
    weight: number | null;
    completedAt: string | null;
  }[];
  // cardio (realizado)
  durationMin?: number | null;
  distanceKm?: number | null;
  completedAt?: string | null;
}

interface WorkoutSession {
  id: string;
  templateId: string;
  templateName: string;  // snapshot do nome na época
  startedAt: string;
  finishedAt: string | null;
  exercises: SessionExercise[];
  notes?: string;
}

interface Measurement {
  id: string;
  date: string;          // ISO 8601
  weightKg: number;
  heightCm: number;
  neckCm: number;
  waistCm: number;
  hipCm?: number;        // obrigatório apenas para sexo feminino
  bodyFatPercent: number;
}

type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active';

// Perfil (gordura corporal + metas de dieta)
interface Profile {
  sex: 'male' | 'female';
  heightCm: number;
  birthDate?: string;       // ISO date, para idade
  weightKg?: number;        // peso atual de referência (fallback do cálculo de dieta)
  activityLevel?: ActivityLevel;
  deficitPercent?: number;  // déficit calórico alvo (default 25)
}

interface AppData {
  schemaVersion: 2;
  profile: Profile | null;
  templates: WorkoutTemplate[];
  sessions: WorkoutSession[];
  measurements: Measurement[];
  foodLogs: FoodDayLog[];
  customFoods: CustomFood[];
  customExercises: CustomExercise[];
  todos: TodoItem[];
}
```

Migração v1 -> v2: exercícios sem `type` viram `type: 'strength'`.

## Fórmula da gordura corporal (US Navy)

Com medidas em centímetros e log na base 10:

- Homem: `%BF = 495 / (1.0324 - 0.19077*log10(cintura - pescoço) + 0.15456*log10(altura)) - 450`
- Mulher: `%BF = 495 / (1.29579 - 0.35004*log10(cintura + quadril - pescoço) + 0.22100*log10(altura)) - 450`

## Metas de dieta

Base científica (pesquisa 2026): perda segura de 0,5–1% do peso/semana; proteína 1,6–2,2 g/kg em déficit para preservar músculo; déficit de 500–750 kcal/dia; piso de 1500 kcal (homem) / 1200 kcal (mulher) sem acompanhamento médico.

- **Objetivo do usuário** (`Profile.goal`): perder (déficit %), manter (TDEE) ou ganhar peso (superávit % de 5-15). A projeção por peso só aparece no objetivo "perder".
- **Macros**: padrão por g/kg (proteína 1,8, gordura 0,7, carbo no resto) ou, se o usuário configurar, por **percentual das calorias** (`Profile.macroPercents`, soma deve dar 100%).

- **BMR com %BF conhecido** (preferido, da última medição): Katch-McArdle `370 + 21.6 × massa magra (kg)` — duas pessoas de 100 kg com 10% e 30% de gordura têm gastos diferentes, pois a massa magra é o que mais consome energia.
- **BMR sem %BF** (fallback, Mifflin-St Jeor): homem `10*kg + 6.25*cm - 5*idade + 5`; mulher `... - 161`.
- **Projeção por peso**: assume massa magra preservada (treino + proteína alta), então o %BF projetado cai junto com o peso.
- **TDEE** = BMR × fator de atividade: sedentário 1.2, leve 1.375, moderado 1.55, ativo 1.725.
- **Calorias alvo** = TDEE × (1 − déficit%), respeitando o piso de segurança.
- **Proteína** = 1,8 g/kg; **Gordura** = 0,7 g/kg; **Carboidrato** = restante das calorias.
- **Perda estimada/semana** = (déficit diário × 7) ÷ 7700 kcal por kg de gordura.

## Fluxos principais

### Login

1. Ao abrir, se não autenticado, mostra a tela de login com "Entrar com Google" (`signInWithPopup`).
2. Autenticado, o app carrega os dados do usuário do Firestore (com cache offline) e libera as páginas.
3. Botão "Sair" no cabeçalho. Se houver dados antigos no `localStorage`, o app oferece importá-los para a conta.

### Página Dieta (alimentação)

- **Fontes de alimentos**: tabela TACO (NEPA/UNICAMP) embutida em `src/tacoFoods.ts` (~600 alimentos brasileiros, por 100 g; busca local, offline, sem limite) + os alimentos próprios do usuário (`CustomFood`, coleção `customFoods`). Não há busca online de produtos embalados.
- **Registro**: um doc por dia (`FoodDayLog`, id = `YYYY-MM-DD`) com a lista de alimentos (`FoodEntry`: nome, fonte, gramas e macros por 100 g). Totais do dia comparados com as metas (barras de progresso; passa da meta = amarelo).
- **Gasto do dia**: além das metas, o Progresso do dia mostra o gasto estimado (TDEE do perfil + calorias de treino registradas no relógio naquela data, via `src/workoutCalories.ts`) e o saldo consumo − gasto.
- **Recentes**: derivados dos últimos registros (sem armazenamento extra), para adicionar com um toque.

```ts
interface FoodEntry {
  id: string;
  name: string;
  source: 'taco' | 'custom';
  grams: number;    // equivalente em g/ml (base dos totais)
  per100: { kcal: number; proteinG: number; carbsG: number; fatG: number };
  quantity?: number;               // como o usuário digitou
  unit?: 'g' | 'ml' | 'porcao';
}

interface FoodDayLog {
  id: string;   // YYYY-MM-DD
  date: string;
  entries: FoodEntry[];
}

// Alimento criado pelo usuário (reutilizável, aparece na busca)
interface CustomFood {
  id: string;
  name: string;
  per100: FoodPer100;
  unit: 'g' | 'ml';       // base do per100
  portionGrams?: number;  // habilita a unidade "porção"
}
```

### Catálogo de exercícios e estatísticas

- **Catálogo** (`src/exerciseCatalog.ts`): exercícios em pt-BR, curados a partir das bases abertas wger e free-exercise-db, cada um com grupo/subgrupo principal e músculos auxiliares (inclui seção dedicada de tríceps). É estático e embutido no bundle (funciona offline, sem API). O filtro por grupo mostra tanto exercícios em que o grupo é principal quanto os compostos que o ativam como auxiliar (principais primeiro).
- **Exercícios próprios** (`CustomExercise`, coleção `customExercises`): qualquer exercício de nome livre que não exista no catálogo é registrado automaticamente ao salvar o treino ou finalizar a sessão, passando a aparecer no seletor (com selo "meu exercício") para treinos futuros.
- **Seleção**: no editor de treino e na sessão ativa, o usuário busca por nome e filtra por grupo muscular; ao escolher, o exercício ganha o snapshot `muscles`. Exercícios antigos são casados por nome (normalizando acentos) na exibição das estatísticas.
- **Sessão ativa** (`src/components/SessionRunner.tsx`): permite ajustar séries (+/−), adicionar ou remover exercícios no meio do treino e registrar calorias do relógio (cardio e musculação). Ao finalizar, o treino é sincronizado: progressão de carga/reps/séries, exercícios adicionados entram no card e os removidos saem.
- **Aba Stats** (`src/components/StatsView.tsx`): calculada só das sessões finalizadas, com período de 4 semanas / 3 meses / tudo. Mostra dias treinados por grupo muscular (principal vs. auxiliar), dias/minutos de cardio, e recordes por exercício (maior carga e mais reps, com data). Apenas séries concluídas contam.

### Página Agenda (to-dos)

- **Compromissos** (`TodoItem`, coleção `todos`): título, data (`YYYY-MM-DD`), horário opcional, notas e estado concluído.
- **Visões** (`src/pages/AgendaPage.tsx`): "Dia" (seletor de data, formulário e lista ordenada por horário) e "Semana" (segunda a domingo da semana atual, com navegação e atalho para adicionar no dia).

### Robustez no celular (decisões de auditoria)

- **Rascunho de sessão**: a sessão ativa é salva no `localStorage` (chave `treino-draft-{uid}`) a cada mudança; ao voltar, o app oferece "Retomar treino". Limpo ao finalizar ou cancelar.
- **Batches do Firestore**: `replaceAll` (import de backup) divide as operações em lotes de 450 (limite do `writeBatch` é 500).
- **Áudio**: AudioContext compartilhado (`src/audio.ts`) criado/resumido no gesto de concluir série; sem isso, navegadores mobile bloqueiam o som do timer.
- **Wake lock**: durante a sessão, o app pede para manter a tela acesa (quando suportado).

### Página Treino

1. **Aba "Meus treinos"**: lista de templates; criar/editar/excluir template (nome do treino + lista de exercícios com nome, séries, reps e descanso).
2. **Aba "Sessão"**: escolher um template e iniciar sessão. Para cada série: campo de peso e reps (pré-preenchidos com o planejado/último usado), botão de concluir série que dispara o **timer de descanso** com aviso sonoro e visual ao terminar. O usuário pode editar peso/reps livremente durante a sessão (progressão de carga).
3. **Finalizar treino**: sessão é salva no histórico (`sessions`); se houve mudanças, perguntar se quer atualizar o template com os novos valores.
4. **Aba "Histórico"**: lista de sessões passadas com detalhes; botão de exportar tudo em JSON.

### Página Medidas

1. Perfil (pedido uma vez): sexo, altura, data de nascimento, peso atual, nível de atividade e déficit alvo.
2. Formulário: obrigatórios (marcados com *) são data, peso, pescoço e cintura — mais quadril para mulher (exigência da fórmula da Marinha por sexo). Ombro, peito, braço, perna (e quadril para homem) são opcionais. Cálculo automático do %BF ao salvar; botão desabilitado enquanto faltar campo obrigatório.
3. Cartão "Metas de dieta": calorias e macros calculados do perfil (usa o peso da última medição quando existir).
4. Gráficos (Recharts): linha do %BF e do peso ao longo do tempo, com indicação de tendência (subiu/desceu vs. registro anterior).
5. Lista dos registros com opção de excluir.

### Export / Import

- Botão "Exportar dados": baixa `dieta-treino-backup-YYYY-MM-DD.json` com o `AppData` completo.
- Botão "Importar dados": lê um JSON de backup e substitui/mescla os dados (com confirmação).

## UX / Design

- Mobile-first: o app será usado no celular durante o treino.
- Tema escuro por padrão, botões grandes para tocar com a mão suada.
- Timer de descanso em destaque (tela cheia ou barra fixa), com contagem regressiva, som e vibração (quando suportado).
- Navegação inferior fixa com as duas páginas: "Treino" e "Medidas".
