import { useOutletContext } from 'react-router-dom';
import { useRanking, useHomeData, usePendentes } from '../hooks/useApp';
import { MatchCard, RankingList } from '../components/UI';
import { useAuth } from '../contexts/AuthContext';

export default function Home() {
  const { grupo } = useOutletContext();
  const { perfil } = useAuth();
  const ranking = useRanking(grupo.id);
  const { proximos, ultimos } = useHomeData();
  const pendentes = usePendentes(grupo.id);

  const minha = ranking.find((r) => r.uid === perfil.uid);

  return (
    <>
      <h1>{grupo.nome}</h1>
      <p className="muted">Código: <strong>{grupo.codigo}</strong> · {grupo.participantes.length} participantes</p>

      <div className="card row between" style={{ marginTop: 12 }}>
        <div>
          <p className="muted">Sua posição</p>
          <strong style={{ fontSize: '1.4rem' }}>{minha ? `${minha.posicao}º` : '—'}</strong>
        </div>
        <div style={{ textAlign: 'center' }}>
          <p className="muted">Pontos</p>
          <strong className="points" style={{ fontSize: '1.4rem' }}>{minha?.pontos ?? 0}</strong>
        </div>
        <div style={{ textAlign: 'right' }}>
          <p className="muted">Palpites pendentes</p>
          <strong style={{ fontSize: '1.4rem', color: pendentes ? 'var(--danger)' : 'var(--ok)' }}>{pendentes}</strong>
        </div>
      </div>

      <h2>Ranking geral</h2>
      <RankingList ranking={ranking} />

      <h2>Próximos jogos</h2>
      {proximos.length ? proximos.map((m) => <MatchCard key={m.id} match={m} />)
        : <p className="muted">Sem jogos agendados.</p>}

      <h2>Últimos resultados</h2>
      {ultimos.length ? ultimos.map((m) => <MatchCard key={m.id} match={m} />)
        : <p className="muted">Nenhum jogo finalizado ainda.</p>}
    </>
  );
}
