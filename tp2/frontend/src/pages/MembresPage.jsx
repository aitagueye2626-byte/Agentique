import { useState } from 'react';
import { membresApi } from '../services/api.js';

const FORM_MEMBRE_VIDE = {
  nom: '',
  identifiant: '',
  role: 'MEMBRE',
  password: '',
};

export default function MembresPage({ token, currentUser, membres, onUpdated }) {
  const [form, setForm] = useState(FORM_MEMBRE_VIDE);
  const [message, setMessage] = useState(null);
  const [chargement, setChargement] = useState(false);

  const changer = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  async function creer(e) {
    e.preventDefault();
    setChargement(true);
    setMessage(null);
    try {
      const creee = await membresApi.creer(token, form);
      setMessage({ type: 'succes', texte: `201 : Membre "${creee.nom}" créée avec succès.` });
      setForm(FORM_MEMBRE_VIDE);
      await onUpdated();
    } catch (err) {
      setMessage({ type: 'erreur', texte: err.message });
    } finally {
      setChargement(false);
    }
  }

  async function basculerStatut(membre) {
    setMessage(null);
    try {
      const maj = await membresApi.changerStatut(token, membre.id, !membre.active);
      setMessage({
        type: 'succes',
        texte: `Statut de ${maj.nom} mis à jour : ${maj.active ? 'Active' : 'Désactivée'}.`,
      });
      await onUpdated();
    } catch (err) {
      setMessage({ type: 'erreur', texte: err.message });
    }
  }

  return (
    <>
      <section className="panel">
        <h2>Ajouter une membre</h2>
        <form onSubmit={creer} noValidate className="form-grid">
          <label>
            Nom complet *
            <input name="nom" placeholder="Ex. Khadija Diop" value={form.nom} onChange={changer} />
          </label>
          <label>
            Identifiant (email ou téléphone) *
            <input
              name="identifiant"
              placeholder="ex. khadija@femmes-espoir.sn"
              value={form.identifiant}
              onChange={changer}
            />
          </label>
          <label>
            Rôle *
            <select name="role" value={form.role} onChange={changer}>
              <option value="MEMBRE">Membre</option>
              <option value="TRESORIERE">Trésorière</option>
              <option value="PRESIDENTE">Présidente</option>
            </select>
          </label>
          <label>
            Mot de passe initial *
            <input
              name="password"
              type="password"
              placeholder="Minimum 6 caractères"
              value={form.password}
              onChange={changer}
            />
          </label>
          <div className="form-actions">
            <button type="submit" disabled={chargement}>
              {chargement ? 'Création…' : 'Créer la membre'}
            </button>
          </div>
        </form>

        {message && (
          <p role="alert" className={`alert ${message.type}`}>
            {message.texte}
          </p>
        )}
      </section>

      <section className="panel">
        <h2>Liste des membres (intégrité comptable : désactivation uniquement)</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nom</th>
                <th>Identifiant</th>
                <th>Rôle</th>
                <th>Statut</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {membres.map((m) => (
                <tr key={m.id}>
                  <td>
                    <strong>{m.nom}</strong>
                  </td>
                  <td>{m.identifiant}</td>
                  <td>
                    <code>{m.role}</code>
                  </td>
                  <td>
                    <span className={`pill ${m.active ? 'pill-ok' : 'pill-muted'}`}>
                      {m.active ? 'Active' : 'Désactivée'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={m.active ? 'btn-secondary' : 'btn-primary-sm'}
                      disabled={m.id === currentUser.id}
                      onClick={() => basculerStatut(m)}
                    >
                      {m.active ? 'Désactiver' : 'Activer'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
