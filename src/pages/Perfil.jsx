import { useState } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useRanking, usePalpitesUsuario } from '../hooks/useApp';
import { logout } from '../services/authService';
import { atualizarRegras } from '../services/groupService';

const REGRAS_LABELS = {
  acertarVencedor: 'Acertar vencedor',
  acertarPlacar: 'Acertar placar',
  acertarArtilheiroJogo: 'Acertar jogador que marcou',
  acertarCampeao: 'Acertar campeão',
  acertarVice: 'Acertar vice',
  acertarTerceiro: 'Acertar terceiro',
  acertarArtilheiroCopa: 'Acertar artilheiro',
};

export default function Perfil() {
  const { grupo } = useOutletContext();
  const { user, perfil } = useAuth();
  const nav = useNavigate();
  const ranking = useRanking(grupo.id);
  const palpites = usePalpitesUsuario(grupo.id);
  const minha = ranking.find((r) => r.uid === perfil.uid);
  const isAdmin = grupo.adminId === user.uid;

  const enviados = Object.values(palpites);

  return (
    <>
      <h1>Perfil</h1>
      <div className="card">
        <p className="muted">Nome</p><strong>{perfil.nome}</strong>
        <p className="muted" style={{ marginTop: 10 }}>E-mail</p><strong>{perfil.email}</strong>
        <p className="muted" style={{ marginTop: 10 }}>Grupo atual</p>
        <strong>{grupo.nome} ({grupo.codigo})</strong>
      </div>

      <div className="card row between">
        <div><p className="muted">Posição</p><strong>{minha ? `${minha.posicao}º` : '—'}</strong></div>
        <div><p className="muted">Pontos</p><strong className="points">{minha?.pontos ?? 0}</strong></div>
        <div><p className="muted">Palpites enviados</p><strong>{enviados.length}</strong></div>
      </div>

      <h2>Histórico de pontuação</h2>
      <div className="card">
        {enviados.filter((p) => p.pontosObtidos > 0).length === 0
          ? <p className="muted">Nenhum ponto registrado ainda.</p>
          : enviados.filter((p) => p.pontosObtidos != null).map((p) => (
            <div className="row between" key={p.id} style={{ padding: '6px 0' }}>
              <span className="muted">Jogo {p.matchId}</span>
              <span className="points">+{p.pontosObtidos}</span>
            </div>
          ))}
      </div>

      {isAdmin && <AdminRegras grupo={grupo} />}

      <button className="btn secondary" onClick={async () => { await logout(); nav('/'); }}>
        Sair
      </button>
    </>
  );
}

function AdminRegras({ grupo }) {
  const [regras, setRegras] = useState(grupo.regrasPontuacao);
  const [msg, setMsg] = useState('');

  async function salvar() {
    await atualizarRegras(grupo.id, regras, grupo.premiacoes);
    setMsg('Regras atualizadas!'); setTimeout(() => setMsg(''), 2000);
  }

  return (
    <>
      <h2>⚙️ Regras de pontuação (admin)</h2>
      <div className="card">
        {Object.keys(REGRAS_LABELS).map((k) => (
          <div className="row between" key={k} style={{ padding: '6px 0' }}>
            <span style={{ fontSize: '.9rem' }}>{REGRAS_LABELS[k]}</span>
            <input className="input" style={{ width: 80, margin: 0 }} type="number"
              value={regras[k]} onChange={(e) => setRegras({ ...regras, [k]: Number(e.target.value) })} />
          </div>
        ))}
        {msg && <p style={{ color: 'var(--ok)' }}>{msg}</p>}
        <button className="btn" onClick={salvar}>Salvar regras</button>
      </div>
    </>
  );
}
