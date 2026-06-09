import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useGrupoAtual, usePendentes } from '../hooks/useApp';
import BottomNav from './BottomNav';
import { Loading } from './UI';

export default function AppLayout() {
  const { user, perfil, loading } = useAuth();
  const grupo = useGrupoAtual();
  const pendentes = usePendentes(perfil?.grupoAtual);

  if (loading) return <Loading />;
  if (!user) return <Navigate to="/" replace />;
  if (!perfil?.grupoAtual) return <Navigate to="/grupos" replace />;
  if (!grupo) return <Loading texto="Carregando grupo..." />;

  return (
    <>
      <div className="app-shell">
        <Outlet context={{ grupo }} />
      </div>
      <BottomNav pendentes={pendentes} />
    </>
  );
}
