/**
 * Layout.jsx — Wrapper principal con sidebar + topbar + contenido
 */
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar.jsx';
import '../styles/layout.styles.css';

const BREADCRUMBS = {
  '/dashboard':       ['Inicio'],
  '/evdp/nuevo':      ['Eventos de Pérdida', 'Registrar Evento'],
  '/evdp/mis-eventos':['Eventos de Pérdida', 'Mis Eventos'],
  '/evdp/revision':   ['Administración RO',  'Revisión EVDP'],
  '/evdp/consolidado':['Administración RO',  'Registro Consolidado'],
};

export function Layout({ children, title, subtitle }) {
  const location = useLocation();
  const crumbs   = BREADCRUMBS[location.pathname] || [];
  const fullName = sessionStorage.getItem('maf_fullname') || '';
  const [navOpen, setNavOpen] = useState(false);

  // Cerrar el menú móvil al navegar
  useEffect(() => { setNavOpen(false); }, [location.pathname, location.search]);

  // Esc cierra el menú y se bloquea el scroll del fondo mientras está abierto
  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') setNavOpen(false); };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('nav-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('nav-open');
    };
  }, [navOpen]);

  return (
    <div className="app-layout">
      <Sidebar open={navOpen} />
      <div
        className={`sidebar-backdrop${navOpen ? ' is-open' : ''}`}
        onClick={() => setNavOpen(false)}
        aria-hidden="true"
      />

      <div className="main-area">
        {/* Barra superior (solo móvil) */}
        <div className="mobile-bar">
          <button
            type="button"
            className="mobile-bar__menu"
            onClick={() => setNavOpen(o => !o)}
            aria-label={navOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={navOpen}
            aria-controls="app-sidebar"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/>
            </svg>
          </button>
          <span className="mobile-bar__title">Riesgo Operacional</span>
        </div>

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
