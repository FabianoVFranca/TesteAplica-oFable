import { useState } from 'react';
import type {
  ExerciseTemplate,
  ExerciseType,
  MuscleGroup,
  WorkoutTemplate,
} from '../types';
import { uid } from '../storage';
import { MUSCLE_GROUP_LABELS } from '../exerciseCatalog';
import { useStore } from '../store';
import ExercisePicker from './ExercisePicker';

interface Props {
  initial?: WorkoutTemplate;
  onSave: (template: WorkoutTemplate) => void;
  onCancel: () => void;
}

function muscleTags(ex: ExerciseTemplate): string | null {
  if (!ex.muscles) return null;
  const primary = `${MUSCLE_GROUP_LABELS[ex.muscles.primary.group]} (${ex.muscles.primary.subgroup})`;
  const secondary = ex.muscles.secondary
    .map((m) => MUSCLE_GROUP_LABELS[m.group])
    .join(', ');
  return secondary ? `${primary} · auxiliares: ${secondary}` : primary;
}

function newExercise(): ExerciseTemplate {
  return {
    id: uid(),
    name: '',
    type: 'strength',
    sets: 3,
    reps: 10,
    restSeconds: 90,
  };
}

export default function TemplateEditor({ initial, onSave, onCancel }: Props) {
  const { data } = useStore();
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [exercises, setExercises] = useState<ExerciseTemplate[]>(
    initial?.exercises.length ? initial.exercises : [newExercise()],
  );
  const [pickingFor, setPickingFor] = useState<string | null>(null);

  function updateExercise(id: string, patch: Partial<ExerciseTemplate>) {
    setExercises((list) =>
      list.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    );
  }

  function removeExercise(id: string) {
    setExercises((list) => list.filter((e) => e.id !== id));
  }

  function handleSave() {
    const now = new Date().toISOString();
    const cleaned = exercises
      .map((e) => ({ ...e, name: e.name.trim() }))
      .filter((e) => e.name.length > 0);
    if (!name.trim() || cleaned.length === 0) return;

    const template: WorkoutTemplate = {
      id: initial?.id ?? uid(),
      name: name.trim(),
      description: description.trim() || undefined,
      exercises: cleaned,
      createdAt: initial?.createdAt ?? now,
      updatedAt: now,
    };
    onSave(template);
  }

  const valid =
    name.trim().length > 0 && exercises.some((e) => e.name.trim().length > 0);

  return (
    <div className="card">
      <h2>{initial ? 'Editar treino' : 'Novo treino'}</h2>
      <div className="field">
        <label>Nome do treino</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex: Treino A - Peito e Tríceps"
        />
      </div>
      <div className="field">
        <label>Descrição (opcional)</label>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Ex: foco em peito superior, fazer na segunda"
        />
      </div>

      <h3>Exercícios</h3>
      {exercises.map((ex, i) => (
        <div
          key={ex.id}
          className="card"
          style={{ background: 'var(--surface-2)' }}
        >
          <div className="field">
            <label>Exercício {i + 1}</label>
            <input
              value={ex.name}
              onChange={(e) => updateExercise(ex.id, { name: e.target.value })}
              placeholder={
                ex.type === 'cardio' ? 'Ex: Corrida na esteira' : 'Ex: Supino reto'
              }
            />
          </div>
          <button
            className="btn-ghost btn-sm btn-block"
            style={{ marginBottom: 10 }}
            onClick={() => setPickingFor(ex.id)}
          >
            🔍 Escolher do catálogo (por grupo muscular)
          </button>
          {muscleTags(ex) && (
            <p className="muted" style={{ marginTop: 0 }}>
              💪 {muscleTags(ex)}
            </p>
          )}

          <div className="row">
            <div className="field">
              <label>Tipo</label>
              <select
                value={ex.type}
                onChange={(e) =>
                  updateExercise(ex.id, { type: e.target.value as ExerciseType })
                }
              >
                <option value="strength">Musculação</option>
                <option value="cardio">Cardio (corrida, bike…)</option>
              </select>
            </div>
            <div className="field">
              <label>Grupo principal</label>
              <select
                value={ex.muscles?.primary.group ?? ''}
                onChange={(e) => {
                  const group = e.target.value as MuscleGroup | '';
                  updateExercise(ex.id, {
                    muscles: group
                      ? {
                          primary: {
                            group,
                            subgroup: MUSCLE_GROUP_LABELS[group].toLowerCase(),
                          },
                          secondary: ex.muscles?.secondary ?? [],
                        }
                      : undefined,
                  });
                }}
              >
                <option value="">—</option>
                {(Object.keys(MUSCLE_GROUP_LABELS) as MuscleGroup[]).map((g) => (
                  <option key={g} value={g}>
                    {MUSCLE_GROUP_LABELS[g]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {ex.type === 'strength' ? (
            <div className="row">
              <div className="field">
                <label>Séries</label>
                <input
                  type="number"
                  min={1}
                  value={ex.sets}
                  onChange={(e) =>
                    updateExercise(ex.id, { sets: Math.max(1, +e.target.value) })
                  }
                />
              </div>
              <div className="field">
                <label>Reps</label>
                <input
                  type="number"
                  min={1}
                  value={ex.reps}
                  onChange={(e) =>
                    updateExercise(ex.id, { reps: Math.max(1, +e.target.value) })
                  }
                />
              </div>
              <div className="field">
                <label>Descanso (s)</label>
                <input
                  type="number"
                  min={0}
                  step={5}
                  value={ex.restSeconds}
                  onChange={(e) =>
                    updateExercise(ex.id, {
                      restSeconds: Math.max(0, +e.target.value),
                    })
                  }
                />
              </div>
            </div>
          ) : (
            <div className="row">
              <div className="field">
                <label>Duração (min)</label>
                <input
                  type="number"
                  min={0}
                  value={ex.durationMin ?? ''}
                  placeholder="30"
                  onChange={(e) =>
                    updateExercise(ex.id, {
                      durationMin:
                        e.target.value === '' ? undefined : +e.target.value,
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
                  placeholder="5"
                  onChange={(e) =>
                    updateExercise(ex.id, {
                      distanceKm:
                        e.target.value === '' ? undefined : +e.target.value,
                    })
                  }
                />
              </div>
              <div className="field">
                <label>Inclinação (%)</label>
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={ex.inclinePercent ?? ''}
                  placeholder="—"
                  onChange={(e) =>
                    updateExercise(ex.id, {
                      inclinePercent:
                        e.target.value === '' ? undefined : +e.target.value,
                    })
                  }
                />
              </div>
            </div>
          )}

          {ex.type === 'strength' && (
            <div className="field">
              <label>Peso inicial (kg, opcional)</label>
              <input
                type="number"
                min={0}
                step={0.5}
                value={ex.weight ?? ''}
                onChange={(e) =>
                  updateExercise(ex.id, {
                    weight: e.target.value === '' ? undefined : +e.target.value,
                  })
                }
                placeholder="—"
              />
            </div>
          )}

          {exercises.length > 1 && (
            <button
              className="btn-danger btn-sm"
              onClick={() => removeExercise(ex.id)}
            >
              Remover exercício
            </button>
          )}
        </div>
      ))}

      <button
        className="btn-ghost btn-block"
        onClick={() => setExercises((l) => [...l, newExercise()])}
      >
        + Adicionar exercício
      </button>

      <div className="divider" />
      <div className="row">
        <button className="btn-ghost" onClick={onCancel}>
          Cancelar
        </button>
        <button className="btn-primary" disabled={!valid} onClick={handleSave}>
          Salvar treino
        </button>
      </div>

      {pickingFor !== null && (
        <ExercisePicker
          customExercises={data.customExercises}
          onClose={() => setPickingFor(null)}
          onSelect={(picked) => {
            updateExercise(pickingFor, {
              name: picked.name,
              type: picked.type,
              muscles: picked.muscles,
              ...(picked.type === 'cardio' ? { durationMin: 20 } : {}),
            });
            setPickingFor(null);
          }}
        />
      )}
    </div>
  );
}
