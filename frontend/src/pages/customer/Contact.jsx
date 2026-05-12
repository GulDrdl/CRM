import { useState } from 'react';
import axios from 'axios';
import CustomerLayout from '../../components/CustomerLayout';

const Contact = () => {
  const [form, setForm] = useState({ subject: '', message: '' });
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const errors = {
    subject: !form.subject.trim() ? 'Subject is required.' : '',
    message: !form.message.trim() ? 'Message is required.' : '',
  };

  const isValid = !errors.subject && !errors.message;

  const submit = async (e) => {
    e.preventDefault();
    setTouched({ subject: true, message: true });
    setError('');
    setSuccess('');
    if (!isValid) return;

    try {
      setLoading(true);
      await axios.post('/api/contact/send', {
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      setSuccess('Message sent to support.');
      setForm({ subject: '', message: '' });
      setTouched({});
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not send message.');
    } finally {
      setLoading(false);
    }
  };

  const showError = (field) => touched[field] && errors[field];

  return (
    <CustomerLayout>
      <div className="mx-auto max-w-2xl rounded-3xl border border-white bg-white p-6 shadow-sm">
        <h2 className="text-2xl font-bold text-slate-800">Contact Support</h2>
        <p className="mt-2 text-sm text-slate-500">Send a direct email to the admin team.</p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
          {success && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</div>}

          <div>
            <input
              className="w-full rounded-xl border border-slate-300 px-3 py-2"
              placeholder="Subject *"
              value={form.subject}
              onBlur={() => setTouched((p) => ({ ...p, subject: true }))}
              onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
            />
            {showError('subject') && <p className="mt-1 text-xs text-rose-600">{errors.subject}</p>}
          </div>

          <div>
            <textarea
              rows={8}
              className="w-full rounded-xl border border-slate-300 px-3 py-2"
              placeholder="Message *"
              value={form.message}
              onBlur={() => setTouched((p) => ({ ...p, message: true }))}
              onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
            />
            {showError('message') && <p className="mt-1 text-xs text-rose-600">{errors.message}</p>}
          </div>

          <button disabled={loading || !isValid} className="rounded-xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-40">
            {loading ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </div>
    </CustomerLayout>
  );
};

export default Contact;
