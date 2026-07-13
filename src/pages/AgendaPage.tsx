import { useMemo, useState } from 'react';
import { useStore } from '../store';
import type { TodoItem } from '../types';
import { uid } from '../storage';

type View = 'dia' | 'semana';

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

// Segunda-feira da semana que contém a data informada.
function startOfWeek(date: string): Date {
  const d = new Date(`${date}T00:00:00`);
  const day = (d.getDay() + 6) % 7; // 0 = segunda
  d.setDate(d.getDate() - day);
  return d;
}

function addDays(d: Date, n: number): Date {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + n);
  return copy;
}

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

function byTime(a: TodoItem, b: TodoItem): number {
  return (a.time ?? '99:99').localeCompare(b.time ?? '99:99');
}

export default function AgendaPage() {
  const { data, saveTodo, deleteTodo } = useStore();
  const [view, setView] = useState<View>('dia');
  const [date, setDate] = useState(todayStr());

  function toggle(todo: TodoItem) {
    saveTodo({
      ...todo,
      done: !todo.done,
      completedAt: !todo.done ? new Date().toISOString() : null,
    });
  }

  return (
    <div className="page">
      <h1>Agenda</h1>

      <div className="tabs">
        <button
          className={view === 'dia' ? 'active' : ''}
          onClick={() => setView('dia')}
        >
          Dia
        </button>
        <button
          className={view === 'semana' ? 'active' : ''}
          onClick={() => setView('semana')}
        >
          Semana
        </button>
      </div>

      {view === 'dia' ? (
        <DayView
          date={date}
          setDate={setDate}
          todos={data.todos}
          onSave={saveTodo}
          onToggle={toggle}
          onDelete={deleteTodo}
        />
      ) : (
        <WeekView
          date={date}
          setDate={setDate}
          todos={data.todos}
          onToggle={toggle}
          onDelete={deleteTodo}
          onGoToDay={(d) => {
            setDate(d);
            setView('dia');
          }}
        />
      )}
    </div>
  );
}

function DayView({
  date,
  setDate,
  todos,
  onSave,
  onToggle,
  onDelete,
}: {
  date: string;
  setDate: (d: string) => void;
  todos: TodoItem[];
  onSave: (todo: TodoItem) => void;
  onToggle: (todo: TodoItem) => void;
  onDelete: (id: string) => void;
}) {
  const dayTodos = useMemo(
    () => todos.filter((t) => t.date === date).sort(byTime),
    [todos, date],
  );

  return (
    <div>
      <div className="field">
        <label>Dia</label>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>

      <TodoForm date={date} onSave={onSave} />

      <div className="card">
        <h2>Compromissos do dia</h2>
        {dayTodos.length === 0 ? (
          <p className="muted">Nada agendado para este dia.</p>
        ) : (
          dayTodos.map((t) => (
            <TodoRow
              key={t.id}
              todo={t}
              onToggle={onToggle}
              onDelete={onDelete}
            />
          ))
        )}
      </div>
    </div>
  );
}

function WeekView({
  date,
  setDate,
  todos,
  onToggle,
  onDelete,
  onGoToDay,
}: {
  date: string;
  setDate: (d: string) => void;
  todos: TodoItem[];
  onToggle: (todo: TodoItem) => void;
  onDelete: (id: string) => void;
  onGoToDay: (d: string) => void;
}) {
  const weekStart = useMemo(() => startOfWeek(date), [date]);
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );

  const byDay = useMemo(() => {
    const map = new Map<string, TodoItem[]>();
    for (const t of todos) {
      if (!map.has(t.date)) map.set(t.date, []);
      map.get(t.date)!.push(t);
    }
    for (const list of map.values()) list.sort(byTime);
    return map;
  }, [todos]);

  const rangeLabel = `${weekStart.toLocaleDateString('pt-BR')} – ${addDays(
    weekStart,
    6,
  ).toLocaleDateString('pt-BR')}`;

  return (
    <div>
      <div className="toolbar">
        <button
          className="btn-ghost btn-sm"
          onClick={() => setDate(toISODate(addDays(weekStart, -7)))}
        >
          ← Semana
        </button>
        <span className="muted">{rangeLabel}</span>
        <button
          className="btn-ghost btn-sm"
          onClick={() => setDate(toISODate(addDays(weekStart, 7)))}
        >
          Semana →
        </button>
      </div>

      {days.map((d, i) => {
        const iso = toISODate(d);
        const items = byDay.get(iso) ?? [];
        const isToday = iso === todayStr();
        return (
          <div key={iso} className="card">
            <div className="list-item" style={{ marginBottom: 6 }}>
              <h3 style={{ margin: 0 }}>
                {WEEKDAYS[i]} {d.getDate()}/{d.getMonth() + 1}
                {isToday && (
                  <span className="tag" style={{ marginLeft: 6 }}>
                    hoje
                  </span>
                )}
              </h3>
              <button
                className="btn-ghost btn-sm"
                onClick={() => onGoToDay(iso)}
              >
                + Adicionar
              </button>
            </div>
            {items.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>
                Livre.
              </p>
            ) : (
              items.map((t) => (
                <TodoRow
                  key={t.id}
                  todo={t}
                  onToggle={onToggle}
                  onDelete={onDelete}
                />
              ))
            )}
          </div>
        );
      })}
    </div>
  );
}

function TodoRow({
  todo,
  onToggle,
  onDelete,
}: {
  todo: TodoItem;
  onToggle: (todo: TodoItem) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="list-item" style={{ marginBottom: 8 }}>
      <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flex: 1 }}>
        <input
          type="checkbox"
          checked={todo.done}
          onChange={() => onToggle(todo)}
          style={{ marginTop: 4 }}
        />
        <span>
          <strong
            style={{
              textDecoration: todo.done ? 'line-through' : 'none',
              opacity: todo.done ? 0.6 : 1,
            }}
          >
            {todo.time ? `${todo.time} · ` : ''}
            {todo.title}
          </strong>
          {todo.notes && <div className="muted">{todo.notes}</div>}
        </span>
      </label>
      <button className="btn-danger btn-sm" onClick={() => onDelete(todo.id)}>
        Excluir
      </button>
    </div>
  );
}

function TodoForm({
  date,
  onSave,
}: {
  date: string;
  onSave: (todo: TodoItem) => void;
}) {
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [notes, setNotes] = useState('');

  function save() {
    if (!title.trim()) return;
    onSave({
      id: uid(),
      title: title.trim(),
      date,
      time: time || undefined,
      notes: notes.trim() || undefined,
      done: false,
      createdAt: new Date().toISOString(),
      completedAt: null,
    });
    setTitle('');
    setTime('');
    setNotes('');
  }

  return (
    <div className="card">
      <h2>Novo compromisso</h2>
      <div className="row">
        <div className="field" style={{ flex: 2 }}>
          <label>Título</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex: Treino de perna, consulta, prova"
          />
        </div>
        <div className="field">
          <label>Horário</label>
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
          />
        </div>
      </div>
      <div className="field">
        <label>Notas (opcional)</label>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Detalhes, local, lembretes…"
        />
      </div>
      <button
        className="btn-primary btn-block"
        disabled={!title.trim()}
        onClick={save}
      >
        Adicionar à agenda
      </button>
    </div>
  );
}
