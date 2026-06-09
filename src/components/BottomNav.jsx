import { NavLink } from 'react-router-dom';

const items = [
  { to: '/home', ico: '🏠', label: 'Home' },
  { to: '/palpite-geral', ico: '🏆', label: 'Geral' },
  { to: '/palpitometro', ico: '🎯', label: 'Palpites', badgeKey: true },
  { to: '/jogos', ico: '⚽', label: 'Jogos' },
  { to: '/perfil', ico: '👤', label: 'Perfil' },
];

export default function BottomNav({ pendentes = 0 }) {
  return (
    <nav className="bottom-nav">
      {items.map((it) => (
        <NavLink
          key={it.to}
          to={it.to}
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        >
          <span className="ico" style={{ position: 'relative' }}>
            {it.ico}
            {it.badgeKey && pendentes > 0 && <span className="nav-badge">{pendentes}</span>}
          </span>
          {it.label}
        </NavLink>
      ))}
    </nav>
  );
}
