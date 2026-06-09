import { formatData, formatHora, statusLabel, resultadoReal } from '../utils/helpers';

export function Loading({ texto = 'Carregando...' }) {
  return <div className="center-screen"><p className="muted" style={{ textAlign: 'center' }}>{texto}</p></div>;
}

export function StatusPill({ status }) {
  const cls = status === 'ao_vivo' ? 'live' : status === 'finalizado' ? 'done' : '';
  return <span className={`pill ${cls}`}>{statusLabel(status)}</span>;
}

export function MatchCard({ match, pontos, children }) {
  const finalizado = match.status === 'finalizado';
  return (
    <div className="card">
      <div className="row between" style={{ marginBottom: 8 }}>
        <span className="muted">
          {match.fase === 'grupos' ? `Grupo ${match.grupo}` : match.fase} · {formatData(match.data)} {formatHora(match.data)}
        </span>
        <StatusPill status={match.status} />
      </div>
      <div className="match">
        <span className="team">
          <span className="flag">{match.timeCasa?.bandeira || '🏳️'}</span>{match.timeCasa?.nome}
        </span>
        <span className="score">
          {finalizado ? `${match.placarCasa} x ${match.placarFora}` : 'x'}
        </span>
        <span className="team right">
          {match.timeFora?.nome}<span className="flag">{match.timeFora?.bandeira || '🏳️'}</span>
        </span>
      </div>
      {finalizado && pontos != null && (
        <p className="points" style={{ marginTop: 8, textAlign: 'center' }}>
          Você ganhou: +{pontos} pontos
        </p>
      )}
      {children}
    </div>
  );
}

export function RankingList({ ranking }) {
  if (!ranking.length) return <p className="muted">Nenhum participante ainda.</p>;
  return (
    <div className="card">
      {ranking.map((r) => (
        <div className="rank-row" key={r.uid}>
          <span className="rank-pos">{r.posicao}</span>
          <span>{r.nome}</span>
          <span className="points">{r.pontos} pts</span>
        </div>
      ))}
    </div>
  );
}
