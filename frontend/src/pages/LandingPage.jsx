import { Link } from 'react-router-dom';

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <header className="sticky top-0 z-20 border-b border-white/60 bg-white/70 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-indigo-600 to-blue-500 shadow" />
            <h1 className="text-xl font-bold text-slate-800">CRM Admin</h1>
          </div>
          <div className="flex items-center space-x-4">
            <Link to="/login" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition">
              Login
            </Link>
            <Link to="/customer/register" className="rounded-lg border border-cyan-200 bg-white px-4 py-2 text-sm font-semibold text-cyan-700 hover:bg-cyan-50 transition">
              Register
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-16">
        <section className="flex flex-col justify-center">
          <div className="inline-flex w-fit items-center gap-2 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
            Admin Only Panel
          </div>
          <h2 className="mt-4 text-4xl font-extrabold leading-tight text-slate-900 sm:text-5xl">
            CRM yönetimini tek ekrandan kolaylaştırın.
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            Müşteri takibi, KPI analizi ve segmentasyon için sade, hızlı ve güvenli bir admin deneyimi.
          </p>
        </section>

        <section className="rounded-3xl border border-white/70 bg-white/80 p-6 shadow-xl backdrop-blur">
          <h3 className="text-lg font-bold text-slate-800">Öne Çıkan Özellikler</h3>
          <div className="mt-4 space-y-3">
            <div className="rounded-xl bg-indigo-50 p-4">
              <p className="text-sm font-semibold text-indigo-700">📊 KPI Snapshot</p>
              <p className="mt-1 text-sm text-slate-600">Anlık performans göstergelerini tek bakışta izleyin.</p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-4">
              <p className="text-sm font-semibold text-emerald-700">👥 Customer Overview</p>
              <p className="mt-1 text-sm text-slate-600">Müşteri kartlarıyla hızlı filtreleme ve aksiyon alın.</p>
            </div>
            <div className="rounded-xl bg-sky-50 p-4">
              <p className="text-sm font-semibold text-sky-700">🧩 Segmentation</p>
              <p className="mt-1 text-sm text-slate-600">Yüksek değerli, riskli ve büyüme segmentlerini yönetin.</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default LandingPage;