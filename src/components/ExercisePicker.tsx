import { useMemo, useState } from 'react';
import type { CustomExercise, MuscleGroup } from '../types';
import {
  EXERCISE_CATALOG,
  MUSCLE_GROUP_LABELS,
  musclesOf,
  searchCatalog,
  type PickedExercise,
} from '../exerciseCatalog';

interface Props {
  onSelect: (exercise: PickedExercise) => void;
  onClose: () => void;
  customExercises?: CustomExercise[];
}

const GROUPS = Object.keys(MUSCLE_GROUP_LABELS) as MuscleGroup[];

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export default function ExercisePicker({
  onSelect,
  onClose,
  customExercises = [],
}: Props) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<MuscleGroup | 'todos'>('todos');

  const results = useMemo(() => searchCatalog(query, group), [query, group]);

  const customResults = useMemo(() => {
    const q = normalize(query);
    return customExercises.filter((c) => {
      if (q && !normalize(c.name).includes(q)) return false;
      if (group === 'todos') return true;
      if (!c.muscles) return false;
      return (
        c.muscles.primary.group === group ||
        c.muscles.secondary.some((m) => m.group === group)
      );
    });
  }, [customExercises, query, group]);

  return (
    <div className="picker-overlay">
      <div className="picker-sheet">
        <div className="list-item" style={{ marginBottom: 10 }}>
          <h2 style={{ margin: 0 }}>
            Escolher exercício{' '}
            <span className="muted" style={{ fontSize: '0.8rem' }}>
              ({EXERCISE_CATALOG.length + customExercises.length} disponíveis)
            </span>
          </h2>
          <button className="btn-ghost btn-sm" onClick={onClose}>
            Fechar
          </button>
        </div>

        <input
          autoFocus
          placeholder="Buscar exercício…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <div className="chip-row">
          <button
            className={`chip${group === 'todos' ? ' active' : ''}`}
            onClick={() => setGroup('todos')}
          >
            Todos
          </button>
          {GROUPS.map((g) => (
            <button
              key={g}
              className={`chip${group === g ? ' active' : ''}`}
              onClick={() => setGroup(g)}
            >
              {MUSCLE_GROUP_LABELS[g]}
            </button>
          ))}
        </div>

        <div className="picker-list">
          {results.length === 0 && customResults.length === 0 && (
            <div className="empty">Nenhum exercício encontrado.</div>
          )}
          {customResults.map((c) => (
            <button
              key={c.id}
              className="picker-item"
              onClick={() =>
                onSelect({ name: c.name, type: c.type, muscles: c.muscles })
              }
            >
              <strong>
                {c.name}
                <span className="tag" style={{ marginLeft: 6 }}>
                  meu exercício
                </span>
              </strong>
              <span className="muted">
                {c.muscles
                  ? MUSCLE_GROUP_LABELS[c.muscles.primary.group]
                  : c.type === 'cardio'
                    ? 'Cardio'
                    : 'sem grupo definido'}
              </span>
            </button>
          ))}
          {results.map((e) => (
            <button
              key={e.id}
              className="picker-item"
              onClick={() =>
                onSelect({ name: e.name, type: e.type, muscles: musclesOf(e) })
              }
            >
              <strong>{e.name}</strong>
              <span className="muted">
                {MUSCLE_GROUP_LABELS[e.primary.group]} ({e.primary.subgroup})
                {e.secondary.length > 0 &&
                  ` · auxiliares: ${e.secondary
                    .map((m) => MUSCLE_GROUP_LABELS[m.group])
                    .join(', ')}`}
              </span>
              <span className="picker-desc">{e.description}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
