/**
 * EVDPMisEventos.jsx — Vista de usuario para listar los eventos registrados
 */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Layout } from '../components/Layout.jsx';
import '../styles/evdp.styles.css';

const API = `http://${window.location.hostname}:8003`;

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const parts = dateStr.split(' ');
  const dParts = parts[0].split('-');
  if (dParts.length === 3) {
    const formattedDate = `${dParts[2]}/${dParts[1]}/${dParts[0]}`;
    return parts.length > 1 ? `${formattedDate} ${parts[1]}` : formattedDate;
  }
  return dateStr;
};

function StatusBadge({ status }) {
  let cls = 'status-badge--pending';
  if (status === 'Pendiente') cls = 'status-badge--pending';
  else if (status === 'En Proceso') cls = 'status-badge--analysis';
  else if (status === 'Finalizado') cls = 'status-badge--done';
  return <span className={`status-badge ${cls}`}>{status}</span>;
}

export function EVDPMisEventos() {
  const navigate = useNavigate();
  const token = sessionStorage.getItem('maf_token');

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const res = await fetch(`${API}/evdp/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Error al cargar eventos');
      const data = await res.json();
      setEvents(data);
    } catch (err) {
      toast.error('Error', { description: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="Mis Eventos" subtitle="Lista de los incidentes y eventos de pérdida que has registrado.">
      <div className="animate-in">
        {loading ? (
          <div className="empty-state">
            <div className="btn-spinner" style={{ borderColor: 'var(--bg-primary)', borderTopColor: 'transparent', margin: '0 auto 1rem', width: '24px', height: '24px' }} />
            <p>Cargando eventos...</p>
          </div>
        ) : events.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state__icon">📄</div>
            <div className="empty-state__title">No hay eventos registrados</div>
            <div className="empty-state__sub">Aún no has reportado ningún incidente.</div>
            <button className="btn-primary" style={{ marginTop: '1.5rem' }} onClick={() => navigate('/evdp/nuevo')}>
              Registrar nuevo evento
            </button>
          </div>
        ) : (
          <div className="evdp-table-wrap">
            <table className="evdp-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Fecha Registro</th>
                  <th>Proceso Afectado</th>
                  <th>Área / Unidad</th>
                  <th>Revisión RO</th>
                </tr>
              </thead>
              <tbody>
                {events.map(ev => (
                  <tr key={ev.codigo} onClick={() => navigate(`/evdp/detalle?codigo=${ev.codigo}`)} style={{ cursor: 'pointer' }}>
                    <td><span className="evdp-code">{ev.codigo}</span></td>
                    <td>{formatDate(ev.fecha_registro).split(' ')[0]}</td>
                    <td style={{ fontWeight: 'var(--font-medium)' }}>{ev.proceso_afectado}</td>
                    <td>{ev.area_unidad}</td>
                    <td><StatusBadge status={ev.estado_revision} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}

export default EVDPMisEventos;
