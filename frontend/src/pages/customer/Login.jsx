import { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthContext from '../../context/AuthContext';

const CustomerLogin = () => {
  const { customerLogin } = useContext(AuthContext);
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    const result = await customerLogin(identifier, password);
    if (result.success) {
      navigate('/customer/dashboard');
      return;
    }
    setError(result.error);
  };

  const forgotPassword = async () => {
    setError('');
    setMessage('');
    try {
      const response = await fetch('/api/customer/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail }),
      });
      const data = await response.json();
      setMessage(data.dev_reset_token ? `Reset token (dev): ${data.dev_reset_token}` : data.message);
    } catch (_err) {
      setError('Forgot password failed.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-cyan-50 to-indigo-100 px-4 py-12">
      <div className="mx-auto max-w-md rounded-3xl border border-white/70 bg-white/80 p-8 shadow-xl backdrop-blur">
        <h2 className="text-3xl font-extrabold text-slate-900">Customer Login</h2>
        <p className="mt-2 text-sm text-slate-500">Sign in to your customer dashboard</p>

        <form className="mt-6 space-y-4" onSubmit={submit}>
          {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
          {message && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</div>}

          <input className="w-full rounded-xl border border-slate-300 px-3 py-2" placeholder="Email or Username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required />
          <input className="w-full rounded-xl border border-slate-300 px-3 py-2" placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />

          <button className="w-full rounded-xl bg-cyan-600 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700 transition">Sign in</button>
        </form>

        <div className="mt-6 rounded-xl bg-slate-50 p-3">
          <p className="text-xs font-semibold text-slate-600">Forgot password</p>
          <div className="mt-2 flex gap-2">
            <input className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm" placeholder="Your email" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} />
            <button onClick={forgotPassword} className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white">Send</button>
          </div>
        </div>

        <p className="mt-5 text-sm text-slate-600">
          New customer? <Link to="/customer/register" className="font-semibold text-cyan-700 hover:underline">Create account</Link>
        </p>
      </div>
    </div>
  );
};

export default CustomerLogin;
