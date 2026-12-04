/**
 * Sidebar.jsx — Navegación lateral MAF
 */
import { NavLink, useNavigate } from 'react-router-dom';
import '../styles/layout.styles.css';

/* ── Iconos SVG inline ── */
const IcHome     = () => <svg className="sidebar-item__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>;
const IcForm     = () => <svg className="sidebar-item__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>;
const IcList     = () => <svg className="sidebar-item__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>;
const IcReview   = () => <svg className="sidebar-item__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>;
const IcTable    = () => <svg className="sidebar-item__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="9" x2="9" y2="21"/></svg>;
const IcLogout   = () => <svg className="sidebar-item__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>;
const IcShield   = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>;
const IcSettings = () => <svg className="sidebar-item__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>;
const IcUsers    = () => <svg className="sidebar-item__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>;

export function Sidebar({ open = false }) {
  const navigate  = useNavigate();
  
  // Lógica de toggle de rol para POC
  if (!sessionStorage.getItem('maf_real_role')) {
    sessionStorage.getItem('maf_role') && sessionStorage.setItem('maf_real_role', sessionStorage.getItem('maf_role'));
  }
  const realRole = sessionStorage.getItem('maf_real_role');
  const role     = sessionStorage.getItem('maf_role') || 'Usuario';
  const isAdmin  = role === 'RO' || role === 'admin';

  const fullName  = sessionStorage.getItem('maf_fullname') || 'Usuario';

  // Iniciales para el avatar
  const initials = fullName
    .split(' ')
    .slice(0, 2)
    .map(w => w[0])
    .join('');

  const handleLogout = () => {
    sessionStorage.clear();
    navigate('/login');
  };

  const toggleRole = () => {
    const newRole = role === 'RO' ? 'Usuario' : 'RO';
    sessionStorage.setItem('maf_role', newRole);
    window.location.reload();
  };

  return (
    <aside id="app-sidebar" className={`sidebar${open ? ' is-open' : ''}`}>
      {/* Logo */}
      <div className="sidebar-header" style={{ padding: '1rem', gap: '0.75rem', borderBottom: 'none' }}>
        <div className="sidebar-logo" style={{ borderRadius: '0.5rem', background: 'var(--maf-red)' }}><IcShield /></div>
        <div className="sidebar-brand">
          <div className="sidebar-brand__name" style={{ fontSize: '0.9rem', letterSpacing: '0' }}>Riesgo Operacional</div>
          <div className="sidebar-brand__sub" style={{ textTransform: 'none', fontSize: '0.75rem', letterSpacing: '0' }}>Sistema de Gestión</div>
        </div>
      </div>

      <div className="divider" style={{ margin: '0' }} />

      {/* Perfil */}
      <div style={{ padding: '1.25rem 1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          <div className="sidebar-user__avatar" style={{ background: 'var(--maf-red)', color: 'white', border: 'none', width: '38px', height: '38px', borderRadius: '50%', fontSize: '0.9rem' }}>
            {initials}
          </div>
          <div className="sidebar-user__info">
            <div className="sidebar-user__name" style={{ fontSize: '0.85rem' }}>{fullName}</div>
            <div className="sidebar-user__role" style={{ fontSize: '0.7rem', textTransform: 'none' }}>
              ✉ {sessionStorage.getItem('maf_usuario') || 'usuario'}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted-foreground)' }}>
          <span>Perfil activo:</span>
          {realRole === 'RO' || realRole === 'admin' ? (
            <div className="role-switch-wrapper">
              <div className="role-switch-label">
                {isAdmin ? (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                ) : (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                )}
                {isAdmin ? 'Analista' : 'Solicitante'}
              </div>
              <button 
                type="button"
                className={`role-switch ${isAdmin ? 'is-admin' : ''}`}
                onClick={toggleRole}
                aria-label="Alternar vista"
                title="Cambiar vista"
              >
                <div className="role-switch__thumb" />
              </button>
            </div>
          ) : (
            <span style={{ background: '#82CEE6', color: '#005a75', padding: '0.15rem 0.6rem', borderRadius: '9999px', fontWeight: '600' }}>
              Solicitante
            </span>
          )}
        </div>
      </div>

      <div className="divider" style={{ margin: '0' }} />

      {/* Navegación */}
      <nav className="sidebar-nav">
        <span className="sidebar-section-label" style={{ paddingLeft: '0.75rem' }}>MENÚ PRINCIPAL</span>

        <NavLink
          to="/dashboard"
          className={({ isActive }) => `sidebar-item${isActive ? ' active' : ''}`}
        >
          <IcHome />
          Inicio
        </NavLink>

        {!isAdmin && (
          <>
            <NavLink
              to="/evdp/nuevo"
              className={({ isActive }) => `sidebar-item${isActive ? ' active' : ''}`}
            >
              <span style={{ fontSize: '1.1rem', paddingRight: '0.2rem' }}>+</span>
              Nueva Solicitud
            </NavLink>

            <NavLink
              to="/evdp/mis-eventos"
              className={({ isActive }) => `sidebar-item${isActive ? ' active' : ''}`}
            >
              <IcForm />
              Mis Solicitudes
            </NavLink>
          </>
        )}

        {/* Solo admin */}
        {isAdmin && (
          <>
            <NavLink
              to="/evdp/revision"
              className={({ isActive }) => `sidebar-item${isActive ? ' active' : ''}`}
            >
              <IcReview />
              Bandeja de Revisión
            </NavLink>
            <NavLink
              to="/evdp/consolidado"
              className={({ isActive }) => `sidebar-item${isActive ? ' active' : ''}`}
            >
              <IcTable />
              Registro Consolidado
            </NavLink>
            <NavLink
              to="/admin/usuarios"
              className={({ isActive }) => `sidebar-item${isActive ? ' active' : ''}`}
            >
              <IcUsers />
              Gestión de Usuarios
            </NavLink>
            <NavLink
              to="/admin/config"
              className={({ isActive }) => `sidebar-item${isActive ? ' active' : ''}`}
            >
              <IcSettings />
              Configuración
            </NavLink>
          </>
        )}
      </nav>

      {/* Logout abajo */}
      <div className="sidebar-footer">
        <button className="sidebar-item" onClick={handleLogout} style={{ color: 'var(--text-muted-foreground)' }}>
          <IcLogout />
          Cerrar sesión
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
