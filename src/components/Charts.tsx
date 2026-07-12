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

export default function Charts({ measurements }: Props) {
  if (measurements.length < 2) {
    return (
      <p className="muted">
        Registre pelo menos duas medições para visualizar os gráficos de
        evolução.
      </p>
    );
  }

  const data = measurements.map((m) => ({
    date: formatDate(m.date),
    gordura: m.bodyFatPercent,
    peso: m.weightKg,
  }));

  return (
    <div>
      <h3>Gordura corporal (%)</h3>
      <div style={{ width: '100%', height: 220, marginBottom: 20 }}>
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
              dataKey="gordura"
              stroke="#4f8cff"
              strokeWidth={2}
              dot={{ r: 3 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <h3>Peso (kg)</h3>
      <div style={{ width: '100%', height: 220 }}>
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
              dataKey="peso"
              stroke="#6ee7a8"
              strokeWidth={2}
              dot={{ r: 3 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
