import { useOutletContext } from 'react-router-dom';
import { useMatches, usePalpitesUsuario } from '../hooks/useApp';
import { MatchCard } from '../components/UI';

export default function Jogos() {
  const { grupo } = useOutletContext();
  const matches = useMatches();
  const palpites = usePalpitesUsuario(grupo.id);

  return (
    <>
      <h1>Jogos</h1>
      <p className="muted">Todas as partidas da Copa.</p>
      {matches.map((m) => (
        <MatchCard key={m.id} match={m}
          pontos={m.status === 'finalizado' ? (palpites[m.id]?.pontosObtidos ?? 0) : null} />
      ))}
    </>
  );
}
