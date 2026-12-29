import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, LayoutDashboard, LogIn, Moon, Sun, UserPlus } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { WarehouseScene } from '../components/brand/WarehouseScene';
import { Logo } from '../components/layout/Logo';
import { buttonClass, IconButton } from '../components/ui/Button';
import { flow, modules, roles } from '../content/product';
import { useTheme } from '../theme/ThemeContext';

const sections = [
  ['features', 'Features'],
  ['how', 'How it works'],
  ['roles', 'Who it is for'],
  ['inside', 'Under the hood'],
  ['faq', 'Questions'],
] as const;

const services = [
  'API Gateway', 'Service Discovery', 'Auth', 'Users', 'Products', 'Suppliers', 'Warehouses', 'Inventory',
  'Purchase Orders', 'Notifications',
];

const stack = ['React', 'TypeScript', 'Spring Boot', 'Spring Cloud', 'Spring Security', 'JWT', 'Apache Kafka', 'MySQL', 'Swagger'];

const questions = [
  ['Who can create an account?',
    'Anyone on your team can register. New accounts start as employees; an admin raises the role when needed.'],
  ['Do I need a special barcode scanner?',
    'No. A USB or Bluetooth scanner that types like a keyboard works with the Scan desk, and you can always type the SKU.'],
  ['What happens when stock runs low?',
    'The inventory service raises an alert, the notification service tells the team, and the order form opens pre-filled.'],
  ['Can someone approve their own order?',
    'A manager cannot approve an order they created. Another manager or an admin has to check it.'],
];

function Heading({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div className="mx-auto mb-10 max-w-2xl text-center">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">{eyebrow}</p>
      <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">{title}</h2>
      {text && <p className="mt-3 text-sm leading-6 text-muted">{text}</p>}
    </div>
  );
}

export default function LandingPage() {
  const { user } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  const primary = user
    ? { to: '/dashboard', label: 'Open your dashboard', icon: LayoutDashboard }
    : { to: '/register', label: 'Get started', icon: UserPlus };

  return (
    <div className="bg-contour min-h-screen">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Link to="/" aria-label="StockPilot home"><Logo animated /></Link>
          <nav className="hidden gap-5 text-sm font-semibold text-muted lg:flex" aria-label="Sections">
            {sections.map(([id, label]) => <a key={id} href={`#${id}`} className="hover:text-ink">{label}</a>)}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <IconButton label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}
              icon={theme === 'dark' ? Sun : Moon} onClick={toggle} />
            {!user && <Link to="/login" className={buttonClass('secondary')}>Sign in</Link>}
            <span className="hidden sm:block">
              <Link to={primary.to} className={buttonClass('primary')}>{primary.label}</Link>
            </span>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:py-20">
          <div className="animate-rise">
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-bold text-muted">
              <span className="size-2 rounded-full bg-accent" /> Inventory and warehouse management
            </p>
            <h1 className="font-display mt-5 text-4xl font-bold leading-[1.08] sm:text-6xl">
              Every shelf, <em className="text-brand">accounted for.</em>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-muted">
              StockPilot keeps count across all your warehouses, warns you before a shelf runs empty and turns that
              warning into a purchase order your team can approve and receive.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={primary.to} className={buttonClass('primary', 'lg')}>
                <primary.icon className="size-4" /> {primary.label}
              </Link>
              <a href="#how" className={buttonClass('secondary', 'lg')}>
                See how it works <ArrowRight className="size-4" />
              </a>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs font-semibold text-muted">
              {['Role based access', 'Full stock history', 'Light and dark themes'].map((item) => (
                <li key={item} className="flex items-center gap-1.5"><Check className="size-3.5 text-brand" />{item}</li>
              ))}
            </ul>
          </div>
          <div className="animate-rise overflow-hidden rounded-3xl bg-linear-to-br from-[#14231b] to-[#1f6b4a] p-3 shadow-card [animation-delay:0.15s]">
            <WarehouseScene className="h-72 sm:h-96" />
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
          <Heading eyebrow="Features" title="Everything the stockroom needs"
            text="Ten modules that share one set of numbers, so the floor, the buyer and the manager see the same truth." />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {modules.map(({ title, summary, icon: Icon }) => (
              <article key={title} className="group rounded-2xl border border-line bg-surface p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand/40">
                <span className="flex size-11 items-center justify-center rounded-xl bg-brand-soft text-brand transition group-hover:bg-brand group-hover:text-on-brand">
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-4 text-base font-extrabold">{title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted">{summary}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="how" className="scroll-mt-20 border-y border-line bg-surface/60 py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Heading eyebrow="How it works" title="From empty shelf to full shelf"
              text="Five steps, and the system does the reminding." />
            <ol className="grid gap-4 md:grid-cols-5">
              {flow.map((step, index) => (
                <li key={step.title} className="relative rounded-2xl border border-line bg-surface p-4">
                  <span className="font-display flex size-9 items-center justify-center rounded-full bg-accent text-base font-bold text-[#1b1406]">
                    {index + 1}
                  </span>
                  <h3 className="mt-3 text-sm font-extrabold">{step.title}</h3>
                  <p className="mt-1 text-xs leading-5 text-muted">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="roles" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
          <Heading eyebrow="Who it is for" title="Choose how you work"
            text="Each role sees what it needs and nothing it should not." />
          <div className="grid gap-4 md:grid-cols-3">
            {roles.map(({ role, icon: Icon, title, text, can }) => (
              <article key={role} className="flex flex-col rounded-2xl border border-line bg-surface p-6 shadow-card">
                <Icon className="size-6 text-brand" />
                <h3 className="font-display mt-3 text-2xl font-bold">{title}</h3>
                <p className="text-sm text-muted">{text}</p>
                <ul className="my-5 flex-1 space-y-2 text-sm">
                  {can.map((item) => (
                    <li key={item} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-brand" />{item}</li>
                  ))}
                </ul>
                <button type="button" className={buttonClass('secondary')}
                  onClick={() => navigate(user ? '/dashboard' : `/login?role=${role.toLowerCase()}`)}>
                  <LogIn className="size-4" /> {user ? 'Go to dashboard' : `Sign in as ${title.toLowerCase()}`}
                </button>
              </article>
            ))}
          </div>
        </section>

        <section id="inside" className="scroll-mt-20 bg-side py-16 text-white">
          <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#f2a93b]">Under the hood</p>
            <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">Built as independent services</h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-white/70">
              Each part of the business has its own service and database. They find each other through service
              discovery and share changes as Kafka events.
            </p>
            <ul className="mt-8 flex flex-wrap justify-center gap-2">
              {services.map((name) => (
                <li key={name} className="rounded-xl border border-white/15 bg-white/7 px-4 py-2 text-sm font-semibold">{name}</li>
              ))}
            </ul>
            <p className="mt-8 text-xs text-white/55">{stack.join(' · ')}</p>
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-16 sm:px-6">
          <Heading eyebrow="Questions" title="Before you start" />
          <div className="space-y-3">
            {questions.map(([question, answer]) => (
              <details key={question} className="group rounded-2xl border border-line bg-surface p-4">
                <summary className="cursor-pointer text-sm font-extrabold marker:text-brand">{question}</summary>
                <p className="mt-2 text-sm leading-6 text-muted">{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <div className="rounded-3xl bg-linear-to-br from-[#1f6b4a] to-[#14231b] px-6 py-12 text-center text-white">
            <h2 className="font-display text-3xl font-bold">Know what you have before someone asks.</h2>
            <div className="mt-6 flex justify-center">
              <Link to={primary.to} className={buttonClass('accent', 'lg')}>
                <primary.icon className="size-4" /> {primary.label}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <p className="text-xs text-muted">Smart Inventory and Warehouse Management System</p>
        </div>
      </footer>
    </div>
  );
}
