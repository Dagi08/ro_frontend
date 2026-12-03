/**
 * Layout.jsx — Wrapper principal con sidebar + topbar + contenido
 */
import { useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar.jsx';
import '../styles/layout.styles.css';

const BREADCRUMBS = {
  '/dashboard':       ['Inicio'],
  '/evdp/nuevo':      ['Eventos de Pérdida', 'Registrar Evento'],
  '/evdp/mis-eventos':['Eventos de Pérdida', 'Mis Eventos'],
  '/evdp/revision':   ['Administración RO',  'Revisión EVDP'],
};

export function Layout({ children, title, subtitle }) {
  const location = useLocation();
  const crumbs   = BREADCRUMBS[location.pathname] || [];
  const fullName = sessionStorage.getItem('maf_fullname') || '';
  const now      = new Date().toLocaleDateString('es-PE', {
    weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
  });

  return (
    <div className="app-layout">
      <Sidebar />

      <div className="main-area">
        {/* Topbar */}
        <header className="topbar">
          <div className="topbar__breadcrumb">
            <h1>{title}</h1>
            <span>{subtitle}</span>
          </div>
        </header>

        {/* Contenido */}
        <main className="page-content">
          {children}
        </main>
      </div>
    </div>
  );
}

export default Layout;
