import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import AdminLayout from '../../components/AdminLayout';

const Mail = () => {
  const [search, setSearch] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState([]);
  const [selectedCustomers, setSelectedCustomers] = useState([]);
  const [filterStatus, setFilterStatus] = useState('');
  const [allResults, setAllResults] = useState([]);

  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    const query = search.trim();
    const status = filterStatus.trim();
    
    const timer = setTimeout(async () => {
      try {
        setSearching(true);
        const params = {
          lite: 1,
          page: 1,
          page_size: 100,
        };
        if (query.length >= 2) {
          params.q = query;
        }
        if (status) {
          params.status = status;
        }
        
        const response = await axios.get('/api/admin/customers', { params });
        const items = Array.isArray(response.data?.items) ? response.data.items : [];
        
        let filtered = items;
        if (query.length >= 2) {
          filtered = items.filter((item) => String(item?.name || '').toLowerCase().includes(query.toLowerCase()));
        }
        
        setAllResults(filtered);
        setResults(filtered);
      } catch {
        setResults([]);
        setAllResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [search, filterStatus]);

  const isValid = useMemo(() => {
    return Boolean(selectedCustomers.length > 0 && subject.trim() && message.trim());
  }, [selectedCustomers, subject, message]);

  const toggleCustomer = (customer) => {
    setSelectedCustomers((prev) => {
      const exists = prev.find((c) => c.id === customer.id);
      if (exists) {
        return prev.filter((c) => c.id !== customer.id);
      } else {
        return [...prev, customer];
      }
    });
  };

  const selectAll = () => {
    if (selectedCustomers.length === results.length) {
      setSelectedCustomers([]);
    } else {
      setSelectedCustomers([...results]);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setResult(null);
    
    if (selectedCustomers.length === 0) {
      setError('Please select at least one customer.');
      return;
    }
    if (!subject.trim() || !message.trim()) {
      setError('Subject and message are required.');
      return;
    }

    try {
      setLoading(true);
      const response = await axios.post('/api/email/send-bulk', {
        customerIds: selectedCustomers.map((c) => c.id),
        subject: subject.trim(),
        message: message.trim(),
      });
      setSuccess(response.data?.message || `Email sent to ${response.data?.success_count || 0} customers.`);
      setResult(response.data);
      setSelectedCustomers([]);
      setSearch('');
      setFilterStatus('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not send emails.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="mx-auto max-w-4xl rounded-3xl border border-white bg-white p-6 shadow-sm">
        <h2 className="text-2xl font-bold text-slate-800">Email Campaign</h2>
        <p className="mt-2 text-sm text-slate-500">Send emails to customers. </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
          {success && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</div>}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Search by name. </label>
              <input
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Type to filter..."
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Filter by status. </label>
              <select
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-700">
                  Results: {results.length} customers
                </p>
                <p className="text-xs text-slate-500">
                  Selected: {selectedCustomers.length}
                </p>
              </div>
              {results.length > 0 && (
                <button
                  type="button"
                  onClick={selectAll}
                  className="rounded-lg bg-indigo-500 px-3 py-1 text-sm font-medium text-white hover:bg-indigo-600"
                >
                  {selectedCustomers.length === results.length ? 'Deselect All' : 'Select All'}
                </button>
              )}
            </div>

            <div className="mt-3 max-h-72 overflow-auto rounded-lg border border-slate-300 bg-white">
              {searching && <p className="px-3 py-2 text-sm text-slate-500">Searching...</p>}
              {!searching && results.length === 0 && <p className="px-3 py-2 text-sm text-slate-500">No customers found.</p>}
              {!searching && results.map((c) => (
                <label
                  key={c.id}
                  className="flex items-center border-b border-slate-100 px-3 py-2 hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={selectedCustomers.some((sel) => sel.id === c.id)}
                    onChange={() => toggleCustomer(c)}
                    className="mr-2 h-4 w-4 cursor-pointer rounded border-slate-300"
                  />
                  <div className="flex-1">
                    <span className="text-sm font-medium text-slate-700">{c.name}</span>
                    <span className="ml-2 text-xs text-slate-500">{c.email}</span>
                  </div>
                  {c.status && (
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${c.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                      {c.status}
                    </span>
                  )}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Subject</label>
            <input
              className="w-full rounded-xl border border-slate-300 px-3 py-2"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Campaign subject"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Message</label>
            <textarea
              rows={8}
              className="w-full rounded-xl border border-slate-300 px-3 py-2"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              
            />
          </div>

          <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
          </div>

          <button disabled={loading || !isValid} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40">
            {loading ? 'Sending...' : `Send to ${selectedCustomers.length} Customer${selectedCustomers.length !== 1 ? 's' : ''}`}
          </button>
        </form>

       
      </div>
    </AdminLayout>
  );
};

export default Mail;
