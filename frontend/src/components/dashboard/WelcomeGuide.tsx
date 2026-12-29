import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Check, Circle, X } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { flow } from '../../content/product';
import { useProductLookup, useSuppliers, useWarehouses } from '../../lib/queries';
import { LogoMark } from '../brand/LogoMark';
import { buttonClass, IconButton } from '../ui/Button';

/** Explains the whole application on the dashboard, and shows what is still to be set up. */
export function WelcomeGuide({ units, onHide }: { units: number | undefined; onHide: () => void }) {
  const { hasRole } = useAuth();
  const warehouses = useWarehouses();
  const suppliers = useSuppliers();
  const products = useProductLookup();

  const setup = [
    { label: 'Add a warehouse', done: !!warehouses.data?.length, to: '/warehouses' },
    { label: 'Add a supplier', done: !!suppliers.data?.length, to: '/suppliers' },
    { label: 'Add products', done: !!products.data?.length, to: '/products' },
    { label: 'Receive your first stock', done: !!units, to: '/scan' },
  ];
  const loaded = warehouses.data && suppliers.data && products.data && units !== undefined;
  const remaining = loaded ? setup.filter((step) => !step.done).length : 0;

  return (
    <section className="animate-rise relative mb-4 overflow-hidden rounded-2xl bg-linear-to-br from-[#14231b] to-[#1f6b4a] p-5 text-white shadow-card sm:p-6">
      <IconButton label="Hide the guide" icon={X} onClick={onHide}
        className="absolute right-3 top-3 text-white/70 hover:bg-white/10 hover:text-white" />
      <div className="flex items-center gap-4 pr-10">
        <LogoMark animated className="size-14 ring-1 ring-white/20 rounded-[15px]" />
        <div>
          <h2 className="font-display text-xl font-bold">How StockPilot works</h2>
          <p className="text-sm text-white/75">
            It counts your stock in every warehouse and keeps shelves from running empty. Pick a step to begin.
          </p>
        </div>
      </div>

      <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {flow.map((step, index) => (
          <li key={step.title}>
            <Link to={step.to} className="group flex h-full flex-col rounded-xl border border-white/12 bg-white/7 p-3 transition hover:-translate-y-0.5 hover:bg-white/14">
              <span className="flex items-center gap-2 text-sm font-extrabold">
                <span className="flex size-6 items-center justify-center rounded-full bg-[#f2a93b] text-xs text-[#1b1406]">{index + 1}</span>
                {step.title}
                <ArrowRight className="ml-auto size-3.5 opacity-0 transition group-hover:opacity-100" />
              </span>
              <span className="mt-2 text-xs leading-5 text-white/70">{step.text}</span>
            </Link>
          </li>
        ))}
      </ol>

      {remaining > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2 text-xs">
          {setup.map((step) => (
            <li key={step.label}>
              <Link to={step.to} className="flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 font-semibold hover:bg-white/10">
                {step.done ? <Check className="size-3.5 text-[#9fd3b4]" /> : <Circle className="size-3.5 text-white/50" />}
                {step.label}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Link to="/guide" className={buttonClass('accent', 'sm')}><BookOpen className="size-3.5" /> Read the full guide</Link>
        <span className="text-xs text-white/60">
          Press <kbd className="rounded border border-white/25 px-1">Ctrl K</kbd> anywhere to search
          {hasRole('EMPLOYEE') ? '. Reports and the planner are for managers.' : '.'}
        </span>
      </div>
    </section>
  );
}
