import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useMatches, usePalpitesUsuario } from '../hooks/useApp';
import { salvarPalpiteJogo } from '../services/predictionService';
import { palpiteBloqueado, formatData, formatHora } from '../utils/helpers';
import { StatusPill } from '../components/UI';

export default function Palpitometro() {
  const { grupo } = useOutletContext();
  const { user } = useAuth();
  const matches = useMatches();
  const palpites = usePalpitesUsuario(grupo.id);

  return (
    <>
      <h1>Palpitômetro</h1>
      <p className="muted">Palpites bloqueiam às 23:59 do dia anterior ao jogo.</p>
      {matches.map((m) => (
        <PalpiteJogo key={m.id} match={m} grupo={grupo} uid={user.uid}
          palpite={palpites[m.id]} />
      ))}
    </>
  );
}

function PalpiteJogo({ match, grupo, uid, palpite }) {
  const bloqueado = palpiteBloqueado(match);
  const [resultado, setResultado] = useState(palpite?.resultado || '');
  const [artilheiro, setArtilheiro] = useState(palpite?.artilheiroId || '');
  const [salvo, setSalvo] = useState(false);

  async function salvar() {
    await salvarPalpiteJogo({
      groupId: grupo.id, uid, matchId: match.id,
      resultado, artilheiroId: artilheiro || null,
    });
    setSalvo(true); setTimeout(() => setSalvo(false), 2000);
  }

  return (
    <div className={`card ${bloqueado ? 'locked' : ''}`}>
      <div className="row between" style={{ marginBottom: 8 }}>
        <span className="muted">{formatData(match.data)} {formatHora(match.data)}</span>
        <StatusPill status={match.status} />
      </div>
      <div className="match" style={{ marginBottom: 10 }}>
        <span className="team"><span className="flag">{match.timeCasa?.bandeira}</span>{match.timeCasa?.nome}</span>
        <span className="score">x</span>
        <span className="team right">{match.timeFora?.nome}<span className="flag">{match.timeFora?.bandeira}</span></span>
      </div>

      <div className="row" style={{ gap: 8 }}>
        {[['casa', match.timeCasa?.nome], ['empate', 'Empate'], ['fora', match.timeFora?.nome]].map(([v, label]) => (
          <button key={v} disabled={bloqueado}
            className={`choice ${resultado === v ? 'sel' : ''}`}
            onClick={() => setResultado(v)}>{label}</button>
        ))}
      </div>

      <label style={{ marginTop: 10, display: 'block' }}>Jogador que fará gol (opcional)</label>
      <input className="input" disabled={bloqueado} value={artilheiro}
        onChange={(e) => setArtilheiro(e.target.value)} placeholder="Nome / id do jogador" />

      {bloqueado
        ? <p className="muted">🔒 Palpite bloqueado — somente visualização.</p>
        : <button className="btn" disabled={!resultado} onClick={salvar}>
            {salvo ? 'Salvo ✓' : 'Salvar palpite'}
          </button>}
    </div>
  );
}
