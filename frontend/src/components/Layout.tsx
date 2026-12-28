import { NavLink, Outlet, useNavigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { statusLabel } from '../utils';

const navigation = [
  { to: '/equipment', label: 'Equipamentos' },
  { to: '/maintenances', label: 'Manutenções' },
  { to: '/service-orders', label: 'Ordens de serviço' },
  { to: '/inspections', label: 'Inspeções' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">EC</span>
          <div>
            <strong>Engenharia Clínica</strong>
            <small>Gestão de equipamentos</small>
          </div>
        </div>
        <nav className="main-nav" aria-label="Navegação principal">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              {item.label}
            </NavLink>
          ))}
          {user?.role === 'admin' && (
            <NavLink to="/users" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              Usuários
            </NavLink>
          )}
        </nav>
        <div className="sidebar-footer">
          <div>
            <strong>{user?.name}</strong>
            <small>{user ? statusLabel(user.role) : ''}</small>
          </div>
          <button type="button" className="button button-ghost" onClick={handleLogout}>
            Sair
          </button>
        </div>
      </aside>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
