import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Layout } from '../components/Layout.jsx';

const API = `http://${window.location.hostname}:8003`;

export function Dashboard() {
  const navigate = useNavigate();
  const token = sessionStorage.getItem('maf_token');
  const role  = sessionStorage.getItem('maf_role');
  const isAdmin = ['admin', 'RO', 'Administrador RO'].includes(role);
  
  const [stats, setStats] = useState({ total: 0, pendientes: 0, cerrados: 0, en_analisis: 0 });
  const [recentEvents, setRecentEvents] = useState([]);

  useEffect(() => {
    fetchStats();
    fetchRecent();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch(`${API}/evdp/stats/summary`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchRecent = async () => {
    try {
      // If admin, fetch all to show recent global events. If user, fetch /my.
      const endpoint = isAdmin ? `${API}/evdp/` : `${API}/evdp/my`;
      const res = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        // Take up to 5 most recent
        setRecentEvents(data.slice(0, 5));
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <Layout title="Portal de Solicitudes" subtitle="Consulta el estado y avance actual de tus registros enviados.">
      <div className="animate-in">
        
        {/* STATS CARDS */}
        <div className="stat-cards">
          <div className="stat-card stat-card--red">
            <div className="stat-card__header">
              <svg className="stat-card__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
              <span className="stat-card__label">Total Solicitudes</span>
            </div>
            <span className="stat-card__value">{stats.total}</span>
            <span className="stat-card__sub">En el sistema</span>
          </div>
          
          <div className="stat-card stat-card--cyan">
            <div className="stat-card__header">
              <svg className="stat-card__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
              <span className="stat-card__label">Pendientes Revisión</span>
            </div>
            <span className="stat-card__value">{stats.pendientes}</span>
            <span className="stat-card__sub">En bandeja analista</span>
          </div>
          
          <div className="stat-card stat-card--blue">
            <div className="stat-card__header">
              <svg className="stat-card__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>
              <span className="stat-card__label">En Análisis</span>
            </div>
            <span className="stat-card__value">{stats.en_analisis}</span>
            <span className="stat-card__sub">Casos activos</span>
          </div>

          <div className="stat-card stat-card--red">
            <div className="stat-card__header">
               <svg className="stat-card__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
              <span className="stat-card__label">Casos Cerrados</span>
            </div>
            <span className="stat-card__value">{stats.cerrados}</span>
            <span className="stat-card__sub">Completados</span>
          </div>
        </div>

        {/* DASHBOARD GRID */}
        <div className="dashboard-grid">
          
          <div className="dashboard-card">
            <h2 className="dashboard-card__title">Acciones Rápidas</h2>
            <p className="dashboard-card__subtitle">Accesos directos frecuentes</p>
            <div className="action-list">
              {isAdmin ? (
                <button className="action-btn" style={{ color: 'var(--maf-red)' }} onClick={() => navigate('/evdp/revision')}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
                  Ir a Bandeja de Revisión
                </button>
              ) : (
                <>
                  <button className="action-btn" style={{ color: 'var(--maf-red)' }} onClick={() => navigate('/evdp/nuevo')}>
                    <span style={{ fontSize: '1.2rem' }}>+</span> Crear Nueva Solicitud
                  </button>
                  <button className="action-btn" onClick={() => navigate('/evdp/mis-eventos')}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                    Ver Mis Solicitudes
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="dashboard-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h2 className="dashboard-card__title">{isAdmin ? 'Últimos Eventos Reportados' : 'Mis Solicitudes Recientes'}</h2>
                <p className="dashboard-card__subtitle">{isAdmin ? 'Registros recientes en todo el sistema' : 'Últimos registros ingresados en la base de datos corporativa'}</p>
              </div>
              <button className="btn-secondary" style={{ border: 'none', padding: '0', background: 'transparent' }} onClick={() => navigate(isAdmin ? '/evdp/revision' : '/evdp/mis-eventos')}>
                Ver todas →
              </button>
            </div>

            <div className="recent-list">
              {recentEvents.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted-foreground)', fontSize: 'var(--text-sm)' }}>
                  Aún no tienes solicitudes registradas.
                </div>
              ) : (
                recentEvents.map((ev, i) => (
                  <div key={i} className="recent-item" 
                       style={{ cursor: 'pointer' }}
                       onClick={() => navigate(isAdmin ? `/evdp/revision?codigo=${ev.codigo}` : `/evdp/detalle?codigo=${ev.codigo}`)}>
                    <div className="recent-item__left">
                      <div className="recent-item__icon">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                      </div>
                      <div>
                        <div className="recent-item__title">{ev.codigo}</div>
                        <div className="recent-item__sub">{ev.area_unidad}{ev.unidad ? ` - ${ev.unidad}` : ''} — {ev.proceso_afectado}</div>
                      </div>
                    </div>
                    <div className="recent-item__badges">
                      <span className={`badge-pill ${ev.estado_revision === 'Pendiente' ? 'badge-pill--cyan' : ''}`}>{ev.estado_revision}</span>
                      <span className="badge-pill">{ev.estado_final || 'Sin estado final'}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      </div>
    </Layout>
  );
}

export default Dashboard;
