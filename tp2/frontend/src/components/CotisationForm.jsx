import { useState } from 'react';
import { caisseApi } from '../services/api.js';
import { FORFAITS_PREVIEW, fcfa } from '../utils/format.js';

const FORM_INITIAL = {
  membre: '',
  montant: '',
  statutPresence: 'PRESENT',
  referenceRecu: '',
  libelle: '',
};

export default function CotisationForm({ token, membres, onSuccess }) {
  const [form, setForm] = useState(FORM_INITIAL);
  const [message, setMessage] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  const membresActives = membres.filter((m) => m.active);
  const montantNum = Number(form.montant) > 0 ? Number(form.montant) : 0;
  const forfaitEstime = FORFAITS_PREVIEW[form.statutPresence] ?? 0;
  const totalEstime = montantNum + forfaitEstime;

  const changer = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  async function envoyer(e) {
    e.preventDefault();
    setEnvoi(true);
    setMessage(null);
    try {
      const creee = await caisseApi.creerCotisation(token, {
        membre: form.membre,
        montant: form.montant === '' ? null : Number(form.montant),
        statutPresence: form.statutPresence,
        referenceRecu: form.referenceRecu,
        libelle: form.libelle,
      });
      setMessage({
        type: 'succes',
        texte: `201 : Enregistré — Épargne ${fcfa(creee.montant)} + Forfait ${fcfa(creee.forfaitPresence)} = Total ${fcfa(creee.totalEncaisse)}.`,
      });
      setForm(FORM_INITIAL);
      await onSuccess();
    } catch (err) {
      setMessage({ type: 'erreur', texte: err.message });
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <section className="panel">
      <h2>Nouvelle cotisation (Trésorière)</h2>
      <form onSubmit={envoyer} noValidate className="form-grid">
        <label>
          Membre active *
          <select name="membre" value={form.membre} onChange={changer}>
            <option value="">Choisir une membre</option>
            {membresActives.map((m) => (
              <option key={m.id} value={m.nom}>
                {m.nom}
              </option>
            ))}
          </select>
        </label>

        <label>
          Montant épargne (FCFA) *
          <input
            name="montant"
            type="number"
            min="1"
            max="5000000"
            step="1"
            placeholder="Ex. 10000"
            value={form.montant}
            onChange={changer}
          />
        </label>

        <label>
          Statut de présence *
          <select name="statutPresence" value={form.statutPresence} onChange={changer}>
            <option value="PRESENT">Présent (+100 FCFA)</option>
            <option value="ABSENT">Absent (+300 FCFA)</option>
          </select>
        </label>

        <label>
          Référence reçu *
          <input
            name="referenceRecu"
            placeholder="Ex. REC-2026-004"
            value={form.referenceRecu}
            onChange={changer}
          />
        </label>

        <label>
          Libellé (facultatif)
          <input
            name="libelle"
            placeholder="Épargne mensuelle"
            value={form.libelle}
            onChange={changer}
          />
        </label>

        <div className="preview-box">
          <span>
            Épargne : <strong className="num">{fcfa(montantNum)}</strong>
          </span>
          <span>
            Forfait présence : <strong className="num">{fcfa(forfaitEstime)}</strong>
          </span>
          <span>
            Total encaissé : <strong className="num">{fcfa(totalEstime)}</strong>
          </span>
          <small>Le forfait et le total définitif sont toujours calculés côté serveur.</small>
        </div>

        <div className="form-actions">
          <button type="submit" disabled={envoi}>
            {envoi ? 'Enregistrement…' : 'Enregistrer la cotisation'}
          </button>
        </div>
      </form>

      {message && (
        <p role="alert" className={`alert ${message.type}`}>
          {message.texte}
        </p>
      )}
    </section>
  );
}
