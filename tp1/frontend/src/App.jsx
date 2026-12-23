import { useEffect, useState } from 'react';
import { api } from './api.js';

const fcfa = (n) => `${Number(n ?? 0).toLocaleString('fr-FR')} FCFA`;
const quand = (d) => new Date(d).toLocaleString('fr-FR');
const FORM_VIDE = { membre: '', montant: '', referenceRecu: '', libelle: '' };

const ROLES_INFO = {
  TRESORIERE: { label: 'Trésorière — Mariama Sow', badge: 'Saisie & Supervision' },
  PRESIDENTE: { label: 'Présidente — Aminata Fall', badge: 'Supervision (lecture seule)' },
  MEMBRE: { label: 'Membre — Awa Diallo', badge: 'Consultation personnelle isolée' },
};

async function chargerDonneesRole(role) {
  const [bord, membres, cotisations, audit] = await Promise.all([
    api('dashboard', role),
    api('membres', role),
    api('cotisations', role),
    role === 'MEMBRE' ? Promise.resolve([]) : api('audit', role),
  ]);
  return { bord, membres, cotisations, audit };
}

function Caisse({ role }) {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(FORM_VIDE);
  const [message, setMessage] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    let annule = false;
    chargerDonneesRole(role)
      .then((res) => {
        if (!annule) setData(res);
      })
      .catch((e) => {
        if (!annule) setMessage({ type: 'erreur', texte: e.message });
      });
    return () => {
      annule = true;
    };
  }, [role]);

  const changer = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  async function envoyer(e) {
    e.preventDefault();
    setEnvoi(true);
    setMessage(null);
    try {
      const montantNombre = form.montant === '' ? null : Number(form.montant);
      await api('cotisations', role, {
        ...form,
        montant: montantNombre,
      });
      const maj = await chargerDonneesRole(role);
      setData(maj);
      setMessage({ type: 'succes', texte: '201 : Cotisation enregistrée avec succès.' });
      setForm(FORM_VIDE);
    } catch (err) {
      setMessage({ type: 'erreur', texte: err.message });
    } finally {
      setEnvoi(false);
    }
  }

  if (!data) {
    return <p className={message?.type ?? 'info'}>{message?.texte ?? 'Chargement des données…'}</p>;
  }

  const { bord, membres, cotisations, audit } = data;
  const infoRole = ROLES_INFO[role];

  return (
    <>
      <section className="session-bar">
        <span>
          Connectée : <strong>{bord.utilisatrice}</strong>
        </span>
        <span className="badge">{infoRole.badge}</span>
      </section>

      <section className="kpis" aria-label="Indicateurs clés">
        <div className="kpi-card">
          <span>Solde global de la caisse</span>
          <strong>{fcfa(bord.soldeGlobal)}</strong>
        </div>
        <div className="kpi-card">
          <span>Cotisations enregistrées</span>
          <strong>{bord.nombreCotisations}</strong>
        </div>
        <div className="kpi-card">
          <span>Membres actives</span>
          <strong>{bord.nombreMembresActives}</strong>
        </div>
        {role === 'MEMBRE' && (
          <div className="kpi-card kpi-highlight">
            <span>Mon solde personnel</span>
            <strong>{fcfa(bord.soldePersonnel)}</strong>
          </div>
        )}
      </section>

      {role === 'TRESORIERE' && (
        <section className="panel">
          <h2>Enregistrer une cotisation</h2>
          <form onSubmit={envoyer} noValidate className="form-grid">
            <label>
              Membre *
              <select name="membre" value={form.membre} onChange={changer}>
                <option value="">Choisir une membre</option>
                {membres.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Montant (FCFA) *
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
      )}

      {role === 'PRESIDENTE' && (
        <p className="info-note">
          Mode supervision : la Présidente consulte le solde global, l’historique complet et le journal d’audit sans saisir de cotisations.
        </p>
      )}

      <section className="panel">
        <h2>{role === 'MEMBRE' ? 'Mes cotisations personnelles' : 'Historique complet des cotisations'}</h2>
        {cotisations.length === 0 ? (
          <p className="info">Aucune cotisation enregistrée.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Membre</th>
                <th>Montant</th>
                <th>Référence</th>
                <th>Libellé</th>
              </tr>
            </thead>
            <tbody>
              {cotisations.map((c) => (
                <tr key={c.id}>
                  <td>{quand(c.date)}</td>
                  <td>{c.membre}</td>
                  <td>{fcfa(c.montant)}</td>
                  <td>
                    <code>{c.referenceRecu}</code>
                  </td>
                  <td>{c.libelle}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {role !== 'MEMBRE' && (
        <section className="panel">
          <h2>Journal d’audit (immuable)</h2>
          <ul className="audit-list">
            {audit.map((a) => (
              <li key={a.id ?? a.referenceRecu}>
                <span className="audit-date">{quand(a.date)}</span> — <strong>{a.par}</strong> a enregistré{' '}
                <strong>{fcfa(a.montant)}</strong> pour <strong>{a.pour}</strong> (<code>{a.referenceRecu}</code>)
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export default function App() {
  const [role, setRole] = useState('TRESORIERE');

  return (
    <main>
      <header className="top-header">
        <div>
          <h1>Caisse Sociale — Femmes Espoir</h1>
          <p className="subtitle">Sprint 1 (MVP) · Sélecteur de rôle simulé</p>
        </div>
        <label className="role-selector">
          Profil actif
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            {Object.entries(ROLES_INFO).map(([code, { label }]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </header>
      <Caisse key={role} role={role} />
    </main>
  );
}
