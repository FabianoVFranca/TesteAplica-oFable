import type {
  ExerciseMuscles,
  ExerciseType,
  MuscleGroup,
  MuscleRef,
} from './types';

// Catálogo curado a partir de bases abertas (wger.de e free-exercise-db),
// que classificam cada exercício por músculo primário e secundários.
// Cada exercício traz uma descrição breve de execução.

export interface CatalogExercise {
  id: string;
  name: string;
  description: string;
  type: ExerciseType;
  primary: MuscleRef;
  secondary: MuscleRef[];
}

// O que o seletor devolve ao ser escolhido um exercício (catálogo ou próprio).
export interface PickedExercise {
  name: string;
  type: ExerciseType;
  muscles?: ExerciseMuscles;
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
const tricepsLong: MuscleRef = { group: 'triceps', subgroup: 'cabeça longa' };
const tricepsLat: MuscleRef = { group: 'triceps', subgroup: 'cabeça lateral/medial' };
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
  description: string,
  primary: MuscleRef,
  secondary: MuscleRef[] = [],
  type: ExerciseType = 'strength',
): CatalogExercise {
  return { id, name, description, type, primary, secondary };
}

export const EXERCISE_CATALOG: CatalogExercise[] = [
  // ===== PEITO — superior =====
  ex('supino-inclinado-barra', 'Supino inclinado (barra)', 'Deitado no banco inclinado (30-45°), desça a barra até o peito superior e empurre para cima.', peitoSup, [tricepsRef, deltAnt]),
  ex('supino-inclinado-halteres', 'Supino inclinado (halteres)', 'No banco inclinado, empurre os halteres para cima aproximando-os no topo; desça controlando até a linha do peito.', peitoSup, [tricepsRef, deltAnt]),
  ex('supino-inclinado-smith', 'Supino inclinado no Smith', 'No banco inclinado dentro do Smith, desça a barra guiada até o peito superior e empurre.', peitoSup, [tricepsRef, deltAnt]),
  ex('crucifixo-inclinado', 'Crucifixo inclinado', 'No banco inclinado, abra os halteres em arco com cotovelos semiflexionados e feche por cima do peito.', peitoSup, [deltAnt]),
  ex('crossover-polia-baixa', 'Crossover polia baixa', 'Com as polias embaixo, puxe os cabos de baixo para cima e para frente, juntando as mãos na altura do rosto.', peitoSup, [deltAnt]),
  ex('flexao-declinada', 'Flexão declinada (pés elevados)', 'Flexão com os pés apoiados num banco: desça o peito ao chão e empurre; a inclinação enfatiza o peito superior.', peitoSup, [tricepsRef, deltAnt, coreProf]),

  // ===== PEITO — médio =====
  ex('supino-reto-barra', 'Supino reto (barra)', 'Deitado no banco reto, desça a barra até o meio do peito com escápulas retraídas e empurre até estender os braços.', peitoMed, [tricepsRef, deltAnt]),
  ex('supino-reto-halteres', 'Supino reto (halteres)', 'No banco reto, empurre os halteres para cima e aproxime-os no topo; desça alargando os cotovelos.', peitoMed, [tricepsRef, deltAnt]),
  ex('supino-reto-smith', 'Supino reto no Smith', 'No banco reto dentro do Smith, desça a barra guiada até o peito e empurre para cima.', peitoMed, [tricepsRef, deltAnt]),
  ex('supino-maquina', 'Supino máquina', 'Sentado na máquina, empurre as manoplas à frente até quase estender os cotovelos e volte devagar.', peitoMed, [tricepsRef, deltAnt]),
  ex('crucifixo-halteres', 'Crucifixo (halteres)', 'Deitado, abra os halteres em arco com cotovelos semiflexionados até sentir alongar o peito; feche em cima.', peitoMed, [deltAnt]),
  ex('crucifixo-maquina', 'Crucifixo máquina (peck deck)', 'Sentado com antebraços/mãos nas almofadas, junte os braços à frente apertando o peito e volte controlando.', peitoMed, [deltAnt]),
  ex('crossover-polia-media', 'Crossover polia média', 'Com as polias na altura do ombro, traga os cabos à frente até as mãos se encontrarem na linha do peito.', peitoMed, [deltAnt]),
  ex('flexao-de-braco', 'Flexão de braço', 'Corpo reto em prancha, desça o peito até quase tocar o chão e empurre de volta, sem deixar o quadril cair.', peitoMed, [tricepsRef, deltAnt, coreProf]),
  ex('pullover-halter', 'Pullover (halter)', 'Deitado atravessado no banco, leve o halter de cima do peito para trás da cabeça com braços quase retos e volte.', peitoMed, [lats, tricepsRef]),

  // ===== PEITO — inferior =====
  ex('supino-declinado', 'Supino declinado', 'No banco declinado, desça a barra até o peito inferior e empurre para cima.', peitoInf, [tricepsRef, deltAnt]),
  ex('crucifixo-declinado', 'Crucifixo declinado', 'No banco declinado, abra e feche os halteres em arco sobre o peito inferior.', peitoInf, [deltAnt]),
  ex('crossover-polia-alta', 'Crossover polia alta', 'Com as polias no alto, puxe os cabos para baixo e para frente até as mãos se cruzarem na altura do quadril.', peitoInf, [deltAnt]),
  ex('mergulho-paralelas-peito', 'Mergulho nas paralelas (peito)', 'Nas paralelas, incline o tronco à frente, desça flexionando os cotovelos até alongar o peito e suba.', peitoInf, [tricepsRef, deltAnt]),
  ex('flexao-inclinada', 'Flexão inclinada (mãos elevadas)', 'Flexão com as mãos num banco: desça o peito até o apoio e empurre; mais fácil e enfatiza o peito inferior.', peitoInf, [tricepsRef, deltAnt]),

  // ===== COSTAS — latíssimo =====
  ex('barra-fixa-pronada', 'Barra fixa (pegada pronada)', 'Pendurado com pegada pronada mais aberta que os ombros, puxe o corpo até o queixo passar a barra.', lats, [bicepsRef, romboides]),
  ex('barra-fixa-supinada', 'Barra fixa (pegada supinada)', 'Pendurado com palmas voltadas para você, puxe o peito em direção à barra.', lats, [bicepsRef]),
  ex('puxada-alta-aberta', 'Puxada alta (pegada aberta)', 'Sentado na polia alta, puxe a barra até a parte alta do peito levando os cotovelos para baixo e para trás.', lats, [bicepsRef, romboides]),
  ex('puxada-alta-triangulo', 'Puxada alta (triângulo)', 'Na polia alta com o triângulo (pegada neutra fechada), puxe até o peito mantendo o tronco levemente inclinado.', lats, [bicepsRef]),
  ex('puxada-supinada', 'Puxada supinada', 'Na polia alta com palmas para você, puxe a barra até o peito; envolve mais o bíceps.', lats, [bicepsRef]),
  ex('puxada-neutra', 'Puxada alta (pegada neutra)', 'Na polia alta com barra de pegadas neutras, puxe até o peito com os cotovelos apontando para baixo.', lats, [bicepsRef, romboides]),
  ex('remada-curvada-barra', 'Remada curvada (barra)', 'Tronco inclinado (~45°) e coluna neutra, puxe a barra até a região do umbigo e desça controlando.', lats, [romboides, bicepsRef, lombar]),
  ex('remada-supinada-barra', 'Remada curvada supinada (barra)', 'Igual à remada curvada, mas com palmas para cima: puxe a barra ao abdômen; pega mais dorsal baixo e bíceps.', lats, [bicepsRef, lombar]),
  ex('remada-unilateral-halter', 'Remada unilateral (serrote)', 'Joelho e mão apoiados no banco, puxe o halter até a cintura levando o cotovelo para trás.', lats, [romboides, bicepsRef]),
  ex('pull-down-braco-reto', 'Pulldown de braço reto', 'Em pé na polia alta, com braços quase retos, leve a barra do alto até as coxas contraindo o dorsal.', lats, [tricepsRef]),

  // ===== COSTAS — romboides/meio das costas =====
  ex('remada-baixa-cabo', 'Remada baixa (cabo/triângulo)', 'Sentado na polia baixa, puxe o triângulo até o abdômen juntando as escápulas; não balance o tronco.', romboides, [lats, bicepsRef]),
  ex('remada-cavalinho', 'Remada cavalinho (T-bar)', 'Com o peito apoiado ou tronco inclinado sobre a barra T, puxe o peso ao peito juntando as escápulas.', romboides, [lats, bicepsRef]),
  ex('remada-maquina', 'Remada máquina', 'Peito apoiado na máquina, puxe as manoplas para trás juntando as escápulas e volte devagar.', romboides, [lats, bicepsRef]),
  ex('remada-banco-inclinado', 'Remada no banco inclinado (halteres)', 'Deitado de bruços no banco inclinado, puxe os halteres para cima juntando as escápulas (sem impulso).', romboides, [lats, deltPost, bicepsRef]),
  ex('remada-pegada-aberta-cabo', 'Remada com barra reta (polia baixa)', 'Na polia baixa com barra reta e pegada aberta, puxe ao peito com os cotovelos abertos; foca o meio das costas.', romboides, [deltPost, bicepsRef]),

  // ===== COSTAS — trapézio =====
  ex('encolhimento-ombros', 'Encolhimento de ombros (barra)', 'Em pé segurando a barra, eleve os ombros em direção às orelhas, segure 1 s e desça devagar.', trapezio, [antebraco]),
  ex('encolhimento-halteres', 'Encolhimento de ombros (halteres)', 'Com um halter em cada mão ao lado do corpo, encolha os ombros o mais alto possível e desça controlando.', trapezio, [antebraco]),
  ex('encolhimento-smith', 'Encolhimento no Smith', 'Com a barra guiada do Smith à frente do corpo, encolha os ombros verticalmente sem flexionar os cotovelos.', trapezio, [antebraco]),

  // ===== COSTAS — lombar =====
  ex('levantamento-terra', 'Levantamento terra', 'Com a barra no chão, pegue com a coluna neutra e levante estendendo quadril e joelhos ao mesmo tempo.', lombar, [gluteoMax, isquios, trapezio, antebraco]),
  ex('hiperextensao-lombar', 'Hiperextensão lombar (banco romano)', 'Quadril apoiado no banco romano, desça o tronco e suba até alinhar com as pernas, sem hiperestender.', lombar, [gluteoMax, isquios]),
  ex('extensao-lombar-maquina', 'Extensão lombar na máquina', 'Sentado na máquina, empurre o encosto para trás estendendo a coluna de forma controlada.', lombar, [gluteoMax]),
  ex('superman', 'Superman (solo)', 'Deitado de bruços, eleve braços e pernas do chão ao mesmo tempo, segure 2 s e desça.', lombar, [gluteoMax, deltPost]),

  // ===== OMBROS — deltoide anterior =====
  ex('desenvolvimento-militar-barra', 'Desenvolvimento militar (barra)', 'Em pé, empurre a barra da altura das clavículas até acima da cabeça, travando o core.', deltAnt, [tricepsRef, deltLat, coreProf]),
  ex('desenvolvimento-halteres', 'Desenvolvimento (halteres)', 'Sentado, empurre os halteres da altura das orelhas até estender os braços acima da cabeça.', deltAnt, [tricepsRef, deltLat]),
  ex('desenvolvimento-arnold', 'Desenvolvimento Arnold', 'Comece com palmas viradas para você e gire-as para frente enquanto empurra os halteres para cima.', deltAnt, [deltLat, tricepsRef]),
  ex('desenvolvimento-maquina', 'Desenvolvimento máquina', 'Sentado na máquina, empurre as manoplas para cima até quase estender os cotovelos e desça devagar.', deltAnt, [tricepsRef, deltLat]),
  ex('desenvolvimento-smith', 'Desenvolvimento no Smith', 'Sentado sob a barra guiada, desça até a altura do queixo e empurre para cima; bom para progredir carga com segurança.', deltAnt, [tricepsRef, deltLat]),
  ex('elevacao-frontal', 'Elevação frontal', 'Em pé, eleve os halteres à frente até a altura dos ombros com os braços quase retos e desça controlando.', deltAnt, []),
  ex('elevacao-frontal-polia', 'Elevação frontal na polia', 'De costas para a polia baixa, eleve o cabo à frente até a altura do ombro com o braço quase reto.', deltAnt, []),

  // ===== OMBROS — deltoide lateral =====
  ex('elevacao-lateral', 'Elevação lateral', 'Em pé com halteres ao lado do corpo, eleve os braços até a linha dos ombros com cotovelos levemente flexionados.', deltLat, [trapezio]),
  ex('elevacao-lateral-cabo', 'Elevação lateral no cabo', 'Ao lado da polia baixa, eleve o cabo lateralmente até a altura do ombro; tensão constante no deltoide.', deltLat, [trapezio]),
  ex('elevacao-lateral-maquina', 'Elevação lateral na máquina', 'Sentado na máquina, eleve os braços lateralmente empurrando as almofadas até a linha dos ombros.', deltLat, [trapezio]),
  ex('elevacao-lateral-inclinada', 'Elevação lateral unilateral inclinada', 'Inclinado segurando um apoio, eleve o halter lateralmente; a inclinação aumenta a tensão no início do movimento.', deltLat, [trapezio]),
  ex('remada-alta', 'Remada alta', 'Em pé, puxe a barra verticalmente até a altura do peito levando os cotovelos para cima e para fora.', deltLat, [trapezio, bicepsRef]),

  // ===== OMBROS — deltoide posterior =====
  ex('crucifixo-inverso', 'Crucifixo inverso (halteres)', 'Tronco inclinado à frente, abra os halteres para os lados até a linha dos ombros, apertando as escápulas.', deltPost, [romboides, trapezio]),
  ex('crucifixo-inverso-maquina', 'Crucifixo inverso na máquina (peck deck invertido)', 'Sentado de frente para o encosto, abra os braços para trás até a linha dos ombros e volte devagar.', deltPost, [romboides, trapezio]),
  ex('crucifixo-inverso-polia', 'Crucifixo inverso na polia (cross reverso)', 'Com os cabos cruzados nas polias altas, puxe-os para trás e para os lados com braços quase retos.', deltPost, [romboides]),
  ex('face-pull', 'Face pull', 'Na polia alta com corda, puxe em direção ao rosto abrindo os cotovelos e girando os polegares para trás.', deltPost, [romboides, trapezio]),

  // ===== BÍCEPS =====
  ex('rosca-direta-barra', 'Rosca direta (barra)', 'Em pé com pegada supinada, flexione os cotovelos trazendo a barra aos ombros sem balançar o tronco.', bicepsRef, [antebraco]),
  ex('rosca-alternada-halteres', 'Rosca alternada (halteres)', 'Em pé, flexione um braço de cada vez girando a palma para cima durante a subida.', bicepsRef, [antebraco]),
  ex('rosca-scott', 'Rosca Scott (banco)', 'Com os braços apoiados no banco Scott, flexione os cotovelos até em cima e desça quase estendendo.', bicepsRef, [antebraco]),
  ex('rosca-concentrada', 'Rosca concentrada', 'Sentado com o cotovelo apoiado na parte interna da coxa, flexione o halter até o ombro com movimento estrito.', bicepsRef, []),
  ex('rosca-cabo', 'Rosca no cabo', 'Em pé na polia baixa, flexione os cotovelos mantendo-os fixos ao lado do corpo; tensão constante.', bicepsRef, [antebraco]),
  ex('rosca-inclinada', 'Rosca inclinada (halteres)', 'Sentado num banco inclinado com os braços pendendo para trás, flexione os halteres; alonga a cabeça longa do bíceps.', bicepsRef, [antebraco]),
  ex('rosca-aranha', 'Rosca aranha (spider curl)', 'De bruços no banco inclinado com os braços pendurados, flexione os cotovelos; isola o pico da contração.', bicepsRef, []),
  ex('rosca-martelo', 'Rosca martelo', 'Com pegada neutra (palmas se olhando), flexione os cotovelos trazendo os halteres aos ombros.', braquial, [antebraco, bicepsRef]),
  ex('rosca-martelo-corda', 'Rosca martelo na corda (polia)', 'Na polia baixa com corda e pegada neutra, flexione os cotovelos até em cima; pega braquial e antebraço.', braquial, [antebraco, bicepsRef]),

  // ===== TRÍCEPS =====
  ex('triceps-polia-corda', 'Tríceps na polia (corda)', 'Na polia alta com a corda, estenda os cotovelos para baixo afastando as pontas da corda no fim; mantenha os cotovelos junto ao corpo.', tricepsLat, [tricepsLong]),
  ex('triceps-polia-barra', 'Tríceps na polia (barra reta)', 'Na polia alta com barra reta, empurre para baixo até estender os cotovelos, mantendo-os fixos ao lado do corpo.', tricepsLat, [tricepsLong]),
  ex('triceps-polia-barra-v', 'Tríceps na polia (barra V)', 'Na polia alta com a barra em V, estenda os cotovelos para baixo com pegada neutra angulada.', tricepsLat, [tricepsLong]),
  ex('triceps-polia-alta-unilateral', 'Tríceps polia alto (unilateral)', 'Na polia alta com uma manopla e pegada supinada ou neutra, estenda o cotovelo para baixo com um braço de cada vez.', tricepsLat, [tricepsLong]),
  ex('triceps-testa-barra-w', 'Tríceps testa (barra W)', 'Deitado no banco, flexione os cotovelos levando a barra à testa e estenda para cima sem mover os cotovelos.', tricepsLong, [tricepsLat]),
  ex('triceps-testa-halteres', 'Tríceps testa (halteres)', 'Deitado, desça os halteres ao lado da cabeça flexionando os cotovelos e estenda para cima.', tricepsLong, [tricepsLat]),
  ex('triceps-frances-halter', 'Tríceps francês (halter)', 'Sentado ou em pé, segure um halter acima da cabeça e desça atrás da nuca flexionando os cotovelos; estenda para cima.', tricepsLong, [tricepsLat]),
  ex('triceps-frances-polia', 'Tríceps francês na polia (corda)', 'De costas para a polia baixa com a corda acima da cabeça, estenda os cotovelos para frente e para cima.', tricepsLong, [tricepsLat]),
  ex('triceps-coice-halter', 'Tríceps coice (halter)', 'Tronco inclinado com o cotovelo colado ao corpo, estenda o antebraço para trás até o braço ficar reto.', tricepsLat, [tricepsLong]),
  ex('triceps-coice-polia', 'Tríceps coice na polia', 'Inclinado de frente para a polia baixa, estenda o cotovelo para trás mantendo o braço paralelo ao tronco.', tricepsLat, [tricepsLong]),
  ex('supino-fechado', 'Supino fechado (pegada fechada)', 'No banco reto com as mãos na largura dos ombros, desça a barra ao peito com os cotovelos junto ao corpo e empurre; enfatiza o tríceps.', tricepsLat, [peitoMed, deltAnt]),
  ex('mergulho-paralelas-triceps', 'Mergulho nas paralelas (tríceps)', 'Nas paralelas com o tronco na vertical, desça flexionando os cotovelos junto ao corpo e empurre para cima.', tricepsLat, [peitoInf, deltAnt]),
  ex('mergulho-banco', 'Mergulho no banco (bench dips)', 'Com as mãos num banco atrás do corpo e pernas à frente, desça o quadril flexionando os cotovelos e empurre de volta.', tricepsLat, [deltAnt, peitoInf]),
  ex('triceps-maquina', 'Extensão de tríceps na máquina', 'Sentado na máquina, empurre as manoplas estendendo os cotovelos e volte controlando.', tricepsLat, [tricepsLong]),
  ex('triceps-testa-polia', 'Tríceps testa na polia', 'Deitado no banco com a polia baixa atrás, estenda os cotovelos levando a barra da testa para cima.', tricepsLong, [tricepsLat]),

  // ===== ANTEBRAÇO =====
  ex('rosca-inversa', 'Rosca inversa', 'Como a rosca direta mas com palmas para baixo; flexione os cotovelos trazendo a barra até a altura do peito.', antebraco, [braquial]),
  ex('rosca-punho', 'Rosca de punho (flexão)', 'Antebraços apoiados no banco com as mãos para fora, flexione apenas os punhos segurando a barra.', antebraco, []),
  ex('caminhada-fazendeiro', 'Caminhada do fazendeiro (farmer walk)', 'Segure halteres pesados ao lado do corpo e caminhe mantendo postura ereta; treina pegada e core.', antebraco, [trapezio, coreProf]),

  // ===== QUADRÍCEPS =====
  ex('agachamento-livre', 'Agachamento livre (barra)', 'Barra nas costas, desça flexionando quadril e joelhos até as coxas passarem da paralela e suba.', quadRef, [gluteoMax, isquios, lombar, coreProf]),
  ex('agachamento-frontal', 'Agachamento frontal', 'Barra apoiada na frente dos ombros, desça mantendo o tronco mais vertical; enfatiza o quadríceps.', quadRef, [gluteoMax, coreProf]),
  ex('agachamento-smith', 'Agachamento no Smith', 'Na barra guiada, posicione os pés um pouco à frente e agache até a paralela.', quadRef, [gluteoMax, isquios]),
  ex('agachamento-goblet', 'Agachamento goblet', 'Segurando um halter junto ao peito, agache entre as pernas mantendo o tronco ereto.', quadRef, [gluteoMax, coreProf]),
  ex('agachamento-pendular', 'Agachamento pendular (máquina)', 'Na máquina pendular, apoie as costas e agache profundo empurrando pela planta inteira do pé.', quadRef, [gluteoMax]),
  ex('sissy-squat', 'Sissy squat', 'Segurando um apoio, incline o corpo para trás flexionando só os joelhos, mantendo quadril estendido; isola o quadríceps.', quadRef, []),
  ex('leg-press', 'Leg press', 'Na máquina, desça a plataforma flexionando os joelhos até ~90° e empurre sem travar os joelhos no final.', quadRef, [gluteoMax, isquios]),
  ex('hack-machine', 'Agachamento hack', 'Na máquina hack, desça controlando até a paralela e empurre pelos calcanhares.', quadRef, [gluteoMax]),
  ex('cadeira-extensora', 'Cadeira extensora', 'Sentado na máquina, estenda os joelhos até quase retos, segure 1 s e desça devagar.', quadRef, []),
  ex('afundo-caminhando', 'Afundo caminhando (halteres)', 'Dê um passo à frente e desça o joelho de trás quase ao chão; alterne as pernas caminhando.', quadRef, [gluteoMax, gluteoMed, isquios]),
  ex('afundo-fixo', 'Afundo fixo (avanço)', 'Em posição de passada, desça e suba no mesmo lugar; complete as reps e troque a perna.', quadRef, [gluteoMax, isquios]),
  ex('subida-caixa', 'Subida na caixa (step-up)', 'Suba num banco/caixa empurrando pelo calcanhar da perna de cima, desça controlando.', quadRef, [gluteoMax, gluteoMed]),

  // ===== POSTERIOR DE COXA =====
  ex('terra-romeno', 'Levantamento terra romeno (RDL)', 'Com a barra nas mãos e joelhos semiflexionados, desça empurrando o quadril para trás até alongar o posterior; suba estendendo o quadril.', isquios, [gluteoMax, lombar, antebraco]),
  ex('terra-romeno-halteres', 'Terra romeno com halteres', 'Igual ao RDL, com halteres deslizando pela frente das coxas; bom para aprender o padrão de quadril.', isquios, [gluteoMax, lombar]),
  ex('terra-romeno-unilateral', 'Terra romeno unilateral', 'Em um pé só, incline o tronco à frente estendendo a outra perna atrás; trabalha posterior e equilíbrio.', isquios, [gluteoMax, gluteoMed, coreProf]),
  ex('stiff', 'Stiff (pernas semirrígidas)', 'Desça a barra com as pernas quase estendidas, empurrando o quadril para trás até alongar bem o posterior.', isquios, [gluteoMax, lombar]),
  ex('cadeira-flexora', 'Cadeira flexora', 'Sentado na máquina, flexione os joelhos puxando o apoio para baixo/atrás e volte devagar.', isquios, []),
  ex('mesa-flexora', 'Mesa flexora', 'De bruços na máquina, flexione os joelhos trazendo o apoio em direção aos glúteos.', isquios, [gastro]),
  ex('flexora-em-pe', 'Flexora em pé (unilateral)', 'Em pé na máquina, flexione um joelho de cada vez levando o calcanhar ao glúteo.', isquios, []),
  ex('good-morning', 'Good morning', 'Barra nas costas, incline o tronco à frente empurrando o quadril para trás com joelhos semiflexionados e suba.', isquios, [lombar, gluteoMax]),
  ex('nordic-curl', 'Nordic curl', 'Ajoelhado com os pés presos, desça o tronco à frente controlando com o posterior o máximo possível.', isquios, [gastro]),

  // ===== GLÚTEOS =====
  ex('hip-thrust', 'Hip thrust (elevação pélvica)', 'Costas apoiadas no banco e barra sobre o quadril, suba o quadril até alinhar tronco e coxas, apertando o glúteo no topo.', gluteoMax, [isquios, quadRef]),
  ex('hip-thrust-maquina', 'Elevação pélvica na máquina', 'Na máquina de hip thrust, empurre o apoio com o quadril até a extensão total e desça controlando.', gluteoMax, [isquios]),
  ex('elevacao-pelvica-solo', 'Elevação pélvica no solo', 'Deitado com joelhos flexionados, suba o quadril apertando o glúteo e desça sem tocar o chão.', gluteoMax, [isquios]),
  ex('ponte-unilateral', 'Ponte de glúteo unilateral', 'Como a elevação pélvica, mas com uma perna estendida; suba o quadril empurrando com o pé apoiado.', gluteoMax, [isquios, coreProf]),
  ex('coice-gluteo-cabo', 'Coice de glúteo (cabo/máquina)', 'Com a caneleira na polia baixa, estenda a perna para trás contraindo o glúteo, sem girar o quadril.', gluteoMax, [isquios]),
  ex('abducao-quadril', 'Abdução de quadril (máquina)', 'Sentado na cadeira abdutora, abra as pernas contra a resistência e volte devagar.', gluteoMed, []),
  ex('abducao-cabo', 'Abdução de quadril no cabo', 'Em pé de lado para a polia baixa com caneleira, eleve a perna lateralmente sem inclinar o tronco.', gluteoMed, [coreProf]),
  ex('agachamento-sumô', 'Agachamento sumô', 'Pés bem afastados e pontas para fora, agache mantendo os joelhos na direção dos pés.', gluteoMax, [quadRef, isquios]),

  // ===== PANTURRILHA =====
  ex('panturrilha-em-pe', 'Panturrilha em pé', 'Em pé na máquina ou num degrau, suba na ponta dos pés o máximo possível e desça alongando.', gastro, [soleo]),
  ex('panturrilha-unilateral', 'Panturrilha unilateral com halter', 'Em um pé só num degrau, segurando um halter, suba na ponta do pé e desça alongando bem.', gastro, [soleo]),
  ex('panturrilha-sentado', 'Panturrilha sentado', 'Sentado na máquina com o joelho a 90°, eleve os calcanhares; o joelho dobrado enfatiza o sóleo.', soleo, [gastro]),
  ex('panturrilha-leg-press', 'Panturrilha no leg press', 'No leg press com a ponta dos pés na borda da plataforma, empurre estendendo os tornozelos.', gastro, [soleo]),
  ex('panturrilha-hack', 'Panturrilha no hack', 'Na máquina hack de costas, com as pontas dos pés na plataforma, suba e desça os calcanhares.', gastro, [soleo]),

  // ===== CORE — reto abdominal =====
  ex('abdominal-supra', 'Abdominal supra (crunch)', 'Deitado com joelhos flexionados, enrole o tronco tirando as escápulas do chão e desça devagar.', retoAbd, []),
  ex('abdominal-infra', 'Elevação de pernas', 'Deitado (ou na barra), eleve as pernas até 90° controlando a lombar contra o chão e desça sem tocar.', retoAbd, [coreProf]),
  ex('abdominal-roldana', 'Abdominal na roldana (cabo)', 'Ajoelhado de costas para a polia alta segurando a corda, enrole o tronco levando os cotovelos aos joelhos.', retoAbd, [obliquos]),
  ex('abdominal-maquina', 'Abdominal na máquina', 'Sentado na máquina de crunch, flexione o tronco contra a resistência e volte devagar.', retoAbd, []),
  ex('abdominal-declinado', 'Abdominal no banco declinado', 'No banco declinado com os pés presos, suba o tronco até ~45° e desça controlando.', retoAbd, [coreProf]),
  ex('ab-wheel', 'Roda abdominal (ab wheel)', 'Ajoelhado, role a roda à frente mantendo o core travado e volte puxando com o abdômen.', retoAbd, [coreProf, lats]),

  // ===== CORE — oblíquos =====
  ex('prancha-lateral', 'Prancha lateral', 'Apoiado no antebraço de lado, mantenha o corpo reto sem deixar o quadril cair, pelo tempo definido.', obliquos, [coreProf]),
  ex('abdominal-bicicleta', 'Abdominal bicicleta', 'Deitado, alterne cotovelo e joelho opostos se tocando enquanto pedala no ar.', obliquos, [retoAbd]),
  ex('russian-twist', 'Russian twist', 'Sentado com tronco inclinado para trás, gire o tronco tocando o peso de um lado ao outro.', obliquos, [retoAbd]),
  ex('rotacao-polia', 'Rotação na polia (wood chop)', 'De lado para a polia, puxe o cabo em diagonal cruzando o corpo com os braços quase retos, girando o tronco.', obliquos, [coreProf]),
  ex('inclinacao-lateral-halter', 'Inclinação lateral com halter', 'Em pé com um halter em uma das mãos, incline o tronco para o lado e volte usando o oblíquo oposto.', obliquos, []),

  // ===== CORE — profundo/estabilizadores =====
  ex('prancha', 'Prancha', 'Apoiado nos antebraços e pontas dos pés, mantenha o corpo reto contraindo abdômen e glúteos pelo tempo definido.', coreProf, [retoAbd, obliquos]),
  ex('prancha-com-carga', 'Prancha com carga', 'Prancha tradicional com uma anilha apoiada nas costas; progressão de dificuldade.', coreProf, [retoAbd]),
  ex('dead-bug', 'Dead bug', 'Deitado com braços e joelhos para cima, estenda braço e perna opostos sem tirar a lombar do chão.', coreProf, [retoAbd]),
  ex('bird-dog', 'Bird dog', 'Em quatro apoios, estenda braço e perna opostos mantendo o quadril estável; alterne os lados.', coreProf, [lombar, gluteoMax]),
  ex('pallof-press', 'Pallof press', 'De lado para a polia na altura do peito, estenda os braços à frente resistindo à rotação do tronco.', coreProf, [obliquos]),
  ex('mountain-climber', 'Mountain climber', 'Em posição de prancha alta, alterne os joelhos em direção ao peito em ritmo rápido.', coreProf, [retoAbd, quadRef]),

  // ===== CARDIO =====
  ex('corrida-esteira', 'Corrida na esteira', 'Corra em ritmo constante ou intervalado; ajuste velocidade/inclinação conforme o plano.', cardioGeral, [quadRef, isquios, gastro], 'cardio'),
  ex('corrida-rua', 'Corrida na rua', 'Corrida ao ar livre em ritmo confortável (Zona 2) ou com tiros, conforme o plano.', cardioGeral, [quadRef, isquios, gastro], 'cardio'),
  ex('caminhada-inclinada', 'Caminhada inclinada (esteira)', 'Caminhe rápido na esteira com inclinação de 8-12%; cardio de baixo impacto e alto gasto.', cardioGeral, [gluteoMax, gastro], 'cardio'),
  ex('caminhada', 'Caminhada', 'Caminhada em ritmo acelerado, mantendo conversação possível (Zona 2).', cardioGeral, [], 'cardio'),
  ex('bike-ergometrica', 'Bicicleta ergométrica', 'Pedale em cadência constante com resistência moderada, ou em intervalos.', cardioGeral, [quadRef], 'cardio'),
  ex('bike-rua', 'Bicicleta (rua)', 'Pedalada ao ar livre em ritmo contínuo ou com subidas.', cardioGeral, [quadRef], 'cardio'),
  ex('eliptico', 'Elíptico', 'Movimento contínuo no elíptico, empurrando e puxando as manoplas; baixo impacto.', cardioGeral, [quadRef, gluteoMax], 'cardio'),
  ex('escada-simulador', 'Simulador de escada', 'Suba degraus contínuos mantendo postura ereta, sem se pendurar nos apoios.', cardioGeral, [gluteoMax, quadRef], 'cardio'),
  ex('remo-ergometro', 'Remo (ergômetro)', 'Sequência perna-tronco-braço em cada remada, mantendo ritmo e coluna neutra.', cardioGeral, [lats, quadRef, lombar], 'cardio'),
  ex('pular-corda', 'Pular corda', 'Saltos curtos e contínuos girando a corda; ótimo para condicionamento em pouco tempo.', cardioGeral, [gastro], 'cardio'),
  ex('natacao', 'Natação', 'Nade em ritmo contínuo no estilo de preferência.', cardioGeral, [lats, deltAnt], 'cardio'),
  ex('hiit-intervalado', 'HIIT intervalado', 'Alterne esforço forte (ex.: 1 min) com recuperação leve (ex.: 2 min) no aparelho de preferência.', cardioGeral, [quadRef], 'cardio'),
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

function matchesGroup(e: CatalogExercise, group: MuscleGroup): boolean {
  // Exercícios onde o grupo é principal aparecem primeiro; compostos que
  // ativam o grupo como auxiliar também são relevantes na busca.
  return (
    e.primary.group === group || e.secondary.some((m) => m.group === group)
  );
}

export function searchCatalog(
  query: string,
  group: MuscleGroup | 'todos',
): CatalogExercise[] {
  const q = normalize(query);
  const matched = EXERCISE_CATALOG.filter((e) => {
    if (group !== 'todos' && !matchesGroup(e, group)) return false;
    if (q && !normalize(e.name).includes(q)) return false;
    return true;
  });
  if (group === 'todos') return matched;
  // Primários antes dos auxiliares para o grupo selecionado.
  return matched.sort((a, b) => {
    const ap = a.primary.group === group ? 0 : 1;
    const bp = b.primary.group === group ? 0 : 1;
    return ap - bp;
  });
}
