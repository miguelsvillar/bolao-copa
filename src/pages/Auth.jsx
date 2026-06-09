import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { login, registrar } from '../services/authService';

export default function Auth() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const dest = params.get('dest') || 'grupo'; // 'grupo' | 'criar'
  const [novaConta, setNovaConta] = useState(false);
  const [form, setForm] = useState({ nome: '', email: '', senha: '' });
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit() {
    setErro(''); setBusy(true);
    try {
      if (novaConta) await registrar(form);
      else await login(form);
      nav(dest === 'criar' ? '/grupos?tab=criar' : '/grupos?tab=entrar');
    } catch (e) {
      setErro(traduzErro(e.code) || e.message);
    } finally { setBusy(false); }
  }

  return (
    <div className="center-screen">
      <h1>{novaConta ? 'Criar conta' : 'Entrar'}</h1>
      <p className="muted" style={{ marginBottom: 16 }}>
        {novaConta ? 'Preencha seus dados.' : 'Acesse com seu e-mail e senha.'}
      </p>

      {novaConta && (
        <>
          <label>Nome</label>
          <input className="input" value={form.nome} onChange={set('nome')} placeholder="Seu nome" />
        </>
      )}
      <label>E-mail</label>
      <input className="input" type="email" value={form.email} onChange={set('email')} placeholder="email@exemplo.com" />
      <label>Senha</label>
      <input className="input" type="password" value={form.senha} onChange={set('senha')} placeholder="••••••" />

      {erro && <p className="error">{erro}</p>}

      <button className="btn" disabled={busy} onClick={submit}>
        {busy ? 'Aguarde...' : novaConta ? 'Cadastrar' : 'Entrar'}
      </button>
      <button className="btn ghost" onClick={() => { setErro(''); setNovaConta(!novaConta); }}>
        {novaConta ? 'Já tenho conta' : 'Criar nova conta'}
      </button>
    </div>
  );
}

function traduzErro(code) {
  return {
    'auth/invalid-email': 'E-mail inválido.',
    'auth/email-already-in-use': 'E-mail já cadastrado.',
    'auth/weak-password': 'Senha muito fraca (mín. 6 caracteres).',
    'auth/invalid-credential': 'E-mail ou senha incorretos.',
    'auth/user-not-found': 'Usuário não encontrado.',
    'auth/wrong-password': 'Senha incorreta.',
  }[code];
}
