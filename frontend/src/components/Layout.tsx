import { NavLink, Outlet } from 'react-router-dom';
import './Layout.css';

const tabs = [
  { to: '/', label: 'Competitions', end: true },
  { to: '/entries', label: 'Entries' },
  { to: '/winners', label: 'Winners' },
];

const Layout = () => (
  <div className="layout">
    <header className="layout-header">
      <div className="layout-header-inner">
        <h1 className="layout-logo">Raffle Manager</h1>
        <nav className="layout-nav">
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `layout-tab${isActive ? ' layout-tab--active' : ''}`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
    <main className="layout-main">
      <Outlet />
    </main>
  </div>
);

export default Layout;
