import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { criarGrupo, entrarNoGrupo } from '../services/groupService';

const REGRAS_LABELS = {
  acertarVencedor: 'Acertar vencedor',
  acertarPlacar: 'Acertar placar',
  acertarArtilheiroJogo: 'Acertar jogador que marcou',
  acertarCampeao: 'Acertar campeão',
  acertarVice: 'Acertar vice',
  acertarTerceiro: 'Acertar terceiro',
  acertarArtilheiroCopa: 'Acertar artilheiro',
};
const REGRAS_PADRAO = {
  acertarVencedor: 3, acertarPlacar: 10, acertarArtilheiroJogo: 5,
  acertarCampeao: 20, acertarVice: 15, acertarTerceiro: 10, acertarArtilheiroCopa: 15,
};

export default function Groups() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const { user, perfil } = useAuth();
  const [tab, setTab] = useState(params.get('tab') === 'criar' ? 'criar' : 'entrar');

  return (
    <div className="app-shell">
      <h1>Grupos</h1>
      <div className="tabs">
        <div className={`tab ${tab === 'entrar' ? 'active' : ''}`} onClick={() => setTab('entrar')}>Entrar</div>
        <div className={`tab ${tab === 'criar' ? 'active' : ''}`} onClick={() => setTab('criar')}>Criar</div>
      </div>
      {tab === 'entrar'
        ? <Entrar user={user} perfil={perfil} onDone={() => nav('/home')} />
        : <Criar user={user} perfil={perfil} onDone={() => nav('/home')} />}
    </div>
  );
}

function Entrar({ user, perfil, onDone }) {
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setErro(''); setBusy(true);
    try {
      await entrarNoGrupo(codigo.trim(), { uid: user.uid, nome: perfil.nome });
      onDone();
    } catch (e) { setErro(e.message); } finally { setBusy(false); }
  }

  return (
    <div className="card">
      <label>Código do grupo</label>
      <input className="input" value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase())} placeholder="Ex: BR2026" maxLength={6} />
      {erro && <p className="error">{erro}</p>}
      <button className="btn" disabled={busy || !codigo} onClick={submit}>
        {busy ? 'Validando...' : 'Entrar no grupo'}
      </button>
    </div>
  );
}

function Criar({ user, perfil, onDone }) {
  const [nome, setNome] = useState('');
  const [qtd, setQtd] = useState(10);
  const [premiacoes, setPremiacoes] = useState([{ posicao: 1, descricao: '' }]);
  const [regras, setRegras] = useState(REGRAS_PADRAO);
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setErro(''); setBusy(true);
    try {
      await criarGrupo({
        nome,
        admin: { uid: user.uid, nome: perfil.nome },
        qtdParticipantes: qtd,
        premiacoes: premiacoes.filter((p) => p.descricao),
        regrasPontuacao: regras,
      });
      onDone();
    } catch (e) { setErro(e.message); } finally { setBusy(false); }
  }

  return (
    <>
      <div className="card">
        <label>Nome do grupo</label>
        <input className="input" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: Bolão da firma" />
        <label>Administrador</label>
        <input className="input" value={perfil?.nome || ''} disabled />
        <label>Quantidade de participantes</label>
        <input className="input" type="number" min={2} value={qtd} onChange={(e) => setQtd(e.target.value)} />
        <p className="muted">O código único é gerado automaticamente ao criar.</p>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Premiações</h2>
        {premiacoes.map((p, i) => (
          <div className="row" key={i} style={{ gap: 8 }}>
            <span style={{ width: 26 }}>{p.posicao}º</span>
            <input className="input" style={{ margin: '6px 0' }} value={p.descricao}
              placeholder="Ex: R$ 500"
              onChange={(e) => {
                const c = [...premiacoes]; c[i].descricao = e.target.value; setPremiacoes(c);
              }} />
          </div>
        ))}
        <button className="btn ghost" onClick={() => setPremiacoes([...premiacoes, { posicao: premiacoes.length + 1, descricao: '' }])}>
          + Adicionar premiação
        </button>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Regras de pontuação</h2>
        {Object.keys(REGRAS_PADRAO).map((k) => (
          <div className="row between" key={k} style={{ padding: '6px 0' }}>
            <span style={{ fontSize: '.9rem' }}>{REGRAS_LABELS[k]}</span>
            <input className="input" style={{ width: 80, margin: 0 }} type="number"
              value={regras[k]} onChange={(e) => setRegras({ ...regras, [k]: Number(e.target.value) })} />
          </div>
        ))}
      </div>

      {erro && <p className="error">{erro}</p>}
      <button className="btn" disabled={busy || !nome} onClick={submit}>
        {busy ? 'Criando...' : 'Criar grupo'}
      </button>
    </>
  );
}
