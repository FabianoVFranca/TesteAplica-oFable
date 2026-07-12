import { useMemo, useState } from 'react';
import type { MuscleGroup, WorkoutSession } from '../types';
import { MUSCLE_GROUP_LABELS, matchCatalogByName, musclesOf } from '../exerciseCatalog';

interface Props {
  sessions: WorkoutSession[];
}

type Period = '4w' | '3m' | 'all';

const PERIOD_LABELS: Record<Period, string> = {
  '4w': '4 semanas',
  '3m': '3 meses',
  all: 'Tudo',
};

interface GroupDays {
  group: MuscleGroup;
  primaryDays: number;
  secondaryDays: number;
}

interface ExercisePR {
  name: string;
  maxWeight: { weight: number; reps: number; date: string } | null;
  maxReps: { reps: number; weight: number | null; date: string } | null;
}

function musclesForSessionExercise(ex: WorkoutSession['exercises'][number]) {
  if (ex.muscles) return ex.muscles;
  // Sessões antigas (antes do catálogo): tenta casar pelo nome.
  const cat = matchCatalogByName(ex.name);
  return cat ? musclesOf(cat) : undefined;
}

function dayKey(iso: string): string {
  return iso.slice(0, 10);
}

export default function StatsView({ sessions }: Props) {
  const [period, setPeriod] = useState<Period>('4w');
  const [prQuery, setPrQuery] = useState('');

  const filtered = useMemo(() => {
    const finished = sessions.filter((s) => s.finishedAt);
    if (period === 'all') return finished;
    const days = period === '4w' ? 28 : 90;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return finished.filter((s) => new Date(s.startedAt).getTime() >= cutoff);
  }, [sessions, period]);

  const { groupDays, cardioDays, cardioMinutes, cardioKcal, prs } = useMemo(() => {
    const primarySets = new Map<MuscleGroup, Set<string>>();
    const secondarySets = new Map<MuscleGroup, Set<string>>();
    const cardioDaySet = new Set<string>();
    let cardioMin = 0;
    let cardioCal = 0;
    const prMap = new Map<string, ExercisePR>();

    for (const session of filtered) {
      const day = dayKey(session.startedAt);
      for (const ex of session.exercises) {
        const muscles = musclesForSessionExercise(ex);

        if (ex.type === 'cardio') {
          if (ex.completedAt || ex.durationMin) {
            cardioDaySet.add(day);
            cardioMin += ex.durationMin ?? 0;
            cardioCal += ex.caloriesKcal ?? 0;
          }
          continue;
        }

        const doneSets = ex.sets.filter((s) => s.completedAt);
        if (doneSets.length === 0) continue;

        if (muscles) {
          if (!primarySets.has(muscles.primary.group))
            primarySets.set(muscles.primary.group, new Set());
          primarySets.get(muscles.primary.group)!.add(day);
          for (const sec of muscles.secondary) {
            if (!secondarySets.has(sec.group))
              secondarySets.set(sec.group, new Set());
            secondarySets.get(sec.group)!.add(day);
          }
        }

        // PRs
        const key = ex.name.trim().toLowerCase();
        const pr = prMap.get(key) ?? {
          name: ex.name,
          maxWeight: null,
          maxReps: null,
        };
        for (const set of doneSets) {
          if (
            set.weight !== null &&
            (!pr.maxWeight || set.weight > pr.maxWeight.weight)
          ) {
            pr.maxWeight = {
              weight: set.weight,
              reps: set.actualReps ?? set.plannedReps,
              date: session.startedAt,
            };
          }
          const reps = set.actualReps ?? 0;
          if (reps > 0 && (!pr.maxReps || reps > pr.maxReps.reps)) {
            pr.maxReps = { reps, weight: set.weight, date: session.startedAt };
          }
        }
        prMap.set(key, pr);
      }
    }

    const allGroups = (Object.keys(MUSCLE_GROUP_LABELS) as MuscleGroup[]).filter(
      (g) => g !== 'cardio',
    );
    const groupDays: GroupDays[] = allGroups
      .map((group) => ({
        group,
        primaryDays: primarySets.get(group)?.size ?? 0,
        secondaryDays: secondarySets.get(group)?.size ?? 0,
      }))
      .sort((a, b) => b.primaryDays - a.primaryDays || b.secondaryDays - a.secondaryDays);

    const prs = [...prMap.values()].sort((a, b) =>
      a.name.localeCompare(b.name, 'pt-BR'),
    );

    return {
      groupDays,
      cardioDays: cardioDaySet.size,
      cardioMinutes: cardioMin,
      cardioKcal: cardioCal,
      prs,
    };
  }, [filtered]);

  const maxDays = Math.max(
    1,
    ...groupDays.map((g) => g.primaryDays + g.secondaryDays),
  );

  const visiblePrs = prs.filter((p) =>
    p.name.toLowerCase().includes(prQuery.toLowerCase()),
  );

  function fmtDate(iso: string): string {
    return new Date(iso).toLocaleDateString('pt-BR');
  }

  if (sessions.filter((s) => s.finishedAt).length === 0) {
    return (
      <div className="empty">
        Finalize treinos para ver suas estatísticas aqui.
      </div>
    );
  }

  return (
    <div>
      <div className="tabs">
        {(Object.keys(PERIOD_LABELS) as Period[]).map((p) => (
          <button
            key={p}
            className={period === p ? 'active' : ''}
            onClick={() => setPeriod(p)}
          >
            {PERIOD_LABELS[p]}
          </button>
        ))}
      </div>

      <div className="card">
        <h2>Dias por grupo muscular</h2>
        <p className="muted">
          Barra cheia = treinado como principal; parte apagada = ativado como
          auxiliar. Veja o que você treina mais e menos.
        </p>
        {groupDays.map((g) => (
          <div key={g.group} className="bar-row">
            <span>{MUSCLE_GROUP_LABELS[g.group]}</span>
            <div className="bar-track">
              <div
                className="bar-fill secondary"
                style={{
                  width: `${((g.primaryDays + g.secondaryDays) / maxDays) * 100}%`,
                }}
              />
              <div
                className="bar-fill"
                style={{
                  width: `${(g.primaryDays / maxDays) * 100}%`,
                  position: 'absolute',
                  top: 0,
                  left: 0,
                }}
              />
            </div>
            <span className="bar-count">
              {g.primaryDays}
              {g.secondaryDays > 0 ? `+${g.secondaryDays}` : ''}
            </span>
          </div>
        ))}
      </div>

      <div className="card">
        <h2>Cardio</h2>
        <div className="stat-grid">
          <div className="stat">
            <div className="value">{cardioDays}</div>
            <div className="label">Dias com cardio</div>
          </div>
          <div className="stat">
            <div className="value">{cardioMinutes}</div>
            <div className="label">Minutos totais</div>
          </div>
          <div className="stat">
            <div className="value">{cardioKcal}</div>
            <div className="label">kcal (relógio)</div>
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Recordes (PRs)</h2>
        <div className="field">
          <input
            placeholder="Buscar exercício…"
            value={prQuery}
            onChange={(e) => setPrQuery(e.target.value)}
          />
        </div>
        {visiblePrs.length === 0 && (
          <p className="muted">Nenhum recorde registrado neste período.</p>
        )}
        {visiblePrs.map((pr) => (
          <div key={pr.name} style={{ marginBottom: 12 }}>
            <strong>{pr.name}</strong>
            <div className="muted">
              {pr.maxWeight &&
                `Maior carga: ${pr.maxWeight.weight} kg × ${pr.maxWeight.reps} reps em ${fmtDate(pr.maxWeight.date)}`}
              {pr.maxWeight && pr.maxReps && <br />}
              {pr.maxReps &&
                `Mais reps: ${pr.maxReps.reps}${pr.maxReps.weight ? ` com ${pr.maxReps.weight} kg` : ''} em ${fmtDate(pr.maxReps.date)}`}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
