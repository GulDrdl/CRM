import { useContext, useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import CustomerLayout from '../../components/CustomerLayout';
import AuthContext from '../../context/AuthContext';

const Dashboard = () => {
  const navigate = useNavigate();
  const { logout, updateSession } = useContext(AuthContext);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [profileForm, setProfileForm] = useState(null);
  const [supportMessage, setSupportMessage] = useState('');
  const [passwordForm, setPasswordForm] = useState({ current_password: '', new_password: '' });
  const [toast, setToast] = useState('');

  const formatNumber = (value, digits = 2) => Number(value || 0).toFixed(digits);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/customer/dashboard');
      setData(response.data);
      setProfileForm(response.data?.profile || {});
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.put('/api/customer/update', profileForm);
      const payload = response?.data || {};

      if (payload?.user?.email || payload?.token) {
        updateSession({
          token: payload?.token,
          email: payload?.user?.email,
          role: payload?.user?.role,
        });
      }

      if (payload?.force_reauth) {
        logout();
        navigate('/customer/login', { replace: true });
        return;
      }

      setToast(payload?.email_changed ? 'Email updated' : 'Profile updated.');
      await fetchDashboard();
    } catch (err) {
      setError(err?.response?.data?.error || 'Profile update failed.');
    }
  };

  const sendSupport = async (e) => {
    e.preventDefault();
    if (!supportMessage.trim()) return;
    try {
      await axios.post('/api/customer/support', { content: supportMessage.trim() });
      setSupportMessage('');
      setToast('Support message sent.');
      await fetchDashboard();
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not send support message.');
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    try {
      await axios.put('/api/customer/change-password', passwordForm);
      setPasswordForm({ current_password: '', new_password: '' });
      setToast('Password changed.');
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not change password.');
    }
  };

  return (
    <CustomerLayout>
      <h2 className="mb-5 text-xl font-bold text-slate-800 sm:text-2xl">Customer Dashboard</h2>

      {loading && <div className="rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-2 text-cyan-700">Loading...</div>}
      {error && <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">{error}</div>}
      {toast && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-700">{toast}</div>}

      {data && (
        <div className="space-y-5">
          <section className="rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm">
            <div className="mb-3 flex flex-col gap-1 text-xs text-slate-500 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
              <span className="break-words">
                Signup Date: {data.profile?.created_at ? new Date(data.profile.created_at).toLocaleDateString() : '-'}
              </span>
              <span className="break-words">
                Signup Quarter: {data.profile?.signup_quarter || data.metrics?.signup_quarter || '-'}
              </span>
            </div>
            <h3 className="mb-3 font-semibold text-slate-800">Overview Metrics</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <div className="rounded-xl bg-indigo-50 p-3 text-sm sm:text-base"><strong>Total Purchases:</strong> {data.metrics?.total_purchases ?? 0}</div>
              <div className="rounded-xl bg-violet-50 p-3 text-sm sm:text-base"><strong>Login Frequency:</strong> {formatNumber(data.metrics?.login_frequency, 2)}</div>
              <div className="rounded-xl bg-amber-50 p-3 text-sm sm:text-base"><strong>Average Session Duration:</strong> {formatNumber(data.metrics?.average_session_duration ?? data.metrics?.session_duration_avg, 1)} min</div>
              <div className="rounded-xl bg-cyan-50 p-3 text-sm sm:text-base"><strong>Total Session Duration:</strong> {formatNumber(data.metrics?.total_session_duration_minutes, 1)} min</div>
              <div className="rounded-xl bg-rose-50 p-3 text-sm sm:text-base sm:col-span-2 xl:col-span-1"><strong>Membership Years:</strong> {formatNumber(data.metrics?.membership_years, 2)}</div>
            </div>
          </section>

          <section className="rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm">
            <h3 className="mb-3 font-semibold text-slate-800">Profile</h3>
            {profileForm && (
              <form onSubmit={updateProfile} className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <input className="rounded-xl border border-slate-300 px-3 py-2" value={profileForm.name || ''} onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))} placeholder="Name" />
                <input className="rounded-xl border border-slate-300 px-3 py-2" value={profileForm.email || ''} onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))} placeholder="Email" type="email" />
                <input className="rounded-xl border border-slate-300 px-3 py-2" value={profileForm.age || ''} onChange={(e) => setProfileForm((p) => ({ ...p, age: e.target.value }))} placeholder="Age" type="number" />
                <input className="rounded-xl border border-slate-300 px-3 py-2" value={profileForm.gender || ''} onChange={(e) => setProfileForm((p) => ({ ...p, gender: e.target.value }))} placeholder="Gender" />
                <input className="rounded-xl border border-slate-300 px-3 py-2" value={profileForm.phone || ''} onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))} placeholder="Phone" />
                <input className="rounded-xl border border-slate-300 px-3 py-2" value={profileForm.country || ''} onChange={(e) => setProfileForm((p) => ({ ...p, country: e.target.value }))} placeholder="Country" />
                <input className="rounded-xl border border-slate-300 px-3 py-2" value={profileForm.city || ''} onChange={(e) => setProfileForm((p) => ({ ...p, city: e.target.value }))} placeholder="City" />
                <div className="md:col-span-2">
                  <button className="rounded-xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white">Save Profile</button>
                </div>
              </form>
            )}
          </section>

          <section className="rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm">
            <h3 className="mb-3 font-semibold text-slate-800">Change Password</h3>
            <form onSubmit={changePassword} className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <input type="password" className="rounded-xl border border-slate-300 px-3 py-2" value={passwordForm.current_password} onChange={(e) => setPasswordForm((p) => ({ ...p, current_password: e.target.value }))} placeholder="Current password" />
              <input type="password" className="rounded-xl border border-slate-300 px-3 py-2" value={passwordForm.new_password} onChange={(e) => setPasswordForm((p) => ({ ...p, new_password: e.target.value }))} placeholder="New password" />
              <div className="md:col-span-2">
                <button className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Update Password</button>
              </div>
            </form>
          </section>

          <section className="rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm">
            <h3 className="mb-3 font-semibold text-slate-800">Support</h3>
            <form onSubmit={sendSupport}>
              <textarea className="w-full rounded-xl border border-slate-300 px-3 py-2" rows={4} placeholder="Write your message to admin..." value={supportMessage} onChange={(e) => setSupportMessage(e.target.value)} />
              <button className="mt-3 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">Send Message</button>
            </form>
          </section>
        </div>
      )}
    </CustomerLayout>
  );
};

export default Dashboard;
