import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getConfigTorneio, getScorers, getStandings } from '../services/matchService';
import { salvarPalpiteGeral, getPalpiteGeral } from '../services/predictionService';
import { Loading } from '../components/UI';

const CAMPOS_FINAIS = [
  ['campeao', 'Campeão'],
  ['vice', 'Vice-campeão'],
  ['terceiro', 'Terceiro lugar'],
];

export default function PalpiteGeral() {
  const { grupo } = useOutletContext();
  const { user } = useAuth();
  const [config, setConfig] = useState(null);
  const [scorers, setScorers] = useState([]);
  const [standings, setStandings] = useState([]);
  const [dados, setDados] = useState(null);
  const [salvo, setSalvo] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [c, s, st, atual] = await Promise.all([
        getConfigTorneio(), getScorers(), getStandings(),
        getPalpiteGeral(grupo.id, user.uid),
      ]);
      setConfig(c); setScorers(s); setStandings(st);
      setDados(atual || {
        primeirosColocados: {}, segundosColocados: {},
        campeao: '', vice: '', terceiro: '', artilheiroCopa: '',
      });
      setLoading(false);
    })();
  }, [grupo.id]);

  if (loading) return <Loading />;

  const bloqueado = config?.dataInicio
    ? Date.now() >= config.dataInicio.toMillis()
    : false;

  // lista de times derivada das standings (todos os grupos)
  const times = standings.flatMap((g) => g.times.map((t) => ({ id: t.timeId, nome: t.nome, grupo: g.grupo })));

  async function salvar() {
    await salvarPalpiteGeral({ groupId: grupo.id, uid: user.uid, dados });
    setSalvo('Palpite geral salvo!');
    setTimeout(() => setSalvo(''), 2500);
  }

  const setCampo = (k, v) => setDados((d) => ({ ...d, [k]: v }));
  const setColoc = (tipo, gr, v) => setDados((d) => ({ ...d, [tipo]: { ...d[tipo], [gr]: v } }));

  return (
    <>
      <h1>Palpite Geral</h1>
      {bloqueado
        ? <p className="error">A Copa já começou — os palpites estão bloqueados (somente visualização).</p>
        : <p className="muted">Disponível somente até o início da Copa.</p>}

      <h2>Fase de grupos — 1º e 2º colocados</h2>
      {standings.map((g) => (
        <div className="card" key={g.grupo}>
          <strong>Grupo {g.grupo}</strong>
          <label>1º colocado</label>
          <select disabled={bloqueado} value={dados.primeirosColocados[g.grupo] || ''}
            onChange={(e) => setColoc('primeirosColocados', g.grupo, e.target.value)}>
            <option value="">Selecione</option>
            {g.times.map((t) => <option key={t.timeId} value={t.timeId}>{t.nome}</option>)}
          </select>
          <label>2º colocado</label>
          <select disabled={bloqueado} value={dados.segundosColocados[g.grupo] || ''}
            onChange={(e) => setColoc('segundosColocados', g.grupo, e.target.value)}>
            <option value="">Selecione</option>
            {g.times.map((t) => <option key={t.timeId} value={t.timeId}>{t.nome}</option>)}
          </select>
        </div>
      ))}

      <h2>Resultados finais</h2>
      <div className="card">
        {CAMPOS_FINAIS.map(([k, label]) => (
          <div key={k}>
            <label>{label}</label>
            <select disabled={bloqueado} value={dados[k] || ''} onChange={(e) => setCampo(k, e.target.value)}>
              <option value="">Selecione</option>
              {times.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
            </select>
          </div>
        ))}
        <label>Artilheiro da Copa</label>
        <select disabled={bloqueado} value={dados.artilheiroCopa || ''} onChange={(e) => setCampo('artilheiroCopa', e.target.value)}>
          <option value="">Selecione o jogador</option>
          {scorers.map((p) => <option key={p.id} value={p.id}>{p.nome} ({p.timeNome})</option>)}
        </select>
      </div>

      {salvo && <p style={{ color: 'var(--ok)' }}>{salvo}</p>}
      {!bloqueado && <button className="btn" onClick={salvar}>Salvar palpite geral</button>}
    </>
  );
}
