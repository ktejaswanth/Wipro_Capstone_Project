import { useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Table as TableIcon, LineChart } from 'lucide-react';
import { formatNumber } from '../../lib/format';
import type { TrendPoint } from '../../lib/types';
import { IconButton } from '../ui/Button';
import { Table } from '../ui/Table';
import { ChartTooltip } from './ChartTooltip';

const series = [
  { key: 'inward', name: 'Stock in', color: 'var(--series-1)' },
  { key: 'outward', name: 'Stock out', color: 'var(--series-2)' },
] as const;

const shortDate = (date: string) =>
  new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

/** Units moved per day, with a table view of the same numbers. */
export function TrendChart({ data }: { data: TrendPoint[] }) {
  const [asTable, setAsTable] = useState(false);
  const points = data.map((point) => ({ ...point, label: shortDate(point.date) }));

  return (
    <div className="px-3 pb-4 pt-2">
      <div className="flex items-center justify-end gap-4 px-2">
        {series.map((item) => (
          <span key={item.key} className="flex items-center gap-1.5 text-xs text-muted">
            <span className="h-0.5 w-4 rounded" style={{ background: item.color }} />
            {item.name}
          </span>
        ))}
        <IconButton label={asTable ? 'Show chart' : 'Show as table'} icon={asTable ? LineChart : TableIcon}
          onClick={() => setAsTable((value) => !value)} />
      </div>
      {asTable ? (
        <div className="max-h-64 overflow-y-auto">
          <Table
            rows={[...points].reverse().filter((point) => point.inward || point.outward)}
            rowKey={(point) => point.date}
            columns={[
              { header: 'Date', cell: (point) => point.label },
              { header: 'Stock in', align: 'right', cell: (point) => formatNumber(point.inward) },
              { header: 'Stock out', align: 'right', cell: (point) => formatNumber(point.outward) },
            ]}
          />
        </div>
      ) : (
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
              <CartesianGrid vertical={false} stroke="var(--grid)" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={28}
                tick={{ fill: 'var(--muted)', fontSize: 11 }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} width={52} />
              <Tooltip content={({ active, payload, label }) => (
                <ChartTooltip active={active} payload={payload} label={label} format={formatNumber} />
              )} />
              {series.map((item) => (
                <Area key={item.key} dataKey={item.key} name={item.name} type="monotone" stroke={item.color}
                  strokeWidth={2} fill={item.color} fillOpacity={0.08}
                  activeDot={{ r: 4, stroke: 'var(--surface)', strokeWidth: 2 }} />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
