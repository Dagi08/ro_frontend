/**
 * EVDPDetalle.jsx — Vista de SOLO LECTURA para que el usuario solicitante
 * revise los datos que registró en su solicitud. No permite editar nada.
 */
import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Layout } from '../components/Layout.jsx';
import '../styles/evdp.styles.css';

const API = `http://${window.location.hostname}:8003`;
const GRID_2 = 'repeat(auto-fit, minmax(min(100%, max(240px, calc(50% - 1rem))), 1fr))';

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

export function EVDPDetalle() {
  const location = useLocation();
  const navigate = useNavigate();
  const token = sessionStorage.getItem('maf_token');

  const [evento, setEvento] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const codigo = new URLSearchParams(location.search).get('codigo');
    if (!codigo) {
      navigate('/evdp/mis-eventos');
      return;
    }
    (async () => {
      try {
        const res = await fetch(`${API}/evdp/${codigo}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Error al cargar el detalle');
        setEvento(data);
      } catch (err) {
        toast.error('Error', { description: err.message });
        navigate('/evdp/mis-eventos');
      } finally {
        setLoading(false);
      }
    })();
  }, [location.search]);

  if (loading) {
    return (
      <Layout title="Detalle de mi solicitud" subtitle="Consulta de solo lectura.">
        <div className="empty-state">
          <div className="btn-spinner" style={{ borderColor: 'var(--bg-primary)', borderTopColor: 'transparent', margin: '0 auto 1rem', width: '24px', height: '24px' }} />
          <p>Cargando detalle...</p>
        </div>
      </Layout>
    );
  }

  if (!evento) return null;

  return (
    <Layout title={`Mi solicitud: ${evento.codigo}`} subtitle="Esto es lo que registraste. Solo lectura, no se puede editar.">
      <div className="animate-in">
        <button className="btn-secondary" style={{ marginBottom: '1.5rem', padding: '0.4rem 1rem', fontSize: 'var(--text-xs)' }}
          onClick={() => navigate('/evdp/mis-eventos')}>
          ← Volver a Mis Eventos
        </button>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(350px, 100%), 1fr))', gap: '1.5rem' }}>

          <div className="detail-section">
            <div className="detail-section__header">Datos Generales</div>
            <div className="detail-section__body">
              <div className="detail-row">
                <span className="detail-row__label">Código</span>
                <span className="detail-row__value">{evento.codigo}</span>
              </div>
              <div className="detail-row">
                <span className="detail-row__label">Estado de revisión</span>
                <span className="detail-row__value"><StatusBadge status={evento.estado_revision} /></span>
              </div>
              <div className="detail-row">
                <span className="detail-row__label">Registrado el</span>
                <span className="detail-row__value">{formatDate(evento.fecha_registro)}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: GRID_2, gap: '0.75rem' }}>
                <div className="detail-row">
                  <span className="detail-row__label">Fecha Ocurrencia</span>
                  <span className="detail-row__value">{formatDate(evento.fecha_ocurrencia)}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-row__label">Fecha Descubrimiento</span>
                  <span className="detail-row__value">{formatDate(evento.fecha_deteccion)}</span>
                </div>
              </div>
              <div className="detail-row">
                <span className="detail-row__label">Área / Unidad</span>
                <span className="detail-row__value">{evento.area_unidad}{evento.unidad ? ` - ${evento.unidad}` : ''}</span>
              </div>
              <div className="detail-row">
                <span className="detail-row__label">Macroproceso Afectado</span>
                <span className="detail-row__value">{evento.macroproceso_afectado}</span>
              </div>
              <div className="detail-row">
                <span className="detail-row__label">Proceso Afectado</span>
                <span className="detail-row__value">{evento.proceso_afectado}</span>
              </div>
              {evento.lugar && (
                <div className="detail-row">
                  <span className="detail-row__label">Lugar</span>
                  <span className="detail-row__value">{evento.lugar}</span>
                </div>
              )}
            </div>
          </div>

          <div className="detail-section">
            <div className="detail-section__header">Descripción e Impacto</div>
            <div className="detail-section__body">
              <div className="detail-row">
                <span className="detail-row__label">Descripción corta</span>
                <span className="detail-row__value">{evento.descripcion_corta}</span>
              </div>
              <div className="detail-row">
                <span className="detail-row__label">Descripción larga</span>
                <span className="detail-row__value">{evento.descripcion}</span>
              </div>
              <div className="detail-row">
                <span className="detail-row__label">Impacto económico</span>
                <span className="detail-row__value">
                  {evento.impacto_economico}
                  {evento.monto_estimado && (
                    <span style={{ display: 'block', marginTop: '0.2rem', color: 'var(--text-secondary)' }}>
                      {evento.monto_estimado}
                    </span>
                  )}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: GRID_2, gap: '0.75rem' }}>
                <div className="detail-row">
                  <span className="detail-row__label">Contacto (Nombre)</span>
                  <span className="detail-row__value">{evento.contacto ? evento.contacto.split(' | ')[0] : ''}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-row__label">Área del Contacto</span>
                  <span className="detail-row__value">{evento.contacto && evento.contacto.includes(' | ') ? evento.contacto.split(' | ')[1] : '-'}</span>
                </div>
              </div>
              <div className="detail-row" style={{ marginTop: '0.5rem' }}>
                <span className="detail-row__label">Evidencia Adjunta</span>
                {evento.archivos_base64 && evento.archivos_base64.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.5rem' }}>
                    {evento.archivos_base64.map((archivo, idx) => (
                      <a
                        key={idx}
                        href={`data:${archivo.mime};base64,${archivo.data}`}
                        download={archivo.nombre}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: 'var(--text-xs)', color: 'var(--maf-blue)', textDecoration: 'none', background: 'var(--bg-accent)', padding: '0.3rem 0.6rem', borderRadius: 'var(--radius-sm)', width: 'fit-content' }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><polyline points="10 9 9 9 8 9" /></svg>
                        Descargar {archivo.nombre}
                      </a>
                    ))}
                  </div>
                ) : (
                  <span className="detail-row__value" style={{ color: 'var(--text-secondary)' }}>Sin archivos adjuntos</span>
                )}
              </div>
            </div>
          </div>

        </div>
      </div>
    </Layout>
  );
}

export default EVDPDetalle;
