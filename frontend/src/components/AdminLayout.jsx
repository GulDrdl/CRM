import { NavLink, useNavigate } from 'react-router-dom';
import { useContext, useState } from 'react';
import AuthContext from '../context/AuthContext';

const AdminLayout = ({ children }) => {
  const { logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/');
  };

  const navClass = ({ isActive }) =>
    `rounded-xl px-4 py-2 text-sm font-medium transition-colors ${isActive ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-700 hover:bg-indigo-100'}`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50 to-rose-50">
      <header className="sticky top-0 z-20 border-b border-indigo-100 bg-white/90 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 py-3 md:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-sm">★</span>
              <span className="truncate text-base font-bold text-indigo-700 sm:text-lg">CRM Admin</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Toggle menu"
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-200 text-indigo-700 hover:bg-indigo-50 md:hidden"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  {mobileMenuOpen ? <path d="M18 6 6 18M6 6l12 12" /> : <path d="M3 6h18M3 12h18M3 18h18" />}
                </svg>
              </button>

              <button
                onClick={handleLogout}
                className="hidden rounded-xl bg-rose-50 px-4 py-2 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-100 md:inline-flex"
              >
                Logout
              </button>
            </div>
          </div>

          <div className={`${mobileMenuOpen ? 'mt-3 block' : 'hidden'} md:mt-3 md:block`}>
            <div className="rounded-2xl border border-indigo-100 bg-white/80 p-2">
              <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center md:justify-between">
                <nav className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:flex md:flex-wrap md:items-center md:gap-2">
                  <NavLink to="/admin/dashboard" className={navClass} onClick={() => setMobileMenuOpen(false)}>
                    Dashboard
                  </NavLink>
                  <NavLink to="/admin/customers" className={navClass} onClick={() => setMobileMenuOpen(false)}>
                    Customers
                  </NavLink>
                  <NavLink to="/admin/kpi-snapshot" className={navClass} onClick={() => setMobileMenuOpen(false)}>
                    KPI Snapshot
                  </NavLink>
                  <NavLink to="/admin/segments" className={navClass} onClick={() => setMobileMenuOpen(false)}>
                    Segmentation
                  </NavLink>
                  <NavLink to="/admin/mail" className={navClass} onClick={() => setMobileMenuOpen(false)}>
                    Mail
                  </NavLink>
                </nav>

                <button
                  onClick={handleLogout}
                  className="rounded-xl bg-rose-50 px-4 py-2 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-100 md:hidden"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-4 md:p-6">
        {children}
      </main>
    </div>
  );
};

export default AdminLayout;