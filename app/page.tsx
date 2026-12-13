import Link from 'next/link';

const highlights = [
  {
    title: 'Restaurants, Menus & Staff',
    description: 'Manage restaurants, categories, food items, and staff rosters in one place.',
  },
  {
    title: 'Orders, Payments & Delivery',
    description: 'Track customer orders, line items, payment statuses, and delivery progress.',
  },
  {
    title: 'Connected to NestJS + MySQL',
    description: 'Built to pair with your REST endpoints for Customer, Restaurant, Category, Orders, and more.',
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navigation */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-600 text-sm font-bold text-white">
              KF
            </span>
            <span className="text-lg font-bold tracking-tight text-slate-900">KusinaFlow</span>
          </div>

          <nav className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
            >
              Create Account
            </Link>
            <Link
              href="/dashboard"
              className="hidden sm:inline-flex rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Dashboard
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-6 py-16 md:py-24">
          <div className="max-w-2xl">
            <span className="inline-block rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700 ring-1 ring-inset ring-orange-200">
              ADET Full-Stack Project
            </span>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Streamline restaurant operations and customer orders.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
              A clean management interface for customers, restaurants, menu categories, food items,
              orders, payments, deliveries, and staff—powered by your NestJS and MySQL backend.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="rounded-lg bg-orange-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-orange-700"
              >
                Get Started
              </Link>
              <Link
                href="/login"
                className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Login
              </Link>
              <Link
                href="/dashboard"
                className="rounded-lg px-4 py-3 text-sm font-medium text-orange-700 hover:bg-orange-50"
              >
                Open Dashboard -&gt;
              </Link>
            </div>
          </div>

          {/* Feature Cards */}
          <div className="mt-16 grid gap-6 sm:grid-cols-3">
            {highlights.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <h2 className="text-base font-semibold text-slate-900">{item.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        KusinaFlow Student Portal - Next.js + NestJS + MySQL
      </footer>
    </div>
  );
}