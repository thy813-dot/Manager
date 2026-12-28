import { NavLink, Outlet, useNavigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { statusLabel } from '../utils';
import Icon, { type IconName } from './Icon';

const navigation: { to: string; label: string; icon: IconName }[] = [
  { to: '/equipment', label: 'Equipamentos', icon: 'equipment' },
  { to: '/maintenances', label: 'Manutenções', icon: 'maintenance' },
  { to: '/service-orders', label: 'Ordens de serviço', icon: 'orders' },
  { to: '/inspections', label: 'Inspeções', icon: 'inspection' },
  { to: '/account/password', label: 'Minha senha', icon: 'lock' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const initials = user?.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'EC';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark"><Icon name="activity" /></span>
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
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </NavLink>
          ))}
          {user?.role === 'admin' && (
            <NavLink to="/users" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              <Icon name="users" />
              <span>Usuários</span>
            </NavLink>
          )}
        </nav>
        <div className="sidebar-footer">
          <div className="user-summary">
            <span className="user-avatar" aria-hidden="true">{initials}</span>
            <div>
              <strong>{user?.name}</strong>
              <small>{user ? statusLabel(user.role) : ''}</small>
            </div>
          </div>
          <button type="button" className="icon-button" onClick={handleLogout} aria-label="Sair" title="Sair">
            <Icon name="logout" />
          </button>
        </div>
      </aside>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
