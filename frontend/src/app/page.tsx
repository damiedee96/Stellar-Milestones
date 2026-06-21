import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-stellar-blue via-gray-900 to-black text-white">
      <nav className="flex items-center justify-between px-8 py-5 border-b border-white/10">
        <span className="text-xl font-bold tracking-tight">⭐ Stellar Milestones</span>
        <div className="flex gap-4">
          <Link href="/auth/login" className="text-sm text-gray-300 hover:text-white transition">Log in</Link>
          <Link href="/auth/register" className="text-sm bg-brand-500 hover:bg-brand-600 px-4 py-2 rounded-lg transition">
            Get started
          </Link>
        </div>
      </nav>

      <section className="max-w-4xl mx-auto px-8 py-28 text-center">
        <div className="inline-block text-xs font-semibold uppercase tracking-widest text-brand-500 bg-brand-50/10 px-3 py-1 rounded-full mb-6">
          Powered by Stellar Network
        </div>
        <h1 className="text-5xl md:text-6xl font-extrabold leading-tight mb-6">
          Work delivery meets <br />
          <span className="text-brand-500">programmable payment</span>
        </h1>
        <p className="text-lg text-gray-400 max-w-2xl mx-auto mb-10">
          Structure projects into verifiable milestones. Lock funds in escrow. Release payments
          automatically when milestones are approved — no middlemen, no disputes.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/auth/register" className="bg-brand-500 hover:bg-brand-600 px-8 py-3 rounded-xl font-semibold transition">
            Start a project
          </Link>
          <Link href="/dashboard" className="border border-white/20 hover:border-white/40 px-8 py-3 rounded-xl font-semibold transition">
            View dashboard
          </Link>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-8 pb-24 grid md:grid-cols-3 gap-6">
        {[
          { icon: '🔒', title: 'Escrowed Funds', desc: 'Client funds are locked on-chain until milestone conditions are met.' },
          { icon: '✅', title: 'Verified Delivery', desc: 'Freelancers submit evidence; clients review and approve milestones.' },
          { icon: '⚡', title: 'Instant Settlement', desc: 'Funds release automatically to the freelancer\'s Stellar wallet on approval.' },
        ].map((f) => (
          <div key={f.title} className="bg-white/5 border border-white/10 rounded-2xl p-6">
            <div className="text-3xl mb-3">{f.icon}</div>
            <h3 className="font-semibold mb-2">{f.title}</h3>
            <p className="text-sm text-gray-400">{f.desc}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
