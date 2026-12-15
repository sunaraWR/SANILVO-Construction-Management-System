import API_BASE from '../utils/mediaUrl';

function getToken() {
  return localStorage.getItem('sanilvo_token');
}

async function request(path, options = {}) {
  const headers = { ...options.headers };
  const token = getToken();

  if (token) headers.Authorization = `Bearer ${token}`;
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(data.error || data.details || 'Request failed');
    if (data.details) err.details = data.details;
    throw err;
  }

  return data;
}

export const api = {
  health: () => request('/api/health'),
  login: (email, password) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => request('/api/auth/me'),
  updateProfile: (payload) =>
    request('/api/auth/me', { method: 'PATCH', body: JSON.stringify(payload) }),
  uploadProfileAvatar: (formData) =>
    request('/api/auth/me/avatar', { method: 'POST', body: formData }),
  removeProfileAvatar: () => request('/api/auth/me/avatar', { method: 'DELETE' }),
  getPortfolio: (discipline) =>
    request(`/api/portfolio${discipline ? `?discipline=${discipline}` : ''}`),
  createPortfolioProject: (payload) =>
    request('/api/portfolio', { method: 'POST', body: JSON.stringify(payload) }),
  updatePortfolioProject: (id, payload) =>
    request(`/api/portfolio/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  setPortfolioModelHidden: (id, hidden) =>
    request(`/api/portfolio/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ model_hidden: hidden }),
    }),
  deletePortfolioProject: (id) =>
    request(`/api/portfolio/${id}`, { method: 'DELETE' }),
  uploadPortfolioImages: (formData) =>
    request('/api/portfolio/upload-images', { method: 'POST', body: formData }),
  uploadPortfolioModel: (id, formData) =>
    request(`/api/portfolio/${id}/model`, { method: 'POST', body: formData }),
  deletePortfolioModel: (id) =>
    request(`/api/portfolio/${id}/model`, { method: 'DELETE' }),
  customerQueue: () => request('/api/reviews/customers'),
  inviteCustomer: id => request('/api/reviews/customers/' + id + '/invite', { method: 'POST' }),
  moderateCustomer: (id,state) => request('/api/reviews/customers/' + id, { method: 'PATCH', body: JSON.stringify({state}) }),
  submitReview: data => request('/api/reviews/customers', { method: 'POST', body: JSON.stringify(data) }),
  getReviews: (discipline) =>
    request(`/api/reviews${discipline ? `?discipline=${discipline}` : ''}`),
  createReview: (payload) =>
    request('/api/reviews', { method: 'POST', body: JSON.stringify(payload) }),
  updateReview: (id, payload) =>
    request(`/api/reviews/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteReview: (id) => request(`/api/reviews/${id}`, { method: 'DELETE' }),
  submitInquiry: (payload) =>
    request('/api/inquiries', { method: 'POST', body: JSON.stringify(payload) }),
  submitContact: (payload) =>
    request('/api/contact', { method: 'POST', body: JSON.stringify(payload) }),
  getContactMessages: () => request('/api/contact'),
  deleteContactMessage: (id) => request(`/api/contact/${id}`, { method: 'DELETE' }),
  lookupProject: (projectId) => request(`/api/projects/lookup/${projectId}`),
  getInquiries: () => request('/api/inquiries'),
  updateInquiryStatus: (id, status) =>
    request(`/api/inquiries/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  updateInquiryAssignment: (id, payload) =>
    request(`/api/inquiries/${id}/assignment`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getInquiryChanges: (id) => request(`/api/inquiries/${id}/changes`),
  deleteInquiry: (id) => request(`/api/inquiries/${id}`, { method: 'DELETE' }),
  getProjects: () => request('/api/projects'),
  createProject: (payload) =>
    request('/api/projects', { method: 'POST', body: JSON.stringify(payload) }),
  updateProjectPhase: (id, current_phase) =>
    request(`/api/projects/${id}/phase`, {
      method: 'PATCH',
      body: JSON.stringify({ current_phase }),
    }),
  updateProject: (id, payload) =>
    request(`/api/projects/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteProject: (id) => request(`/api/projects/${id}`, { method: 'DELETE' }),
  getSupervisors: () => request('/api/dashboard/supervisors'),
  getStaffMembers: () => request('/api/dashboard/staff'),
  getResources: () => request('/api/resources'),
  createResource: (payload) =>
    request('/api/resources', { method: 'POST', body: JSON.stringify(payload) }),
  updateResource: (id, payload) =>
    request(`/api/resources/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteResource: (id) => request(`/api/resources/${id}`, { method: 'DELETE' }),
  getAllocations: () => request('/api/resources/allocations'),
  createAllocation: (payload) =>
    request('/api/resources/allocations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteAllocation: (id) => request(`/api/resources/allocations/${id}`, { method: 'DELETE' }),
  releaseProjectAllocations: (projectId) =>
    request(`/api/resources/allocations/project/${projectId}`, { method: 'DELETE' }),
  getDashboardStats: () => request('/api/dashboard/stats'),
  getAboutStats: () => request('/api/about/stats'),
  getNotifications: () => request('/api/dashboard/notifications'),
  getUsers: () => request('/api/dashboard/users'),
  createUser: (payload) =>
    request('/api/dashboard/users', { method: 'POST', body: JSON.stringify(payload) }),
  updateUser: (id, payload) =>
    request(`/api/dashboard/users/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteUser: (id) => request(`/api/dashboard/users/${id}`, { method: 'DELETE' }),
  getSiteUpdates: (projectId) => request(`/api/site-updates/${projectId}`),
  postSiteUpdate: (formData) =>
    request('/api/site-updates', { method: 'POST', body: formData }),
  updateSiteUpdate: (id, formData) =>
    request(`/api/site-updates/${id}`, { method: 'PATCH', body: formData }),
  deleteSiteUpdate: (id) => request(`/api/site-updates/${id}`, { method: 'DELETE' }),
};

export default api;
