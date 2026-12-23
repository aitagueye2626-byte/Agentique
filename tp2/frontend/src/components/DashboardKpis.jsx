import { fcfa } from '../utils/format.js';

export default function DashboardKpis({ bord, role }) {
  return (
    <section className="kpis" aria-label="Indicateurs clés de la caisse">
      <div className="kpi-card">
        <span>Solde global d’épargne</span>
        <strong className="num">{fcfa(bord.soldeGlobal)}</strong>
      </div>
      <div className="kpi-card kpi-amber">
        <span>Cumul forfaits de présence</span>
        <strong className="num">{fcfa(bord.cumulForfaitsPresence)}</strong>
      </div>
      <div className="kpi-card">
        <span>Total encaissé global</span>
        <strong className="num">{fcfa(bord.totalEncaisseGlobal)}</strong>
      </div>
      <div className="kpi-card">
        <span>Cotisations / Membres actives</span>
        <strong className="num">
          {bord.nombreCotisations} · {bord.nombreMembresActives}
        </strong>
      </div>
      {role === 'MEMBRE' && (
        <div className="kpi-card kpi-highlight">
          <span>Mon solde personnel d’épargne</span>
          <strong className="num">{fcfa(bord.soldePersonnel)}</strong>
          <small>Forfaits de présence payés : {fcfa(bord.mesForfaitsPresence)}</small>
        </div>
      )}
    </section>
  );
}
