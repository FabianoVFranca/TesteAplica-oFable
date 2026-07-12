import { useState } from 'react';
import { useStore } from '../store';
import type { WorkoutSession, WorkoutTemplate } from '../types';
import { exportData } from '../storage';
import TemplateEditor from '../components/TemplateEditor';
import SessionRunner from '../components/SessionRunner';
import { buildStarterWorkouts } from '../starterWorkouts';

type Tab = 'templates' | 'session' | 'history';

export default function WorkoutPage() {
  const {
    data,
    saveTemplate,
    deleteTemplate,
    addSession,
    deleteSession,
  } = useStore();
  const [tab, setTab] = useState<Tab>('templates');

  const [editing, setEditing] = useState<WorkoutTemplate | null>(null);
  const [creating, setCreating] = useState(false);
  const [activeTemplate, setActiveTemplate] = useState<WorkoutTemplate | null>(
    null,
  );
  const [expanded, setExpanded] = useState<string | null>(null);

  function handleSaveTemplate(template: WorkoutTemplate) {
    saveTemplate(template);
    setEditing(null);
    setCreating(false);
  }

  function loadStarterPlan() {
    if (
      window.confirm(
        'Carregar o plano do TREINO.md? Serão criados 6 treinos (4 de musculação + 2 de cardio) na sua conta.',
      )
    ) {
      buildStarterWorkouts().forEach(saveTemplate);
    }
  }

  function handleFinish(session: WorkoutSession, updateTemplate: boolean) {
    addSession(session);
    if (updateTemplate && activeTemplate) {
      const updated: WorkoutTemplate = {
        ...activeTemplate,
        updatedAt: new Date().toISOString(),
        exercises: activeTemplate.exercises.map((ex) => {
          const sessionEx = session.exercises.find(
            (se) => se.exerciseId === ex.id,
          );
          if (!sessionEx) return ex;
          if (ex.type === 'cardio') {
            return {
              ...ex,
              durationMin: sessionEx.durationMin ?? ex.durationMin,
              distanceKm: sessionEx.distanceKm ?? ex.distanceKm,
            };
          }
          if (sessionEx.sets.length === 0) return ex;
          const last = sessionEx.sets[sessionEx.sets.length - 1];
          return {
            ...ex,
            weight: last.weight ?? ex.weight,
            reps: last.actualReps ?? ex.reps,
          };
        }),
      };
      saveTemplate(updated);
    }
    setActiveTemplate(null);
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
        </div>
      )}

      {/* Sessão ativa em execução */}
      {activeTemplate && (
        <SessionRunner
          template={activeTemplate}
          onFinish={handleFinish}
          onCancel={() => setActiveTemplate(null)}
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
          <button
            className="btn-ghost btn-block"
            style={{ marginTop: 8 }}
            onClick={loadStarterPlan}
          >
            Carregar plano do TREINO.md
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
                              ? `${ex.distanceKm ?? '—'} km em ${
                                  ex.durationMin ?? '—'
                                } min`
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
