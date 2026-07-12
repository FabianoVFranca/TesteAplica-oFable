import { useMemo, useState } from 'react';
import type {
  SessionExercise,
  WorkoutSession,
  WorkoutTemplate,
} from '../types';
import { uid } from '../storage';
import RestTimer from './RestTimer';

interface Props {
  template: WorkoutTemplate;
  onFinish: (session: WorkoutSession, updateTemplate: boolean) => void;
  onCancel: () => void;
}

function buildSession(template: WorkoutTemplate): WorkoutSession {
  return {
    id: uid(),
    templateId: template.id,
    templateName: template.name,
    startedAt: new Date().toISOString(),
    finishedAt: null,
    exercises: template.exercises.map<SessionExercise>((ex) => {
      if (ex.type === 'cardio') {
        return {
          exerciseId: ex.id,
          name: ex.name,
          type: 'cardio',
          restSeconds: 0,
          sets: [],
          durationMin: ex.durationMin ?? null,
          distanceKm: ex.distanceKm ?? null,
          completedAt: null,
        };
      }
      return {
        exerciseId: ex.id,
        name: ex.name,
        type: 'strength',
        restSeconds: ex.restSeconds,
        sets: Array.from({ length: ex.sets }, () => ({
          plannedReps: ex.reps,
          actualReps: ex.reps,
          weight: ex.weight ?? null,
          completedAt: null,
        })),
      };
    }),
  };
}

function pace(distanceKm: number | null | undefined, durationMin: number | null | undefined) {
  if (!distanceKm || !durationMin || distanceKm <= 0) return null;
  const secPerKm = (durationMin * 60) / distanceKm;
  const mm = Math.floor(secPerKm / 60);
  const ss = Math.round(secPerKm % 60)
    .toString()
    .padStart(2, '0');
  return `${mm}:${ss}/km`;
}

export default function SessionRunner({ template, onFinish, onCancel }: Props) {
  const [session, setSession] = useState<WorkoutSession>(() =>
    buildSession(template),
  );
  const [timer, setTimer] = useState<number | null>(null);

  function updateSet(exIdx: number, setIdx: number, patch: Partial<WorkoutSession['exercises'][number]['sets'][number]>) {
    setSession((s) => {
      const exercises = s.exercises.map((ex, i) => {
        if (i !== exIdx) return ex;
        const sets = ex.sets.map((set, j) =>
          j === setIdx ? { ...set, ...patch } : set,
        );
        return { ...ex, sets };
      });
      return { ...s, exercises };
    });
  }

  function updateCardio(exIdx: number, patch: Partial<SessionExercise>) {
    setSession((s) => ({
      ...s,
      exercises: s.exercises.map((ex, i) =>
        i === exIdx ? { ...ex, ...patch } : ex,
      ),
    }));
  }

  function completeSet(exIdx: number, setIdx: number) {
    updateSet(exIdx, setIdx, { completedAt: new Date().toISOString() });
    const rest = session.exercises[exIdx].restSeconds;
    if (rest > 0) setTimer(rest);
  }

  const totalUnits = useMemo(
    () =>
      session.exercises.reduce(
        (acc, ex) => acc + (ex.type === 'cardio' ? 1 : ex.sets.length),
        0,
      ),
    [session],
  );
  const doneUnits = useMemo(
    () =>
      session.exercises.reduce(
        (acc, ex) =>
          acc +
          (ex.type === 'cardio'
            ? ex.completedAt
              ? 1
              : 0
            : ex.sets.filter((s) => s.completedAt).length),
        0,
      ),
    [session],
  );

  const changedFromTemplate = useMemo(() => {
    return session.exercises.some((ex) => {
      const tpl = template.exercises.find((t) => t.id === ex.exerciseId);
      if (!tpl) return false;
      if (ex.type === 'cardio') {
        return (
          (ex.durationMin ?? undefined) !== tpl.durationMin ||
          (ex.distanceKm ?? undefined) !== tpl.distanceKm
        );
      }
      return ex.sets.some(
        (set) =>
          (set.weight ?? undefined) !== tpl.weight ||
          (set.actualReps ?? tpl.reps) !== tpl.reps,
      );
    });
  }, [session, template]);

  function finish() {
    const finished: WorkoutSession = {
      ...session,
      finishedAt: new Date().toISOString(),
    };
    let updateTemplate = false;
    if (changedFromTemplate) {
      updateTemplate = window.confirm(
        'Você alterou os valores planejados. Deseja atualizar o treino salvo com os novos valores?',
      );
    }
    onFinish(finished, updateTemplate);
  }

  return (
    <div>
      {timer !== null && (
        <RestTimer seconds={timer} onClose={() => setTimer(null)} />
      )}

      <div className="card">
        <div className="list-item">
          <div>
            <h2 style={{ margin: 0 }}>{template.name}</h2>
            <span className="muted">
              {doneUnits}/{totalUnits} concluído
            </span>
          </div>
          <button className="btn-ghost btn-sm" onClick={onCancel}>
            Cancelar
          </button>
        </div>
      </div>

      {session.exercises.map((ex, exIdx) => (
        <div key={ex.exerciseId} className="card">
          <div className="list-item">
            <h3>{ex.name}</h3>
            <span className="tag">
              {ex.type === 'cardio' ? 'cardio' : `descanso ${ex.restSeconds}s`}
            </span>
          </div>

          {ex.type === 'cardio' ? (
            <div>
              <div className="row">
                <div className="field">
                  <label>Duração (min)</label>
                  <input
                    type="number"
                    min={0}
                    value={ex.durationMin ?? ''}
                    onChange={(e) =>
                      updateCardio(exIdx, {
                        durationMin:
                          e.target.value === '' ? null : +e.target.value,
                      })
                    }
                  />
                </div>
                <div className="field">
                  <label>Distância (km)</label>
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    value={ex.distanceKm ?? ''}
                    onChange={(e) =>
                      updateCardio(exIdx, {
                        distanceKm:
                          e.target.value === '' ? null : +e.target.value,
                      })
                    }
                  />
                </div>
              </div>
              {pace(ex.distanceKm, ex.durationMin) && (
                <p className="muted">Ritmo: {pace(ex.distanceKm, ex.durationMin)}</p>
              )}
              <button
                className={
                  ex.completedAt ? 'btn-success btn-block' : 'btn-ghost btn-block'
                }
                onClick={() =>
                  updateCardio(exIdx, {
                    completedAt: ex.completedAt
                      ? null
                      : new Date().toISOString(),
                  })
                }
              >
                {ex.completedAt ? '✓ Concluído' : 'Marcar como concluído'}
              </button>
            </div>
          ) : (
            <div>
              <div className="set-row muted">
                <span className="set-index">#</span>
                <span>Peso (kg)</span>
                <span>Reps</span>
                <span></span>
              </div>
              {ex.sets.map((set, setIdx) => {
                const isDone = !!set.completedAt;
                return (
                  <div key={setIdx} className={`set-row${isDone ? ' done' : ''}`}>
                    <span className="set-index">{setIdx + 1}</span>
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={set.weight ?? ''}
                      placeholder="—"
                      onChange={(e) =>
                        updateSet(exIdx, setIdx, {
                          weight: e.target.value === '' ? null : +e.target.value,
                        })
                      }
                    />
                    <input
                      type="number"
                      min={0}
                      value={set.actualReps ?? ''}
                      placeholder={String(set.plannedReps)}
                      onChange={(e) =>
                        updateSet(exIdx, setIdx, {
                          actualReps:
                            e.target.value === '' ? null : +e.target.value,
                        })
                      }
                    />
                    <button
                      className={
                        isDone ? 'btn-success btn-sm' : 'btn-ghost btn-sm'
                      }
                      onClick={() =>
                        isDone
                          ? updateSet(exIdx, setIdx, { completedAt: null })
                          : completeSet(exIdx, setIdx)
                      }
                    >
                      {isDone ? '✓' : 'OK'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ))}

      <button className="btn-success btn-block" onClick={finish}>
        Finalizar treino
      </button>
    </div>
  );
}
