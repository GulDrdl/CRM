import { useState, useContext, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import axios from 'axios';

const Login = () => {
  const location = useLocation();
  const isCustomerRoute = location.pathname.startsWith('/customer');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState(isCustomerRoute ? 'customer' : 'admin');
  const [forgotEmail, setForgotEmail] = useState('');
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    if (isCustomerRoute) {
      setRole('customer');
    } else {
      setRole('admin');
    }
  }, [isCustomerRoute]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    const effectiveRole = isCustomerRoute ? 'customer' : role;
    const result = await login(identifier.trim(), password, effectiveRole);
    if (result.success) {
      navigate(result.role === 'admin' ? '/admin/dashboard' : '/customer/dashboard');
    } else {
      setError(result.error);
    }
  };

  const handleForgotPassword = async () => {
    setError('');
    setInfo('');
    if (!forgotEmail.trim()) {
      setError('Please enter your email.');
      return;
    }
    try {
      const response = await axios.post('/api/customer/auth/forgot-password', { email: forgotEmail.trim().toLowerCase() });
      setInfo(response.data?.message || 'Reset instructions sent.');
    } catch (err) {
      setError(err?.response?.data?.error || 'Forgot password failed.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50 to-blue-100 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-md">
        <div className="rounded-3xl border border-white/70 bg-white/80 p-8 shadow-xl backdrop-blur">
          <div className="text-center">
            <div className="mx-auto mb-3 h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-500 shadow" />
            <h2 className="text-3xl font-extrabold text-slate-900">Login</h2>
            <p className="mt-2 text-sm text-slate-500">Admin veya Customer olarak giriş yapın</p>
            <p className="mt-2 text-xs text-slate-500">
              Customer hesabın yok mu? <a href="/customer/register" className="font-semibold text-cyan-700 hover:underline">Register</a>
            </p>
          </div>

          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-center text-sm text-rose-700">{error}</div>}
            {info && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-center text-sm text-emerald-700">{info}</div>}

            <div>
              <p className="mb-2 block text-sm font-medium text-slate-700">Role</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRole('admin')}
                  disabled={isCustomerRoute}
                  className={`rounded-xl border px-3 py-2 text-sm font-medium ${role === 'admin' ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-300 text-slate-700'}`}
                >
                  Admin
                </button>
                <button
                  type="button"
                  onClick={() => setRole('customer')}
                  disabled={isCustomerRoute}
                  className={`rounded-xl border px-3 py-2 text-sm font-medium ${role === 'customer' ? 'border-cyan-500 bg-cyan-50 text-cyan-700' : 'border-slate-300 text-slate-700'}`}
                >
                  Customer
                </button>
              </div>
              {isCustomerRoute && <p className="mt-1 text-xs text-slate-500">Customer login route aktif: rol otomatik customer.</p>}
            </div>

            <div>
              <label htmlFor="identifier" className="mb-1 block text-sm font-medium text-slate-700">Email or Username</label>
              <input
                id="identifier"
                name="identifier"
                type="text"
                required
                className="block w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 placeholder-slate-400 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                placeholder="Enter email or username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-700">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                required
                className="block w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 placeholder-slate-400 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow hover:bg-indigo-700 transition"
            >
              Sign in
            </button>

            {role === 'customer' && (
              <>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="mb-2 text-xs font-semibold text-slate-600">Forgot password</p>
                  <div className="flex gap-2">
                    <input
                      className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      placeholder="Your email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      className="rounded-xl bg-cyan-600 px-3 py-2 text-xs font-semibold text-white"
                    >
                      Send
                    </button>
                  </div>
                </div>

                <p className="text-center text-sm text-slate-600">
                  New customer? <a href="/customer/register" className="font-semibold text-cyan-700 hover:underline">Register</a>
                </p>
              </>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;