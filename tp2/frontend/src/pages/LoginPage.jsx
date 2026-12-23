import { useState } from 'react';
import { authApi } from '../services/api.js';

const COMPTES_DEMO_COURS = [
  { label: 'Trésorière (Mariama Sow)', identifiant: 'mariama@femmes-espoir.sn', password: 'Demo2026!' },
  { label: 'Présidente (Aminata Fall)', identifiant: 'aminata@femmes-espoir.sn', password: 'Demo2026!' },
  { label: 'Membre (Awa Diallo)', identifiant: 'awa@femmes-espoir.sn', password: 'Demo2026!' },
];

export default function LoginPage({ onAuthenticated }) {
  const [identifiant, setIdentifiant] = useState('');
  const [password, setPassword] = useState('');
  const [erreur, setErreur] = useState(null);
  const [chargement, setChargement] = useState(false);

  async function soumettre(e) {
    e.preventDefault();
    setChargement(true);
    setErreur(null);
    try {
      const session = await authApi.login(identifiant, password);
      onAuthenticated(session);
    } catch (err) {
      setErreur(err.message);
    } finally {
      setChargement(false);
    }
  }

  function preremplirDemo(compte) {
    setIdentifiant(compte.identifiant);
    setPassword(compte.password);
    setErreur(null);
  }

  return (
    <section className="login-wrapper">
      <div className="panel login-card">
        <h1>Caisse Sociale — Femmes Espoir</h1>
        <p className="subtitle">Connexion sécurisée (Sprint 2 · Authentification JWT)</p>

        <form onSubmit={soumettre} className="stack" noValidate>
          <label>
            Identifiant (email ou téléphone)
            <input
              type="text"
              autoComplete="username"
              placeholder="ex. mariama@femmes-espoir.sn"
              value={identifiant}
              onChange={(e) => setIdentifiant(e.target.value)}
            />
          </label>
          <label>
            Mot de passe
            <input
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <button type="submit" disabled={chargement}>
            {chargement ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>

        {erreur && (
          <p role="alert" className="alert erreur">
            {erreur}
          </p>
        )}

        <div className="demo-box">
          <p className="demo-title">Mode démo cours — raccourcis de remplissage</p>
          <div className="demo-actions">
            {COMPTES_DEMO_COURS.map((c) => (
              <button key={c.identifiant} type="button" className="btn-secondary" onClick={() => preremplirDemo(c)}>
                {c.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
