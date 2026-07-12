import { useRef, useState } from 'react';
import { useStore } from '../store';
import type { ActivityLevel, Measurement, Profile, Sex } from '../types';
import { calcBodyFat } from '../bodyfat';
import {
  ACTIVITY_LABELS,
  calcDietGoals,
  caloriesForMonthlyFatLoss,
  macrosForCalories,
  projectedBodyFat,
} from '../diet';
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
}: {
  goals: ReturnType<typeof calcDietGoals>;
  profile: Profile;
  currentWeight: number | undefined;
  currentBf: number | undefined;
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
          <div className="value">{goals.tdee}</div>
          <div className="label">Gasto (TDEE)</div>
        </div>
        <div className="stat">
          <div className="value">{goals.targetCalories}</div>
          <div className="label">kcal alvo</div>
        </div>
        <div className="stat">
          <div className="value">{goals.weeklyLossKg}</div>
          <div className="label">kg/semana</div>
        </div>
      </div>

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

      <CalorieMacroCalculator tdee={goals.tdee} weight={currentWeight} sex={profile.sex} />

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
    </div>
  );
}

function CalorieMacroCalculator({
  tdee,
  weight,
  sex,
}: {
  tdee: number;
  weight: number;
  sex: Sex;
}) {
  const goalPerMonth = caloriesForMonthlyFatLoss(tdee, 4, sex);
  const [calories, setCalories] = useState(String(goalPerMonth.target));

  const kcal = +calories || 0;
  const macros = macrosForCalories(weight, kcal);
  const dailyDeficit = tdee - kcal;
  const monthlyLossKg =
    Math.round(((dailyDeficit * 30) / 7700) * 10) / 10;

  return (
    <div style={{ marginTop: 8 }}>
      <h3>Calculadora de macros</h3>
      <p className="muted">
        Para perder <strong>4 kg de gordura por mês</strong> você precisaria de
        cerca de <strong>{goalPerMonth.target} kcal/dia</strong> (déficit de{' '}
        {goalPerMonth.dailyDeficit} kcal).{' '}
        {goalPerMonth.belowFloor &&
          `Isso ficaria abaixo do piso seguro de ${goalPerMonth.floor} kcal, então ajustamos para o piso — perder 4 kg/mês seria arriscado no seu caso.`}
      </p>
      <div className="field">
        <label>Quantas calorias você vai consumir por dia?</label>
        <input
          type="number"
          step={50}
          value={calories}
          onChange={(e) => setCalories(e.target.value)}
        />
      </div>
      <div className="stat-grid">
        <div className="stat">
          <div className="value">{macros.proteinG} g</div>
          <div className="label">Proteína</div>
        </div>
        <div className="stat">
          <div className="value">{macros.carbsG} g</div>
          <div className="label">Carboidrato</div>
        </div>
        <div className="stat">
          <div className="value">{macros.fatG} g</div>
          <div className="label">Gordura</div>
        </div>
      </div>
      <p className="muted">
        Com {kcal} kcal/dia: déficit de {dailyDeficit > 0 ? dailyDeficit : 0}{' '}
        kcal → cerca de{' '}
        <strong>{monthlyLossKg > 0 ? monthlyLossKg : 0} kg de gordura/mês</strong>
        . Proteína e gordura são calculadas pelo seu peso ({weight} kg); o
        carboidrato preenche o restante.
      </p>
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
  const [deficitPercent, setDeficitPercent] = useState(
    String(initial?.deficitPercent ?? 25),
  );

  function save() {
    const h = +heightCm;
    if (h <= 0) return;
    onSave({
      sex,
      heightCm: h,
      birthDate: birthDate || undefined,
      weightKg: weightKg === '' ? undefined : +weightKg,
      activityLevel,
      deficitPercent: +deficitPercent,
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
      <div className="row">
        {onCancel && (
          <button className="btn-ghost" onClick={onCancel}>
            Cancelar
          </button>
        )}
        <button
          className="btn-primary"
          disabled={!(+heightCm > 0)}
          onClick={save}
        >
          Salvar perfil
        </button>
      </div>
    </div>
  );
}
