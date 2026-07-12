import { useMemo, useState } from 'react';
import { useStore } from '../store';
import type {
  CustomFood,
  FoodDayLog,
  FoodEntry,
  FoodPer100,
  FoodUnit,
} from '../types';
import { calcDietGoals } from '../diet';
import {
  scaleEntry,
  searchCustomFoods,
  searchOpenFoodFacts,
  searchTaco,
  type FoodResult,
} from '../foods';
import { AiNotConfiguredError, generateDietWithAI, type AiDietMeal } from '../ai';
import GeminiKeyField from '../components/GeminiKeyField';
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

function unitLabel(entry: FoodEntry): string {
  if (entry.quantity && entry.unit === 'porcao')
    return `${entry.quantity} porção(ões) (${entry.grams} g)`;
  if (entry.quantity && entry.unit === 'ml') return `${entry.quantity} ml`;
  return `${entry.grams} g`;
}

export default function DietPage() {
  const { data, saveFoodLog, deleteFoodLog, saveCustomFood, deleteCustomFood } =
    useStore();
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

  function addEntries(entries: FoodEntry[]) {
    saveFoodLog({ ...log, entries: [...log.entries, ...entries] });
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

      <FoodSearch
        onAdd={addEntry}
        recents={recents}
        customFoods={data.customFoods}
        onSaveCustomFood={saveCustomFood}
        onDeleteCustomFood={deleteCustomFood}
      />

      <AiDietBuilder goals={goals} onAddAll={addEntries} />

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
                    {unitLabel(e)} · {s.kcal} kcal · P {s.proteinG} · C {s.carbsG} ·
                    G {s.fatG}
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
  customFoods,
  onSaveCustomFood,
  onDeleteCustomFood,
}: {
  onAdd: (entry: FoodEntry) => void;
  recents: FoodEntry[];
  customFoods: CustomFood[];
  onSaveCustomFood: (food: CustomFood) => void;
  onDeleteCustomFood: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [offResults, setOffResults] = useState<FoodResult[] | null>(null);
  const [offLoading, setOffLoading] = useState(false);
  const [selected, setSelected] = useState<FoodResult | null>(null);
  const [quantity, setQuantity] = useState('100');
  const [unit, setUnit] = useState<FoodUnit>('g');
  const [creating, setCreating] = useState(false);

  const tacoResults = useMemo(() => searchTaco(query, 15), [query]);
  const customResults = useMemo(
    () => searchCustomFoods(customFoods, query),
    [customFoods, query],
  );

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

  function select(result: FoodResult) {
    setSelected(result);
    setUnit(result.baseUnit === 'ml' ? 'ml' : 'g');
    setQuantity('100');
  }

  function gramsFor(sel: FoodResult, qty: number, u: FoodUnit): number {
    if (u === 'porcao' && sel.portionGrams) return qty * sel.portionGrams;
    return qty; // g e ml usam a mesma base do per100
  }

  function confirmAdd() {
    if (!selected || !(+quantity > 0)) return;
    onAdd({
      id: uid(),
      name: selected.name,
      source: selected.source,
      grams: Math.round(gramsFor(selected, +quantity, unit)),
      per100: selected.per100,
      quantity: +quantity,
      unit,
    });
    setSelected(null);
    setQuery('');
    setOffResults(null);
    setQuantity('100');
  }

  const results = [...customResults, ...tacoResults, ...(offResults ?? [])];

  return (
    <div className="card">
      <h2>Adicionar alimento</h2>

      {recents.length > 0 && !query && !selected && !creating && (
        <div>
          <label>Recentes</label>
          <div className="chip-row">
            {recents.map((r) => (
              <button
                key={r.id}
                className="chip"
                onClick={() => onAdd({ ...r, id: uid() })}
              >
                {r.name} ({unitLabel(r)})
              </button>
            ))}
          </div>
        </div>
      )}

      {!selected && !creating && (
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
          <button
            className="btn-ghost btn-sm btn-block"
            style={{ marginTop: 6 }}
            onClick={() => setCreating(true)}
          >
            + Criar meu próprio alimento
          </button>
          <div className="picker-list" style={{ maxHeight: '40vh' }}>
            {results.map((r, i) => (
              <div key={`${r.source}-${i}`} className="list-item">
                <button
                  className="picker-item"
                  style={{ borderBottom: 'none', flex: 1 }}
                  onClick={() => select(r)}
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
                    {r.detail} · {r.per100.kcal} kcal/100{r.baseUnit ?? 'g'} · P{' '}
                    {r.per100.proteinG} · C {r.per100.carbsG} · G {r.per100.fatG}
                  </span>
                </button>
                {r.customId && (
                  <button
                    className="btn-danger btn-sm"
                    onClick={() => {
                      if (window.confirm(`Excluir "${r.name}" dos seus alimentos?`))
                        onDeleteCustomFood(r.customId!);
                    }}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            {query.trim().length >= 2 &&
              results.length === 0 &&
              offResults !== null && (
                <div className="empty">Nada encontrado.</div>
              )}
          </div>
        </div>
      )}

      {creating && (
        <CustomFoodForm
          onSave={(f) => {
            onSaveCustomFood(f);
            setCreating(false);
          }}
          onCancel={() => setCreating(false)}
        />
      )}

      {selected && (
        <div>
          <p>
            <strong>{selected.name}</strong>{' '}
            <span className="muted">
              ({selected.per100.kcal} kcal/100{selected.baseUnit ?? 'g'})
            </span>
          </p>
          <div className="row">
            <div className="field">
              <label>Quantidade</label>
              <input
                type="number"
                min={0.25}
                step={unit === 'porcao' ? 0.5 : 1}
                autoFocus
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </div>
            <div className="field">
              <label>Unidade</label>
              <select
                value={unit}
                onChange={(e) => {
                  const u = e.target.value as FoodUnit;
                  setUnit(u);
                  setQuantity(u === 'porcao' ? '1' : '100');
                }}
              >
                <option value="g">gramas (g)</option>
                <option value="ml">mililitros (ml)</option>
                {selected.portionGrams && (
                  <option value="porcao">
                    porção ({selected.portionGrams} g)
                  </option>
                )}
              </select>
            </div>
          </div>
          {+quantity > 0 && (
            <p className="muted">
              ={' '}
              {scaleEntry(selected.per100, gramsFor(selected, +quantity, unit)).kcal}{' '}
              kcal · P{' '}
              {scaleEntry(selected.per100, gramsFor(selected, +quantity, unit)).proteinG}{' '}
              g · C{' '}
              {scaleEntry(selected.per100, gramsFor(selected, +quantity, unit)).carbsG}{' '}
              g · G{' '}
              {scaleEntry(selected.per100, gramsFor(selected, +quantity, unit)).fatG}{' '}
              g
            </p>
          )}
          <div className="row">
            <button className="btn-ghost" onClick={() => setSelected(null)}>
              Voltar
            </button>
            <button
              className="btn-primary"
              disabled={!(+quantity > 0)}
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

function CustomFoodForm({
  onSave,
  onCancel,
}: {
  onSave: (food: CustomFood) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState('');
  const [unit, setUnit] = useState<'g' | 'ml'>('g');
  const [kcal, setKcal] = useState('');
  const [proteinG, setProteinG] = useState('');
  const [carbsG, setCarbsG] = useState('');
  const [fatG, setFatG] = useState('');
  const [portionGrams, setPortionGrams] = useState('');

  const valid = name.trim().length > 0 && +kcal >= 0 && kcal !== '';

  function save() {
    if (!valid) return;
    onSave({
      id: uid(),
      name: name.trim(),
      unit,
      per100: {
        kcal: +kcal,
        proteinG: +proteinG || 0,
        carbsG: +carbsG || 0,
        fatG: +fatG || 0,
      },
      portionGrams: +portionGrams > 0 ? +portionGrams : undefined,
    });
  }

  return (
    <div>
      <h3>Criar meu alimento</h3>
      <p className="muted">
        Informe os valores por 100 {unit} (do rótulo ou da sua receita). Fica
        salvo na sua conta para usar sempre.
      </p>
      <div className="field">
        <label>Nome *</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex: Panqueca de whey da minha receita"
        />
      </div>
      <div className="row">
        <div className="field">
          <label>Medido em</label>
          <select value={unit} onChange={(e) => setUnit(e.target.value as 'g' | 'ml')}>
            <option value="g">gramas (sólido)</option>
            <option value="ml">ml (líquido)</option>
          </select>
        </div>
        <div className="field">
          <label>kcal / 100 {unit} *</label>
          <input
            type="number"
            min={0}
            value={kcal}
            onChange={(e) => setKcal(e.target.value)}
          />
        </div>
      </div>
      <div className="row">
        <div className="field">
          <label>Proteína (g)</label>
          <input
            type="number"
            min={0}
            step={0.1}
            value={proteinG}
            onChange={(e) => setProteinG(e.target.value)}
          />
        </div>
        <div className="field">
          <label>Carbo (g)</label>
          <input
            type="number"
            min={0}
            step={0.1}
            value={carbsG}
            onChange={(e) => setCarbsG(e.target.value)}
          />
        </div>
        <div className="field">
          <label>Gordura (g)</label>
          <input
            type="number"
            min={0}
            step={0.1}
            value={fatG}
            onChange={(e) => setFatG(e.target.value)}
          />
        </div>
      </div>
      <div className="field">
        <label>1 porção equivale a quantos {unit}? (opcional)</label>
        <input
          type="number"
          min={0}
          value={portionGrams}
          onChange={(e) => setPortionGrams(e.target.value)}
          placeholder="Ex: 120 (1 fatia, 1 unidade, 1 scoop...)"
        />
      </div>
      <div className="row">
        <button className="btn-ghost" onClick={onCancel}>
          Cancelar
        </button>
        <button className="btn-primary" disabled={!valid} onClick={save}>
          Salvar alimento
        </button>
      </div>
    </div>
  );
}

function AiDietBuilder({
  goals,
  onAddAll,
}: {
  goals: ReturnType<typeof calcDietGoals>;
  onAddAll: (entries: FoodEntry[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [preferences, setPreferences] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meals, setMeals] = useState<AiDietMeal[] | null>(null);
  const [showKeyField, setShowKeyField] = useState(false);

  if (!goals) return null;

  async function run() {
    if (!goals) return;
    setLoading(true);
    setError(null);
    setMeals(null);
    try {
      setMeals(
        await generateDietWithAI(
          {
            kcal: goals.targetCalories,
            proteinG: goals.proteinG,
            carbsG: goals.carbsG,
            fatG: goals.fatG,
          },
          preferences,
        ),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro inesperado.');
      if (e instanceof AiNotConfiguredError) setShowKeyField(true);
    } finally {
      setLoading(false);
    }
  }

  function addAll() {
    if (!meals) return;
    const entries: FoodEntry[] = meals.flatMap((meal) =>
      meal.items.map((item) => {
        const g = Math.max(1, Math.round(item.grams));
        const factor = 100 / g;
        return {
          id: uid(),
          name: `${item.food} (${meal.name})`,
          source: 'ai' as const,
          grams: g,
          quantity: g,
          unit: 'g' as const,
          per100: {
            kcal: Math.round(item.kcal * factor),
            proteinG: Math.round(item.proteinG * factor * 10) / 10,
            carbsG: Math.round(item.carbsG * factor * 10) / 10,
            fatG: Math.round(item.fatG * factor * 10) / 10,
          },
        };
      }),
    );
    onAddAll(entries);
    setMeals(null);
    setOpen(false);
  }

  if (!open) {
    return (
      <button className="btn-ghost btn-block" onClick={() => setOpen(true)}>
        ✨ Montar dieta com IA
      </button>
    );
  }

  return (
    <div className="card">
      <h2>Montar dieta com IA</h2>
      <p className="muted">
        A IA monta um cardápio de 1 dia batendo suas metas (
        {goals.targetCalories} kcal · P {goals.proteinG} g · C {goals.carbsG} g ·
        G {goals.fatG} g). Depois é só adicionar ao registro do dia.
      </p>
      <div className="field">
        <label>Preferências ou restrições (opcional)</label>
        <textarea
          rows={2}
          value={preferences}
          onChange={(e) => setPreferences(e.target.value)}
          placeholder="Ex: sem lactose, 4 refeições, gosto de ovo e frango, não como peixe"
        />
      </div>
      {error && (
        <p className="muted" style={{ color: 'var(--danger)' }}>
          {error}
        </p>
      )}
      {showKeyField && <GeminiKeyField onSaved={() => setError(null)} />}

      {meals && (
        <div>
          {meals.map((meal, i) => (
            <div key={i} style={{ marginBottom: 12 }}>
              <strong>{meal.name}</strong>
              {meal.items.map((item, j) => (
                <div key={j} className="muted">
                  {item.food} — {Math.round(item.grams)} g ({Math.round(item.kcal)}{' '}
                  kcal · P {Math.round(item.proteinG)} · C {Math.round(item.carbsG)}{' '}
                  · G {Math.round(item.fatG)})
                </div>
              ))}
            </div>
          ))}
          <p className="muted">
            Total: {Math.round(meals.reduce((a, m) => a + m.items.reduce((b, i) => b + i.kcal, 0), 0))}{' '}
            kcal
          </p>
        </div>
      )}

      <div className="row">
        <button
          className="btn-ghost"
          disabled={loading}
          onClick={() => {
            setOpen(false);
            setMeals(null);
            setError(null);
          }}
        >
          Fechar
        </button>
        {meals ? (
          <button className="btn-success" onClick={addAll}>
            Adicionar tudo ao dia
          </button>
        ) : (
          <button className="btn-primary" disabled={loading} onClick={run}>
            {loading ? 'Montando cardápio…' : 'Gerar cardápio'}
          </button>
        )}
      </div>
      {meals && (
        <button
          className="btn-ghost btn-sm btn-block"
          style={{ marginTop: 8 }}
          disabled={loading}
          onClick={run}
        >
          Gerar outra opção
        </button>
      )}
    </div>
  );
}
