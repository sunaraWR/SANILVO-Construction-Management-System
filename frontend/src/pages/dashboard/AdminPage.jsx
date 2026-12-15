import { ReviewQueue } from '../../components/ClientFeedback';
import { useEffect, useMemo, useState } from 'react';

import api from '../../services/api';
import { DISCIPLINES } from '../../utils/constants';
import { sanilvoOrgEmailError } from '../../utils/orgEmail';
import DashboardListToolbar from '../../components/dashboard/DashboardListToolbar';
import DashboardPageHeader from '../../components/dashboard/DashboardPageHeader';

const REVIEW_DISCIPLINES = Object.entries(DISCIPLINES).filter(([key]) => key !== 'other');

function StaffRoleTable({
  title,
  users,
  editing,
  editForm,
  setEditForm,
  setEditing,
  onSave,
  onStartEdit,
  onDelete,
}) {
  return (
    <div className="mt-6">
      <h3 className="dash-section-title">
        {title}
        <span className="ml-2 font-normal text-slate-400">({users.length})</span>
      </h3>
      <div className="card mt-3 overflow-x-auto p-0">
        <table className="table-admin table-fixed">
          <thead>
            <tr>
              <th className="w-[32%]">Name</th>
              <th className="w-[40%]">Email</th>
              <th className="w-[28%]">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-3 py-6 text-slate-400">
                  No accounts in this group.
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id}>
                  {editing === u.id ? (
                    <td colSpan={3} className="px-3 py-3">
                      <form onSubmit={onSave} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                        <input
                          value={editForm.name}
                          onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                          required
                          className="input-field"
                          placeholder="Name"
                        />
                        <input
                          type="email"
                          value={editForm.email}
                          onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                          required
                          className="input-field"
                          placeholder="Email (@sanilvo.lk)"
                        />
                        <select
                          value={editForm.role}
                          onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                          className="input-field"
                        >
                          <option value="admin">Admin</option>
                          <option value="staff">Staff</option>
                          <option value="supervisor">Supervisor</option>
                        </select>
                        <input
                          type="password"
                          value={editForm.password}
                          onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                          className="input-field"
                          placeholder="New password (optional)"
                        />
                        <div className="flex gap-2">
                          <button type="submit" className="btn-amber text-sm">Save</button>
                          <button type="button" onClick={() => setEditing(null)} className="btn-amber-outline text-sm">
                            Cancel
                          </button>
                        </div>
                      </form>
                    </td>
                  ) : (
                    <>
                      <td className="font-medium">{u.name}</td>
                      <td className="truncate">{u.email}</td>
                      <td>
                        <button
                          type="button"
                          onClick={() => onStartEdit(u)}
                          className="mr-3 text-xs text-sanilvo-300 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(u.id)}
                          className="text-xs text-red-400 hover:underline"
                        >
                          Delete
                        </button>
                      </td>
                    </>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const emptyReviewForm = {
  name: '',
  project: '',
  discipline: 'custom_build',
  text: '',
  rating: 5,
  image_url: '',
};

export default function AdminPage() {

  const [users, setUsers] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loadError, setLoadError] = useState(null);

  const [form, setForm] = useState({ email: '', password: '', name: '', role: 'staff' });
  const [reviewForm, setReviewForm] = useState(emptyReviewForm);

  const [editing, setEditing] = useState(null);
  const [editingReview, setEditingReview] = useState(null);

  const [editForm, setEditForm] = useState({ email: '', name: '', role: 'staff', password: '' });
  const [reviewEditForm, setReviewEditForm] = useState(emptyReviewForm);
  const [staffSearch, setStaffSearch] = useState('');
  const [reviewSearch, setReviewSearch] = useState('');

  const filteredUsers = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => {
      const hay = [u.name, u.email, u.role].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    });
  }, [users, staffSearch]);

  const usersByRole = useMemo(
    () => ({
      admin: filteredUsers.filter((u) => u.role === 'admin'),
      staff: filteredUsers.filter((u) => u.role === 'staff'),
      supervisor: filteredUsers.filter((u) => u.role === 'supervisor'),
    }),
    [filteredUsers]
  );

  const filteredReviews = useMemo(() => {
    const q = reviewSearch.trim().toLowerCase();
    if (!q) return reviews;
    return reviews.filter((r) => {
      const hay = [r.name, r.project, r.text, DISCIPLINES[r.discipline] || r.discipline]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [reviews, reviewSearch]);

  const load = () =>
    api
      .getUsers()
      .then(setUsers)
      .catch((err) => setLoadError(err.message || 'Could not load users'));
  const loadReviews = () => api.getReviews().then(rows=>setReviews(rows.filter(r=>!r.verified))).catch(() => {});



  useEffect(() => {
    load();
    loadReviews();
  }, []);



  const handleCreate = async (e) => {

    e.preventDefault();

    try {
      const domainError = sanilvoOrgEmailError(form.email);
      if (domainError) {
        alert(domainError);
        return;
      }

      await api.createUser({ ...form, email: form.email.trim().toLowerCase() });

      setForm({ email: '', password: '', name: '', role: 'staff' });

      load();

    } catch (err) {

      alert(err.message);

    }

  };



  const startEdit = (user) => {

    setEditing(user.id);

    setEditForm({ email: user.email, name: user.name, role: user.role, password: '' });

  };



  const handleUpdate = async (e) => {

    e.preventDefault();

    try {
      const domainError = sanilvoOrgEmailError(editForm.email);
      if (domainError) {
        alert(domainError);
        return;
      }

      const payload = {

        email: editForm.email.trim().toLowerCase(),

        name: editForm.name,

        role: editForm.role,

      };

      if (editForm.password) payload.password = editForm.password;

      await api.updateUser(editing, payload);

      setEditing(null);

      load();

    } catch (err) {

      alert(err.message);

    }

  };



  const handleDelete = async (id) => {

    if (!confirm('Delete this staff member?')) return;

    try {

      await api.deleteUser(id);

      load();

    } catch (err) {

      alert(err.message);

    }

  };



  const handleCreateReview = async (e) => {

    e.preventDefault();

    try {

      await api.createReview(reviewForm);

      setReviewForm(emptyReviewForm);

      loadReviews();

    } catch (err) {

      alert(err.message);

    }

  };



  const handleDeleteReview = async (id) => {

    if (!confirm('Delete this client review?')) return;

    try {

      await api.deleteReview(id);

      loadReviews();

    } catch (err) {

      alert(err.message);

    }

  };



  const startEditReview = (review) => {

    setEditingReview(review.id);

    setReviewEditForm({
      name: review.name,
      project: review.project,
      discipline: review.discipline,
      text: review.text,
      rating: review.rating,
      image_url: review.image_url || '',
    });

  };



  const handleUpdateReview = async (e) => {

    e.preventDefault();

    try {

      await api.updateReview(editingReview, reviewEditForm);

      setEditingReview(null);

      loadReviews();

    } catch (err) {

      alert(err.message);

    }

  };



  return (

    <div>

      {loadError && (
        <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {loadError}
        </div>
      )}

      <DashboardPageHeader
        title="Administration"
        description="Manage staff accounts, access, and client reviews."
      />



      <form onSubmit={handleCreate} className="card mt-6 grid gap-4 sm:grid-cols-2 lg:max-w-2xl">

        <h2 className="dash-section-title sm:col-span-2">Add Staff Member</h2>

        <input

          placeholder="Full name"

          value={form.name}

          onChange={(e) => setForm({ ...form, name: e.target.value })}

          required

          className="input-field"

        />

        <input

          type="email"

          placeholder="Email (@sanilvo.lk)"

          value={form.email}

          onChange={(e) => setForm({ ...form, email: e.target.value })}

          required

          className="input-field"

        />

        <input

          type="password"

          placeholder="Password"

          value={form.password}

          onChange={(e) => setForm({ ...form, password: e.target.value })}

          required

          className="input-field"

        />

        <select

          value={form.role}

          onChange={(e) => setForm({ ...form, role: e.target.value })}

          className="input-field"

        >

          <option value="admin">Admin / MD</option>

          <option value="staff">Management Staff</option>

          <option value="supervisor">On-Site Supervisor</option>

        </select>

        <button type="submit" className="btn-amber sm:col-span-2">

          Create Account

        </button>

      </form>



      <div className="mt-8">
        <h2 className="dash-section-title">Staff directory</h2>
        <DashboardListToolbar
          search={staffSearch}
          onSearchChange={setStaffSearch}
          searchPlaceholder="Search name or email…"
          resultCount={filteredUsers.length}
          totalCount={users.length}
        />
        <StaffRoleTable
          title="Admin"
          users={usersByRole.admin}
          editing={editing}
          editForm={editForm}
          setEditForm={setEditForm}
          setEditing={setEditing}
          onSave={handleUpdate}
          onStartEdit={startEdit}
          onDelete={handleDelete}
        />
        <StaffRoleTable
          title="Staff"
          users={usersByRole.staff}
          editing={editing}
          editForm={editForm}
          setEditForm={setEditForm}
          setEditing={setEditing}
          onSave={handleUpdate}
          onStartEdit={startEdit}
          onDelete={handleDelete}
        />
        <StaffRoleTable
          title="Supervisors"
          users={usersByRole.supervisor}
          editing={editing}
          editForm={editForm}
          setEditForm={setEditForm}
          setEditing={setEditing}
          onSave={handleUpdate}
          onStartEdit={startEdit}
          onDelete={handleDelete}
        />
      </div>



      <div className="mt-8">

        <h2 className="dash-section-title">Client Reviews</h2>
        <ReviewQueue />
        <h3 className="mt-8 font-semibold">Staff-entered testimonials</h3>

        <p className="dash-page-desc">

          Add or edit testimonials shown on the Services and Portfolio pages. Match project names to your portfolio entries.

        </p>

        {reviews.length > 0 && (
          <DashboardListToolbar
            search={reviewSearch}
            onSearchChange={setReviewSearch}
            searchPlaceholder="Search reviews by client, project, or text…"
            resultCount={filteredReviews.length}
            totalCount={reviews.length}
          />
        )}



        <form onSubmit={handleCreateReview} className="card mt-6 grid gap-4 sm:grid-cols-2 lg:max-w-3xl">

          <input

            placeholder="Client name"

            value={reviewForm.name}

            onChange={(e) => setReviewForm({ ...reviewForm, name: e.target.value })}

            required

            className="input-field"

          />

          <input

            placeholder="Project name"

            value={reviewForm.project}

            onChange={(e) => setReviewForm({ ...reviewForm, project: e.target.value })}

            required

            className="input-field"

          />

          <select

            value={reviewForm.discipline}

            onChange={(e) => setReviewForm({ ...reviewForm, discipline: e.target.value })}

            className="input-field"

          >

            {REVIEW_DISCIPLINES.map(([key, label]) => (

              <option key={key} value={key}>

                {label}

              </option>

            ))}

          </select>

          <select

            value={reviewForm.rating}

            onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}

            className="input-field"

          >

            {[5, 4, 3, 2, 1].map((stars) => (

              <option key={stars} value={stars}>

                {stars} star{stars === 1 ? '' : 's'}

              </option>

            ))}

          </select>

          <input

            placeholder="Image URL (optional)"

            value={reviewForm.image_url}

            onChange={(e) => setReviewForm({ ...reviewForm, image_url: e.target.value })}

            className="input-field sm:col-span-2"

          />

          <textarea

            placeholder="Review text"

            value={reviewForm.text}

            onChange={(e) => setReviewForm({ ...reviewForm, text: e.target.value })}

            required

            rows={3}

            className="input-field sm:col-span-2"

          />

          <button type="submit" className="btn-amber sm:col-span-2">

            Add Review

          </button>

        </form>



        <div className="card mt-6 overflow-x-auto p-0">

          <table className="table-admin">

            <thead className="border-b border-white/10 bg-white/5">

              <tr>

                <th className="px-4 py-3">Client</th>

                <th className="px-4 py-3">Project</th>

                <th className="px-4 py-3">Discipline</th>

                <th className="px-4 py-3">Rating</th>

                <th className="px-4 py-3">Actions</th>

              </tr>

            </thead>

            <tbody>

              {reviews.length === 0 ? (

                <tr>

                  <td colSpan={5} className="px-4 py-6 text-center text-slate-400">

                    No reviews yet.

                  </td>

                </tr>

              ) : filteredReviews.length === 0 ? (

                <tr>

                  <td colSpan={5} className="px-4 py-6 text-center text-slate-400">

                    No reviews match your search.

                  </td>

                </tr>

              ) : (

                filteredReviews.map((review) => (

                  <tr key={review.id} className="border-b border-white/5">

                    {editingReview === review.id ? (

                      <td colSpan={5} className="px-4 py-4">

                        <form onSubmit={handleUpdateReview} className="grid gap-3 sm:grid-cols-2">

                          <input

                            value={reviewEditForm.name}

                            onChange={(e) => setReviewEditForm({ ...reviewEditForm, name: e.target.value })}

                            required

                            className="input-field"

                            placeholder="Client name"

                          />

                          <input

                            value={reviewEditForm.project}

                            onChange={(e) => setReviewEditForm({ ...reviewEditForm, project: e.target.value })}

                            required

                            className="input-field"

                            placeholder="Project name"

                          />

                          <select

                            value={reviewEditForm.discipline}

                            onChange={(e) => setReviewEditForm({ ...reviewEditForm, discipline: e.target.value })}

                            className="input-field"

                          >

                            {REVIEW_DISCIPLINES.map(([key, label]) => (

                              <option key={key} value={key}>

                                {label}

                              </option>

                            ))}

                          </select>

                          <select

                            value={reviewEditForm.rating}

                            onChange={(e) =>

                              setReviewEditForm({ ...reviewEditForm, rating: Number(e.target.value) })

                            }

                            className="input-field"

                          >

                            {[5, 4, 3, 2, 1].map((stars) => (

                              <option key={stars} value={stars}>

                                {stars} star{stars === 1 ? '' : 's'}

                              </option>

                            ))}

                          </select>

                          <input

                            value={reviewEditForm.image_url}

                            onChange={(e) => setReviewEditForm({ ...reviewEditForm, image_url: e.target.value })}

                            className="input-field sm:col-span-2"

                            placeholder="Image URL (optional)"

                          />

                          <textarea

                            value={reviewEditForm.text}

                            onChange={(e) => setReviewEditForm({ ...reviewEditForm, text: e.target.value })}

                            required

                            rows={3}

                            className="input-field sm:col-span-2"

                            placeholder="Review text"

                          />

                          <div className="flex gap-2 sm:col-span-2">

                            <button type="submit" className="btn-amber text-sm">

                              Save

                            </button>

                            <button

                              type="button"

                              onClick={() => setEditingReview(null)}

                              className="btn-amber-outline text-sm"

                            >

                              Cancel

                            </button>

                          </div>

                        </form>

                      </td>

                    ) : (

                      <>

                        <td className="px-4 py-3 font-medium">{review.name}</td>

                        <td className="px-4 py-3">{review.project}</td>

                        <td className="px-4 py-3">{DISCIPLINES[review.discipline] || review.discipline}</td>

                        <td className="px-4 py-3">{'★'.repeat(review.rating)}</td>

                        <td className="px-4 py-3">

                          <button

                            type="button"

                            onClick={() => startEditReview(review)}

                            className="mr-3 text-xs text-sanilvo-300 hover:underline"

                          >

                            Edit

                          </button>

                          <button

                            type="button"

                            onClick={() => handleDeleteReview(review.id)}

                            className="text-xs text-red-400 hover:underline"

                          >

                            Delete

                          </button>

                        </td>

                      </>

                    )}

                  </tr>

                ))

              )}

            </tbody>

          </table>

        </div>

      </div>

    </div>

  );

}


