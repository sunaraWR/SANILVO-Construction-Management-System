import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';

const cardClass =
  'rounded-lg border border-stone-300 bg-white p-8 text-slate-900 shadow-sm';
const labelClass = 'form-label text-slate-900';
const fieldClass =
  'w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-slate-900 transition-all duration-200 focus:border-amber-500/50 focus:outline-none focus:ring-1 focus:ring-sanilvo-600';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await api.submitContact(form);
      setSuccess('Message sent! We will respond within 1–2 business days.');
      setForm({ name: '', email: '', message: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-shell max-w-4xl">
      <h1 className="section-title text-slate-900">Contact Us</h1>
      <p className="page-lead text-slate-900">Reach out to us for general inquiries.</p>

      <div className="mt-10 grid gap-6 md:grid-cols-2 md:items-stretch">
        <div className={`${cardClass} space-y-6`}>
          <div>
            <h3 className={labelClass}>Office</h3>
            <p className="text-sm text-slate-700">
              126/7, Chithragala, Ambalanthota (Head Office)
              <br />
              43/1, Navinna, Maharagama (2nd Branch)
            </p>
          </div>
          <div>
            <h3 className={labelClass}>Phone</h3>
            <p className="text-sm text-slate-700">+94 77 3001749</p>
          </div>
          <div>
            <h3 className={labelClass}>Email</h3>
            <p className="text-sm text-slate-700">info@sanilvo.lk</p>
          </div>
          <div>
            <h3 className={labelClass}>Managing Director</h3>
            <p className="text-sm text-slate-700">Mr. K.P. Nishantha Kumara</p>
          </div>
          <div className="overflow-hidden rounded-xl border border-stone-300">
            <iframe
              title="Sanilvo Office Location"
              src="https://maps.google.com/maps?q=Ambalanthota%2C%20Sri%20Lanka&output=embed"
              className="h-48 w-full border-0"
              loading="lazy"
            />
          </div>
        </div>

        <form className={`${cardClass} flex flex-col space-y-4`} onSubmit={handleSubmit}>
          {success && (
            <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
              {success}
            </div>
          )}
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}
          <div>
            <label className={labelClass}>Name</label>
            <input
              className={fieldClass}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Email</label>
            <input
              type="email"
              className={fieldClass}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Message</label>
            <textarea
              rows={4}
              className={fieldClass}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-amber-500 py-3.5 font-bold text-slate-950 transition-all duration-200 hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Sending...' : 'Send Message'}
          </button>
          <p className="text-center text-xs text-slate-700">
            For project quotes, use our{' '}
            <Link to="/inquiry" className="font-medium text-amber-800 underline hover:text-amber-800">
              inquiry form
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
