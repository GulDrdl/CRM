import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const FALLBACK_GENDERS = ['Female', 'Male', 'Other'];
const FALLBACK_COUNTRIES = [
  { name: 'Turkey', code: '+90', cities: ['Istanbul', 'Ankara', 'Izmir'], phone_hint: '+90XXXXXXXXXX' },
  { name: 'United States', code: '+1', cities: ['New York', 'Los Angeles', 'Chicago'], phone_hint: '+1XXXXXXXXXX' },
  { name: 'Germany', code: '+49', cities: ['Berlin', 'Munich', 'Hamburg'], phone_hint: '+49XXXXXXXXXX' },
  { name: 'United Kingdom', code: '+44', cities: ['London', 'Manchester', 'Birmingham'], phone_hint: '+44XXXXXXXXXX' },
];

const Register = () => {
  const navigate = useNavigate();
  const [options, setOptions] = useState({ genders: FALLBACK_GENDERS, countries: FALLBACK_COUNTRIES });
  const [metaLoading, setMetaLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [metaWarning, setMetaWarning] = useState('');
  const [touched, setTouched] = useState({});
  const [form, setForm] = useState({
    name: '',
    age: '',
    gender: '',
    country: '',
    city: '',
    email: '',
    phone: '',
    password: '',
  });

  useEffect(() => {
    const loadMeta = async () => {
      try {
        setMetaLoading(true);
        const response = await axios.get('/api/customer/meta/registration-options');
        const data = response.data || {};
        const genders = (data.genders || []).length ? data.genders : FALLBACK_GENDERS;
        const countries = (data.countries || []).length ? data.countries : FALLBACK_COUNTRIES;
        setOptions({ genders, countries });
        setMetaWarning('');
      } catch (_err) {
        setMetaWarning('Registration options service is unavailable. Using default options.');
      } finally {
        setMetaLoading(false);
      }
    };

    loadMeta();
  }, []);

  useEffect(() => {
    if (!options.genders.length || !options.countries.length) return;
    setForm((prev) => {
      const currentCountry = options.countries.find((c) => c.name === prev.country) || options.countries[0];
      return {
        ...prev,
        gender: prev.gender || options.genders[0] || '',
        country: currentCountry?.name || '',
        city: prev.city && (currentCountry?.cities || []).includes(prev.city) ? prev.city : (currentCountry?.cities?.[0] || ''),
        phone: prev.phone || currentCountry?.code || '',
      };
    });
  }, [options]);

  const selectedCountry = useMemo(
    () => options.countries.find((c) => c.name === form.country) || options.countries[0],
    [options.countries, form.country]
  );

  const validate = (state) => {
    const errors = {};
    if (!state.name.trim()) errors.name = 'Name is required.';

    const age = Number(state.age);
    if (!state.age) errors.age = 'Age is required.';
    else if (Number.isNaN(age) || age < 0 || age > 120) errors.age = 'Age must be between 0 and 120.';

    if (!state.gender) errors.gender = 'Gender is required.';
    if (!state.country) errors.country = 'Country is required.';
    if (!state.city) errors.city = 'City is required.';

    if (!state.email.trim()) errors.email = 'Email is required.';
    else if (!EMAIL_REGEX.test(state.email.trim())) errors.email = 'Invalid email format.';

    if (!state.phone.trim()) errors.phone = 'Phone is required.';

    if (!state.password) errors.password = 'Password is required.';
    else if (state.password.length < 8) errors.password = 'Password must be at least 8 characters.';
    else if (!/[A-Za-z]/.test(state.password) || !/\d/.test(state.password)) errors.password = 'Password must include letters and numbers.';

    return errors;
  };

  const errors = validate(form);
  const isValid = Object.keys(errors).length === 0;

  const onFieldChange = (field, value) => {
    setError('');
    setForm((prev) => {
      if (field === 'country') {
        const next = options.countries.find((c) => c.name === value);
        return {
          ...prev,
          country: value,
          city: next?.cities?.[0] || '',
          phone: next?.code || '',
        };
      }
      if (field === 'phone') {
        const raw = String(value || '').trim();
        if (raw.startsWith('+')) {
          return { ...prev, phone: `+${raw.slice(1).replace(/\D/g, '')}` };
        }
        return { ...prev, phone: raw.replace(/\D/g, '') };
      }
      return { ...prev, [field]: value };
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    setTouched({ name: true, age: true, gender: true, country: true, city: true, email: true, phone: true, password: true });
    if (!isValid) return;

    try {
      setLoading(true);
      await axios.post('/api/auth/register', {
        ...form,
        age: Number(form.age),
        email: form.email.trim().toLowerCase(),
      });
      navigate('/customer/login');
    } catch (err) {
      setError(err?.response?.data?.error || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const showError = (field) => touched[field] && errors[field];

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-indigo-50 to-blue-100 px-4 py-12">
      <div className="mx-auto max-w-2xl rounded-3xl border border-white/70 bg-white/80 p-8 shadow-xl backdrop-blur">
        <h2 className="text-3xl font-extrabold text-slate-900">Customer Registration</h2>
        <p className="mt-2 text-sm text-slate-500">Create your customer account</p>
        {metaLoading && <p className="mt-2 text-xs text-slate-500">Loading registration options...</p>}
        {metaWarning && <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">{metaWarning}</p>}

        <form className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2" onSubmit={submit}>
          <div>
            <input className="w-full rounded-xl border border-slate-300 px-3 py-2" placeholder="Name *" value={form.name} onBlur={() => setTouched((p) => ({ ...p, name: true }))} onChange={(e) => onFieldChange('name', e.target.value)} />
            {showError('name') && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
          </div>
          <div>
            <input className="w-full rounded-xl border border-slate-300 px-3 py-2" placeholder="Age *" type="number" min="0" max="120" value={form.age} onBlur={() => setTouched((p) => ({ ...p, age: true }))} onChange={(e) => onFieldChange('age', e.target.value)} />
            {showError('age') && <p className="mt-1 text-xs text-rose-600">{errors.age}</p>}
          </div>

          <div>
            <select className="w-full rounded-xl border border-slate-300 px-3 py-2" value={form.gender} onBlur={() => setTouched((p) => ({ ...p, gender: true }))} onChange={(e) => onFieldChange('gender', e.target.value)}>
              {!form.gender && <option value="">Select gender</option>}
              {(options.genders || []).map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
            {showError('gender') && <p className="mt-1 text-xs text-rose-600">{errors.gender}</p>}
          </div>
          <div>
            <select className="w-full rounded-xl border border-slate-300 px-3 py-2" value={form.country} onBlur={() => setTouched((p) => ({ ...p, country: true }))} onChange={(e) => onFieldChange('country', e.target.value)}>
              {!form.country && <option value="">Select country</option>}
              {(options.countries || []).map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
            {showError('country') && <p className="mt-1 text-xs text-rose-600">{errors.country}</p>}
          </div>

          <div>
            <select className="w-full rounded-xl border border-slate-300 px-3 py-2" value={form.city} onBlur={() => setTouched((p) => ({ ...p, city: true }))} onChange={(e) => onFieldChange('city', e.target.value)}>
              {(selectedCountry?.cities || []).map((city) => <option key={city} value={city}>{city}</option>)}
            </select>
            {showError('city') && <p className="mt-1 text-xs text-rose-600">{errors.city}</p>}
          </div>
          <div>
            <input className="w-full rounded-xl border border-slate-300 px-3 py-2" placeholder="Phone *" value={form.phone} onBlur={() => setTouched((p) => ({ ...p, phone: true }))} onChange={(e) => onFieldChange('phone', e.target.value)} />
            {selectedCountry?.phone_hint && <p className="mt-1 text-xs text-slate-500">Expected: {selectedCountry.phone_hint}</p>}
            {showError('phone') && <p className="mt-1 text-xs text-rose-600">{errors.phone}</p>}
          </div>

          <div className="md:col-span-2">
            <input className="w-full rounded-xl border border-slate-300 px-3 py-2" placeholder="Email *" type="email" value={form.email} onBlur={() => setTouched((p) => ({ ...p, email: true }))} onChange={(e) => onFieldChange('email', e.target.value)} />
            {showError('email') && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
          </div>

          <div className="md:col-span-2">
            <input className="w-full rounded-xl border border-slate-300 px-3 py-2" placeholder="Password *" type="password" value={form.password} onBlur={() => setTouched((p) => ({ ...p, password: true }))} onChange={(e) => onFieldChange('password', e.target.value)} />
            {showError('password') && <p className="mt-1 text-xs text-rose-600">{errors.password}</p>}
          </div>

          {error && <div className="md:col-span-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}

          <div className="md:col-span-2 flex items-center justify-between">
            <Link to="/customer/login" className="text-sm font-medium text-cyan-700 hover:underline">Already have an account?</Link>
            <button disabled={loading || !isValid} className="rounded-xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-40">
              {loading ? 'Creating...' : 'Register'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Register;
