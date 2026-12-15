import { useEffect, useMemo, useState } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatDateTime } from '../../utils/constants';
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader';
import DashboardEmptyState from '../../components/dashboard/DashboardEmptyState';
import DashboardListToolbar from '../../components/dashboard/DashboardListToolbar';
import { DashboardTableSkeleton } from '../../components/dashboard/DashboardLoading';

export default function MessagesPage() {
  const { isStaff } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    api
      .getContactMessages()
      .then(setMessages)
      .catch((err) => {
        setMessages([]);
        setError(err.message || 'Could not load contact messages.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleDelete = async (id) => {
    if (!confirm('Delete this message?')) return;
    try {
      await api.deleteContactMessage(id);
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const filteredMessages = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter((msg) => {
      const hay = [msg.name, msg.email, msg.message].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    });
  }, [messages, search]);

  return (
    <div>
      <DashboardPageHeader
        title="Contact Inbox"
        description="Messages from the public Contact page. New submissions also appear under Dashboard → Recent activity."
      />

      {error && (
        <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {!loading && messages.length > 0 && (
        <DashboardListToolbar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search name, email, or message…"
          resultCount={filteredMessages.length}
          totalCount={messages.length}
        />
      )}

      {loading ? (
        <DashboardTableSkeleton rows={4} />
      ) : messages.length === 0 ? (
        <DashboardEmptyState
          title="Inbox is empty"
          description="When visitors use the public Contact page (/contact), their messages will appear here."
        />
      ) : filteredMessages.length === 0 ? (
        <p className="mt-8 text-sm text-slate-400">No messages match your search.</p>
      ) : (
        <div className="mt-6 space-y-3">
          {filteredMessages.map((msg) => (
            <div key={msg.id} className="card py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-semibold text-white">{msg.name}</h3>
                  <p className="text-sm text-slate-400">{msg.email}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{formatDateTime(msg.created_at)}</p>
                </div>
                {isStaff && (
                  <button
                    type="button"
                    onClick={() => handleDelete(msg.id)}
                    className="text-xs text-red-400 hover:underline"
                  >
                    Delete
                  </button>
                )}
              </div>
              <p className="mt-3 rounded-lg bg-white/5 p-3 text-sm text-slate-200">{msg.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
