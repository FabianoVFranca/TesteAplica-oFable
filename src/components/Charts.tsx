import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Measurement } from '../types';

interface Props {
  measurements: Measurement[];
}

const AXIS_COLOR = '#9aa3b2';
const GRID_COLOR = '#2c313c';

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

interface Metric {
  key: keyof Measurement;
  label: string;
  color: string;
}

const METRICS: Metric[] = [
  { key: 'bodyFatPercent', label: 'Gordura corporal (%)', color: '#4f8cff' },
  { key: 'weightKg', label: 'Peso (kg)', color: '#6ee7a8' },
  { key: 'waistCm', label: 'Cintura (cm)', color: '#ffb454' },
  { key: 'chestCm', label: 'Peito (cm)', color: '#ff5c6c' },
  { key: 'shoulderCm', label: 'Ombro (cm)', color: '#fb923c' },
  { key: 'armCm', label: 'Braço (cm)', color: '#c084fc' },
  { key: 'thighCm', label: 'Perna (cm)', color: '#38bdf8' },
  { key: 'hipCm', label: 'Quadril (cm)', color: '#f472b6' },
  { key: 'neckCm', label: 'Pescoço (cm)', color: '#a3e635' },
];

function MetricChart({
  measurements,
  metric,
}: {
  measurements: Measurement[];
  metric: Metric;
}) {
  const data = measurements
    .map((m) => ({
      date: formatDate(m.date),
      value: m[metric.key] as number | undefined,
    }))
    .filter((d) => typeof d.value === 'number');

  if (data.length < 2) return null;

  return (
    <div>
      <h3>{metric.label}</h3>
      <div style={{ width: '100%', height: 200, marginBottom: 20 }}>
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
            <CartesianGrid stroke={GRID_COLOR} strokeDasharray="3 3" />
            <XAxis dataKey="date" stroke={AXIS_COLOR} fontSize={12} />
            <YAxis stroke={AXIS_COLOR} fontSize={12} domain={['auto', 'auto']} />
            <Tooltip
              contentStyle={{
                background: '#181b22',
                border: '1px solid #2c313c',
                borderRadius: 8,
                color: '#e8ebf0',
              }}
            />
            <Line
              type="monotone"
              dataKey="value"
              name={metric.label}
              stroke={metric.color}
              strokeWidth={2}
              dot={{ r: 3 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function Charts({ measurements }: Props) {
  const charts = METRICS.map((metric) => (
    <MetricChart key={metric.key} measurements={measurements} metric={metric} />
  ));

  const hasAny = METRICS.some(
    (metric) =>
      measurements.filter((m) => typeof m[metric.key] === 'number').length >= 2,
  );

  if (!hasAny) {
    return (
      <p className="muted">
        Registre pelo menos duas medições para visualizar os gráficos de
        evolução.
      </p>
    );
  }

  return <div>{charts}</div>;
}
