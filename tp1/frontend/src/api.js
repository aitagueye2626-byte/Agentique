const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3001/api';

export async function api(chemin, role, corps) {
  const reponse = await fetch(`${API_BASE}/${chemin}`, {
    method: corps ? 'POST' : 'GET',
    headers: {
      'x-role': role,
      'content-type': 'application/json',
    },
    body: corps ? JSON.stringify(corps) : undefined,
  });

  const donnees = await reponse.json().catch(() => ({ erreur: 'Réponse invalide du serveur.' }));
  if (!reponse.ok) {
    const err = new Error(`${reponse.status} : ${donnees.erreur ?? 'Erreur inconnue'}`);
    err.status = reponse.status;
    throw err;
  }
  return donnees;
}
