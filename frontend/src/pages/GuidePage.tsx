import { Link } from 'react-router-dom';
import { ArrowRight, Check, Minus } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { Badge } from '../components/ui/Badge';
import { Card, CardHeader, PageHeader } from '../components/ui/Card';
import { flow, modules, roles } from '../content/product';

// Mirrors the @PreAuthorize rules in the services: admin, manager, employee.
const permissions: [string, boolean, boolean, boolean][] = [
  ['View dashboard, stock, catalogue and warehouses', true, true, true],
  ['Stock in, stock out and transfer', true, true, true],
  ['Raise purchase orders and receive goods', true, true, true],
  ['Adjust stock after a count', true, true, false],
  ['Add and edit products, categories and suppliers', true, true, false],
  ['Approve, send and cancel purchase orders (not your own, for managers)', true, true, false],
  ['Edit warehouses and zones', true, true, false],
  ['Reports, reorder planner and staff directory', true, true, false],
  ['Create warehouses, delete suppliers, manage accounts', true, false, false],
];

const terms = [
  ['Reorder level', 'When the total stock of a product reaches this number, a low stock alert is raised.'],
  ['Reorder quantity', 'How many units you normally order at a time.'],
  ['Lead time', 'Days a supplier takes to deliver after you order.'],
  ['Days of cover', 'How long the stock on hand will last at the recent rate of use.'],
  ['ABC analysis', 'Ranks products by how much value moves: A is the vital few, C the long tail.'],
  ['Dead stock', 'Stock on hand that has not gone out for a while.'],
];

export default function GuidePage() {
  const { user, hasRole } = useAuth();
  const mine = roles.find((r) => r.role === user?.role);

  return (
    <>
      <PageHeader title="Guide" description="What every part of StockPilot does, and how the pieces fit together." />

      <Card className="p-5">
        <h2 className="font-display text-xl font-bold">The everyday loop</h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {flow.map((step, index) => (
            <li key={step.title} className="rounded-xl bg-surface-2 p-3">
              <p className="text-sm font-extrabold">{index + 1}. {step.title}</p>
              <p className="mt-1 text-xs leading-5 text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </Card>

      <h2 className="font-display mb-3 mt-6 text-xl font-bold">Screens</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {modules.map(({ title, summary, icon: Icon, to, roles: allowed }) => {
          const open = !allowed || hasRole(...allowed);
          return (
            <Card key={title} className="flex flex-col p-5">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-brand-soft text-brand"><Icon className="size-4" /></span>
                <h3 className="text-sm font-extrabold">{title}</h3>
              </div>
              <p className="mt-3 flex-1 text-sm leading-6 text-muted">{summary}</p>
              <div className="mt-3">
                {open ? (
                  <Link to={to} className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline">
                    Open <ArrowRight className="size-3.5" />
                  </Link>
                ) : <Badge tone="neutral">Admin and manager only</Badge>}
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="mt-6 overflow-x-auto">
        <CardHeader title="Who can do what" subtitle={mine ? `You are signed in as ${mine.title.toLowerCase()}` : undefined} />
        <table className="mt-3 w-full min-w-130 text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th className="px-5 py-2 font-semibold">Action</th>
              {roles.map((r) => (
                <th key={r.role} className={`w-24 px-3 py-2 text-center font-semibold ${r.role === user?.role ? 'bg-brand-soft text-brand' : ''}`}>
                  {r.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {permissions.map(([action, ...allowed]) => (
              <tr key={action} className="border-b border-line last:border-0">
                <td className="px-5 py-2.5">{action}</td>
                {allowed.map((yes, index) => (
                  <td key={roles[index].role} className={`px-3 py-2.5 ${roles[index].role === user?.role ? 'bg-brand-soft/60' : ''}`}>
                    {yes
                      ? <Check className="mx-auto size-4 text-brand" aria-label="Yes" />
                      : <Minus className="mx-auto size-4 text-muted" aria-label="No" />}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Words used here" />
          <dl className="space-y-3 p-5 text-sm">
            {terms.map(([term, meaning]) => (
              <div key={term}>
                <dt className="font-extrabold">{term}</dt>
                <dd className="text-muted">{meaning}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card>
          <CardHeader title="Shortcuts" />
          <ul className="space-y-3 p-5 text-sm">
            <li><kbd className="rounded-md border border-line px-1.5 text-xs font-bold">Ctrl K</kbd> Search screens and products</li>
            <li><kbd className="rounded-md border border-line px-1.5 text-xs font-bold">Esc</kbd> Close a dialog</li>
            <li><kbd className="rounded-md border border-line px-1.5 text-xs font-bold">Enter</kbd> On the Scan desk, add the scanned code</li>
          </ul>
        </Card>
      </div>
    </>
  );
}
