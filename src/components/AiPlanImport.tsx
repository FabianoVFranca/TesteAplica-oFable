import { useState } from 'react';
import type { WorkoutTemplate } from '../types';
import { parseWorkoutPlanWithAI } from '../ai';

interface Props {
  onCreate: (templates: WorkoutTemplate[]) => void;
}

export default function AiPlanImport({ onCreate }: Props) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setError(null);
    try {
      const templates = await parseWorkoutPlanWithAI(text);
      const names = templates
        .map((t) => `• ${t.name} (${t.exercises.length} exercícios)`)
        .join('\n');
      if (
        window.confirm(
          `A IA montou ${templates.length} card(s):\n\n${names}\n\nCriar na sua conta?`,
        )
      ) {
        onCreate(templates);
        setText('');
        setOpen(false);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro inesperado.');
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <button
        className="btn-ghost btn-block"
        style={{ marginTop: 8 }}
        onClick={() => setOpen(true)}
      >
        ✨ Criar cards a partir de um texto (IA)
      </button>
    );
  }

  return (
    <div className="card" style={{ marginTop: 8 }}>
      <h3>Criar cards com IA</h3>
      <p className="muted">
        Cole seu plano de treino (de um guia, planilha, nutricionista ou do
        TREINO.md). A IA identifica os dias, exercícios, séries, repetições e
        descanso, e separa o cardio em cards próprios.
      </p>
      <div className="field">
        <textarea
          rows={8}
          placeholder={
            'Ex:\nSegunda - Peito\nSupino reto 4x8 desc 2min\nCrucifixo 3x12\n20 min esteira\n\nTerça - Pernas\nAgachamento 4x8...'
          }
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      {error && (
        <p className="muted" style={{ color: 'var(--danger)' }}>
          {error}
        </p>
      )}
      <div className="row">
        <button
          className="btn-ghost"
          disabled={loading}
          onClick={() => {
            setOpen(false);
            setError(null);
          }}
        >
          Cancelar
        </button>
        <button
          className="btn-primary"
          disabled={loading || text.trim().length < 20}
          onClick={run}
        >
          {loading ? 'Lendo o plano…' : 'Criar cards'}
        </button>
      </div>
    </div>
  );
}
