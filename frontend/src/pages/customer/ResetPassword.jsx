import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';

const ResetPassword = () => {
  const [params] = useSearchParams();
  const token = useMemo(() => params.get('token') || '', [params]);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!token) {
      setError('Reset token is missing.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      const response = await axios.post('/api/customer/auth/reset-password', {
        token,
        new_password: newPassword,
      });
      setMessage(response.data?.message || 'Password reset successful.');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-cyan-50 to-indigo-100 px-4 py-12">
      <div className="mx-auto max-w-md rounded-3xl border border-white/70 bg-white/80 p-8 shadow-xl backdrop-blur">
        <h2 className="text-3xl font-extrabold text-slate-900">Reset Password</h2>
        <p className="mt-2 text-sm text-slate-500">Set your new password</p>

        <form className="mt-6 space-y-4" onSubmit={submit}>
          {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
          {message && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</div>}

          <input type="password" className="w-full rounded-xl border border-slate-300 px-3 py-2" placeholder="New password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
          <input type="password" className="w-full rounded-xl border border-slate-300 px-3 py-2" placeholder="Confirm new password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />

          <button disabled={loading} className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition disabled:opacity-40">
            {loading ? 'Updating...' : 'Reset Password'}
          </button>
        </form>

        <p className="mt-5 text-sm text-slate-600">
          Back to <Link to="/customer/login" className="font-semibold text-cyan-700 hover:underline">customer login</Link>
        </p>
      </div>
    </div>
  );
};

export default ResetPassword;
