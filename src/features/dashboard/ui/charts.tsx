import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

/**
 * Presenters for the dashboard charts (Recharts). Colours follow fixed categorical
 * slots: series 1 = all calls, series 2 = flagged calls; single-series charts use slot 1.
 */
const C = {
  s1: '#257de0',
  s2: '#f47230',
  grid: '#e9edf3',
  axis: '#8392a7',
  text: '#4a5a70',
};

const axisProps = { stroke: C.axis, tick: { fill: C.axis, fontSize: 12 }, tickLine: false, axisLine: false } as const;
const tooltipProps = {
  cursor: { stroke: C.axis, strokeDasharray: '3 3', fill: 'rgba(15,27,45,0.04)' },
  contentStyle: { borderRadius: 8, border: '1px solid #e3e8ef', boxShadow: '0 6px 20px rgba(15,27,45,.1)', fontSize: 13 },
} as const;

export function DailyTrendChart({ data }: { data: { label: string; calls: number; flagged: number }[] }) {
  return (
    <div role="img" aria-label="Daily processed calls and calls with suspected meaning errors">
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: -16 }}>
          <CartesianGrid stroke={C.grid} vertical={false} />
          <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={24} />
          <YAxis {...axisProps} allowDecimals={false} />
          <Tooltip {...tooltipProps} />
          <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} formatter={(value) => <span style={{ color: C.text }}>{value}</span>} />
          <Line type="monotone" dataKey="calls" name="Calls processed" stroke={C.s1} strokeWidth={2} dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }} />
          <Line type="monotone" dataKey="flagged" name="Calls with flags" stroke={C.s2} strokeWidth={2} dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HorizontalBarChart({ data, dataKey, unit = '', label }: {
  data: Record<string, string | number>[];
  dataKey: string;
  unit?: string;
  label: string;
}) {
  const height = Math.max(160, data.length * 40 + 20);
  return (
    <div role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 0 }} barCategoryGap={10}>
          <CartesianGrid stroke={C.grid} horizontal={false} />
          <XAxis type="number" {...axisProps} allowDecimals={false} hide />
          <YAxis type="category" dataKey="name" {...axisProps} width={190} tick={{ fill: C.text, fontSize: 12.5 }} />
          <Tooltip {...tooltipProps} formatter={(v) => [`${String(v)}${unit}`, label]} />
          <Bar dataKey={dataKey} fill={C.s1} radius={[0, 4, 4, 0]} maxBarSize={22}>
            <LabelList dataKey={dataKey} position="right" formatter={(v: unknown) => `${String(v)}${unit}`} style={{ fill: C.text, fontSize: 12, fontWeight: 600 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ColumnChart({ data, dataKey, unit = '', label }: {
  data: Record<string, string | number>[];
  dataKey: string;
  unit?: string;
  label: string;
}) {
  return (
    <div role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 20, right: 8, bottom: 0, left: -16 }} barCategoryGap="28%">
          <CartesianGrid stroke={C.grid} vertical={false} />
          <XAxis dataKey="name" {...axisProps} />
          <YAxis {...axisProps} unit={unit} allowDecimals={false} />
          <Tooltip {...tooltipProps} formatter={(v) => [`${String(v)}${unit}`, label]} />
          <Bar dataKey={dataKey} fill={C.s1} radius={[4, 4, 0, 0]} maxBarSize={48}>
            <LabelList dataKey={dataKey} position="top" formatter={(v: unknown) => `${String(v)}${unit}`} style={{ fill: C.text, fontSize: 12, fontWeight: 600 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
