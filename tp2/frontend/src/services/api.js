const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3001/api';

async function request(path, { method = 'GET', token, body } = {}) {
  const headers = { 'content-type': 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}/${path}`, {
    method,
    headers,
    credentials: 'include',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({ erreur: 'Réponse invalide du serveur.' }));
  if (!res.ok) {
    const err = new Error(`${res.status} : ${data.erreur ?? 'Erreur inconnue'}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const authApi = {
  login: (identifiant, password) => request('auth/login', { method: 'POST', body: { identifiant, password } }),
  logout: (token) => request('auth/logout', { method: 'POST', token }),
  me: (token) => request('auth/me', { token }),
};

export const caisseApi = {
  dashboard: (token) => request('dashboard', { token }),
  cotisations: (token) => request('cotisations', { token }),
  creerCotisation: (token, payload) => request('cotisations', { method: 'POST', token, body: payload }),
  audit: (token) => request('audit', { token }),
};

export const membresApi = {
  lister: (token) => request('membres', { token }),
  creer: (token, payload) => request('membres', { method: 'POST', token, body: payload }),
  changerStatut: (token, id, active) =>
    request(`membres/${id}/statut`, { method: 'PATCH', token, body: { active } }),
};
