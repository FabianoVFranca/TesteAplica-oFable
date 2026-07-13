import { useState } from 'react';
import { useStore } from '../store';
import { useAuth } from '../auth';
import type {
  CustomExercise,
  ExerciseTemplate,
  SessionExercise,
  WorkoutSession,
  WorkoutTemplate,
} from '../types';
import { exportData, uid } from '../storage';
import { matchCatalogByName } from '../exerciseCatalog';
import TemplateEditor from '../components/TemplateEditor';
import SessionRunner from '../components/SessionRunner';
import StatsView from '../components/StatsView';

type Tab = 'templates' | 'session' | 'history' | 'stats';

function normalizeName(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

// Atualiza um exercício do treino com o que foi feito na sessão (progressão).
function progressExercise(
  ex: ExerciseTemplate,
  sessionEx: SessionExercise,
): ExerciseTemplate {
  if (ex.type === 'cardio') {
    return {
      ...ex,
      durationMin: sessionEx.durationMin ?? ex.durationMin,
      distanceKm: sessionEx.distanceKm ?? ex.distanceKm,
      inclinePercent: sessionEx.inclinePercent ?? ex.inclinePercent,
    };
  }
  if (sessionEx.sets.length === 0) return ex;
  const doneSets = sessionEx.sets.filter((s) => s.completedAt);
  const last =
    doneSets[doneSets.length - 1] ?? sessionEx.sets[sessionEx.sets.length - 1];
  return {
    ...ex,
    sets: sessionEx.sets.length,
    weight: last.weight ?? ex.weight,
    reps: last.actualReps ?? ex.reps,
  };
}

// Converte um exercício adicionado durante a sessão em item do treino.
function sessionExToTemplate(sessionEx: SessionExercise): ExerciseTemplate {
  if (sessionEx.type === 'cardio') {
    return {
      id: sessionEx.exerciseId,
      name: sessionEx.name,
      type: 'cardio',
      muscles: sessionEx.muscles,
      sets: 0,
      reps: 0,
      restSeconds: 0,
      durationMin: sessionEx.durationMin ?? undefined,
      distanceKm: sessionEx.distanceKm ?? undefined,
      inclinePercent: sessionEx.inclinePercent ?? undefined,
    };
  }
  const last = sessionEx.sets[sessionEx.sets.length - 1];
  return {
    id: sessionEx.exerciseId,
    name: sessionEx.name,
    type: 'strength',
    muscles: sessionEx.muscles,
    sets: sessionEx.sets.length || 3,
    reps: last?.actualReps ?? last?.plannedReps ?? 10,
    restSeconds: sessionEx.restSeconds || 90,
    weight: last?.weight ?? undefined,
  };
}

export default function WorkoutPage() {
  const {
    data,
    saveTemplate,
    deleteTemplate,
    addSession,
    deleteSession,
    saveCustomExercise,
  } = useStore();
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('templates');

  const [editing, setEditing] = useState<WorkoutTemplate | null>(null);
  const [creating, setCreating] = useState(false);
  const [activeTemplate, setActiveTemplate] = useState<WorkoutTemplate | null>(
    null,
  );
  const [expanded, setExpanded] = useState<string | null>(null);

  // Rascunho de sessão em andamento (sobrevive a recarregamentos da página)
  const draftKey = `treino-draft-${user?.uid ?? 'local'}`;
  const [resumeSession, setResumeSession] = useState<WorkoutSession | null>(null);
  const [draft, setDraft] = useState<WorkoutSession | null>(() => {
    try {
      const raw = localStorage.getItem(draftKey);
      return raw ? (JSON.parse(raw) as WorkoutSession) : null;
    } catch {
      return null;
    }
  });

  function resumeDraft() {
    if (!draft) return;
    const tpl = data.templates.find((t) => t.id === draft.templateId);
    if (!tpl) {
      window.alert('O treino original deste rascunho foi excluído.');
      discardDraft();
      return;
    }
    setResumeSession(draft);
    setActiveTemplate(tpl);
    setDraft(null);
  }

  function discardDraft() {
    localStorage.removeItem(draftKey);
    setDraft(null);
  }

  // Registra no "meus exercícios" qualquer exercício de nome livre que ainda
  // não exista no catálogo nem entre os já salvos, para reutilizar depois.
  function registerCustomExercises(
    exercises: Array<
      Pick<SessionExercise, 'name' | 'type' | 'muscles'>
    >,
  ) {
    const known = new Set(
      data.customExercises.map((c) => normalizeName(c.name)),
    );
    for (const ex of exercises) {
      const name = ex.name.trim();
      if (!name) continue;
      const key = normalizeName(name);
      if (known.has(key) || matchCatalogByName(name)) continue;
      known.add(key);
      const custom: CustomExercise = {
        id: uid(),
        name,
        type: ex.type,
        muscles: ex.muscles,
        createdAt: new Date().toISOString(),
      };
      saveCustomExercise(custom);
    }
  }

  function handleSaveTemplate(template: WorkoutTemplate) {
    saveTemplate(template);
    registerCustomExercises(template.exercises);
    setEditing(null);
    setCreating(false);
  }


  // A progressão fica guardada para o próximo treino: ao finalizar, o card é
  // atualizado com pesos, reps e nº de séries; exercícios adicionados na sessão
  // entram no treino e os removidos saem.
  function handleFinish(session: WorkoutSession) {
    addSession(session);
    if (activeTemplate) {
      // Mantém e atualiza os exercícios que ainda existem na sessão.
      const kept = activeTemplate.exercises
        .filter((ex) => session.exercises.some((se) => se.exerciseId === ex.id))
        .map((ex) => {
          const sessionEx = session.exercises.find(
            (se) => se.exerciseId === ex.id,
          )!;
          return progressExercise(ex, sessionEx);
        });
      // Acrescenta exercícios adicionados durante a sessão.
      const templateIds = new Set(activeTemplate.exercises.map((e) => e.id));
      const added = session.exercises
        .filter((se) => !templateIds.has(se.exerciseId))
        .map(sessionExToTemplate);

      const updated: WorkoutTemplate = {
        ...activeTemplate,
        updatedAt: new Date().toISOString(),
        exercises: [...kept, ...added],
      };
      saveTemplate(updated);
    }
    registerCustomExercises(session.exercises);
    setActiveTemplate(null);
    setResumeSession(null);
    setTab('history');
  }

  return (
    <div className="page">
      <h1>Treino</h1>

      {!activeTemplate && !creating && !editing && (
        <div className="tabs">
          <button
            className={tab === 'templates' ? 'active' : ''}
            onClick={() => setTab('templates')}
          >
            Meus treinos
          </button>
          <button
            className={tab === 'session' ? 'active' : ''}
            onClick={() => setTab('session')}
          >
            Sessão
          </button>
          <button
            className={tab === 'history' ? 'active' : ''}
            onClick={() => setTab('history')}
          >
            Histórico
          </button>
          <button
            className={tab === 'stats' ? 'active' : ''}
            onClick={() => setTab('stats')}
          >
            Stats
          </button>
        </div>
      )}

      {/* Banner: retomar treino interrompido */}
      {draft && !activeTemplate && !creating && !editing && (
        <div className="card">
          <h3>Treino em andamento</h3>
          <p className="muted">
            Você tem uma sessão de "{draft.templateName}" iniciada em{' '}
            {new Date(draft.startedAt).toLocaleString('pt-BR')} que não foi
            finalizada.
          </p>
          <div className="row">
            <button className="btn-ghost" onClick={discardDraft}>
              Descartar
            </button>
            <button className="btn-success" onClick={resumeDraft}>
              Retomar treino
            </button>
          </div>
        </div>
      )}

      {/* Sessão ativa em execução */}
      {activeTemplate && (
        <SessionRunner
          template={activeTemplate}
          initialSession={resumeSession ?? undefined}
          draftKey={draftKey}
          onFinish={handleFinish}
          onCancel={() => {
            setActiveTemplate(null);
            setResumeSession(null);
          }}
        />
      )}

      {/* Criar/editar template */}
      {(creating || editing) && !activeTemplate && (
        <TemplateEditor
          initial={editing ?? undefined}
          onSave={handleSaveTemplate}
          onCancel={() => {
            setCreating(false);
            setEditing(null);
          }}
        />
      )}

      {/* Aba: Meus treinos */}
      {tab === 'templates' && !creating && !editing && !activeTemplate && (
        <div>
          <button
            className="btn-primary btn-block"
            onClick={() => setCreating(true)}
          >
            + Novo treino
          </button>
          <div className="divider" />
          {data.templates.length === 0 ? (
            <div className="empty">Nenhum treino cadastrado ainda.</div>
          ) : (
            data.templates.map((t) => (
              <div key={t.id} className="card">
                <div className="list-item">
                  <h3>{t.name}</h3>
                  <span className="tag">{t.exercises.length} exercícios</span>
                </div>
                {t.description && <p>{t.description}</p>}
                <p className="muted">
                  {t.exercises.map((e) => e.name).join(' · ')}
                </p>
                <div className="toolbar">
                  <button
                    className="btn-success btn-sm"
                    onClick={() => {
                      setActiveTemplate(t);
                    }}
                  >
                    Iniciar
                  </button>
                  <button
                    className="btn-ghost btn-sm"
                    onClick={() => setEditing(t)}
                  >
                    Editar
                  </button>
                  <button
                    className="btn-danger btn-sm"
                    onClick={() => {
                      if (window.confirm(`Excluir "${t.name}"?`))
                        deleteTemplate(t.id);
                    }}
                  >
                    Excluir
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Aba: Sessão (escolher template para iniciar) */}
      {tab === 'session' && !activeTemplate && !creating && !editing && (
        <div>
          <p>Escolha um treino para iniciar a sessão.</p>
          {data.templates.length === 0 ? (
            <div className="empty">
              Cadastre um treino na aba "Meus treinos" primeiro.
            </div>
          ) : (
            data.templates.map((t) => (
              <div key={t.id} className="card list-item">
                <div>
                  <h3>{t.name}</h3>
                  <span className="muted">{t.exercises.length} exercícios</span>
                </div>
                <button
                  className="btn-success btn-sm"
                  onClick={() => setActiveTemplate(t)}
                >
                  Iniciar
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Aba: Stats */}
      {tab === 'stats' && !activeTemplate && !creating && !editing && (
        <StatsView sessions={data.sessions} />
      )}

      {/* Aba: Histórico */}
      {tab === 'history' && !activeTemplate && !creating && !editing && (
        <div>
          <div className="toolbar">
            <button
              className="btn-ghost btn-sm"
              onClick={() => exportData(data)}
              disabled={data.sessions.length === 0}
            >
              Exportar JSON
            </button>
          </div>
          {data.sessions.length === 0 ? (
            <div className="empty">Nenhuma sessão registrada ainda.</div>
          ) : (
            data.sessions.map((s) => {
              const open = expanded === s.id;
              return (
                <div key={s.id} className="card">
                  <div
                    className="list-item"
                    onClick={() => setExpanded(open ? null : s.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    <div>
                      <h3>{s.templateName}</h3>
                      <span className="muted">
                        {new Date(s.startedAt).toLocaleString('pt-BR')}
                      </span>
                    </div>
                    <span className="tag">{open ? '▲' : '▼'}</span>
                  </div>
                  {open && (
                    <div>
                      <div className="divider" />
                      {s.exercises.map((ex) => (
                        <div key={ex.exerciseId} style={{ marginBottom: 10 }}>
                          <strong>{ex.name}</strong>
                          <div className="muted">
                            {ex.type === 'cardio'
                              ? [
                                  `${ex.distanceKm ?? '—'} km em ${ex.durationMin ?? '—'} min`,
                                  ex.inclinePercent
                                    ? `inclinação ${ex.inclinePercent}%`
                                    : null,
                                  ex.caloriesKcal
                                    ? `${ex.caloriesKcal} kcal`
                                    : null,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')
                              : ex.sets
                                  .map(
                                    (set) =>
                                      `${set.weight ?? '—'}kg × ${
                                        set.actualReps ?? '—'
                                      }`,
                                  )
                                  .join('  |  ')}
                          </div>
                        </div>
                      ))}
                      <button
                        className="btn-danger btn-sm"
                        onClick={() => {
                          if (window.confirm('Excluir esta sessão?'))
                            deleteSession(s.id);
                        }}
                      >
                        Excluir sessão
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
