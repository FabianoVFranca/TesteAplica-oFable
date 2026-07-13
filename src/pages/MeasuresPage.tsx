import { useRef, useState } from 'react';
import { useStore } from '../store';
import { useAuth } from '../auth';
import { exerciseCaloriesForDay, readDraftSession } from '../workoutCalories';
import type {
  ActivityLevel,
  Measurement,
  Profile,
  Sex,
  WeightGoal,
} from '../types';
import { calcBodyFat } from '../bodyfat';
import { ACTIVITY_LABELS, GOAL_LABELS, calcDietGoals, projectedBodyFat } from '../diet';
import { exportData, importData, uid } from '../storage';
import Charts from '../components/Charts';

export default function MeasuresPage() {
  const {
    data,
    setProfile,
    addMeasurement,
    deleteMeasurement,
    replaceAll,
  } = useStore();
  const { user } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [editingProfile, setEditingProfile] = useState(false);

  const measurements = data.measurements;
  const last = measurements[measurements.length - 1];
  const prev = measurements[measurements.length - 2];

  async function handleImport(file: File) {
    try {
      const next = await importData(file);
      if (
        window.confirm(
          'Importar substituirá todos os dados atuais (treinos, sessões e medidas). Continuar?',
        )
      ) {
        await replaceAll(next);
      }
    } catch {
      window.alert('Arquivo inválido.');
    }
  }

  function trend(current: number, previous: number | undefined) {
    if (previous === undefined) return null;
    const diff = current - previous;
    if (Math.abs(diff) < 0.05) return <span className="muted">= igual</span>;
    const cls = diff > 0 ? 'trend-up' : 'trend-down';
    const arrow = diff > 0 ? '▲' : '▼';
    return (
      <span className={cls}>
        {arrow} {Math.abs(diff).toFixed(1)}
      </span>
    );
  }

  if (!data.profile || editingProfile) {
    return (
      <div className="page">
        <h1>Medidas</h1>
        <ProfileForm
          initial={data.profile}
          onSave={(p) => {
            setProfile(p);
            setEditingProfile(false);
          }}
          onCancel={data.profile ? () => setEditingProfile(false) : undefined}
        />
      </div>
    );
  }

  const currentWeight = last?.weightKg ?? data.profile.weightKg;
  const currentBf = last?.bodyFatPercent;
  const goals = calcDietGoals(data.profile, currentWeight, currentBf);

  const today = new Date().toISOString().slice(0, 10);
  const todayBurn = exerciseCaloriesForDay(
    data.sessions,
    today,
    readDraftSession(user?.uid),
  );

  return (
    <div className="page">
      <div className="list-item">
        <h1>Medidas</h1>
        <button
          className="btn-ghost btn-sm"
          onClick={() => setEditingProfile(true)}
        >
          Editar perfil
        </button>
      </div>

      {last && (
        <div className="stat-grid">
          <div className="stat">
            <div className="value">
              {last.bodyFatPercent}%{' '}
              {trend(last.bodyFatPercent, prev?.bodyFatPercent)}
            </div>
            <div className="label">Gordura</div>
          </div>
          <div className="stat">
            <div className="value">
              {last.weightKg} {trend(last.weightKg, prev?.weightKg)}
            </div>
            <div className="label">Peso (kg)</div>
          </div>
          <div className="stat">
            <div className="value">{measurements.length}</div>
            <div className="label">Registros</div>
          </div>
        </div>
      )}

      <DietCard
        goals={goals}
        profile={data.profile}
        currentWeight={currentWeight}
        currentBf={currentBf}
        todayBurn={todayBurn}
      />

      <MeasurementForm profile={data.profile} onAdd={addMeasurement} />

      <div className="card">
        <h2>Evolução</h2>
        <Charts measurements={measurements} />
      </div>

      {measurements.length > 0 && (
        <div className="card">
          <h2>Histórico</h2>
          {[...measurements].reverse().map((m) => (
            <div key={m.id} className="list-item" style={{ marginBottom: 10 }}>
              <div>
                <strong>{new Date(m.date).toLocaleDateString('pt-BR')}</strong>
                <div className="muted">
                  {m.bodyFatPercent}% gordura · {m.weightKg} kg
                </div>
                <div className="muted">
                  {[
                    m.waistCm && `cintura ${m.waistCm}`,
                    m.shoulderCm && `ombro ${m.shoulderCm}`,
                    m.chestCm && `peito ${m.chestCm}`,
                    m.armCm && `braço ${m.armCm}`,
                    m.thighCm && `perna ${m.thighCm}`,
                    m.hipCm && `quadril ${m.hipCm}`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              </div>
              <button
                className="btn-danger btn-sm"
                onClick={() => {
                  if (window.confirm('Excluir esta medição?'))
                    deleteMeasurement(m.id);
                }}
              >
                Excluir
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <h2>Backup dos dados</h2>
        <p>Salve ou restaure todos os seus treinos, sessões e medidas.</p>
        <div className="row">
          <button className="btn-ghost" onClick={() => exportData(data)}>
            Exportar
          </button>
          <button className="btn-ghost" onClick={() => fileRef.current?.click()}>
            Importar
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          style={{ display: 'none' }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleImport(f);
            e.target.value = '';
          }}
        />
      </div>
    </div>
  );
}

function DietCard({
  goals,
  profile,
  currentWeight,
  currentBf,
  todayBurn,
}: {
  goals: ReturnType<typeof calcDietGoals>;
  profile: Profile;
  currentWeight: number | undefined;
  currentBf: number | undefined;
  todayBurn: number;
}) {
  if (!goals || !currentWeight) {
    return (
      <div className="card">
        <h2>Metas de dieta</h2>
        <p>
          Complete o perfil (nascimento, peso e atividade) e registre uma medição
          para calcular suas calorias e macros.
        </p>
      </div>
    );
  }

  // Projeção: metas recalculadas conforme o peso cai (passos de 4 kg).
  // Com %BF conhecido, assume massa magra preservada: o %BF projetado
  // diminui junto com o peso.
  const projectionWeights: number[] = [];
  const start = Math.round(currentWeight);
  for (let w = start; w >= 80; w -= 4) projectionWeights.push(w);

  return (
    <div className="card">
      <h2>Metas de dieta</h2>
      <div className="stat-grid">
        <div className="stat">
          <div className="value">{goals.tdee + todayBurn}</div>
          <div className="label">Gasto estimado (hoje)</div>
        </div>
        <div className="stat">
          <div className="value">{goals.targetCalories}</div>
          <div className="label">kcal alvo</div>
        </div>
        <div className="stat">
          <div className="value">{Math.abs(goals.weeklyChangeKg)}</div>
          <div className="label">
            {goals.goal === 'gain' ? 'kg/semana (ganho)' : goals.goal === 'maintain' ? 'manutenção' : 'kg/semana (perda)'}
          </div>
        </div>
      </div>

      {todayBurn > 0 && (
        <p className="muted">
          Gasto de hoje = base de {goals.tdee} kcal + {todayBurn} kcal de treino
          registradas no relógio.
        </p>
      )}

      {goals.formula === 'katch-mcardle' ? (
        <p className="muted">
          Calculado por <strong>Katch-McArdle</strong> usando sua massa magra de{' '}
          <strong>{goals.leanMassKg} kg</strong> (gordura de {currentBf}% da
          última medição). Quem tem mais músculo gasta mais — o cálculo
          reconhece isso.
        </p>
      ) : (
        <p className="muted">
          Calculado por Mifflin-St Jeor (peso total). Registre uma medição com
          pescoço e cintura para usar a fórmula por massa magra
          (Katch-McArdle), mais precisa para o seu caso.
        </p>
      )}

      <p className="muted">
        Objetivo: <strong>{GOAL_LABELS[goals.goal]}</strong> · macros{' '}
        {goals.macroMode === 'percent'
          ? 'definidos por percentual'
          : 'por g/kg de peso (padrão)'}
        . Ajuste em "Editar perfil".
      </p>

      {goals.goal === 'lose' && (
      <>
      <h3>Metas conforme o peso cai</h3>
      <div className="table-scroll">
        <table className="goals-table">
          <thead>
            <tr>
              <th>Peso</th>
              {goals.leanMassKg !== null && <th>%BF est.</th>}
              <th>kcal</th>
              <th>Prot</th>
              <th>Carb</th>
              <th>Gord</th>
            </tr>
          </thead>
          <tbody>
            {projectionWeights.map((w) => {
              const bfW =
                goals.leanMassKg !== null
                  ? projectedBodyFat(goals.leanMassKg, w)
                  : undefined;
              if (goals.leanMassKg !== null && bfW === undefined) return null;
              const g = calcDietGoals(profile, w, bfW);
              if (!g) return null;
              const isCurrent = w === start;
              return (
                <tr key={w} className={isCurrent ? 'current' : ''}>
                  <td>{w} kg</td>
                  {goals.leanMassKg !== null && (
                    <td>{bfW !== undefined ? `${bfW.toFixed(1)}%` : '—'}</td>
                  )}
                  <td>{g.targetCalories}</td>
                  <td>{g.proteinG} g</td>
                  <td>{g.carbsG} g</td>
                  <td>{g.fatG} g</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="muted">
        {goals.leanMassKg !== null
          ? 'A projeção assume que a massa magra é preservada (treino de força + proteína alta): o %BF estimado cai junto com o peso. '
          : ''}
        Recalcule registrando novas medições. A linha destacada é o seu peso
        atual.
      </p>
      </>
      )}
    </div>
  );
}

function MeasurementForm({
  profile,
  onAdd,
}: {
  profile: Profile;
  onAdd: (m: Measurement) => void;
}) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [weightKg, setWeightKg] = useState('');
  const [neckCm, setNeckCm] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [hipCm, setHipCm] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [armCm, setArmCm] = useState('');
  const [thighCm, setThighCm] = useState('');
  const [shoulderCm, setShoulderCm] = useState('');

  const preview = calcBodyFat({
    sex: profile.sex,
    heightCm: profile.heightCm,
    neckCm: +neckCm,
    waistCm: +waistCm,
    hipCm: hipCm === '' ? undefined : +hipCm,
  });

  function save() {
    const bf = calcBodyFat({
      sex: profile.sex,
      heightCm: profile.heightCm,
      neckCm: +neckCm,
      waistCm: +waistCm,
      hipCm: hipCm === '' ? undefined : +hipCm,
    });
    if (bf === null || !weightKg) return;
    onAdd({
      id: uid(),
      date: new Date(date).toISOString(),
      weightKg: +weightKg,
      heightCm: profile.heightCm,
      neckCm: +neckCm,
      waistCm: +waistCm,
      hipCm: hipCm === '' ? undefined : +hipCm,
      bodyFatPercent: bf,
      chestCm: chestCm === '' ? undefined : +chestCm,
      armCm: armCm === '' ? undefined : +armCm,
      thighCm: thighCm === '' ? undefined : +thighCm,
      shoulderCm: shoulderCm === '' ? undefined : +shoulderCm,
    });
    setWeightKg('');
    setNeckCm('');
    setWaistCm('');
    setHipCm('');
    setChestCm('');
    setArmCm('');
    setThighCm('');
    setShoulderCm('');
  }

  const missingRequired =
    !(+weightKg > 0) ||
    !(+neckCm > 0) ||
    !(+waistCm > 0) ||
    (profile.sex === 'female' && !(+hipCm > 0));

  return (
    <div className="card">
      <h2>Nova medição</h2>
      <p className="muted">
        Campos com * são necessários para calcular a gordura corporal (fórmula
        da Marinha:{' '}
        {profile.sex === 'male'
          ? 'pescoço, cintura e altura'
          : 'pescoço, cintura, quadril e altura'}
        ). O resto é opcional.
      </p>
      <div className="row">
        <div className="field">
          <label>Data *</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div className="field">
          <label>Peso (kg) *</label>
          <input
            type="number"
            step={0.1}
            required
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
          />
        </div>
      </div>
      <div className="row">
        <div className="field">
          <label>Pescoço (cm) *</label>
          <input
            type="number"
            step={0.1}
            required
            value={neckCm}
            onChange={(e) => setNeckCm(e.target.value)}
          />
        </div>
        <div className="field">
          <label>Cintura (cm) *</label>
          <input
            type="number"
            step={0.1}
            required
            value={waistCm}
            onChange={(e) => setWaistCm(e.target.value)}
          />
        </div>
      </div>
      {profile.sex === 'female' && (
        <div className="field">
          <label>Quadril (cm) *</label>
          <input
            type="number"
            step={0.1}
            required
            value={hipCm}
            onChange={(e) => setHipCm(e.target.value)}
          />
        </div>
      )}

      <h3>Medidas extras (opcional)</h3>
      <div className="row">
        <div className="field">
          <label>Ombro (cm)</label>
          <input
            type="number"
            step={0.1}
            value={shoulderCm}
            onChange={(e) => setShoulderCm(e.target.value)}
          />
        </div>
        <div className="field">
          <label>Peito (cm)</label>
          <input
            type="number"
            step={0.1}
            value={chestCm}
            onChange={(e) => setChestCm(e.target.value)}
          />
        </div>
      </div>
      <div className="row">
        <div className="field">
          <label>Braço (cm)</label>
          <input
            type="number"
            step={0.1}
            value={armCm}
            onChange={(e) => setArmCm(e.target.value)}
          />
        </div>
        <div className="field">
          <label>Perna (cm)</label>
          <input
            type="number"
            step={0.1}
            value={thighCm}
            onChange={(e) => setThighCm(e.target.value)}
          />
        </div>
      </div>
      {profile.sex === 'male' && (
        <div className="field">
          <label>Quadril (cm, opcional)</label>
          <input
            type="number"
            step={0.1}
            value={hipCm}
            onChange={(e) => setHipCm(e.target.value)}
          />
        </div>
      )}
      {preview !== null && (
        <p>
          Gordura estimada:{' '}
          <strong style={{ color: 'var(--accent)' }}>{preview}%</strong>
        </p>
      )}
      {missingRequired && (
        <p className="muted">Preencha os campos com * para salvar.</p>
      )}
      <button
        className="btn-primary btn-block"
        disabled={missingRequired || preview === null}
        onClick={save}
      >
        Salvar medição
      </button>
    </div>
  );
}

function ProfileForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: Profile | null;
  onSave: (p: Profile) => void;
  onCancel?: () => void;
}) {
  const [sex, setSex] = useState<Sex>(initial?.sex ?? 'male');
  const [heightCm, setHeightCm] = useState(
    initial?.heightCm ? String(initial.heightCm) : '',
  );
  const [birthDate, setBirthDate] = useState(initial?.birthDate ?? '');
  const [weightKg, setWeightKg] = useState(
    initial?.weightKg ? String(initial.weightKg) : '',
  );
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    initial?.activityLevel ?? 'sedentary',
  );
  const [goal, setGoal] = useState<WeightGoal>(initial?.goal ?? 'lose');
  const [deficitPercent, setDeficitPercent] = useState(
    String(initial?.deficitPercent ?? 25),
  );
  const [surplusPercent, setSurplusPercent] = useState(
    String(initial?.surplusPercent ?? 10),
  );
  const [macroMode, setMacroMode] = useState<'gkg' | 'percent'>(
    initial?.macroPercents ? 'percent' : 'gkg',
  );
  const [proteinPct, setProteinPct] = useState(
    String(initial?.macroPercents?.proteinPct ?? 30),
  );
  const [carbsPct, setCarbsPct] = useState(
    String(initial?.macroPercents?.carbsPct ?? 40),
  );
  const [fatPct, setFatPct] = useState(
    String(initial?.macroPercents?.fatPct ?? 30),
  );

  const pctSum = +proteinPct + +carbsPct + +fatPct;
  const pctInvalid = macroMode === 'percent' && Math.abs(pctSum - 100) > 1;

  function save() {
    const h = +heightCm;
    if (h <= 0 || pctInvalid) return;
    onSave({
      sex,
      heightCm: h,
      birthDate: birthDate || undefined,
      weightKg: weightKg === '' ? undefined : +weightKg,
      activityLevel,
      goal,
      deficitPercent: +deficitPercent,
      surplusPercent: +surplusPercent,
      macroPercents:
        macroMode === 'percent'
          ? { proteinPct: +proteinPct, carbsPct: +carbsPct, fatPct: +fatPct }
          : undefined,
    });
  }

  return (
    <div className="card">
      <h2>Seu perfil</h2>
      <p>
        Usado para calcular a gordura corporal (fórmula da Marinha) e as metas de
        dieta.
      </p>
      <div className="row">
        <div className="field">
          <label>Sexo</label>
          <select value={sex} onChange={(e) => setSex(e.target.value as Sex)}>
            <option value="male">Masculino</option>
            <option value="female">Feminino</option>
          </select>
        </div>
        <div className="field">
          <label>Altura (cm)</label>
          <input
            type="number"
            value={heightCm}
            onChange={(e) => setHeightCm(e.target.value)}
            placeholder="Ex: 182"
          />
        </div>
      </div>
      <div className="row">
        <div className="field">
          <label>Nascimento</label>
          <input
            type="date"
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
          />
        </div>
        <div className="field">
          <label>Peso atual (kg)</label>
          <input
            type="number"
            step={0.1}
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
            placeholder="Ex: 104"
          />
        </div>
      </div>
      <div className="field">
        <label>Nível de atividade (fora da academia)</label>
        <select
          value={activityLevel}
          onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
        >
          {(
            Object.keys(ACTIVITY_LABELS) as ActivityLevel[]
          ).map((k) => (
            <option key={k} value={k}>
              {ACTIVITY_LABELS[k]}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label>O que você quer fazer com o peso?</label>
        <select
          value={goal}
          onChange={(e) => setGoal(e.target.value as WeightGoal)}
        >
          <option value="lose">Perder peso (déficit)</option>
          <option value="maintain">Manter peso</option>
          <option value="gain">Ganhar peso (superávit)</option>
        </select>
      </div>
      {goal === 'lose' && (
        <div className="field">
          <label>Intensidade do déficit</label>
          <select
            value={deficitPercent}
            onChange={(e) => setDeficitPercent(e.target.value)}
          >
            <option value="15">Leve (15%)</option>
            <option value="20">Moderado (20%)</option>
            <option value="25">Agressivo (25%)</option>
            <option value="30">Máximo (30%)</option>
          </select>
        </div>
      )}
      {goal === 'gain' && (
        <div className="field">
          <label>Tamanho do superávit</label>
          <select
            value={surplusPercent}
            onChange={(e) => setSurplusPercent(e.target.value)}
          >
            <option value="5">Conservador (5%)</option>
            <option value="10">Moderado (10%)</option>
            <option value="15">Agressivo (15%)</option>
          </select>
        </div>
      )}

      <div className="field">
        <label>Distribuição dos macros</label>
        <select
          value={macroMode}
          onChange={(e) => setMacroMode(e.target.value as 'gkg' | 'percent')}
        >
          <option value="gkg">Automática (g por kg de peso — recomendado)</option>
          <option value="percent">Por percentual das calorias</option>
        </select>
      </div>
      {macroMode === 'percent' && (
        <div>
          <div className="row">
            <div className="field">
              <label>Proteína %</label>
              <input
                type="number"
                min={0}
                max={100}
                value={proteinPct}
                onChange={(e) => setProteinPct(e.target.value)}
              />
            </div>
            <div className="field">
              <label>Carbo %</label>
              <input
                type="number"
                min={0}
                max={100}
                value={carbsPct}
                onChange={(e) => setCarbsPct(e.target.value)}
              />
            </div>
            <div className="field">
              <label>Gordura %</label>
              <input
                type="number"
                min={0}
                max={100}
                value={fatPct}
                onChange={(e) => setFatPct(e.target.value)}
              />
            </div>
          </div>
          <p className="muted" style={pctInvalid ? { color: 'var(--danger)' } : undefined}>
            Soma: {pctSum}% {pctInvalid && '— precisa somar 100%'}
          </p>
        </div>
      )}

      <div className="row">
        {onCancel && (
          <button className="btn-ghost" onClick={onCancel}>
            Cancelar
          </button>
        )}
        <button
          className="btn-primary"
          disabled={!(+heightCm > 0) || pctInvalid}
          onClick={save}
        >
          Salvar perfil
        </button>
      </div>
    </div>
  );
}
