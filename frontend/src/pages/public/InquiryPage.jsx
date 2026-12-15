import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import { BUDGET_BRACKETS, DISCIPLINES } from '../../utils/constants';

const emptyForm = {
  client_name: '',
  email: '',
  phone: '',
  location: '',
  discipline: 'custom_build',
  discipline_custom: '',
  scope: '',
  budget_bracket: '5m_15m',
};

const labelClass = 'form-label text-slate-900';
const fieldClass =
  'w-full bg-white border border-stone-300 rounded-xl px-4 py-3 text-sm text-slate-900 placeholder-slate-600 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-sanilvo-600 transition-all duration-200';

export default function InquiryPage() {
  const [params] = useSearchParams();
  const initialForm = params.get('discipline') === 'other'
    ? { ...emptyForm, discipline: 'other' }
    : emptyForm;
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
      ...(name === 'discipline' && value !== 'other' ? { discipline_custom: '' } : {}),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (form.discipline === 'other' && !form.discipline_custom.trim()) {
      setError('Please enter your building discipline name.');
      setLoading(false);
      return;
    }

    try {
      const result = await api.submitInquiry({
        client_name: form.client_name,
        email: form.email,
        phone: form.phone,
        location: form.location,
        discipline: form.discipline,
        discipline_custom:
          form.discipline === 'other' ? form.discipline_custom.trim() : null,
        scope: form.scope,
        budget_bracket: form.budget_bracket,
      });
      setSuccess(result.lead_id);
      setForm(initialForm);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-shell max-w-2xl">
      <h1 className="section-title text-slate-900">Inquiry Form</h1>
      <p className="page-lead text-slate-900">
        Tell us about your project. No account required — our team will review your inquiry and
        contact you shortly.
      </p>

      {success && (
        <div className="mt-6 rounded-lg border border-green-200 bg-green-50 p-4 text-green-800">
          Inquiry submitted! Your tracking ID is <strong>{success}</strong>. Use this same ID on{' '}
          <Link to="/track" className="font-semibold underline">
            Track Progress
          </Link>{' '}
          once your project is activated — it will not change.
        </div>
      )}

      {error && (
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="mt-10 space-y-5 rounded-lg border border-stone-300 bg-white p-8 text-slate-900 shadow-sm md:p-10"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Full Name</label>
            <input
              name="client_name"
              value={form.client_name}
              onChange={handleChange}
              required
              className={fieldClass}
            />
          </div>
          <div>
            <label className={labelClass}>Phone</label>
            <input
              name="phone"
              value={form.phone}
              onChange={handleChange}
              required
              className={fieldClass}
            />
          </div>
        </div>
        <div>
          <label className={labelClass}>Email</label>
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            required
            className={fieldClass}
          />
        </div>
        <div>
          <label className={labelClass}>Project Location</label>
          <input
            name="location"
            value={form.location}
            onChange={handleChange}
            required
            className={fieldClass}
            placeholder="e.g. Colombo 07, Kandy, Galle"
          />
        </div>
        <div>
          <label className={labelClass}>Building Discipline</label>
          <select
            name="discipline"
            value={form.discipline}
            onChange={handleChange}
            className={fieldClass}
          >
            {Object.entries(DISCIPLINES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        {form.discipline === 'other' && (
          <div>
            <label className={labelClass}>Specify Discipline</label>
            <input
              name="discipline_custom"
              value={form.discipline_custom}
              onChange={handleChange}
              required
              className={fieldClass}
              placeholder="Type your building discipline..."
            />
          </div>
        )}
        <div>
          <label className={labelClass}>Project Scope</label>
          <textarea
            name="scope"
            value={form.scope}
            onChange={handleChange}
            required
            rows={4}
            className={fieldClass}
            placeholder="Describe your project requirements..."
          />
        </div>
        <div>
          <label className={labelClass}>Budget Bracket</label>
          <select
            name="budget_bracket"
            value={form.budget_bracket}
            onChange={handleChange}
            className={fieldClass}
          >
            {Object.entries(BUDGET_BRACKETS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-amber-500 px-4 py-3.5 font-bold tracking-wide text-slate-950 shadow-lg shadow-amber-500/10 transition-all duration-200 hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Submitting...' : 'Submit Inquiry'}
        </button>
      </form>
    </div>
  );
}
