import { useEffect, useMemo, useState } from 'react';
import type {
  SessionExercise,
  WorkoutSession,
  WorkoutTemplate,
} from '../types';
import type { PickedExercise } from '../exerciseCatalog';
import { uid } from '../storage';
import { useStore } from '../store';
import { unlockAudio } from '../audio';
import ExercisePicker from './ExercisePicker';
import RestTimer from './RestTimer';

interface Props {
  template: WorkoutTemplate;
  initialSession?: WorkoutSession;
  draftKey?: string;
  onFinish: (session: WorkoutSession) => void;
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
          muscles: ex.muscles,
          restSeconds: 0,
          sets: [],
          durationMin: ex.durationMin ?? null,
          distanceKm: ex.distanceKm ?? null,
          inclinePercent: ex.inclinePercent ?? null,
          caloriesKcal: null,
          completedAt: null,
        };
      }
      return {
        exerciseId: ex.id,
        name: ex.name,
        type: 'strength',
        muscles: ex.muscles,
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

export default function SessionRunner({
  template,
  initialSession,
  draftKey,
  onFinish,
  onCancel,
}: Props) {
  const { data } = useStore();
  const [session, setSession] = useState<WorkoutSession>(
    () => initialSession ?? buildSession(template),
  );
  const [timer, setTimer] = useState<number | null>(null);
  const [picking, setPicking] = useState(false);

  // Rascunho: se a página recarregar no meio do treino, nada se perde.
  useEffect(() => {
    if (!draftKey) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify(session));
    } catch {
      /* sem espaço: rascunho é melhor-esforço */
    }
  }, [session, draftKey]);

  function clearDraft() {
    if (draftKey) localStorage.removeItem(draftKey);
  }

  // Mantém a tela acesa durante a sessão (quando suportado).
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    let released = false;
    async function acquire() {
      try {
        const nav = navigator as Navigator & {
          wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> };
        };
        if (nav.wakeLock && document.visibilityState === 'visible') {
          lock = await nav.wakeLock.request('screen');
        }
      } catch {
        /* não suportado */
      }
    }
    function onVisibility() {
      if (document.visibilityState === 'visible' && !released) acquire();
    }
    acquire();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      released = true;
      document.removeEventListener('visibilitychange', onVisibility);
      lock?.release().catch(() => {});
    };
  }, []);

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
    unlockAudio(); // gesto do usuário: garante o som do timer no celular
    updateSet(exIdx, setIdx, { completedAt: new Date().toISOString() });
    const rest = session.exercises[exIdx].restSeconds;
    if (rest > 0) setTimer(rest);
  }

  function addSet(exIdx: number) {
    setSession((s) => ({
      ...s,
      exercises: s.exercises.map((ex, i) => {
        if (i !== exIdx) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              plannedReps: last?.plannedReps ?? 10,
              actualReps: last?.actualReps ?? last?.plannedReps ?? 10,
              weight: last?.weight ?? null,
              completedAt: null,
            },
          ],
        };
      }),
    }));
  }

  function removeSet(exIdx: number) {
    setSession((s) => ({
      ...s,
      exercises: s.exercises.map((ex, i) =>
        i === exIdx && ex.sets.length > 1
          ? { ...ex, sets: ex.sets.slice(0, -1) }
          : ex,
      ),
    }));
  }

  function addExercise(picked: PickedExercise) {
    const newEx: SessionExercise =
      picked.type === 'cardio'
        ? {
            exerciseId: uid(),
            name: picked.name,
            type: 'cardio',
            muscles: picked.muscles,
            restSeconds: 0,
            sets: [],
            durationMin: null,
            distanceKm: null,
            inclinePercent: null,
            caloriesKcal: null,
            completedAt: null,
          }
        : {
            exerciseId: uid(),
            name: picked.name,
            type: 'strength',
            muscles: picked.muscles,
            restSeconds: 90,
            caloriesKcal: null,
            sets: Array.from({ length: 3 }, () => ({
              plannedReps: 10,
              actualReps: 10,
              weight: null,
              completedAt: null,
            })),
          };
    setSession((s) => ({ ...s, exercises: [...s.exercises, newEx] }));
    setPicking(false);
  }

  function removeExercise(exIdx: number) {
    const ex = session.exercises[exIdx];
    if (!window.confirm(`Remover "${ex.name}" desta sessão?`)) return;
    setSession((s) => ({
      ...s,
      exercises: s.exercises.filter((_, i) => i !== exIdx),
    }));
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

  function finish() {
    const finished: WorkoutSession = {
      ...session,
      finishedAt: new Date().toISOString(),
    };
    clearDraft();
    onFinish(finished);
  }

  function cancel() {
    if (
      window.confirm('Cancelar o treino em andamento? O progresso será perdido.')
    ) {
      clearDraft();
      onCancel();
    }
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
          <button className="btn-ghost btn-sm" onClick={cancel}>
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
              <div className="row">
                <div className="field">
                  <label>Inclinação (%)</label>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={ex.inclinePercent ?? ''}
                    placeholder="—"
                    onChange={(e) =>
                      updateCardio(exIdx, {
                        inclinePercent:
                          e.target.value === '' ? null : +e.target.value,
                      })
                    }
                  />
                </div>
                <div className="field">
                  <label>Calorias (relógio)</label>
                  <input
                    type="number"
                    min={0}
                    value={ex.caloriesKcal ?? ''}
                    placeholder="—"
                    onChange={(e) =>
                      updateCardio(exIdx, {
                        caloriesKcal:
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
              <div className="row" style={{ marginTop: 6 }}>
                <button
                  className="btn-ghost btn-sm"
                  disabled={ex.sets.length <= 1}
                  onClick={() => removeSet(exIdx)}
                >
                  − série
                </button>
                <button className="btn-ghost btn-sm" onClick={() => addSet(exIdx)}>
                  + série
                </button>
              </div>
              <div className="field" style={{ marginTop: 8 }}>
                <label>Calorias (relógio, opcional)</label>
                <input
                  type="number"
                  min={0}
                  value={ex.caloriesKcal ?? ''}
                  placeholder="—"
                  onChange={(e) =>
                    updateCardio(exIdx, {
                      caloriesKcal:
                        e.target.value === '' ? null : +e.target.value,
                    })
                  }
                />
              </div>
            </div>
          )}

          <button
            className="btn-danger btn-sm"
            style={{ marginTop: 10 }}
            onClick={() => removeExercise(exIdx)}
          >
            Remover exercício
          </button>
        </div>
      ))}

      <button
        className="btn-ghost btn-block"
        onClick={() => setPicking(true)}
      >
        + Adicionar exercício
      </button>

      <button
        className="btn-success btn-block"
        style={{ marginTop: 8 }}
        onClick={finish}
      >
        Finalizar treino
      </button>

      {picking && (
        <ExercisePicker
          customExercises={data.customExercises}
          onClose={() => setPicking(false)}
          onSelect={addExercise}
        />
      )}
    </div>
  );
}
