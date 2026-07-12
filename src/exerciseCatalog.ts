import type {
  ExerciseMuscles,
  ExerciseType,
  MuscleGroup,
  MuscleRef,
} from './types';

// Catálogo curado a partir de bases abertas (wger.de e free-exercise-db),
// que classificam cada exercício por músculo primário e secundários.

export interface CatalogExercise {
  id: string;
  name: string;
  type: ExerciseType;
  primary: MuscleRef;
  secondary: MuscleRef[];
}

export const MUSCLE_GROUP_LABELS: Record<MuscleGroup, string> = {
  peito: 'Peito',
  costas: 'Costas',
  ombros: 'Ombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  antebraco: 'Antebraço',
  quadriceps: 'Quadríceps',
  posterior: 'Posterior de coxa',
  gluteos: 'Glúteos',
  panturrilha: 'Panturrilha',
  core: 'Core/Abdômen',
  cardio: 'Cardio',
};

// Referências curtas reutilizadas
const peitoSup: MuscleRef = { group: 'peito', subgroup: 'peitoral superior' };
const peitoMed: MuscleRef = { group: 'peito', subgroup: 'peitoral médio' };
const peitoInf: MuscleRef = { group: 'peito', subgroup: 'peitoral inferior' };
const lats: MuscleRef = { group: 'costas', subgroup: 'latíssimo (dorsal)' };
const trapezio: MuscleRef = { group: 'costas', subgroup: 'trapézio' };
const romboides: MuscleRef = { group: 'costas', subgroup: 'romboides' };
const lombar: MuscleRef = { group: 'costas', subgroup: 'lombar (eretores)' };
const deltAnt: MuscleRef = { group: 'ombros', subgroup: 'deltoide anterior' };
const deltLat: MuscleRef = { group: 'ombros', subgroup: 'deltoide lateral' };
const deltPost: MuscleRef = { group: 'ombros', subgroup: 'deltoide posterior' };
const bicepsRef: MuscleRef = { group: 'biceps', subgroup: 'cabeça longa/curta' };
const braquial: MuscleRef = { group: 'biceps', subgroup: 'braquial/braquiorradial' };
const tricepsRef: MuscleRef = { group: 'triceps', subgroup: 'cabeças lateral/longa' };
const antebraco: MuscleRef = { group: 'antebraco', subgroup: 'flexores/extensores' };
const quadRef: MuscleRef = { group: 'quadriceps', subgroup: 'vasto/reto femoral' };
const isquios: MuscleRef = { group: 'posterior', subgroup: 'isquiotibiais' };
const gluteoMax: MuscleRef = { group: 'gluteos', subgroup: 'glúteo máximo' };
const gluteoMed: MuscleRef = { group: 'gluteos', subgroup: 'glúteo médio' };
const gastro: MuscleRef = { group: 'panturrilha', subgroup: 'gastrocnêmio' };
const soleo: MuscleRef = { group: 'panturrilha', subgroup: 'sóleo' };
const retoAbd: MuscleRef = { group: 'core', subgroup: 'reto abdominal' };
const obliquos: MuscleRef = { group: 'core', subgroup: 'oblíquos' };
const coreProf: MuscleRef = { group: 'core', subgroup: 'transverso/estabilizadores' };
const cardioGeral: MuscleRef = { group: 'cardio', subgroup: 'aeróbico geral' };

function ex(
  id: string,
  name: string,
  primary: MuscleRef,
  secondary: MuscleRef[] = [],
  type: ExerciseType = 'strength',
): CatalogExercise {
  return { id, name, type, primary, secondary };
}

export const EXERCISE_CATALOG: CatalogExercise[] = [
  // ===== PEITO =====
  ex('supino-reto-barra', 'Supino reto (barra)', peitoMed, [tricepsRef, deltAnt]),
  ex('supino-reto-halteres', 'Supino reto (halteres)', peitoMed, [tricepsRef, deltAnt]),
  ex('supino-inclinado-barra', 'Supino inclinado (barra)', peitoSup, [tricepsRef, deltAnt]),
  ex('supino-inclinado-halteres', 'Supino inclinado (halteres)', peitoSup, [tricepsRef, deltAnt]),
  ex('supino-declinado', 'Supino declinado', peitoInf, [tricepsRef, deltAnt]),
  ex('supino-maquina', 'Supino máquina', peitoMed, [tricepsRef, deltAnt]),
  ex('crucifixo-halteres', 'Crucifixo (halteres)', peitoMed, [deltAnt]),
  ex('crucifixo-inclinado', 'Crucifixo inclinado', peitoSup, [deltAnt]),
  ex('crucifixo-maquina', 'Crucifixo máquina (peck deck)', peitoMed, [deltAnt]),
  ex('crossover-polia-alta', 'Crossover polia alta', peitoInf, [deltAnt]),
  ex('crossover-polia-baixa', 'Crossover polia baixa', peitoSup, [deltAnt]),
  ex('flexao-de-braco', 'Flexão de braço', peitoMed, [tricepsRef, deltAnt, coreProf]),
  ex('mergulho-paralelas-peito', 'Mergulho nas paralelas (peito)', peitoInf, [tricepsRef, deltAnt]),
  ex('pullover-halter', 'Pullover (halter)', peitoMed, [lats, tricepsRef]),

  // ===== COSTAS =====
  ex('barra-fixa-pronada', 'Barra fixa (pegada pronada)', lats, [bicepsRef, romboides]),
  ex('barra-fixa-supinada', 'Barra fixa (pegada supinada)', lats, [bicepsRef]),
  ex('puxada-alta-aberta', 'Puxada alta (pegada aberta)', lats, [bicepsRef, romboides]),
  ex('puxada-alta-triangulo', 'Puxada alta (triângulo)', lats, [bicepsRef]),
  ex('puxada-supinada', 'Puxada supinada', lats, [bicepsRef]),
  ex('remada-curvada-barra', 'Remada curvada (barra)', lats, [romboides, bicepsRef, lombar]),
  ex('remada-baixa-cabo', 'Remada baixa (cabo/triângulo)', romboides, [lats, bicepsRef]),
  ex('remada-unilateral-halter', 'Remada unilateral (serrote)', lats, [romboides, bicepsRef]),
  ex('remada-cavalinho', 'Remada cavalinho (T-bar)', romboides, [lats, bicepsRef]),
  ex('remada-maquina', 'Remada máquina', romboides, [lats, bicepsRef]),
  ex('levantamento-terra', 'Levantamento terra', lombar, [gluteoMax, isquios, trapezio, antebraco]),
  ex('hiperextensao-lombar', 'Hiperextensão lombar (banco romano)', lombar, [gluteoMax, isquios]),
  ex('encolhimento-ombros', 'Encolhimento de ombros (barra/halteres)', trapezio, [antebraco]),
  ex('face-pull', 'Face pull', deltPost, [romboides, trapezio]),
  ex('pull-down-braco-reto', 'Pulldown de braço reto', lats, [tricepsRef]),

  // ===== OMBROS =====
  ex('desenvolvimento-militar-barra', 'Desenvolvimento militar (barra)', deltAnt, [tricepsRef, deltLat, coreProf]),
  ex('desenvolvimento-halteres', 'Desenvolvimento (halteres)', deltAnt, [tricepsRef, deltLat]),
  ex('desenvolvimento-arnold', 'Desenvolvimento Arnold', deltAnt, [deltLat, tricepsRef]),
  ex('desenvolvimento-maquina', 'Desenvolvimento máquina', deltAnt, [tricepsRef, deltLat]),
  ex('elevacao-lateral', 'Elevação lateral', deltLat, [trapezio]),
  ex('elevacao-lateral-cabo', 'Elevação lateral no cabo', deltLat, [trapezio]),
  ex('elevacao-frontal', 'Elevação frontal', deltAnt, []),
  ex('crucifixo-inverso', 'Crucifixo inverso (posterior)', deltPost, [romboides, trapezio]),
  ex('remada-alta', 'Remada alta', deltLat, [trapezio, bicepsRef]),

  // ===== BÍCEPS =====
  ex('rosca-direta-barra', 'Rosca direta (barra)', bicepsRef, [antebraco]),
  ex('rosca-alternada-halteres', 'Rosca alternada (halteres)', bicepsRef, [antebraco]),
  ex('rosca-martelo', 'Rosca martelo', braquial, [antebraco, bicepsRef]),
  ex('rosca-scott', 'Rosca Scott (banco)', bicepsRef, [antebraco]),
  ex('rosca-concentrada', 'Rosca concentrada', bicepsRef, []),
  ex('rosca-cabo', 'Rosca no cabo', bicepsRef, [antebraco]),
  ex('rosca-inversa', 'Rosca inversa', antebraco, [braquial]),

  // ===== TRÍCEPS =====
  ex('triceps-polia-barra', 'Tríceps na polia (barra)', tricepsRef, []),
  ex('triceps-polia-corda', 'Tríceps na polia (corda)', tricepsRef, []),
  ex('triceps-testa', 'Tríceps testa (barra W)', tricepsRef, []),
  ex('triceps-frances', 'Tríceps francês (halter)', tricepsRef, []),
  ex('triceps-coice', 'Tríceps coice (kickback)', tricepsRef, []),
  ex('mergulho-banco', 'Mergulho no banco', tricepsRef, [peitoInf, deltAnt]),
  ex('supino-fechado', 'Supino fechado', tricepsRef, [peitoMed, deltAnt]),

  // ===== QUADRÍCEPS =====
  ex('agachamento-livre', 'Agachamento livre (barra)', quadRef, [gluteoMax, isquios, lombar, coreProf]),
  ex('agachamento-frontal', 'Agachamento frontal', quadRef, [gluteoMax, coreProf]),
  ex('agachamento-smith', 'Agachamento no Smith', quadRef, [gluteoMax, isquios]),
  ex('agachamento-goblet', 'Agachamento goblet', quadRef, [gluteoMax, coreProf]),
  ex('agachamento-bulgaro', 'Agachamento búlgaro', quadRef, [gluteoMax, gluteoMed, isquios]),
  ex('leg-press', 'Leg press', quadRef, [gluteoMax, isquios]),
  ex('hack-machine', 'Agachamento hack', quadRef, [gluteoMax]),
  ex('cadeira-extensora', 'Cadeira extensora', quadRef, []),
  ex('afundo-caminhando', 'Afundo caminhando (halteres)', quadRef, [gluteoMax, gluteoMed, isquios]),
  ex('afundo-fixo', 'Afundo fixo (avanço)', quadRef, [gluteoMax, isquios]),
  ex('subida-caixa', 'Subida na caixa (step-up)', quadRef, [gluteoMax, gluteoMed]),

  // ===== POSTERIOR DE COXA =====
  ex('terra-romeno', 'Levantamento terra romeno (RDL)', isquios, [gluteoMax, lombar, antebraco]),
  ex('stiff', 'Stiff (pernas semirrígidas)', isquios, [gluteoMax, lombar]),
  ex('cadeira-flexora', 'Cadeira flexora', isquios, []),
  ex('mesa-flexora', 'Mesa flexora', isquios, [gastro]),
  ex('flexora-em-pe', 'Flexora em pé (unilateral)', isquios, []),
  ex('good-morning', 'Good morning', isquios, [lombar, gluteoMax]),
  ex('nordic-curl', 'Nordic curl', isquios, [gastro]),

  // ===== GLÚTEOS =====
  ex('hip-thrust', 'Hip thrust (elevação pélvica)', gluteoMax, [isquios, quadRef]),
  ex('elevacao-pelvica-solo', 'Elevação pélvica no solo', gluteoMax, [isquios]),
  ex('coice-gluteo-cabo', 'Coice de glúteo (cabo/máquina)', gluteoMax, [isquios]),
  ex('abducao-quadril', 'Abdução de quadril (máquina)', gluteoMed, []),
  ex('agachamento-sumô', 'Agachamento sumô', gluteoMax, [quadRef, isquios]),

  // ===== PANTURRILHA =====
  ex('panturrilha-em-pe', 'Panturrilha em pé', gastro, [soleo]),
  ex('panturrilha-sentado', 'Panturrilha sentado', soleo, [gastro]),
  ex('panturrilha-leg-press', 'Panturrilha no leg press', gastro, [soleo]),

  // ===== CORE =====
  ex('prancha', 'Prancha', coreProf, [retoAbd, obliquos]),
  ex('prancha-lateral', 'Prancha lateral', obliquos, [coreProf]),
  ex('abdominal-supra', 'Abdominal supra (crunch)', retoAbd, []),
  ex('abdominal-infra', 'Elevação de pernas', retoAbd, [coreProf]),
  ex('abdominal-roldana', 'Abdominal na roldana (cabo)', retoAbd, [obliquos]),
  ex('abdominal-bicicleta', 'Abdominal bicicleta', obliquos, [retoAbd]),
  ex('dead-bug', 'Dead bug', coreProf, [retoAbd]),
  ex('bird-dog', 'Bird dog', coreProf, [lombar, gluteoMax]),
  ex('ab-wheel', 'Roda abdominal (ab wheel)', retoAbd, [coreProf, lats]),
  ex('russian-twist', 'Russian twist', obliquos, [retoAbd]),
  ex('mountain-climber', 'Mountain climber', coreProf, [retoAbd, quadRef]),

  // ===== CARDIO =====
  ex('corrida-esteira', 'Corrida na esteira', cardioGeral, [quadRef, isquios, gastro], 'cardio'),
  ex('corrida-rua', 'Corrida na rua', cardioGeral, [quadRef, isquios, gastro], 'cardio'),
  ex('caminhada-inclinada', 'Caminhada inclinada (esteira)', cardioGeral, [gluteoMax, gastro], 'cardio'),
  ex('caminhada', 'Caminhada', cardioGeral, [], 'cardio'),
  ex('bike-ergometrica', 'Bicicleta ergométrica', cardioGeral, [quadRef], 'cardio'),
  ex('bike-rua', 'Bicicleta (rua)', cardioGeral, [quadRef], 'cardio'),
  ex('eliptico', 'Elíptico', cardioGeral, [quadRef, gluteoMax], 'cardio'),
  ex('escada-simulador', 'Simulador de escada', cardioGeral, [gluteoMax, quadRef], 'cardio'),
  ex('remo-ergometro', 'Remo (ergômetro)', cardioGeral, [lats, quadRef, lombar], 'cardio'),
  ex('pular-corda', 'Pular corda', cardioGeral, [gastro], 'cardio'),
  ex('natacao', 'Natação', cardioGeral, [lats, deltAnt], 'cardio'),
  ex('hiit-intervalado', 'HIIT intervalado', cardioGeral, [quadRef], 'cardio'),
];

export function musclesOf(catalogExercise: CatalogExercise): ExerciseMuscles {
  return {
    primary: catalogExercise.primary,
    secondary: catalogExercise.secondary,
  };
}

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const byNormalizedName = new Map(
  EXERCISE_CATALOG.map((e) => [normalize(e.name), e]),
);

/**
 * Tenta casar um exercício (ex.: registrado antes do catálogo existir)
 * com uma entrada do catálogo pelo nome.
 */
export function matchCatalogByName(name: string): CatalogExercise | undefined {
  const n = normalize(name);
  const exact = byNormalizedName.get(n);
  if (exact) return exact;
  // busca por inclusão (ex.: "Supino reto" casa com "Supino reto (barra)")
  for (const [key, entry] of byNormalizedName) {
    if (key.includes(n) || n.includes(key)) return entry;
  }
  return undefined;
}

export function searchCatalog(
  query: string,
  group: MuscleGroup | 'todos',
): CatalogExercise[] {
  const q = normalize(query);
  return EXERCISE_CATALOG.filter((e) => {
    if (group !== 'todos' && e.primary.group !== group) return false;
    if (q && !normalize(e.name).includes(q)) return false;
    return true;
  });
}
