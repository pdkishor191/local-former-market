const API_BASE = '';

function getToken() {
  return localStorage.getItem('lfm_token');
}

function getUser() {
  try {
    return JSON.parse(localStorage.getItem('lfm_user') || 'null');
  } catch {
    return null;
  }
}

function setAuth(token, user) {
  localStorage.setItem('lfm_token', token);
  localStorage.setItem('lfm_user', JSON.stringify(user));
}

function clearAuth() {
  localStorage.removeItem('lfm_token');
  localStorage.removeItem('lfm_user');
}

async function apiFetch(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function showToast(message, isError = false) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.className = `toast show${isError ? ' error' : ''}`;
  clearTimeout(el._timer);
  el._timer = setTimeout(() => {
    el.classList.remove('show');
  }, 3200);
}

function formatMoney(amount) {
  return `$${Number(amount).toFixed(2)}`;
}

async function logoutUser() {
  try {
    await apiFetch('/api/auth/logout', { method: 'POST' });
  } catch {
    // Ignore network errors during logout
  }
  clearAuth();
  window.location.href = '/login.html';
}
