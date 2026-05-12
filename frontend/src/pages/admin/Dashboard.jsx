import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import AdminLayout from '../../components/AdminLayout';
import { AnalyticsWidgets } from './Analytics';

const statusTone = {
  active: 'bg-emerald-100 text-emerald-700',
  canceled: 'bg-rose-100 text-rose-700',
  visitor: 'bg-amber-100 text-amber-700',
};

const prettyStatus = (status) => {
  if (status === 'active') return 'Active';
  if (status === 'canceled') return 'Lost';
  return 'Inactive';
};

const avatarFromName = (name = 'Customer') => {
  const seed = encodeURIComponent(name || 'Customer');
  return `https://api.dicebear.com/9.x/initials/svg?seed=${seed}&backgroundType=solid,gradientLinear`;
};

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCustomers, setTotalCustomers] = useState(0);
  const [activeCustomers, setActiveCustomers] = useState(0);
  const [lostCustomers, setLostCustomers] = useState(0);
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const pageSize = 24;
  const fmt = (value, digits = 2) => Number(value || 0).toFixed(digits);

  useEffect(() => {
    fetchCustomers();
  }, [currentPage, selectedFilter, search]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedFilter]);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const statusParam = selectedFilter === 'all' ? '' : selectedFilter === 'active' ? 'active' : 'inactive';

      const [listRes, activeRes, lostRes] = await Promise.all([
        axios.get('/api/admin/customers', {
          params: {
            lite: 1,
            page: currentPage,
            page_size: pageSize,
            q: search,
            status: statusParam,
          },
        }),
        axios.get('/api/admin/customers', { params: { lite: 1, page: 1, page_size: 1, status: 'active' } }),
        axios.get('/api/admin/customers', { params: { lite: 1, page: 1, page_size: 1, status: 'inactive' } }),
      ]);

      const items = listRes.data.items || [];
      setCustomers(items);
      setTotalPages(listRes.data.total_pages || 1);
      setTotalCustomers(listRes.data.total || 0);
      setActiveCustomers(activeRes.data.total || 0);
      setLostCustomers(lostRes.data.total || 0);
      if (items.length) setSelectedCustomerId(items[0].id);
    } catch (error) {
      setCustomers([]);
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const kpi = useMemo(() => {
    return {
      total: totalCustomers,
      active: activeCustomers,
      lost: lostCustomers,
    };
  }, [totalCustomers, activeCustomers, lostCustomers]);

  const filteredCustomers = customers;

  const selectedCustomer = useMemo(() => {
    return filteredCustomers.find((c) => c.id === selectedCustomerId) || filteredCustomers[0] || null;
  }, [filteredCustomers, selectedCustomerId]);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-800 sm:text-3xl">Welcome, Admin!</h1>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-600">Total Customers</p>
              <p className="mt-2 text-2xl font-bold text-indigo-700 sm:text-3xl">{kpi.total}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-600">Active Leads</p>
              <p className="mt-2 text-2xl font-bold text-emerald-700 sm:text-3xl">{kpi.active}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-600">Lost Customers</p>
              <p className="mt-2 text-2xl font-bold text-rose-700 sm:text-3xl">{kpi.lost}</p>
            </div>
            <button
              onClick={() => navigate('/admin/kpi-snapshot')}
              className="rounded-xl border border-indigo-200 bg-gradient-to-br from-indigo-600 to-indigo-500 p-4 text-left text-white shadow-sm transition hover:shadow-md"
            >
              <p className="text-xs font-semibold text-indigo-100">KPI Widget</p>
              <p className="mt-1 text-lg font-bold">Open</p>
              <p className="text-xs text-indigo-100">Expand full KPI view</p>
            </button>
            <button
              onClick={() => navigate('/admin/segments')}
              className="rounded-xl border border-sky-200 bg-gradient-to-br from-sky-600 to-blue-500 p-4 text-left text-white shadow-sm transition hover:shadow-md"
            >
              <p className="text-xs font-semibold text-sky-100">Segmentation Widget</p>
              <p className="mt-1 text-lg font-bold">Open</p>
              <p className="text-xs text-sky-100">Expand segment details</p>
            </button>
          </div>
        </div>

        <AnalyticsWidgets />

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm xl:col-span-2">
            <div className="rounded-t-2xl bg-gradient-to-r from-blue-700 to-blue-500 px-4 py-3 text-white">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-xl font-bold">Customer List</h2>
                <div className="self-start rounded-lg bg-white/20 px-3 py-1 text-xs sm:self-auto">{totalCustomers} total records</div>
              </div>
            </div>
            <div className="space-y-4 p-4">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                className="w-full rounded-lg border border-slate-200 px-4 py-2 text-sm outline-none ring-indigo-200 focus:ring"
              />

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setSelectedFilter('all')}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                    selectedFilter === 'all' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  All
                </button>
                <button
                  onClick={() => setSelectedFilter('active')}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                    selectedFilter === 'active' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Active
                </button>
                <button
                  onClick={() => setSelectedFilter('lost')}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                    selectedFilter === 'lost' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Lost
                </button>
              </div>

              {loading ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-slate-500">Loading customers...</div>
              ) : (
                <div className="space-y-3">
                  {filteredCustomers.map((c) => {
                    const tone = statusTone[c.subscription_status] || 'bg-slate-100 text-slate-700';
                    return (
                      <button
                        key={c.id}
                        onClick={() => setSelectedCustomerId(c.id)}
                        className={`w-full rounded-xl border p-3 text-left transition hover:shadow-sm ${
                          selectedCustomer?.id === c.id ? 'border-blue-300 bg-blue-50' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <img src={avatarFromName(c.name)} alt={c.name} className="h-11 w-11 rounded-full border border-slate-200 bg-white" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="truncate font-semibold text-slate-800">{c.name}</p>
                              <span className={`rounded-md px-2 py-1 text-xs font-semibold ${tone}`}>{prettyStatus(c.subscription_status)}</span>
                            </div>
                            <div className="mt-1 grid grid-cols-1 gap-1 text-xs text-slate-600 sm:grid-cols-2 sm:gap-2">
                              <p className="truncate">{c.email || '-'}</p>
                              <p className="truncate">{c.phone || '-'}</p>
                              <p>Membership: {c.membership_years ?? '-'}y</p>
                              <p>Avg Session: {fmt(c.avg_session_duration, 1)}m</p>
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}

                  <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-slate-600">Page {currentPage} / {totalPages}</p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        disabled={currentPage <= 1}
                        className="rounded-md bg-white px-3 py-1 text-xs font-semibold text-slate-700 disabled:opacity-40"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        disabled={currentPage >= totalPages}
                        className="rounded-md bg-white px-3 py-1 text-xs font-semibold text-slate-700 disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          <aside className="space-y-4">
            <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="rounded-t-2xl bg-gradient-to-r from-blue-700 to-blue-500 px-4 py-3 text-white">
                <h2 className="text-xl font-bold">Customer Details</h2>
              </div>
              <div className="p-4">
                {selectedCustomer ? (
                  <>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="flex items-start gap-3">
                        <img src={avatarFromName(selectedCustomer.name)} alt={selectedCustomer.name} className="h-14 w-14 rounded-full border border-slate-200 bg-white" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-xl font-bold text-slate-800">{selectedCustomer.name}</p>
                            <span className={`inline-block rounded-md px-2 py-1 text-xs font-semibold ${statusTone[selectedCustomer.subscription_status] || 'bg-slate-100 text-slate-700'}`}>
                              {prettyStatus(selectedCustomer.subscription_status)}
                            </span>
                          </div>
                          <p className="mt-1 truncate text-sm text-slate-500">{selectedCustomer.email || '-'}</p>
                          <p className="mt-1 text-xs text-slate-500">
                            Signup: {selectedCustomer.created_at ? new Date(selectedCustomer.created_at).toLocaleDateString() : '-'} · Quarter: {selectedCustomer.signup_quarter || selectedCustomer.metrics?.signup_quarter || '-'}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                      <div className="rounded-lg bg-indigo-50 p-2 text-center">
                        <p className="text-[11px] font-medium text-indigo-600">Membership</p>
                        <p className="text-sm font-bold text-indigo-800">{selectedCustomer.membership_years ?? '-'}y</p>
                      </div>
                      <div className="rounded-lg bg-emerald-50 p-2 text-center">
                        <p className="text-[11px] font-medium text-emerald-600">Purchases</p>
                        <p className="text-sm font-bold text-emerald-800">{selectedCustomer.total_purchases ?? '-'}</p>
                      </div>
                      <div className="rounded-lg bg-amber-50 p-2 text-center">
                        <p className="text-[11px] font-medium text-amber-600">Avg Session</p>
                        <p className="text-sm font-bold text-amber-800">{fmt(selectedCustomer.avg_session_duration, 1)}m</p>
                      </div>
                      <div className="rounded-lg bg-cyan-50 p-2 text-center">
                        <p className="text-[11px] font-medium text-cyan-600">Login Freq</p>
                        <p className="text-sm font-bold text-cyan-800">{fmt(selectedCustomer.avg_login_frequency, 2)}</p>
                      </div>
                      <div className="rounded-lg bg-sky-50 p-2 text-center sm:col-span-2 lg:col-span-2">
                        <p className="text-[11px] font-medium text-sky-600">Total Session Duration</p>
                        <p className="text-sm font-bold text-sky-800">{fmt(selectedCustomer.total_session_duration_minutes, 1)}m</p>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2 text-sm md:grid-cols-2">
                      <div className="rounded-lg border border-slate-200 px-3 py-2">
                        <p className="text-xs font-medium text-slate-500">Phone</p>
                        <p className="font-semibold text-slate-700">{selectedCustomer.phone || '-'}</p>
                      </div>
                      <div className="rounded-lg border border-slate-200 px-3 py-2">
                        <p className="text-xs font-medium text-slate-500">Segment</p>
                        <p className="font-semibold text-slate-700">{selectedCustomer.segment_name || selectedCustomer.segment || '-'}</p>
                      </div>
                      <div className="rounded-lg border border-slate-200 px-3 py-2 md:col-span-2">
                        <p className="text-xs font-medium text-slate-500">Location</p>
                        <p className="font-semibold text-slate-700">{[selectedCustomer.city, selectedCustomer.country].filter(Boolean).join(', ') || '-'}</p>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-slate-500">Select a customer to view details.</p>
                )}
              </div>
            </section>

          </aside>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;