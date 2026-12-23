import { useEffect, useState } from 'react';
import { authApi, caisseApi, membresApi } from './services/api.js';
import LoginPage from './pages/LoginPage.jsx';
import MembresPage from './pages/MembresPage.jsx';
import DashboardKpis from './components/DashboardKpis.jsx';
import CotisationForm from './components/CotisationForm.jsx';
import HistoriquePanel from './components/HistoriquePanel.jsx';

async function fetchWorkspaceData(token, role) {
  const [bord, membres, cotisations, audit] = await Promise.all([
    caisseApi.dashboard(token),
    membresApi.lister(token),
    caisseApi.cotisations(token),
    role === 'MEMBRE' ? Promise.resolve([]) : caisseApi.audit(token),
  ]);
  return { bord, membres, cotisations, audit };
}

function AuthenticatedApp({ session, onLogout }) {
  const { token, utilisatrice } = session;
  const [onglet, setOnglet] = useState('caisse');
  const [data, setData] = useState(null);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    let annule = false;
    fetchWorkspaceData(token, utilisatrice.role)
      .then((res) => {
        if (!annule) setData(res);
      })
      .catch((err) => {
        if (!annule) {
          if (err.status === 401) {
            onLogout();
          } else {
            setErreur(err.message);
          }
        }
      });
    return () => {
      annule = true;
    };
  }, [token, utilisatrice.role, onLogout]);

  async function recharger() {
    try {
      const maj = await fetchWorkspaceData(token, utilisatrice.role);
      setData(maj);
      setErreur(null);
    } catch (err) {
      if (err.status === 401) onLogout();
      else setErreur(err.message);
    }
  }

  async function seDeconnecter() {
    await authApi.logout(token).catch(() => {});
    onLogout();
  }

  const estBureau = utilisatrice.role === 'TRESORIERE' || utilisatrice.role === 'PRESIDENTE';

  return (
    <main>
      <header className="top-header">
        <div>
          <h1>Caisse Sociale — Femmes Espoir</h1>
          <p className="subtitle">
            Connectée : <strong>{utilisatrice.nom}</strong> ({utilisatrice.role})
          </p>
        </div>
        <div className="header-actions">
          {estBureau && (
            <nav className="tabs" aria-label="Navigation principale">
              <button
                type="button"
                className={onglet === 'caisse' ? 'tab-active' : 'btn-secondary'}
                onClick={() => setOnglet('caisse')}
              >
                Caisse & Audit
              </button>
              <button
                type="button"
                className={onglet === 'membres' ? 'tab-active' : 'btn-secondary'}
                onClick={() => setOnglet('membres')}
              >
                Gestion des membres
              </button>
            </nav>
          )}
          <button type="button" className="btn-secondary" onClick={seDeconnecter}>
            Déconnexion
          </button>
        </div>
      </header>

      {erreur && (
        <p role="alert" className="alert erreur">
          {erreur}
        </p>
      )}

      {!data ? (
        <p className="info">Chargement des données…</p>
      ) : onglet === 'membres' && estBureau ? (
        <MembresPage
          token={token}
          currentUser={utilisatrice}
          membres={data.membres}
          onUpdated={recharger}
        />
      ) : (
        <>
          <DashboardKpis bord={data.bord} role={utilisatrice.role} />
          {utilisatrice.role === 'TRESORIERE' && (
            <CotisationForm token={token} membres={data.membres} onSuccess={recharger} />
          )}
          <HistoriquePanel role={utilisatrice.role} cotisations={data.cotisations} audit={data.audit} />
        </>
      )}
    </main>
  );
}

export default function App() {
  const [session, setSession] = useState(null);

  if (!session) {
    return <LoginPage onAuthenticated={setSession} />;
  }

  return (
    <AuthenticatedApp
      key={session.utilisatrice.id}
      session={session}
      onLogout={() => setSession(null)}
    />
  );
}
