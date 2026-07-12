import { useState } from 'react';
import type { ExerciseTemplate, ExerciseType, WorkoutTemplate } from '../types';
import { uid } from '../storage';

interface Props {
  initial?: WorkoutTemplate;
  onSave: (template: WorkoutTemplate) => void;
  onCancel: () => void;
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
  const [name, setName] = useState(initial?.name ?? '');
  const [exercises, setExercises] = useState<ExerciseTemplate[]>(
    initial?.exercises.length ? initial.exercises : [newExercise()],
  );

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
                <label>Distância (km, opcional)</label>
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
    </div>
  );
}
