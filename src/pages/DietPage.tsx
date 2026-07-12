import { useMemo, useState } from 'react';
import { useStore } from '../store';
import type { FoodDayLog, FoodEntry, FoodPer100 } from '../types';
import { calcDietGoals } from '../diet';
import { scaleEntry, searchOpenFoodFacts, searchTaco, type FoodResult } from '../foods';
import { uid } from '../storage';

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

// Destaca o estado de preparo para evitar confusão entre 100 g cru e cozido.
function prepTag(name: string): string | null {
  const n = name.toLowerCase();
  if (/\bcrua?s?\b/.test(n)) return 'CRU';
  if (/\bcozid[oa]s?\b/.test(n)) return 'COZIDO';
  if (/\bgrelhad[oa]s?\b/.test(n)) return 'GRELHADO';
  if (/\bassad[oa]s?\b/.test(n)) return 'ASSADO';
  if (/\bfrit[oa]s?\b/.test(n)) return 'FRITO';
  return null;
}

export default function DietPage() {
  const { data, saveFoodLog, deleteFoodLog } = useStore();
  const [date, setDate] = useState(todayStr());

  const log: FoodDayLog = useMemo(
    () =>
      data.foodLogs.find((l) => l.id === date) ?? {
        id: date,
        date,
        entries: [],
      },
    [data.foodLogs, date],
  );

  const last = data.measurements[data.measurements.length - 1];
  const goals = data.profile
    ? calcDietGoals(
        data.profile,
        last?.weightKg ?? data.profile.weightKg,
        last?.bodyFatPercent,
      )
    : null;

  const totals = useMemo(() => {
    return log.entries.reduce(
      (acc, e) => {
        const s = scaleEntry(e.per100, e.grams);
        acc.kcal += s.kcal;
        acc.proteinG += s.proteinG;
        acc.carbsG += s.carbsG;
        acc.fatG += s.fatG;
        return acc;
      },
      { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 },
    );
  }, [log]);

  // Recentes: últimos alimentos usados (únicos por nome), para adicionar rápido.
  const recents = useMemo(() => {
    const seen = new Set<string>();
    const out: FoodEntry[] = [];
    for (const l of [...data.foodLogs].sort((a, b) => b.date.localeCompare(a.date))) {
      for (const e of [...l.entries].reverse()) {
        const key = e.name.toLowerCase();
        if (l.id === date || seen.has(key)) continue;
        seen.add(key);
        out.push(e);
        if (out.length >= 8) return out;
      }
    }
    return out;
  }, [data.foodLogs, date]);

  function addEntry(entry: FoodEntry) {
    saveFoodLog({ ...log, entries: [...log.entries, entry] });
  }

  function removeEntry(id: string) {
    const entries = log.entries.filter((e) => e.id !== id);
    if (entries.length === 0) {
      deleteFoodLog(log.id);
    } else {
      saveFoodLog({ ...log, entries });
    }
  }

  return (
    <div className="page">
      <h1>Dieta</h1>

      <div className="field">
        <label>Dia</label>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      <DayProgress totals={totals} goals={goals} />

      <FoodSearch onAdd={addEntry} recents={recents} />

      <div className="card">
        <h2>Registrado no dia</h2>
        {log.entries.length === 0 ? (
          <p className="muted">Nenhum alimento registrado neste dia.</p>
        ) : (
          log.entries.map((e) => {
            const s = scaleEntry(e.per100, e.grams);
            return (
              <div key={e.id} className="list-item" style={{ marginBottom: 10 }}>
                <div>
                  <strong>{e.name}</strong>
                  <div className="muted">
                    {e.grams} g · {s.kcal} kcal · P {s.proteinG} · C {s.carbsG} · G{' '}
                    {s.fatG}
                  </div>
                </div>
                <button
                  className="btn-danger btn-sm"
                  onClick={() => removeEntry(e.id)}
                >
                  Excluir
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function DayProgress({
  totals,
  goals,
}: {
  totals: FoodPer100;
  goals: ReturnType<typeof calcDietGoals>;
}) {
  const rows: { label: string; value: number; target: number | null; unit: string }[] =
    [
      { label: 'Calorias', value: totals.kcal, target: goals?.targetCalories ?? null, unit: 'kcal' },
      { label: 'Proteína', value: totals.proteinG, target: goals?.proteinG ?? null, unit: 'g' },
      { label: 'Carboidrato', value: totals.carbsG, target: goals?.carbsG ?? null, unit: 'g' },
      { label: 'Gordura', value: totals.fatG, target: goals?.fatG ?? null, unit: 'g' },
    ];

  return (
    <div className="card">
      <h2>Progresso do dia</h2>
      {!goals && (
        <p className="muted">
          Complete o perfil e registre uma medição na página Medidas para ver as
          metas aqui.
        </p>
      )}
      {rows.map((r) => {
        const pct = r.target ? Math.min(100, (r.value / r.target) * 100) : 0;
        const over = r.target !== null && r.value > r.target;
        return (
          <div key={r.label} className="bar-row" style={{ gridTemplateColumns: '90px 1fr 110px' }}>
            <span>{r.label}</span>
            <div className="bar-track">
              <div
                className="bar-fill"
                style={{
                  width: `${r.target ? pct : 0}%`,
                  background: over ? 'var(--warning)' : undefined,
                }}
              />
            </div>
            <span className="bar-count">
              {Math.round(r.value)}
              {r.target !== null ? ` / ${r.target}` : ''} {r.unit}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function FoodSearch({
  onAdd,
  recents,
}: {
  onAdd: (entry: FoodEntry) => void;
  recents: FoodEntry[];
}) {
  const [query, setQuery] = useState('');
  const [offResults, setOffResults] = useState<FoodResult[] | null>(null);
  const [offLoading, setOffLoading] = useState(false);
  const [selected, setSelected] = useState<FoodResult | null>(null);
  const [grams, setGrams] = useState('100');

  const tacoResults = useMemo(() => searchTaco(query, 15), [query]);

  async function searchOff() {
    setOffLoading(true);
    setOffResults(null);
    try {
      setOffResults(await searchOpenFoodFacts(query));
    } catch (err) {
      window.alert(
        err instanceof Error
          ? err.message
          : 'Falha na busca online. Verifique sua conexão.',
      );
    } finally {
      setOffLoading(false);
    }
  }

  function confirmAdd() {
    if (!selected || !(+grams > 0)) return;
    onAdd({
      id: uid(),
      name: selected.name,
      source: selected.source,
      grams: +grams,
      per100: selected.per100,
    });
    setSelected(null);
    setQuery('');
    setOffResults(null);
    setGrams('100');
  }

  const results = [...tacoResults, ...(offResults ?? [])];

  return (
    <div className="card">
      <h2>Adicionar alimento</h2>

      {recents.length > 0 && !query && !selected && (
        <div>
          <label>Recentes</label>
          <div className="chip-row">
            {recents.map((r) => (
              <button
                key={r.id}
                className="chip"
                onClick={() =>
                  onAdd({ ...r, id: uid() })
                }
              >
                {r.name} ({r.grams} g)
              </button>
            ))}
          </div>
        </div>
      )}

      {!selected && (
        <div>
          <div className="field">
            <input
              placeholder="Buscar (ex: arroz, frango, banana)…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOffResults(null);
              }}
            />
          </div>
          {query.trim().length >= 2 && (
            <button
              className="btn-ghost btn-sm btn-block"
              disabled={offLoading}
              onClick={searchOff}
            >
              {offLoading
                ? 'Buscando…'
                : '🌐 Buscar produto embalado / código de barras'}
            </button>
          )}
          <div className="picker-list" style={{ maxHeight: '40vh' }}>
            {results.map((r, i) => (
              <button
                key={`${r.source}-${i}`}
                className="picker-item"
                onClick={() => setSelected(r)}
              >
                <strong>
                  {r.name}
                  {prepTag(r.name) && (
                    <span className="tag" style={{ marginLeft: 6 }}>
                      {prepTag(r.name)}
                    </span>
                  )}
                </strong>
                <span className="muted">
                  {r.detail} · {r.per100.kcal} kcal/100g (peso{' '}
                  {prepTag(r.name)?.toLowerCase() ?? 'como descrito'}) · P{' '}
                  {r.per100.proteinG} · C {r.per100.carbsG} · G {r.per100.fatG}
                </span>
              </button>
            ))}
            {query.trim().length >= 2 &&
              results.length === 0 &&
              offResults !== null && (
                <div className="empty">Nada encontrado.</div>
              )}
          </div>
        </div>
      )}

      {selected && (
        <div>
          <p>
            <strong>{selected.name}</strong>{' '}
            <span className="muted">({selected.per100.kcal} kcal/100g)</span>
          </p>
          <div className="field">
            <label>Quantidade (g)</label>
            <input
              type="number"
              min={1}
              autoFocus
              value={grams}
              onChange={(e) => setGrams(e.target.value)}
            />
          </div>
          {+grams > 0 && (
            <p className="muted">
              = {scaleEntry(selected.per100, +grams).kcal} kcal · P{' '}
              {scaleEntry(selected.per100, +grams).proteinG} g · C{' '}
              {scaleEntry(selected.per100, +grams).carbsG} g · G{' '}
              {scaleEntry(selected.per100, +grams).fatG} g
            </p>
          )}
          <div className="row">
            <button className="btn-ghost" onClick={() => setSelected(null)}>
              Voltar
            </button>
            <button
              className="btn-primary"
              disabled={!(+grams > 0)}
              onClick={confirmAdd}
            >
              Adicionar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
