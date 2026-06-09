import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import AppLayout from './components/AppLayout';
import Welcome from './pages/Welcome';
import Auth from './pages/Auth';
import Groups from './pages/Groups';
import Home from './pages/Home';
import PalpiteGeral from './pages/PalpiteGeral';
import Palpitometro from './pages/Palpitometro';
import Jogos from './pages/Jogos';
import Perfil from './pages/Perfil';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Welcome />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/grupos" element={<Groups />} />
          <Route element={<AppLayout />}>
            <Route path="/home" element={<Home />} />
            <Route path="/palpite-geral" element={<PalpiteGeral />} />
            <Route path="/palpitometro" element={<Palpitometro />} />
            <Route path="/jogos" element={<Jogos />} />
            <Route path="/perfil" element={<Perfil />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
