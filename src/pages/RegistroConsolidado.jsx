/**
 * RegistroConsolidado.jsx — Registro consolidado de eventos de pérdida e incidentes (perfil Analista RO)
 * - Filtros: mes, año (fecha de registro), tipo de evento N1/N2, clasificación y estado
 * - Orden: del más reciente al más antiguo (lo resuelve el back)
 * - Paginación de 20 registros por página, independiente para cada tipo de registro
 * - Exportación a Excel con los mismos filtros
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Layout } from '../components/Layout.jsx';
import { TIPO_EVENTO } from '../constants/roData.js';
import '../styles/evdp.styles.css';

const API = `http://${window.location.hostname}:8003`;

const SECCIONES = [
  { clasificacion: 'Evento de Pérdida', titulo: 'Eventos de Pérdida' },
  { clasificacion: 'Incidente', titulo: 'Incidentes' },
];

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const ANIO_ACTUAL = new Date().getFullYear();
const ANIOS = Array.from({ length: 6 }, (_, i) => ANIO_ACTUAL - i);

const FILTROS_INICIALES = { mes: '', anio: '', clasificacion: '', tipo_evento_n1: '', tipo_evento_n2: '', estado: '' };

const buildParams = (filtros, extra = {}) => {
  const params = new URLSearchParams();
  Object.entries({ ...filtros, ...extra }).forEach(([k, v]) => { if (v !== '' && v != null) params.set(k, v); });
  return params;
};

const formatFecha = (str) => {
  if (!str) return '-';
  const [d] = str.split(' ');
  const [y, m, day] = d.split('-');
  return day && m && y ? `${day}/${m}/${y}` : str;
};

const formatSoles = (val) => {
  if (val === '' || val == null) return '-';
  const n = Number(String(val).replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) ? `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : val;
};

function EstadoBadge({ estado }) {
  if (!estado) return <span style={{ color: 'var(--text-muted-foreground)' }}>-</span>;
  const cls = estado === 'Cerrado' ? 'status-badge--done' : 'status-badge--analysis';
  return <span className={`status-badge ${cls}`}>{estado}</span>;
}

function Paginacion({ page, pages, total, onChange }) {
  if (total === 0) return null;
  return (
    <div className="pagination">
      <span className="pagination__info">
        {total} {total === 1 ? 'registro' : 'registros'} · Página {page} de {pages}
      </span>
      <div className="pagination__controls">
        <button type="button" className="btn-secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>← Anterior</button>
        <button type="button" className="btn-secondary" disabled={page >= pages} onClick={() => onChange(page + 1)}>Siguiente →</button>
      </div>
    </div>
  );
}

function SeccionRegistros({ titulo, clasificacion, data, loading, onPage, onOpen }) {
  const esEvento = clasificacion === 'Evento de Pérdida';
  return (
    <section className="consolidado-section">
      <div className="consolidado-section__header">
        <h2 className="consolidado-section__title">{titulo}</h2>
        <span className="badge-pill">{data.total}</span>
      </div>

      <div className="evdp-table-wrap" aria-busy={loading}>
        <table className="evdp-table">
          <thead>
            <tr>
              <th>Código</th>
              <th>Fecha registro</th>
              <th>Fecha ocurrencia</th>
              <th>Área / Proceso</th>
              <th>Tipo de evento</th>
              <th>Estado</th>
              {esEvento ? <th>Pérdida neta</th> : <th>Observaciones</th>}
              <th>Analista</th>
            </tr>
          </thead>
          <tbody>
            {loading && data.items.length === 0 ? (
              <tr><td colSpan="8" className="consolidado-empty">Cargando…</td></tr>
            ) : data.items.length === 0 ? (
              <tr><td colSpan="8" className="consolidado-empty">No hay registros con los filtros seleccionados.</td></tr>
            ) : data.items.map(ev => (
              <tr key={ev.codigo} className="clickable" onClick={() => onOpen(ev.codigo)} style={{ opacity: loading ? 0.6 : 1 }}>
                <td><span className="evdp-code">{ev.codigo}</span></td>
                <td style={{ whiteSpace: 'nowrap' }}>{formatFecha(ev.fecha_registro)}</td>
                <td style={{ whiteSpace: 'nowrap' }}>{formatFecha(ev.fecha_ocurrencia)}</td>
                <td>
                  <div style={{ fontWeight: 'var(--font-medium)' }}>{ev.area_unidad || '-'}</div>
                  <div className="consolidado-sub">{ev.proceso_afectado || ''}</div>
                </td>
                <td>
                  <div>{ev.tipo_evento_n1 || '-'}</div>
                  {ev.tipo_evento_n2 && <div className="consolidado-sub">{ev.tipo_evento_n2}</div>}
                </td>
                <td><EstadoBadge estado={ev.estado_evento} /></td>
                {esEvento
                  ? <td style={{ whiteSpace: 'nowrap', textAlign: 'right' }}>{formatSoles(ev.neta_soles)}</td>
                  : <td className="consolidado-clamp">{ev.observaciones_incidente || '-'}</td>}
                <td>{ev.analista_ro || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Paginacion page={data.page} pages={data.pages} total={data.total} onChange={onPage} />
    </section>
  );
}

export function RegistroConsolidado() {
  const navigate = useNavigate();
  const token = sessionStorage.getItem('maf_token');

  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [pages, setPages] = useState({ 'Evento de Pérdida': 1, 'Incidente': 1 });
  const [data, setData] = useState({
    'Evento de Pérdida': { items: [], total: 0, page: 1, pages: 1 },
    'Incidente': { items: [], total: 0, page: 1, pages: 1 },
  });
  const [loading, setLoading] = useState({});
  const [exporting, setExporting] = useState(false);

  const visibles = SECCIONES.filter(s => !filtros.clasificacion || s.clasificacion === filtros.clasificacion);
  const { clasificacion: _omit, ...filtrosConsulta } = filtros;

  // Carga cada sección visible con su propia página
  useEffect(() => {
    const controller = new AbortController();
    visibles.forEach(({ clasificacion }) => {
      setLoading(l => ({ ...l, [clasificacion]: true }));
      const params = buildParams(filtrosConsulta, { clasificacion, page: pages[clasificacion] });
      fetch(`${API}/evdp/consolidado?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      })
        .then(async res => {
          const json = await res.json();
          if (!res.ok) throw new Error(json.detail || 'Error al cargar el registro');
          setData(d => ({ ...d, [clasificacion]: json }));
        })
        .catch(err => { if (err.name !== 'AbortError') toast.error('Error', { description: err.message }); })
        .finally(() => { if (!controller.signal.aborted) setLoading(l => ({ ...l, [clasificacion]: false })); });
    });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(filtros), pages['Evento de Pérdida'], pages['Incidente']]);

  const setFiltro = (campo, valor) => {
    setFiltros(prev => {
      const next = { ...prev, [campo]: valor };
      if (campo === 'tipo_evento_n1') next.tipo_evento_n2 = '';
      return next;
    });
    setPages({ 'Evento de Pérdida': 1, 'Incidente': 1 }); // cambiar filtros vuelve a la página 1
  };

  const limpiar = () => {
    setFiltros(FILTROS_INICIALES);
    setPages({ 'Evento de Pérdida': 1, 'Incidente': 1 });
  };

  const hayFiltros = Object.values(filtros).some(v => v !== '');

  const exportar = async () => {
    setExporting(true);
    const tid = toast.loading('Generando Excel…');
    try {
      const res = await fetch(`${API}/evdp/consolidado/export?${buildParams(filtros)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.detail || 'No se pudo generar el Excel');
      }
      const blob = await res.blob();
      const name = res.headers.get('Content-Disposition')?.match(/filename="(.+)"/)?.[1] || 'registro_consolidado.xlsx';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Excel descargado', { id: tid });
    } catch (err) {
      toast.error('Error', { id: tid, description: err.message });
    } finally {
      setExporting(false);
    }
  };

  return (
    <Layout title="Registro Consolidado" subtitle="Consulta y descarga de eventos de pérdida e incidentes clasificados por Riesgo Operacional.">
      <div className="animate-in">
        {/* Filtros */}
        <div className="consolidado-filters">
          <div className="field-group">
            <label className="field-label" htmlFor="f-anio">Año</label>
            <select id="f-anio" className="field-select" value={filtros.anio} onChange={e => setFiltro('anio', e.target.value)}>
              <option value="">Todos</option>
              {ANIOS.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="f-mes">Mes</label>
            <select id="f-mes" className="field-select" value={filtros.mes} onChange={e => setFiltro('mes', e.target.value)}>
              <option value="">Todos</option>
              {MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="f-clasif">Clasificación</label>
            <select id="f-clasif" className="field-select" value={filtros.clasificacion} onChange={e => setFiltro('clasificacion', e.target.value)}>
              <option value="">Todas</option>
              {SECCIONES.map(s => <option key={s.clasificacion} value={s.clasificacion}>{s.clasificacion}</option>)}
            </select>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="f-estado">Estado</label>
            <select id="f-estado" className="field-select" value={filtros.estado} onChange={e => setFiltro('estado', e.target.value)}>
              <option value="">Todos</option>
              <option value="Abierto">Abierto</option>
              <option value="Cerrado">Cerrado</option>
            </select>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="f-n1">Tipo de evento (Nivel 1)</label>
            <select id="f-n1" className="field-select" value={filtros.tipo_evento_n1} onChange={e => setFiltro('tipo_evento_n1', e.target.value)}>
              <option value="">Todos</option>
              {Object.keys(TIPO_EVENTO).map(k => <option key={k} value={k}>{k}</option>)}
            </select>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="f-n2">Tipo de evento (Nivel 2)</label>
            <select id="f-n2" className="field-select" value={filtros.tipo_evento_n2} onChange={e => setFiltro('tipo_evento_n2', e.target.value)} disabled={!filtros.tipo_evento_n1}>
              <option value="">{filtros.tipo_evento_n1 ? 'Todos' : 'Primero elige el Nivel 1'}</option>
              {(TIPO_EVENTO[filtros.tipo_evento_n1] || []).map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>

          <div className="consolidado-filters__actions">
            <button type="button" className="btn-secondary" onClick={limpiar} disabled={!hayFiltros}>Limpiar filtros</button>
            <button type="button" className="btn-submit" onClick={exportar} disabled={exporting}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              {exporting ? 'Generando…' : 'Exportar a Excel'}
            </button>
          </div>
        </div>

        {visibles.map(s => (
          <SeccionRegistros
            key={s.clasificacion}
            titulo={s.titulo}
            clasificacion={s.clasificacion}
            data={data[s.clasificacion]}
            loading={!!loading[s.clasificacion]}
            onPage={p => setPages(prev => ({ ...prev, [s.clasificacion]: p }))}
            onOpen={codigo => navigate(`/evdp/revision?codigo=${codigo}`)}
          />
        ))}
      </div>
    </Layout>
  );
}

export default RegistroConsolidado;
