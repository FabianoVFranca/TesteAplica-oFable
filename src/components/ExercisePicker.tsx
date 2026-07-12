import { useMemo, useState } from 'react';
import type { MuscleGroup } from '../types';
import {
  EXERCISE_CATALOG,
  MUSCLE_GROUP_LABELS,
  searchCatalog,
  type CatalogExercise,
} from '../exerciseCatalog';

interface Props {
  onSelect: (exercise: CatalogExercise) => void;
  onClose: () => void;
}

const GROUPS = Object.keys(MUSCLE_GROUP_LABELS) as MuscleGroup[];

export default function ExercisePicker({ onSelect, onClose }: Props) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<MuscleGroup | 'todos'>('todos');

  const results = useMemo(() => searchCatalog(query, group), [query, group]);

  return (
    <div className="picker-overlay">
      <div className="picker-sheet">
        <div className="list-item" style={{ marginBottom: 10 }}>
          <h2 style={{ margin: 0 }}>
            Escolher exercício{' '}
            <span className="muted" style={{ fontSize: '0.8rem' }}>
              ({EXERCISE_CATALOG.length} disponíveis)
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
          {results.length === 0 && (
            <div className="empty">Nenhum exercício encontrado.</div>
          )}
          {results.map((e) => (
            <button
              key={e.id}
              className="picker-item"
              onClick={() => onSelect(e)}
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
