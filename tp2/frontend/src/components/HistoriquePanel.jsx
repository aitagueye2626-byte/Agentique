import { fcfa, quand } from '../utils/format.js';

export default function HistoriquePanel({ role, cotisations, audit }) {
  return (
    <>
      <section className="panel">
        <h2>{role === 'MEMBRE' ? 'Mes cotisations personnelles' : 'Historique des cotisations'}</h2>
        {cotisations.length === 0 ? (
          <p className="info">Aucune cotisation enregistrée.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Membre</th>
                  <th>Présence</th>
                  <th>Épargne</th>
                  <th>Forfait</th>
                  <th>Total encaissé</th>
                  <th>Référence</th>
                </tr>
              </thead>
              <tbody>
                {cotisations.map((c) => (
                  <tr key={c.id}>
                    <td>{quand(c.date)}</td>
                    <td>{c.membre}</td>
                    <td>
                      <span className={`pill ${c.statutPresence === 'PRESENT' ? 'pill-ok' : 'pill-warn'}`}>
                        {c.statutPresence}
                      </span>
                    </td>
                    <td className="num">{fcfa(c.montant)}</td>
                    <td className="num">{fcfa(c.forfaitPresence)}</td>
                    <td className="num">
                      <strong>{fcfa(c.totalEncaisse)}</strong>
                    </td>
                    <td>
                      <code>{c.referenceRecu}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {role !== 'MEMBRE' && (
        <section className="panel">
          <h2>Journal d’audit immuable</h2>
          <ul className="audit-list">
            {audit.map((a) => (
              <li key={a.id}>
                <span className="audit-date">{quand(a.date)}</span> — <strong>{a.par}</strong> ·{' '}
                <code>{a.action}</code> pour <strong>{a.pour}</strong>
                {a.montant !== undefined && (
                  <>
                    {' '}
                    : épargne <strong>{fcfa(a.montant)}</strong> + forfait <strong>{fcfa(a.forfaitPresence)}</strong> (
                    {a.statutPresence}) = <strong>{fcfa(a.totalEncaisse)}</strong> [<code>{a.referenceRecu}</code>]
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
