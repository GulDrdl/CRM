import { useState, useEffect } from 'react';
import axios from 'axios';
import AdminLayout from '../../components/AdminLayout';

const COUNTRY_OPTIONS = [
  {
    name: 'Turkey',
    code: '+90',
    cities: ['Istanbul', 'Ankara', 'Izmir', 'Bursa', 'Antalya'],
    phoneRegex: /^\+90\d{10}$/,
    phoneHint: '+90XXXXXXXXXX',
  },
  {
    name: 'United States',
    code: '+1',
    cities: ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Miami'],
    phoneRegex: /^\+1\d{10}$/,
    phoneHint: '+1XXXXXXXXXX',
  },
  {
    name: 'Germany',
    code: '+49',
    cities: ['Berlin', 'Munich', 'Hamburg', 'Cologne', 'Frankfurt'],
    phoneRegex: /^\+49\d{10,11}$/,
    phoneHint: '+49XXXXXXXXXX',
  },
  {
    name: 'United Kingdom',
    code: '+44',
    cities: ['London', 'Manchester', 'Birmingham', 'Leeds', 'Liverpool'],
    phoneRegex: /^\+44\d{10}$/,
    phoneHint: '+44XXXXXXXXXX',
  },
];

const GENDER_OPTIONS = ['Male', 'Female', 'Other'];

const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const normalizePhone = (value) => {
  const text = String(value || '').trim();
  if (!text) return '';
  if (text.startsWith('+')) {
    return `+${text.slice(1).replace(/\D/g, '')}`;
  }
  return text.replace(/\D/g, '');
};

const getCountryConfig = (country) => COUNTRY_OPTIONS.find((c) => c.name === country) || COUNTRY_OPTIONS[0];

const validateAddCustomerForm = (form) => {
  const errors = {};
  const countryCfg = getCountryConfig(form.country);

  if (!String(form.name || '').trim()) errors.name = 'Name is required.';

  if (form.age === '' || form.age === null || form.age === undefined) {
    errors.age = 'Age is required.';
  } else {
    const age = Number(form.age);
    if (Number.isNaN(age) || age < 0 || age > 120) {
      errors.age = 'Age must be between 0 and 120.';
    }
  }

  if (!form.gender) {
    errors.gender = 'Gender is required.';
  } else if (!GENDER_OPTIONS.includes(form.gender)) {
    errors.gender = 'Invalid gender.';
  }

  if (!form.country) {
    errors.country = 'Country is required.';
  }

  if (!form.city) {
    errors.city = 'City is required.';
  } else if (!countryCfg.cities.includes(form.city)) {
    errors.city = 'Select a valid city for the selected country.';
  }

  const email = String(form.email || '').trim().toLowerCase();
  if (!email) {
    errors.email = 'Email is required.';
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Invalid email format.';
  }

  const phone = normalizePhone(form.phone);
  if (!phone) {
    errors.phone = 'Phone is required.';
  } else if (!countryCfg.phoneRegex.test(phone)) {
    errors.phone = `Phone must match ${countryCfg.phoneHint}.`;
  }

  return errors;
};

const defaultAddForm = {
  name: '',
  email: '',
  phone: `${COUNTRY_OPTIONS[0].code}`,
  age: '',
  gender: GENDER_OPTIONS[0],
  country: COUNTRY_OPTIONS[0].name,
  city: COUNTRY_OPTIONS[0].cities[0],
};

const defaultEditForm = {
  name: '',
  email: '',
  phone: '',
  age: '',
  gender: '',
  country: '',
  city: '',
};

const AdminCustomers = () => {
  const [customers, setCustomers] = useState([]);
  const [filters, setFilters] = useState({ status: '' });
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState(defaultAddForm);
  const [addSubmitting, setAddSubmitting] = useState(false);
  const [addError, setAddError] = useState('');
  const [addTouched, setAddTouched] = useState({});
  const [addTriedSubmit, setAddTriedSubmit] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState(defaultEditForm);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState('');
  const [confirmModal, setConfirmModal] = useState({ type: null, customerId: null });
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const [toast, setToast] = useState({ type: '', message: '' });
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [activeTab, setActiveTab] = useState('info');
  const [noteText, setNoteText] = useState('');
  const [customerNotes, setCustomerNotes] = useState([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [notesSubmitting, setNotesSubmitting] = useState(false);
  const [notesError, setNotesError] = useState('');
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [editingNoteText, setEditingNoteText] = useState('');
  const [noteActionLoading, setNoteActionLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCustomers, setTotalCustomers] = useState(0);
  const pageSize = 10;
  const addCountryCfg = getCountryConfig(addForm.country);
  const addValidationErrors = validateAddCustomerForm(addForm);
  const isAddFormValid = Object.keys(addValidationErrors).length === 0;
  const shouldShowAddFieldError = (field) => Boolean(addValidationErrors[field]) && (Boolean(addTouched[field]) || addTriedSubmit);

  useEffect(() => {
    fetchCustomers();
  }, [filters, search, currentPage]);

  const fetchCustomers = async () => {
    try {
      const params = new URLSearchParams({
        lite: '1',
        page: String(currentPage),
        page_size: String(pageSize),
        status: filters.status,
        q: search,
      });
      const response = await axios.get(`/api/admin/customers?${params.toString()}`);
      setCustomers(response.data.items || []);
      setTotalPages(response.data.total_pages || 1);
      setTotalCustomers(response.data.total || 0);
    } catch (error) {
      console.error('Error fetching customers:', error);
      setCustomers([]);
    }
  };

  const openDetails = async (customer) => {
    setDetailError('');
    setDetailLoading(true);
    setNotesError('');
    setSelectedCustomer(customer);
    setActiveTab('all');
    setActionError('');
    setNoteText('');
    setCustomerNotes([]);

    try {
      const response = await axios.get(`/api/admin/customers/${customer.id}`);
      setSelectedCustomer(response.data || customer);
    } catch (error) {
      setDetailError(error?.response?.data?.error || 'Could not load full customer details.');
    } finally {
      setDetailLoading(false);
    }

    try {
      setNotesLoading(true);
      const notesResponse = await axios.get(`/api/admin/customers/${customer.id}/notes`);
      setCustomerNotes(notesResponse.data || []);
    } catch (error) {
      setNotesError(error?.response?.data?.error || 'Could not load notes.');
      setCustomerNotes([]);
    } finally {
      setNotesLoading(false);
    }
  };

  const saveNote = async () => {
    if (!selectedCustomer) return;
    const content = noteText.trim();
    if (!content) {
      setNotesError('Note content is required.');
      return;
    }

    try {
      setNotesSubmitting(true);
      setNotesError('');
      const response = await axios.post(`/api/admin/customers/${selectedCustomer.id}/notes`, { content });
      setCustomerNotes((prev) => [response.data, ...prev]);
      setNoteText('');
      setToast({ type: 'success', message: 'Note added.' });
    } catch (error) {
      setNotesError(error?.response?.data?.error || 'Could not save note.');
    } finally {
      setNotesSubmitting(false);
    }
  };

  const startEditNote = (note) => {
    setNotesError('');
    setEditingNoteId(note.id);
    setEditingNoteText(note.content || '');
  };

  const cancelEditNote = () => {
    if (noteActionLoading) return;
    setEditingNoteId(null);
    setEditingNoteText('');
  };

  const updateNote = async (noteId) => {
    if (!selectedCustomer) return;
    const content = editingNoteText.trim();
    if (!content) {
      setNotesError('Note content is required.');
      return;
    }

    try {
      setNoteActionLoading(true);
      setNotesError('');
      const response = await axios.put(`/api/admin/customers/${selectedCustomer.id}/notes/${noteId}`, { content });
      setCustomerNotes((prev) => prev.map((n) => (n.id === noteId ? response.data : n)));
      setEditingNoteId(null);
      setEditingNoteText('');
      setToast({ type: 'success', message: 'Note updated.' });
    } catch (error) {
      setNotesError(error?.response?.data?.error || 'Could not update note.');
    } finally {
      setNoteActionLoading(false);
    }
  };

  const removeNote = async (noteId) => {
    if (!selectedCustomer) return;
    const ok = window.confirm('Are you sure you want to delete this note?');
    if (!ok) return;

    try {
      setNoteActionLoading(true);
      setNotesError('');
      await axios.delete(`/api/admin/customers/${selectedCustomer.id}/notes/${noteId}`);
      setCustomerNotes((prev) => prev.filter((n) => n.id !== noteId));
      if (editingNoteId === noteId) {
        setEditingNoteId(null);
        setEditingNoteText('');
      }
      setToast({ type: 'success', message: 'Note deleted.' });
    } catch (error) {
      setNotesError(error?.response?.data?.error || 'Could not delete note.');
    } finally {
      setNoteActionLoading(false);
    }
  };

  const openAddModal = () => {
    setAddError('');
    setAddForm(defaultAddForm);
    setAddTouched({});
    setAddTriedSubmit(false);
    setShowAddModal(true);
  };

  const closeAddModal = () => {
    if (addSubmitting) return;
    setShowAddModal(false);
    setAddError('');
    setAddTouched({});
    setAddTriedSubmit(false);
  };

  const handleAddFormChange = (field, value) => {
    setAddError('');
    setAddForm((prev) => {
      if (field === 'country') {
        const previousCountryCfg = getCountryConfig(prev.country);
        const nextCountryCfg = getCountryConfig(value);
        const previousPhone = normalizePhone(prev.phone);
        const shouldResetPhone = !previousPhone || previousPhone === previousCountryCfg.code || previousPhone.startsWith(previousCountryCfg.code);
        return {
          ...prev,
          country: nextCountryCfg.name,
          city: nextCountryCfg.cities[0] || '',
          phone: shouldResetPhone ? nextCountryCfg.code : previousPhone,
        };
      }

      if (field === 'phone') {
        return { ...prev, phone: normalizePhone(value) };
      }

      return { ...prev, [field]: value };
    });
  };

  const handleAddFormBlur = (field) => {
    setAddTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleAddCustomer = async (e) => {
    e.preventDefault();
    setAddError('');
    setAddTriedSubmit(true);

    if (!isAddFormValid) {
      setAddError('Please correct the highlighted fields.');
      return;
    }

    const payload = {
      name: addForm.name.trim(),
      email: addForm.email.trim().toLowerCase(),
      phone: normalizePhone(addForm.phone),
      age: Number(addForm.age),
      gender: addForm.gender,
      country: addForm.country,
      city: addForm.city,
    };

    try {
      setAddSubmitting(true);
      await axios.post('/api/admin/customers', payload);
      setShowAddModal(false);
      setAddForm(defaultAddForm);
      setAddTouched({});
      setAddTriedSubmit(false);
      setToast({ type: 'success', message: 'Customer created successfully.' });
      setCurrentPage(1);
      if (currentPage === 1) {
        await fetchCustomers();
      }
    } catch (error) {
      const apiMessage = error?.response?.data?.error;
      setAddError(apiMessage || 'Failed to create customer.');
    } finally {
      setAddSubmitting(false);
    }
  };

  const isInactive = (customer) => Boolean(
    customer?.churned || customer?.subscription_status === 'inactive' || customer?.subscription_status === 'canceled'
  );

  const getStatusBadge = (customer) => {
    if (isInactive(customer)) {
      return <span className="rounded-full bg-rose-100 px-2 py-1 text-xs font-medium text-rose-700">Inactive</span>;
    }
    return <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-medium text-emerald-700">Active</span>;
  };

  const openEditModal = () => {
    if (!selectedCustomer) return;
    setEditError('');
    setEditForm({
      name: selectedCustomer.name || '',
      email: selectedCustomer.email || '',
      phone: selectedCustomer.phone || '',
      age: selectedCustomer.age ?? '',
      gender: selectedCustomer.gender || '',
      country: selectedCustomer.country || '',
      city: selectedCustomer.city || '',
    });
    setShowEditModal(true);
  };

  const closeEditModal = () => {
    if (editSubmitting) return;
    setShowEditModal(false);
    setEditError('');
  };

  const handleEditChange = (field, value) => {
    setEditForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCustomer) return;

    const name = editForm.name.trim();
    const email = editForm.email.trim().toLowerCase();
    if (!name || !email) {
      setEditError('Name and email are required.');
      return;
    }

    const payload = {
      name,
      email,
      phone: editForm.phone.trim() || null,
      age: editForm.age === '' ? null : Number(editForm.age),
      gender: editForm.gender.trim() || null,
      country: editForm.country.trim() || null,
      city: editForm.city.trim() || null,
    };

    if (payload.age !== null && Number.isNaN(payload.age)) {
      setEditError('Age must be a number.');
      return;
    }

    try {
      setEditSubmitting(true);
      const response = await axios.put(`/api/admin/customers/${selectedCustomer.id}`, payload);
      setSelectedCustomer((prev) => ({ ...prev, ...response.data }));
      setShowEditModal(false);
      setToast({ type: 'success', message: 'Customer updated successfully.' });
      await fetchCustomers();
    } catch (error) {
      const apiMessage = error?.response?.data?.error;
      setEditError(apiMessage || 'Failed to update customer.');
    } finally {
      setEditSubmitting(false);
    }
  };

  const openConfirm = (type) => {
    if (!selectedCustomer) return;
    setActionError('');
    setConfirmModal({ type, customerId: selectedCustomer.id });
  };

  const closeConfirm = () => {
    if (actionLoading) return;
    setConfirmModal({ type: null, customerId: null });
  };

  const handleConfirmAction = async () => {
    if (!confirmModal.type || !confirmModal.customerId) return;

    try {
      setActionLoading(true);
      if (confirmModal.type === 'deactivate') {
        const response = await axios.patch(`/api/admin/customers/${confirmModal.customerId}/deactivate`);
        setSelectedCustomer((prev) => ({ ...prev, ...response.data }));
        setToast({ type: 'success', message: 'Customer deactivated.' });
      } else if (confirmModal.type === 'reactivate') {
        const response = await axios.patch(`/api/admin/customers/${confirmModal.customerId}/reactivate`);
        setSelectedCustomer((prev) => ({ ...prev, ...response.data }));
        setToast({ type: 'success', message: 'Customer reactivated.' });
      } else if (confirmModal.type === 'delete') {
        await axios.delete(`/api/admin/customers/${confirmModal.customerId}`);
        setSelectedCustomer(null);
        setToast({ type: 'success', message: 'Customer deleted permanently.' });
      }

      closeConfirm();
      await fetchCustomers();
    } catch (error) {
      const apiMessage = error?.response?.data?.error;
      setActionError(apiMessage || 'Action failed.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-slate-800">Customer List</h2>
        <button
          onClick={openAddModal}
          className="rounded-xl bg-emerald-600 text-white px-4 py-2 hover:bg-emerald-700 transition-colors"
        >
          Add Customer
        </button>
      </div>

      <div className="mb-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search by name, email, phone"
          className="md:col-span-2 border border-indigo-200 rounded-xl px-3 py-2 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
        <select
          value={filters.status}
          onChange={(e) => {
            setFilters({ status: e.target.value });
            setCurrentPage(1);
          }}
          className="border border-indigo-200 rounded-xl px-3 py-2 bg-white shadow-sm"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {toast.message && (
        <div className={`mb-4 rounded-xl border px-3 py-2 text-sm ${toast.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>
          <div className="flex items-center justify-between gap-3">
            <span>{toast.message}</span>
            <button onClick={() => setToast({ type: '', message: '' })} className="text-xs opacity-75 hover:opacity-100">Dismiss</button>
          </div>
        </div>
      )}

      <div className="bg-white border border-indigo-100 shadow-sm rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-indigo-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left">Phone</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.id} className="border-t hover:bg-indigo-50/40 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-800">{customer.name}</td>
                  <td className="px-4 py-3 text-slate-600">{customer.email}</td>
                  <td className="px-4 py-3 text-slate-600">{customer.phone || '-'}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => openDetails(customer)}
                      className="rounded-xl bg-indigo-600 text-white px-3 py-1.5 hover:bg-indigo-700 transition-colors"
                    >
                      Show All
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-4 py-3 border-t bg-slate-50">
          <p className="text-xs text-slate-500">
            Page {currentPage} / {totalPages} • Total {totalCustomers}
          </p>
          <div className="space-x-2">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40"
            >
              Prev
            </button>
            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black/25 z-50" onClick={closeAddModal}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="mx-auto mt-10 w-[95%] max-w-2xl bg-white rounded-2xl shadow-2xl p-5"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-slate-800">Add Customer</h3>
              <button
                onClick={closeAddModal}
                disabled={addSubmitting}
                className="text-slate-500 hover:text-slate-800 disabled:opacity-40"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddCustomer} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <input
                    value={addForm.name}
                    onChange={(e) => handleAddFormChange('name', e.target.value)}
                    onBlur={() => handleAddFormBlur('name')}
                    placeholder="Name *"
                    className={`w-full border rounded-xl px-3 py-2 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 ${shouldShowAddFieldError('name') ? 'border-rose-300' : 'border-indigo-200'}`}
                    required
                  />
                  {shouldShowAddFieldError('name') && <p className="mt-1 text-xs text-rose-600">{addValidationErrors.name}</p>}
                </div>
                <div>
                  <input
                    value={addForm.email}
                    onChange={(e) => handleAddFormChange('email', e.target.value)}
                    onBlur={() => handleAddFormBlur('email')}
                    placeholder="Email *"
                    type="email"
                    className={`w-full border rounded-xl px-3 py-2 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 ${shouldShowAddFieldError('email') ? 'border-rose-300' : 'border-indigo-200'}`}
                    required
                  />
                  {shouldShowAddFieldError('email') && <p className="mt-1 text-xs text-rose-600">{addValidationErrors.email}</p>}
                </div>
                <div>
                  <input
                    value={addForm.phone}
                    onChange={(e) => handleAddFormChange('phone', e.target.value)}
                    onBlur={() => handleAddFormBlur('phone')}
                    placeholder={addCountryCfg.phoneHint}
                    className={`w-full border rounded-xl px-3 py-2 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 ${shouldShowAddFieldError('phone') ? 'border-rose-300' : 'border-indigo-200'}`}
                    required
                  />
                  <p className="mt-1 text-xs text-slate-500">Country code must match selected country ({addCountryCfg.code}).</p>
                  {shouldShowAddFieldError('phone') && <p className="mt-1 text-xs text-rose-600">{addValidationErrors.phone}</p>}
                </div>
                <div>
                  <input
                    value={addForm.age}
                    onChange={(e) => handleAddFormChange('age', e.target.value)}
                    onBlur={() => handleAddFormBlur('age')}
                    placeholder="Age *"
                    type="number"
                    min="0"
                    max="120"
                    className={`w-full border rounded-xl px-3 py-2 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 ${shouldShowAddFieldError('age') ? 'border-rose-300' : 'border-indigo-200'}`}
                    required
                  />
                  {shouldShowAddFieldError('age') && <p className="mt-1 text-xs text-rose-600">{addValidationErrors.age}</p>}
                </div>
                <div>
                  <select
                    value={addForm.gender}
                    onChange={(e) => handleAddFormChange('gender', e.target.value)}
                    onBlur={() => handleAddFormBlur('gender')}
                    className={`w-full border rounded-xl px-3 py-2 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 ${shouldShowAddFieldError('gender') ? 'border-rose-300' : 'border-indigo-200'}`}
                    required
                  >
                    {GENDER_OPTIONS.map((gender) => (
                      <option key={gender} value={gender}>{gender}</option>
                    ))}
                  </select>
                  {shouldShowAddFieldError('gender') && <p className="mt-1 text-xs text-rose-600">{addValidationErrors.gender}</p>}
                </div>
                <div>
                  <select
                    value={addForm.country}
                    onChange={(e) => handleAddFormChange('country', e.target.value)}
                    onBlur={() => handleAddFormBlur('country')}
                    className={`w-full border rounded-xl px-3 py-2 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 ${shouldShowAddFieldError('country') ? 'border-rose-300' : 'border-indigo-200'}`}
                    required
                  >
                    {COUNTRY_OPTIONS.map((country) => (
                      <option key={country.name} value={country.name}>{country.name}</option>
                    ))}
                  </select>
                  {shouldShowAddFieldError('country') && <p className="mt-1 text-xs text-rose-600">{addValidationErrors.country}</p>}
                </div>
                <div className="md:col-span-2">
                  <select
                    value={addForm.city}
                    onChange={(e) => handleAddFormChange('city', e.target.value)}
                    onBlur={() => handleAddFormBlur('city')}
                    className={`w-full border rounded-xl px-3 py-2 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 ${shouldShowAddFieldError('city') ? 'border-rose-300' : 'border-indigo-200'}`}
                    required
                  >
                    {addCountryCfg.cities.map((city) => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                  {shouldShowAddFieldError('city') && <p className="mt-1 text-xs text-rose-600">{addValidationErrors.city}</p>}
                </div>
              </div>

              {addError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 text-rose-700 px-3 py-2 text-sm">
                  {addError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeAddModal}
                  disabled={addSubmitting}
                  className="rounded-xl border border-slate-300 text-slate-700 px-4 py-2 hover:bg-slate-50 disabled:opacity-40"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addSubmitting || !isAddFormValid}
                  className="rounded-xl bg-emerald-600 text-white px-4 py-2 hover:bg-emerald-700 disabled:opacity-40"
                >
                  {addSubmitting ? 'Saving...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedCustomer && (
        <div className="fixed inset-0 bg-black/25 z-40" onClick={() => setSelectedCustomer(null)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute right-0 top-0 h-full w-full max-w-2xl bg-white shadow-2xl p-5 overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <h3 className="text-xl font-semibold text-slate-800">Customer Details</h3>
                {getStatusBadge(selectedCustomer)}
              </div>
              <button onClick={() => setSelectedCustomer(null)} className="text-slate-500 hover:text-slate-800">✕</button>
            </div>

            <div className="mb-4 flex flex-wrap items-center gap-2">
              <button
                onClick={openEditModal}
                className="rounded-xl bg-indigo-600 text-white px-3 py-2 text-sm hover:bg-indigo-700 transition-colors"
              >
                Edit
              </button>
              {isInactive(selectedCustomer) ? (
                <button
                  onClick={() => openConfirm('reactivate')}
                  className="rounded-xl bg-emerald-600 text-white px-3 py-2 text-sm hover:bg-emerald-700 transition-colors"
                >
                  Reactivate
                </button>
              ) : (
                <button
                  onClick={() => openConfirm('deactivate')}
                  className="rounded-xl bg-amber-500 text-white px-3 py-2 text-sm hover:bg-amber-600 transition-colors"
                >
                  Deactivate
                </button>
              )}
              <button
                onClick={() => openConfirm('delete')}
                className="rounded-xl bg-rose-600 text-white px-3 py-2 text-sm hover:bg-rose-700 transition-colors"
              >
                Delete
              </button>
            </div>

            {actionError && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 px-3 py-2 text-sm">
                {actionError}
              </div>
            )}

            <div className="flex gap-2 mb-4 flex-wrap">
              {['all', 'notes'].map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-3 py-2 rounded-xl text-sm capitalize transition-colors ${activeTab === tab ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-indigo-100'}`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {detailError && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 px-3 py-2 text-sm">
                {detailError}
              </div>
            )}

            {detailLoading && (
              <div className="mb-4 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 px-3 py-2 text-sm">
                Loading full customer details...
              </div>
            )}

            {activeTab === 'all' && (
              <div className="space-y-4 text-sm">
                <section className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4">
                  <h4 className="font-semibold text-indigo-800 mb-3">Basic Info</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-white"><strong>Name:</strong> {selectedCustomer.name}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Email:</strong> {selectedCustomer.email}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Phone:</strong> {selectedCustomer.phone || '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Created At:</strong> {selectedCustomer.created_at ? new Date(selectedCustomer.created_at).toLocaleString() : '-'}</div>
                  </div>
                </section>

                <section className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-4">
                  <h4 className="font-semibold text-emerald-800 mb-3">Demographics</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-white"><strong>Age:</strong> {selectedCustomer.age || '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Gender:</strong> {selectedCustomer.gender || '-'}</div>
                  </div>
                </section>

                <section className="rounded-2xl border border-amber-100 bg-amber-50/40 p-4">
                  <h4 className="font-semibold text-amber-800 mb-3">Location</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-white"><strong>Country:</strong> {selectedCustomer.country || '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>City:</strong> {selectedCustomer.city || '-'}</div>
                  </div>
                </section>

                <section className="rounded-2xl border border-rose-100 bg-rose-50/40 p-4">
                  <h4 className="font-semibold text-rose-800 mb-3">Membership</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-white"><strong>Status:</strong> {isInactive(selectedCustomer) ? 'Inactive' : 'Active'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Membership Years:</strong> {selectedCustomer.membership_years || '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Signup Quarter:</strong> {selectedCustomer.signup_quarter || selectedCustomer.metrics?.signup_quarter || '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Campaign Source:</strong> {selectedCustomer.campaign_source || '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Preferred Channel:</strong> {selectedCustomer.preferred_channel || '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Segment Name:</strong> {selectedCustomer.segment_name || '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Segment Category:</strong> {selectedCustomer.segment_category || '-'}</div>
                  </div>
                </section>

                <section className="rounded-2xl border border-cyan-100 bg-cyan-50/40 p-4">
                  <h4 className="font-semibold text-cyan-800 mb-3">Engagement & Revenue</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-white"><strong>Login Frequency:</strong> {Number(selectedCustomer.avg_login_frequency || 0).toFixed(2)}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Average Session Duration:</strong> {Number(selectedCustomer.avg_session_duration || 0).toFixed(1)} min</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Total Session Duration:</strong> {Number(selectedCustomer.total_session_duration_minutes || 0).toFixed(1)} min</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Avg Pages / Session:</strong> {selectedCustomer.avg_pages_per_session ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Mobile Usage %:</strong> {selectedCustomer.mobile_usage_percent ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Total Purchases:</strong> {selectedCustomer.total_purchases ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Total Orders:</strong> {selectedCustomer.total_orders ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Discount Rate:</strong> {selectedCustomer.discount_rate ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Cart Abandonment:</strong> {selectedCustomer.cart_abandonment_rate ?? '-'}</div>
                  </div>
                </section>

                <section className="rounded-2xl border border-violet-100 bg-violet-50/40 p-4">
                  <h4 className="font-semibold text-violet-800 mb-3">Advanced Metrics</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-white"><strong>Churn Risk Score:</strong> {selectedCustomer.churn_risk_score ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Email Open Rate:</strong> {selectedCustomer.email_open_rate ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Email Click Rate:</strong> {selectedCustomer.email_click_rate ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Support Tickets:</strong> {selectedCustomer.support_tickets ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Support Satisfaction:</strong> {selectedCustomer.support_satisfaction ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Product Reviews:</strong> {selectedCustomer.product_reviews ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Avg Review Rating:</strong> {selectedCustomer.avg_review_rating ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>NPS Score:</strong> {selectedCustomer.nps_score ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Social Followers:</strong> {selectedCustomer.social_media_followers ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Social Engagement:</strong> {selectedCustomer.social_engagement_count ?? '-'}</div>
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                  <h4 className="font-semibold text-slate-800 mb-3">Customer Metrics (1-1)</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-white"><strong>Membership Months:</strong> {selectedCustomer.metrics?.membership_months ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Login Frequency:</strong> {Number(selectedCustomer.metrics?.login_frequency || 0).toFixed(2)}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Average Session Duration:</strong> {Number(selectedCustomer.metrics?.session_duration_avg || 0).toFixed(1)} min</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Total Session Duration:</strong> {Number(selectedCustomer.metrics?.total_session_duration_minutes || 0).toFixed(1)} min</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Pages Per Session:</strong> {selectedCustomer.metrics?.pages_per_session ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Wishlist Items:</strong> {selectedCustomer.metrics?.wishlist_items ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Days Since Last Purchase:</strong> {selectedCustomer.metrics?.days_since_last_purchase ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Discount Usage Rate:</strong> {selectedCustomer.metrics?.discount_usage_rate ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Returns Rate:</strong> {selectedCustomer.metrics?.returns_rate ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Customer Service Calls:</strong> {selectedCustomer.metrics?.customer_service_calls ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Product Reviews Written:</strong> {selectedCustomer.metrics?.product_reviews_written ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Social Engagement Score:</strong> {selectedCustomer.metrics?.social_media_engagement_score ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Mobile App Usage:</strong> {selectedCustomer.metrics?.mobile_app_usage ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Payment Method Diversity:</strong> {selectedCustomer.metrics?.payment_method_diversity ?? '-'}</div>
                    <div className="p-3 rounded-xl bg-white"><strong>Credit Balance:</strong> {selectedCustomer.metrics?.credit_balance ?? '-'}</div>
                  </div>
                </section>
              </div>
            )}

            {activeTab === 'notes' && (
              <div>
                {notesError && (
                  <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 px-3 py-2 text-sm">
                    {notesError}
                  </div>
                )}

                <div className="mb-3 space-y-2 max-h-56 overflow-y-auto">
                  {notesLoading ? (
                    <p className="text-sm text-slate-500">Loading notes...</p>
                  ) : customerNotes.length === 0 ? (
                    <p className="text-sm text-slate-500">No notes yet.</p>
                  ) : (
                    customerNotes.map((note) => (
                      <div key={note.id} className="rounded-xl border bg-slate-50 p-3">
                        <p className="text-xs text-slate-500 mb-1">
                          {note.created_at ? new Date(note.created_at).toLocaleString() : '-'}
                        </p>
                        {editingNoteId === note.id ? (
                          <>
                            <textarea
                              rows={3}
                              value={editingNoteText}
                              onChange={(e) => setEditingNoteText(e.target.value)}
                              className="w-full border border-indigo-200 rounded-xl px-3 py-2 text-sm"
                            />
                            <div className="mt-2 flex gap-2 justify-end">
                              <button
                                onClick={cancelEditNote}
                                disabled={noteActionLoading}
                                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={() => updateNote(note.id)}
                                disabled={noteActionLoading}
                                className="rounded-lg bg-indigo-600 text-white px-3 py-1.5 text-sm disabled:opacity-40"
                              >
                                {noteActionLoading ? 'Saving...' : 'Update'}
                              </button>
                            </div>
                          </>
                        ) : (
                          <>
                            <p className="text-sm text-slate-700 whitespace-pre-wrap">{note.content}</p>
                            <div className="mt-2 flex gap-2 justify-end">
                              <button
                                onClick={() => startEditNote(note)}
                                disabled={noteActionLoading}
                                className="rounded-lg bg-indigo-100 text-indigo-700 px-3 py-1.5 text-sm disabled:opacity-40"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => removeNote(note.id)}
                                disabled={noteActionLoading}
                                className="rounded-lg bg-rose-100 text-rose-700 px-3 py-1.5 text-sm disabled:opacity-40"
                              >
                                Delete
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))
                  )}
                </div>

                <textarea
                  rows={6}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Add note for this customer..."
                  className="w-full border border-indigo-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
                <button
                  onClick={saveNote}
                  disabled={notesSubmitting}
                  className="mt-3 rounded-xl bg-emerald-600 text-white px-4 py-2 hover:bg-emerald-700 transition-colors"
                >
                  {notesSubmitting ? 'Saving...' : 'Save'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="fixed inset-0 bg-black/25 z-50" onClick={closeEditModal}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="mx-auto mt-10 w-[95%] max-w-2xl bg-white rounded-2xl shadow-2xl p-5"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-slate-800">Edit Customer</h3>
              <button onClick={closeEditModal} disabled={editSubmitting} className="text-slate-500 hover:text-slate-800 disabled:opacity-40">✕</button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input value={editForm.name} onChange={(e) => handleEditChange('name', e.target.value)} placeholder="Name *" className="border border-indigo-200 rounded-xl px-3 py-2" required />
                <input value={editForm.email} onChange={(e) => handleEditChange('email', e.target.value)} placeholder="Email *" type="email" className="border border-indigo-200 rounded-xl px-3 py-2" required />
                <input value={editForm.phone} onChange={(e) => handleEditChange('phone', e.target.value)} placeholder="Phone" className="border border-indigo-200 rounded-xl px-3 py-2" />
                <input value={editForm.age} onChange={(e) => handleEditChange('age', e.target.value)} placeholder="Age" type="number" min="0" max="120" className="border border-indigo-200 rounded-xl px-3 py-2" />
                <input value={editForm.gender} onChange={(e) => handleEditChange('gender', e.target.value)} placeholder="Gender" className="border border-indigo-200 rounded-xl px-3 py-2" />
                <input value={editForm.country} onChange={(e) => handleEditChange('country', e.target.value)} placeholder="Country" className="border border-indigo-200 rounded-xl px-3 py-2" />
                <input value={editForm.city} onChange={(e) => handleEditChange('city', e.target.value)} placeholder="City" className="md:col-span-2 border border-indigo-200 rounded-xl px-3 py-2" />
              </div>

              {editError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 text-rose-700 px-3 py-2 text-sm">{editError}</div>
              )}

              <div className="flex justify-end gap-2">
                <button type="button" onClick={closeEditModal} disabled={editSubmitting} className="rounded-xl border border-slate-300 px-4 py-2 disabled:opacity-40">Cancel</button>
                <button type="submit" disabled={editSubmitting} className="rounded-xl bg-indigo-600 text-white px-4 py-2 hover:bg-indigo-700 disabled:opacity-40">
                  {editSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmModal.type && (
        <div className="fixed inset-0 bg-black/25 z-50" onClick={closeConfirm}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="mx-auto mt-32 w-[95%] max-w-lg rounded-2xl bg-white p-5 shadow-2xl"
          >
            <h3 className="text-lg font-semibold text-slate-800 mb-2">
              {confirmModal.type === 'delete' ? 'Delete Customer' : confirmModal.type === 'deactivate' ? 'Deactivate Customer' : 'Reactivate Customer'}
            </h3>
            <p className="text-sm text-slate-600 mb-4">
              {confirmModal.type === 'delete'
                ? 'Are you sure you want to permanently delete this customer? This action cannot be undone.'
                : confirmModal.type === 'deactivate'
                  ? 'Are you sure you want to deactivate this customer?'
                  : 'Do you want to reactivate this customer?'}
            </p>
            <div className="flex justify-end gap-2">
              <button onClick={closeConfirm} disabled={actionLoading} className="rounded-xl border border-slate-300 px-4 py-2 disabled:opacity-40">Cancel</button>
              <button
                onClick={handleConfirmAction}
                disabled={actionLoading}
                className={`rounded-xl px-4 py-2 text-white disabled:opacity-40 ${confirmModal.type === 'delete' ? 'bg-rose-600 hover:bg-rose-700' : confirmModal.type === 'deactivate' ? 'bg-amber-500 hover:bg-amber-600' : 'bg-emerald-600 hover:bg-emerald-700'}`}
              >
                {actionLoading ? 'Please wait...' : confirmModal.type === 'delete' ? 'Confirm Delete' : confirmModal.type === 'deactivate' ? 'Confirm' : 'Confirm Reactivate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminCustomers;