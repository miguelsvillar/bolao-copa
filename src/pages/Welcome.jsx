import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useEffect } from 'react';

export default function Welcome() {
  const nav = useNavigate();
  const { user, perfil, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (user && perfil?.grupoAtual) nav('/home');
    else if (user) nav('/grupos');
  }, [user, perfil, loading]);

  return (
    <div className="center-screen">
      <div style={{ textAlign: 'center', marginBottom: 28 }}>
        <div style={{ fontSize: 56 }}>🏆⚽</div>
        <h1>Bolão da Copa</h1>
        <p className="muted">Crie seu grupo, dê palpites e dispute o ranking.</p>
      </div>
      <button className="btn" onClick={() => nav('/auth?modo=entrar&dest=grupo')}>
        Entrar em Grupo
      </button>
      <button className="btn secondary" onClick={() => nav('/auth?modo=entrar&dest=criar')}>
        Criar Grupo
      </button>
    </div>
  );
}
