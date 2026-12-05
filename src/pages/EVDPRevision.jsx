/**
 * EVDPRevision.jsx — Vista de administración (RO) para revisión y análisis de eventos
 */
import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Layout } from '../components/Layout.jsx';
import { TIPO_EVENTO, LINEAS_NEGOCIO, PROCESOS_RO, AREAS_UNIDADES } from '../constants/roData.js';
import '../styles/evdp.styles.css';
import mafLogoUrl from '../assets/maf-logo.svg';
import mafLogoSvg from '../assets/maf-logo.svg?raw'; // inline en el PDF: no depende de que la imagen cargue antes de imprimir


// Rejilla de hasta 2 columnas que colapsa a 1 en pantallas angostas (sin desborde)
const GRID_2 = 'repeat(auto-fit, minmax(min(100%, max(240px, calc(50% - 1rem))), 1fr))';

const API = `http://${window.location.hostname}:8003`;

const CLASIFICACION_RO = ['Evento de Pérdida', 'Incidente'];
const TIPO_PERDIDA = ['Directa', 'Indirecta'];
const ESTADOS_FINALES = [
  'En plazo',
  'Regularizado',
  'A destiempo',
  'No regularizado',
  'Pendiente de Vobo',
  'Sanción ejecutada'
];
const ESTADOS_PLAN_ACCION = ['Implementado', 'Pendiente', 'En Proceso', 'Vencido'];

const CUENTAS_CONTABLES = [
  { nombre: "Provisiones para litigios y demandas", cuenta: "27.12.02.01.00.00.00.00.00.00" },
  { nombre: "Sanciones administrativas", cuenta: "46.15.01.00.00.00.00.00.00.00" },
  { nombre: "Otros gastos", cuenta: "46.19.01.00.00.00.00.00.00.00" },
  { nombre: "Pérdida RO - Fraude Interno", cuenta: "46.19.00.00.01.00.00.00.00.00", n1: "Fraude Interno" },
  { nombre: "Pérdida RO - Fraude Externo", cuenta: "46.19.00.00.02.00.00.00.00.00", n1: "Fraude Externo" },
  { nombre: "Pérdida RO - Relaciones laborales y seguridad en el puesto de trabajo", cuenta: "46.19.00.00.03.00.00.00.00.00", n1: "Relaciones laborales y seguridad en el trabajo" },
  { nombre: "Pérdida RO - Clientes, productos y prácticas empresariales", cuenta: "46.19.00.00.04.00.00.00.00.00", n1: "Clientes, productos y prácticas empresariales" },
  { nombre: "Pérdida RO - Daños a activos materiales", cuenta: "46.19.00.00.05.00.00.00.00.00", n1: "Daños a activos materiales" },
  { nombre: "Pérdida RO - Interrupción del negocio y fallos en los sistemas", cuenta: "46.19.00.00.06.00.00.00.00.00", n1: "Interrupción del negocio y fallos en los sistemas" },
  { nombre: "Pérdida RO - Ejecución, entrega y gestión de procesos", cuenta: "46.19.00.00.07.00.00.00.00.00", n1: "Ejecución, entrega y gestión de procesos" },
  { nombre: "Sanciones administrativas y fiscales (63.11)", cuenta: "63.11.03.01.01.00.00.00.00.00" },
  { nombre: "Sanciones administrativas y fiscales (63.21)", cuenta: "63.21.03.01.01.00.00.00.00.00" }
];

// Formato unificado de montos en toda la app: "," para miles y "." para decimales (ej. 1,234.56).
// También entiende el formato antiguo (coma decimal: "150,5" / "1.234,56") de los análisis
// guardados antes del cambio, para no leerlos mal.
const parseComa = (val) => {
  if (val === null || val === undefined) return 0;
  let s = val.toString().trim().replace(/\s/g, '');
  if (!s) return 0;
  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  if (lastDot !== -1 && lastComma !== -1) {
    // El separador que va al final es el decimal
    s = lastComma > lastDot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (lastComma !== -1) {
    // Solo comas: miles si todos los grupos son de 3 dígitos (1,234 / 1,234,567); si no, coma decimal antigua (150,5)
    s = /^-?\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(/,(?=.*,)/g, '').replace(',', '.');
  } else if ((s.match(/\./g) || []).length > 1) {
    s = s.replace(/\./g, ''); // miles con punto antiguo (1.234.567)
  }
  return parseFloat(s) || 0;
};

// Lleva un monto guardado (formato nuevo o antiguo) al formato nuevo para mostrarlo/editarlo
const normalizeMonto = (val) => {
  if (val === null || val === undefined || String(val).trim() === '') return '';
  return parseComa(val).toLocaleString('en-US', { maximumFractionDigits: 6 });
};

const normalizeOgDetalle = (json) => {
  if (!json) return '';
  try {
    const items = JSON.parse(json);
    if (!Array.isArray(items)) return json;
    return JSON.stringify(items.map(it => ({
      ...it,
      monto: normalizeMonto(it.monto),
      tc: it.tc ? normalizeMonto(it.tc) : it.tc,
    })));
  } catch {
    return json;
  }
};

const formatComa = (num) => Number(num).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Formatea el monto mientras se escribe: "," para miles y "." para decimales (ej. 1,234.56)
const formatMontoInput = (raw) => {
  let clean = raw.replace(/[^0-9.]/g, '');
  const firstDot = clean.indexOf('.');
  if (firstDot !== -1) {
    clean = clean.slice(0, firstDot + 1) + clean.slice(firstDot + 1).replace(/\./g, '');
  }
  const [intPart, decPart] = clean.split('.');
  const formattedInt = intPart ? Number(intPart).toLocaleString('en-US') : '';
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
};

const formatCodigo = (codigo) => {
  if (!codigo) return '';
  const parts = codigo.split('-');
  if (parts.length === 3) return `${parts[0]}-${parts[2]}`;
  return codigo;
};

const JEFATURAS_AREA = {
  "Auditoria Interna": { nombre: "Reyes Toledo, Diana Tomasa", cargo: "Auditor General" },
  "Comunicacion": { nombre: "Lopez Aldana, Johanna Elizabeth", cargo: "Jefe Senior De Comunicacion" },
  "Conducta de Mercado": { nombre: "Pinilla Velasquez, Ana Milena", cargo: "Oficial Conducta De Mercado" },
  "Contabilidad": { nombre: "Lucero Quispe, Judith Marivel", cargo: "Gerente De Contabilidad" },
  "Creditos y GPG": { nombre: "Rojas Acuña, Luis Arturo", cargo: "Gerente De Creditos" },
  "Desarrollo": { nombre: "Rosales Matos, Winnie", cargo: "Jefe De Estrategia De Proyectos Desarrollo Nuevos Negocios" },
  "Estrategia Comercial": { nombre: "Sikic Solorzano, Stephan", cargo: "Gerente De Estrategia Comercial" },
  "Experiencia del Cliente": { nombre: "Pflucker Zevallos, Carlos Alberto", cargo: "Gerente De Experiencia Del Cliente" },
  "Finanzas": { nombre: "Ramirez Miranda, Luis Alberto", cargo: "Gerente De Finanzas" },
  "Gerencia General": { nombre: "Sakaguchi, Hitoshi", cargo: "Director - Gerente General" },
  "Gestiones Humanas y Administracion": { nombre: "Drago Morante, Claudia Ines", cargo: "Vicepresidente Corporativo" },
  "Legal": { nombre: "Drago Morante, Claudia Ines", cargo: "Vicepresidente Corporativo" },
  "Negocio Vehicular": { nombre: "Olivares Arbaiza, Luis Fernando", cargo: "Gerente De Negocios Vehiculares" },
  "Negocios Alternativos": { nombre: "Shiroma Castro, Yoshimi Sarita", cargo: "Gerente De Negocios Alternativos" },
  "PLAFT": { nombre: "Arbulu Ramirez, Jose Antonio", cargo: "Oficial De Cumplimiento Plaft" },
  "Planificacion y Transformacion Digital": { nombre: "Vargas Morales, Willy Alejandro", cargo: "Gerente De Planificacion" },
  "Productos y Marketing": { nombre: "Muñiz Otero, Valeria Paola", cargo: "Gerente De Productos Y Marketing" },
  "Riesgos": { nombre: "Robles Villanueva, William Smith", cargo: "Gerente De Riesgos" },
  "Sistemas": { nombre: "Baldeon Villanes, Edu James", cargo: "Gerente De Sistemas" },
  "Soluciones de Pago": { nombre: "Castañeda Molla, Patricia Carmen", cargo: "Gerente De Soluciones De Pago" }
};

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

// Sección 8 — Plan de Acción. Se usa tanto para "Evento de Pérdida" como para "Incidente".
function PlanAccionSection({ form, set }) {
  return (
    <div style={{ marginBottom: '2rem' }}>
      <h4 style={{ backgroundColor: 'var(--bg-accent)', color: 'var(--maf-blue)', padding: '0.5rem 1rem', fontWeight: 'bold', borderLeft: '4px solid var(--maf-blue)', fontSize: '0.9rem', marginBottom: '0' }}>PLAN DE ACCIÓN</h4>
      <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', border: '1px solid var(--border-default)', borderTop: 'none' }}>
        <div style={{ display: 'grid', gridTemplateColumns: GRID_2, gap: '1.5rem' }}>
          <div className="field-group">
            <label className="field-label">Código de plan de acción</label>
            <input className="field-input" type="text" maxLength={100} value={form.plan_accion || ''} onChange={e => set('plan_accion', e.target.value)} />
          </div>

          <div className="field-group">
            <label className="field-label">Responsable del área</label>
            <input className="field-input" type="text" maxLength={200} value={form.plan_responsable || ''} onChange={e => set('plan_responsable', e.target.value)} />
          </div>

          <div className="field-group">
            <label className="field-label">Área</label>
            <select className="field-select" value={form.plan_area || ''} onChange={e => set('plan_area', e.target.value)}>
              <option value="">Selecciona el área…</option>
              {Object.keys(AREAS_UNIDADES).map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>

          <div className="field-group">
            <label className="field-label">Unidad</label>
            <select className="field-select" value={form.plan_unidad || ''} onChange={e => set('plan_unidad', e.target.value)} disabled={!form.plan_area}>
              <option value="">{form.plan_area ? 'Selecciona una unidad…' : 'Primero selecciona un área'}</option>
              {(AREAS_UNIDADES[form.plan_area] || []).map(u => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>

          <div className="field-group">
            <label className="field-label">Fecha de implementación</label>
            <input className="field-input" type="date" value={form.plan_fecha_implementacion || ''} onChange={e => set('plan_fecha_implementacion', e.target.value)} />
          </div>

          <div className="field-group">
            <label className="field-label">Estado</label>
            <select className="field-select" value={form.plan_estado || ''} onChange={e => set('plan_estado', e.target.value)}>
              <option value="">Selecciona el estado…</option>
              {ESTADOS_PLAN_ACCION.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div className="field-group" style={{ gridColumn: '1 / -1' }}>
            <label className="field-label">Descripción del plan</label>
            <textarea className="field-textarea" rows={4} style={{ resize: 'vertical', minHeight: '100px' }} value={form.plan_descripcion || ''} onChange={e => set('plan_descripcion', e.target.value)} />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  let cls = 'status-badge--pending';
  if (status === 'Pendiente') cls = 'status-badge--pending';
  else if (status === 'En Proceso') cls = 'status-badge--analysis';
  else if (status === 'Finalizado') cls = 'status-badge--done';
  return <span className={`status-badge ${cls}`}>{status}</span>;
}

function DraftIndicator({ status }) {
  if (status === 'saving') return <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', alignSelf: 'center' }}>Guardando borrador…</span>;
  if (status === 'saved') return <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-success)', alignSelf: 'center' }}>✓ Borrador guardado</span>;
  if (status === 'error') return <span style={{ fontSize: 'var(--text-xs)', color: 'var(--maf-red)', alignSelf: 'center' }}>No se pudo guardar el borrador</span>;
  return null;
}

export function EVDPRevision() {
  const token = sessionStorage.getItem('maf_token');
  const location = useLocation();
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showOgDesglose, setShowOgDesglose] = useState(false);
  const [draftStatus, setDraftStatus] = useState(''); // '' | 'saving' | 'saved' | 'error'
  const dirtyRef = useRef(false);
  const autosaveTimerRef = useRef(null);

  const [form, setForm] = useState({
    calificacion_ro: '',
    observaciones_incidente: '',
    tipo_evento_n1: '',
    tipo_evento_n2: '',
    linea_negocio_n1: '',
    linea_negocio_n2: '',
    macroproceso: '',
    proceso: '',
    dueno_proceso: '',
    causas: '',
    tipo_perdida: '',
    monto_final_validado: '',
    estado_final: '',
    asociacion_riesgo_maf: '',
    plan_accion: '',
    plan_descripcion: '',
    plan_responsable: '',
    plan_area: '',
    plan_unidad: '',
    plan_fecha_implementacion: '',
    plan_estado: '',
  });

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const res = await fetch(`${API}/evdp/`, {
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

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const code = params.get('codigo');
    if (code) {
      if (!selectedEvent || selectedEvent.codigo !== code) {
        handleSelect(code);
      }
    } else {
      setSelectedEvent(null);
    }
  }, [location.search, selectedEvent?.codigo]);

  // Sugiere el siguiente código correlativo de Plan de Acción (PA-0001, PA-0002, ...)
  // a partir de los códigos ya usados en los eventos cargados.
  const nextPlanAccionCode = () => {
    const nums = events
      .map(e => parseInt((e.plan_accion || '').match(/^PA-(\d+)$/)?.[1], 10))
      .filter(n => !isNaN(n));
    const next = (nums.length ? Math.max(...nums) : 0) + 1;
    return `PA-${String(next).padStart(4, '0')}`;
  };

  const handleSelect = async (code) => {
    const tid = toast.loading('Cargando detalle...');
    try {
      const res = await fetch(`${API}/evdp/${code}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Error al cargar detalles');
      toast.dismiss(tid);

      setSelectedEvent(data);
      dirtyRef.current = false;
      setDraftStatus('');
      setForm({
        calificacion_ro: data.calificacion_ro || '',
        fecha_ocurrencia: data.fecha_ocurrencia || '',
        fecha_deteccion: data.fecha_deteccion || '',
        fecha_contable: data.fecha_contable || '',
        observaciones_incidente: data.observaciones_incidente || '',
        tipo_evento_n1: data.tipo_evento_n1 || '',
        tipo_evento_n2: data.tipo_evento_n2 || '',
        nombre_cta_contable: data.nombre_cta_contable || '',
        cta_contable: data.cta_contable || '',
        linea_negocio_n1: data.linea_negocio_n1 || '',
        linea_negocio_n2: data.linea_negocio_n2 || '',
        macroproceso: data.macroproceso || '',
        proceso: data.proceso || '',
        dueno_proceso: data.dueno_proceso || '',
        causas: data.causas || '',
        tipo_perdida: data.tipo_perdida || '',
        monto_final_validado: data.monto_final_validado || '',
        estado_final: data.estado_final || '',
        asociacion_riesgo_maf: data.asociacion_riesgo_maf || '',
        plan_accion: data.plan_accion || nextPlanAccionCode(),
        plan_descripcion: data.plan_descripcion || '',
        plan_responsable: data.plan_responsable || '',
        plan_area: data.plan_area || '',
        plan_unidad: data.plan_unidad || '',
        plan_fecha_implementacion: data.plan_fecha_implementacion || '',
        plan_estado: data.plan_estado || '',
        mb_moneda: data.mb_moneda || '',
        mb_simbolo: data.mb_simbolo || '',
        mb_monto: normalizeMonto(data.mb_monto),
        mb_tc: normalizeMonto(data.mb_tc),
        mb_soles: normalizeMonto(data.mb_soles),
        mr_moneda: data.mr_moneda || '',
        mr_simbolo: data.mr_simbolo || '',
        mr_monto: normalizeMonto(data.mr_monto),
        mr_tc: normalizeMonto(data.mr_tc),
        mr_soles: normalizeMonto(data.mr_soles),
        og_moneda: data.og_moneda || '',
        og_simbolo: data.og_simbolo || '',
        og_monto: normalizeMonto(data.og_monto),
        og_tc: normalizeMonto(data.og_tc),
        og_soles: normalizeMonto(data.og_soles),
        og_detalle: normalizeOgDetalle(data.og_detalle),
        neta_soles: normalizeMonto(data.neta_soles),
        jefe_nombre: data.jefe_nombre || (JEFATURAS_AREA[data.area_unidad]?.nombre || ''),
        jefe_cargo: data.jefe_cargo || (JEFATURAS_AREA[data.area_unidad]?.cargo || ''),
        factor_riesgo: data.factor_riesgo || '',
        descripcion_corta: data.descripcion_corta || '',
        descripcion: data.descripcion || '',
        codigo_riesgo: data.codigo_riesgo || '',
        tipo_afectacion_riesgo: data.tipo_afectacion_riesgo || '',
        nivel_exposicion: data.nivel_exposicion || '',
        estado_evento: data.estado_evento || '',
        descripcion_recupero: data.descripcion_recupero || '',
      });
    } catch (err) {
      toast.error('Error', { id: tid, description: err.message });
    }
  };

  const set = (field, val) => {
    dirtyRef.current = true;
    setForm(prev => {
      const newForm = { ...prev, [field]: val };

      // Cascada Área → Unidad (Plan de Acción)
      if (field === 'plan_area') {
        newForm.plan_unidad = '';
      }

      // Cascada de Tipo Evento
      if (field === 'tipo_evento_n1') {
        newForm.tipo_evento_n2 = '';
        const ctaDefault = CUENTAS_CONTABLES.find(c => c.n1 === val);
        if (ctaDefault) {
          newForm.nombre_cta_contable = ctaDefault.nombre;
          newForm.cta_contable = ctaDefault.cuenta;
        } else {
          newForm.nombre_cta_contable = '';
          newForm.cta_contable = '';
        }
      }
      // Cascada de Línea de Negocio
      if (field === 'linea_negocio_n1') {
        newForm.linea_negocio_n2 = '';
      }
      // Cascada de Procesos
      if (field === 'macroproceso') {
        newForm.proceso = '';
        newForm.dueno_proceso = '';
      }
      if (field === 'proceso') {
        const p = PROCESOS_RO.find(x => x.proceso === val && x.macro === newForm.macroproceso);
        if (p) newForm.dueno_proceso = p.dueno;
        else newForm.dueno_proceso = '';
      }

      return newForm;
    });
  };

  useEffect(() => {
    // Autocálculo de Cuantificación con soporte para coma decimal

    const mBruta = parseComa(form.mb_monto);
    const tcBruta = form.mb_tc ? parseComa(form.mb_tc) : 1;
    const solesBruta = mBruta * tcBruta;

    const mRecupero = parseComa(form.mr_monto);
    const tcRecupero = form.mr_tc ? parseComa(form.mr_tc) : 1;
    const solesRecupero = mRecupero * tcRecupero;

    const mOtros = parseComa(form.og_monto);
    const tcOtros = form.og_tc ? parseComa(form.og_tc) : 1;
    const solesOtros = mOtros * tcOtros;

    const netaSoles = solesBruta + solesOtros - solesRecupero;

    setForm(prev => {
      const updates = {};
      const newMbSoles = formatComa(solesBruta);
      if (prev.mb_soles !== newMbSoles) updates.mb_soles = newMbSoles;
      
      const newMrSoles = formatComa(solesRecupero);
      if (prev.mr_soles !== newMrSoles) updates.mr_soles = newMrSoles;
      
      const newOgSoles = formatComa(solesOtros);
      if (prev.og_soles !== newOgSoles) updates.og_soles = newOgSoles;
      
      const newNetaSoles = formatComa(netaSoles);
      if (prev.neta_soles !== newNetaSoles) updates.neta_soles = newNetaSoles;

      if (Object.keys(updates).length > 0) {
        return { ...prev, ...updates };
      }
      return prev;
    });
  }, [
    form.mb_monto, form.mb_tc,
    form.mr_monto, form.mr_tc,
    form.og_monto, form.og_tc
  ]);

  // Autoguardado del análisis: guarda un borrador parcial (sin exigir campos
  // obligatorios) unos segundos después de que el analista deja de escribir,
  // así no se pierde el avance si vuelve a retomarlo otro día.
  const saveDraft = async () => {
    if (!selectedEvent || !form.calificacion_ro) return;
    setDraftStatus('saving');
    try {
      const res = await fetch(`${API}/evdp/${selectedEvent.codigo}/analysis`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...form, draft: true }),
      });
      setDraftStatus(res.ok ? 'saved' : 'error');
    } catch {
      setDraftStatus('error');
    }
  };

  useEffect(() => {
    if (!selectedEvent || !dirtyRef.current) return;
    if (selectedEvent.estado_revision === 'Finalizado') return;

    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => {
      dirtyRef.current = false;
      saveDraft();
    }, 4000);

    return () => clearTimeout(autosaveTimerRef.current);
  }, [form, selectedEvent]);

  const handleSubmitAnalysis = async (e) => {
    e.preventDefault();
    if (!form.calificacion_ro) {
      toast.error('Selecciona la Clasificación (Evento de Pérdida o Incidente).');
      return;
    }

    if (form.calificacion_ro === 'Incidente' && !form.observaciones_incidente) {
      toast.error('Debes completar las Observaciones del Incidente.');
      return;
    }

    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    if (form.calificacion_ro === 'Evento de Pérdida') {
      // Validaciones de fechas
      if (!form.fecha_ocurrencia) { toast.error('Debes completar la Fecha Ocurrencia.'); return; }
      if (!form.fecha_deteccion) { toast.error('Debes completar la Fecha Descubrimiento.'); return; }
      if (form.fecha_ocurrencia > today) { toast.error('La Fecha Ocurrencia no puede ser una fecha futura.'); return; }
      if (form.fecha_deteccion > today) { toast.error('La Fecha Descubrimiento no puede ser una fecha futura.'); return; }
      if (new Date(form.fecha_deteccion) < new Date(form.fecha_ocurrencia)) { toast.error('La Fecha Descubrimiento no puede ser menor a la Fecha Ocurrencia.'); return; }

      // Validaciones Sección 2
      if (!form.tipo_evento_n1) { toast.error('Selecciona el Tipo de evento asociado (Nivel 1).'); return; }
      if (!form.linea_negocio_n1) { toast.error('Selecciona la Línea de Negocios asociada (Nivel 1).'); return; }
      if (!form.tipo_perdida) { toast.error('Selecciona el Tipo de pérdida.'); return; }
      if (!form.causas) { toast.error('Debes completar las Causas del evento.'); return; }

      // Validaciones Sección 3
      if (!form.macroproceso) { toast.error('Selecciona el Macroproceso.'); return; }
      if (!form.proceso) { toast.error('Selecciona el Proceso.'); return; }
      if (!form.asociacion_riesgo_maf) { toast.error('Selecciona el Riesgo Asociado (MAF).'); return; }
      if (!form.factor_riesgo) { toast.error('Selecciona el Factor de Riesgo Operacional.'); return; }

      // Validaciones Sección 4
      if (!form.descripcion_corta) { toast.error('Debes completar la Descripción Corta del Evento.'); return; }
      if (!form.descripcion) { toast.error('Debes completar la Descripción Larga del Evento.'); return; }

      // Validaciones Sección 5 - Importes
      if (!form.mb_moneda) { toast.error('Selecciona la Moneda del Monto Pérdida Bruta.'); return; }
      if (parseComa(form.mr_soles) > parseComa(form.mb_soles)) {
        toast.error('El monto de Recupero no puede ser mayor al monto de Pérdida Bruta.');
        return;
      }
      if (parseComa(form.neta_soles) < 0) {
        toast.error('El monto total de Pérdida Neta es negativo. Verifica los montos ingresados.');
        return;
      }

      // Validaciones Sección 6
      if (!form.estado_evento) { toast.error('Selecciona el Estado del Evento (Proceso de Recuperación).'); return; }
      if (form.estado_evento === 'Abierto' && !form.descripcion_recupero) { toast.error('Describe el proceso de recupero (Estado Abierto).'); return; }

      // Validaciones Sección 8 - Plan de Acción
      if (!form.plan_accion) { toast.error('Debes completar el Código del Plan de Acción.'); return; }
      if (!form.plan_descripcion) { toast.error('Debes completar la Descripción del Plan de Acción.'); return; }
      if (!form.plan_responsable) { toast.error('Debes completar el Responsable del Plan de Acción.'); return; }
      if (!form.plan_area) { toast.error('Selecciona el Área del Plan de Acción.'); return; }
      if (!form.plan_unidad) { toast.error('Selecciona la Unidad del Plan de Acción.'); return; }
      if (!form.plan_fecha_implementacion) { toast.error('Debes completar la Fecha de Implementación del Plan de Acción.'); return; }
      if (!form.plan_estado) { toast.error('Selecciona el Estado del Plan de Acción.'); return; }
    }

    const tid = toast.loading('Guardando análisis...');
    try {
      const res = await fetch(`${API}/evdp/${selectedEvent.codigo}/analysis`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Error al guardar');

      toast.success('Análisis guardado exitosamente', { id: tid, description: data.codigo ? `Código: ${data.codigo}` : undefined });
      // El back renombra el código (SOL- → EVP-/INC-). Solo navegamos: el useEffect de location.search
      // limpia selectedEvent cuando ya no hay ?codigo=. No hacer setSelectedEvent(null) aquí: React Router v7
      // aplica la navegación en una transición, así que el effect correría con el código viejo → 404.
      navigate('/evdp/revision', { replace: true });
      fetchEvents();
    } catch (err) {
      toast.error('Error', { id: tid, description: err.message });
    }
  };

  const handleGeneratePDF = () => {
    const getSimbolo = (moneda) => moneda === 'Dólares' ? '$' : moneda === 'Soles' ? 'S/' : (form.mb_simbolo || '');

    const mbSoles = parseComa(form.mb_monto) * (form.mb_tc ? parseComa(form.mb_tc) : 1);
    const mrSoles = parseComa(form.mr_monto) * (form.mr_tc ? parseComa(form.mr_tc) : 1);
    const ogSoles = parseComa(form.og_monto) * (form.og_tc ? parseComa(form.og_tc) : 1);
    const netaSoles = mbSoles + ogSoles - mrSoles;

    let ogDetalleHTML = '';
    if (form.og_detalle) {
      try {
        const items = JSON.parse(form.og_detalle);
        if (items.length > 0) {
          ogDetalleHTML = `<tr><td colspan="6" style="padding:8px; background:#f8f9fa;">
            <strong style="font-size:11px;">Detalle Otros Gastos:</strong>
            <table style="width:100%; border-collapse:collapse; margin-top:4px; font-size:11px;">
              <tr>
                <th style="text-align:left; border-bottom:1px solid #ccc; padding:2px;">Concepto</th>
                <th style="text-align:center; border-bottom:1px solid #ccc; padding:2px;">Moneda</th>
                <th style="text-align:center; border-bottom:1px solid #ccc; padding:2px;">Símbolo</th>
                <th style="text-align:right; border-bottom:1px solid #ccc; padding:2px;">Monto</th>
                <th style="text-align:right; border-bottom:1px solid #ccc; padding:2px;">T.C.</th>
                <th style="text-align:right; border-bottom:1px solid #ccc; padding:2px;">Monto en Soles</th>
              </tr>
              ${items.map(it => {
                const itemSoles = parseComa(it.monto) * (it.moneda === 'Soles' ? 1 : parseComa(it.tc || '1'));
                return `<tr>
                  <td style="padding:2px; border-bottom:1px solid #eee;">${it.concepto || '-'}</td>
                  <td style="text-align:center; padding:2px; border-bottom:1px solid #eee;">${it.moneda || 'Soles'}</td>
                  <td style="text-align:center; padding:2px; border-bottom:1px solid #eee;">${it.moneda !== 'Otros' && it.moneda ? getSimbolo(it.moneda) : (it.simbolo || 'S/')}</td>
                  <td style="text-align:right; padding:2px; border-bottom:1px solid #eee;">${it.monto || '0.00'}</td>
                  <td style="text-align:right; padding:2px; border-bottom:1px solid #eee;">${it.moneda === 'Soles' ? '1' : (it.tc || '1')}</td>
                  <td style="text-align:right; padding:2px; border-bottom:1px solid #eee;">${formatComa(itemSoles)}</td>
                </tr>`;
              }).join('')}
            </table></td></tr>`;
        }
      } catch(e) {}
    }

    const nivelColor = form.nivel_exposicion === 'Bajo' ? '#28a745' : form.nivel_exposicion === 'Medio' ? '#ffc107' : form.nivel_exposicion === 'Alto' ? '#fd7e14' : form.nivel_exposicion === 'Extremo' ? '#dc3545' : '#ccc';

    const printContent = `
      <html><head><title>${formatCodigo(selectedEvent.codigo)}</title>
      <style>
        @page { margin: 20mm 15mm; }
        @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
        body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 12px; color: #333; padding: 0; margin: 0; }
        .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #c82333; padding-bottom: 12px; margin-bottom: 16px; }
        .header-left h2 { margin: 4px 0 0; font-size: 16px; text-transform: uppercase; }
        .header-left h3 { margin: 2px 0 0; font-size: 12px; color: #666; text-transform: uppercase; letter-spacing: 2px; }
        .header-code { font-size: 11px; color: #666; font-weight: bold; }
        .maf-logo { flex-shrink: 0; }
        .maf-logo svg { display: block; width: 110px; height: auto; }
        .section-wrapper { page-break-inside: avoid; margin-top: 16px; }
        .section-title { background: #e8f0fe; color: #1a3c7a; padding: 6px 10px; font-weight: bold; font-size: 12px; border-left: 4px solid #1a3c7a; margin: 0; }
        .section-body { background: #f8f9fa; padding: 12px; border: 1px solid #ddd; border-top: none; }
        .row { display: flex; gap: 16px; margin-bottom: 6px; }
        .field { flex: 1; }
        .field label { font-size: 10px; font-weight: bold; color: #666; text-transform: uppercase; display: block; margin-bottom: 2px; }
        .field span { font-size: 12px; color: #222; }
        table.importes { width: 100%; border-collapse: collapse; font-size: 11px; margin-top: 4px; }
        table.importes th, table.importes td { border: 1px solid #ccc; padding: 6px 8px; }
        table.importes th { background: #e8f0fe; color: #1a3c7a; font-weight: 600; }
        .neta-row td { background: #e8f0fe !important; font-weight: bold; color: #c82333; }
        .nivel-badge { display: inline-block; padding: 4px 16px; border-radius: 4px; color: #fff; font-weight: bold; font-size: 11px; }
        .warning-box { background: #fff3cd; color: #856404; border-left: 4px solid #ffeeba; padding: 6px 10px; font-size: 11px; margin-bottom: 8px; }
      </style></head><body>
      <div class="header">
        <div class="header-left">
          <div class="header-code">CÓDIGO DE IDENTIFICACIÓN: ${formatCodigo(selectedEvent.codigo)}</div>
          <h2>Registro y Captura de Eventos de Pérdida</h2>
          <h3>Riesgo Operacional</h3>
        </div>
        <div class="maf-logo">${mafLogoSvg}</div>
      </div>

      <div class="section-wrapper">
        <div class="section-title">1. DATOS PERSONALES DEL QUE REPORTA EL EVENTO</div>
        <div class="section-body">
          <div class="row"><div class="field"><label>Apellidos y Nombre</label><span>${selectedEvent.nombre_completo}</span></div><div class="field"><label>Área a la que pertenece</label><span>${selectedEvent.area_unidad}</span></div></div>
          <div class="row"><div class="field"><label>Jefe / Gerente</label><span>${form.jefe_nombre || '-'}</span></div><div class="field"><label>Cargo del Jefe / Gerente</label><span>${form.jefe_cargo || '-'}</span></div></div>
        </div>
      </div>

      <div class="section-wrapper">
        <div class="section-title">2. DESCRIPCIÓN DEL EVENTO</div>
        <div class="section-body">
          <div class="row"><div class="field"><label>Fecha Ocurrencia</label><span>${formatDate(form.fecha_ocurrencia)}</span></div><div class="field"><label>Fecha Descubrimiento</label><span>${formatDate(form.fecha_deteccion)}</span></div></div>
          <div class="row"><div class="field"><label>Tipo de evento (N1)</label><span>${form.tipo_evento_n1 || '-'}</span></div><div class="field"><label>Tipo de evento (N2)</label><span>${form.tipo_evento_n2 || '-'}</span></div></div>
          <div class="row"><div class="field"><label>Línea de Negocios (N1)</label><span>${form.linea_negocio_n1 || '-'}</span></div><div class="field"><label>Línea de Negocios (N2)</label><span>${form.linea_negocio_n2 || '-'}</span></div></div>
          <div class="row"><div class="field"><label>Tipo de Pérdida</label><span>${form.tipo_perdida || '-'}</span></div></div>
          <div class="field" style="margin-bottom:8px;"><label>Causas</label><span>${form.causas || '-'}</span></div>
        </div>
      </div>

      <div class="section-wrapper">
        <div class="section-title">3. CLASIFICACIÓN Y RESPONSABLES DEL PROCESO</div>
        <div class="section-body">
          <div class="row"><div class="field"><label>Macroproceso</label><span>${form.macroproceso || '-'}</span></div><div class="field"><label>Proceso</label><span>${form.proceso || '-'}</span></div></div>
          <div class="row"><div class="field"><label>Dueño del Proceso</label><span>${form.dueno_proceso || '-'}</span></div></div>
          <div class="row"><div class="field"><label>Riesgo Asociado (MAF)</label><span>${form.asociacion_riesgo_maf || '-'}</span></div><div class="field"><label>Factor de Riesgo Operacional</label><span>${form.factor_riesgo || '-'}</span></div></div>
        </div>
      </div>

      <div class="section-wrapper">
        <div class="section-title">4. DESCRIPCIÓN DEL EVENTO (DETALLE NARRATIVO)</div>
        <div class="section-body">
          <div class="field" style="margin-bottom:8px;"><label>Descripción Corta</label><span>${form.descripcion_corta || '-'}</span></div>
          <div class="field"><label>Descripción Larga</label><span>${form.descripcion || '-'}</span></div>
        </div>
      </div>

      <div class="section-wrapper">
        <div class="section-title">5. IMPORTE DEL EVENTO</div>
        <div class="section-body">
          <table class="importes">
            <thead><tr><th style="text-align:left;">Concepto</th><th>Moneda</th><th>Símbolo</th><th style="text-align:right;">Monto</th><th style="text-align:right;">T.C.</th><th style="text-align:right;">Monto en Soles</th></tr></thead>
            <tbody>
              <tr><td>Monto Pérdida Bruta</td><td style="text-align:center;">${form.mb_moneda || '-'}</td><td style="text-align:center;">${form.mb_moneda === 'Otros' ? form.mb_simbolo : getSimbolo(form.mb_moneda)}</td><td style="text-align:right;">${form.mb_monto || '0.00'}</td><td style="text-align:right;">${form.mb_tc || '1'}</td><td style="text-align:right;">${formatComa(mbSoles)}</td></tr>
              <tr><td>Monto Recupero</td><td style="text-align:center;">${form.mr_moneda || '-'}</td><td style="text-align:center;">${form.mr_moneda === 'Otros' ? form.mr_simbolo : getSimbolo(form.mr_moneda)}</td><td style="text-align:right;">${form.mr_monto || '0.00'}</td><td style="text-align:right;">${form.mr_tc || '1'}</td><td style="text-align:right;">${formatComa(mrSoles)}</td></tr>
              <tr><td>Otros Gastos</td><td style="text-align:center;">${form.og_moneda || '-'}</td><td style="text-align:center;">${form.og_moneda === 'Otros' ? form.og_simbolo : getSimbolo(form.og_moneda)}</td><td style="text-align:right;">${form.og_monto || '0.00'}</td><td style="text-align:right;">${form.og_tc || '1'}</td><td style="text-align:right;">${formatComa(ogSoles)}</td></tr>
              ${ogDetalleHTML}
              <tr class="neta-row"><td colspan="5" style="font-size:12px;">Monto Pérdida Neta Total (S/.)</td><td style="text-align:right; font-size:13px;">${formatComa(netaSoles)}</td></tr>
            </tbody>
          </table>
          <div style="margin-top:10px;"><div class="row"><div class="field"><label>Nombre Cta. Contable</label><span>${form.nombre_cta_contable || '-'}</span></div><div class="field"><label>Cta. Contable</label><span>${form.cta_contable || '-'}</span></div></div>
          <div class="row"><div class="field"><label>Fecha Contable</label><span>${form.fecha_contable ? formatDate(form.fecha_contable) : '-'}</span></div></div></div>
        </div>
      </div>

      <div class="section-wrapper">
        <div class="section-title">6. PROCESO DE RECUPERACIÓN</div>
        <div class="section-body">
          <div class="row"><div class="field"><label>Estado del Evento</label><span>${form.estado_evento || '-'}</span></div></div>
          ${form.estado_evento === 'Abierto' ? `<div class="field"><label>Descripción del Proceso de Recupero</label><span>${form.descripcion_recupero || '-'}</span></div>` : ''}
        </div>
      </div>

      <div class="section-wrapper">
        <div class="section-title">⚠️ 7. IDENTIFICACIÓN DE RIESGOS</div>
        <div class="section-body">
          <div class="warning-box">Nota: Campos llenados por el personal de riesgos</div>
          <div class="row"><div class="field"><label>Código de Riesgo</label><span>${form.codigo_riesgo || '-'}</span></div><div class="field"><label>Tipo de Afectación</label><span>${form.tipo_afectacion_riesgo || '-'}</span></div></div>
          <div class="row"><div class="field"><label>Nivel de Exposición Residual</label><span>${form.nivel_exposicion ? `<span class="nivel-badge" style="background:${nivelColor}; ${form.nivel_exposicion === 'Medio' ? 'color:#000;' : ''}">${form.nivel_exposicion}</span>` : '-'}</span></div></div>
        </div>
      </div>

      <div class="section-wrapper">
        <div class="section-title">8. PLAN DE ACCIÓN</div>
        <div class="section-body">
          <div class="row"><div class="field"><label>Código de Plan de Acción</label><span>${form.plan_accion || '-'}</span></div><div class="field"><label>Responsable del Área</label><span>${form.plan_responsable || '-'}</span></div></div>
          <div class="row"><div class="field"><label>Área</label><span>${form.plan_area || '-'}</span></div><div class="field"><label>Unidad</label><span>${form.plan_unidad || '-'}</span></div></div>
          <div class="field" style="margin-bottom:8px;"><label>Descripción del Plan</label><span>${form.plan_descripcion || '-'}</span></div>
          <div class="row"><div class="field"><label>Fecha de Implementación</label><span>${form.plan_fecha_implementacion ? formatDate(form.plan_fecha_implementacion) : '-'}</span></div><div class="field"><label>Estado</label><span>${form.plan_estado || '-'}</span></div></div>
        </div>
      </div>

      <div style="margin-top:20px; text-align:center; font-size:10px; color:#999;">Documento generado el ${new Date().toLocaleDateString('es-PE')} a las ${new Date().toLocaleTimeString('es-PE')} — Sistema MAF Riesgo Operacional</div>
      </body></html>
    `;

    const printWindow = window.open('', '_blank', 'width=900,height=700');
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => { printWindow.print(); }, 400);
  };

  const handleGenerateExcel = () => {
    const excelContent = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="UTF-8"></head>
      <body>
        <table border="1">
          <tr>
            <th style="background-color: #f2f2f2;">Código</th>
            <th style="background-color: #f2f2f2;">Reportado por</th>
            <th style="background-color: #f2f2f2;">Usuario</th>
            <th style="background-color: #f2f2f2;">Fecha Ocurrencia</th>
            <th style="background-color: #f2f2f2;">Fecha Descubrimiento</th>
            <th style="background-color: #f2f2f2;">Área / Proceso Afectado</th>
            <th style="background-color: #f2f2f2;">Descripción Corta</th>
            <th style="background-color: #f2f2f2;">Descripción Larga</th>
            <th style="background-color: #f2f2f2;">Clasificación</th>
            <th style="background-color: #f2f2f2;">Tipo de Evento Nivel 1</th>
            <th style="background-color: #f2f2f2;">Línea de Negocio Nivel 1</th>
            <th style="background-color: #f2f2f2;">Macroproceso</th>
            <th style="background-color: #f2f2f2;">Proceso</th>
            <th style="background-color: #f2f2f2;">Dueño Proceso</th>
            <th style="background-color: #f2f2f2;">Asociación Riesgo MAF</th>
            <th style="background-color: #f2f2f2;">Factor de Riesgo</th>
            <th style="background-color: #f2f2f2;">Monto Pérdida Neta Total (S/.)</th>
            <th style="background-color: #f2f2f2;">Estado de Evento</th>
            <th style="background-color: #f2f2f2;">Código Riesgo</th>
            <th style="background-color: #f2f2f2;">Tipo de Afectación</th>
            <th style="background-color: #f2f2f2;">Nivel de Exposición Residual</th>
          </tr>
          <tr>
            <td>${selectedEvent.codigo || '-'}</td>
            <td>${selectedEvent.nombre_completo || '-'}</td>
            <td>${selectedEvent.usuario || '-'}</td>
            <td>${formatDate(selectedEvent.fecha_ocurrencia) || '-'}</td>
            <td>${formatDate(selectedEvent.fecha_deteccion) || '-'}</td>
            <td>${selectedEvent.area_unidad || ''} ${selectedEvent.unidad ? ` - ${selectedEvent.unidad}` : ''} — ${selectedEvent.proceso_afectado || ''}</td>
            <td>${selectedEvent.descripcion_corta || '-'}</td>
            <td>${selectedEvent.descripcion || '-'}</td>
            <td>${form.calificacion_ro || '-'}</td>
            <td>${form.tipo_evento_n1 || '-'}</td>
            <td>${form.linea_negocio_n1 || '-'}</td>
            <td>${form.macroproceso || '-'}</td>
            <td>${form.proceso || '-'}</td>
            <td>${form.dueno_proceso || '-'}</td>
            <td>${form.asociacion_riesgo_maf || '-'}</td>
            <td>${form.factor_riesgo || '-'}</td>
            <td>${form.neta_soles || '0'}</td>
            <td>${form.estado_evento || '-'}</td>
            <td>${form.codigo_riesgo || '-'}</td>
            <td>${form.tipo_afectacion_riesgo || '-'}</td>
            <td>${form.nivel_exposicion || '-'}</td>
          </tr>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob([excelContent], { type: 'application/vnd.ms-excel' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${formatCodigo(selectedEvent.codigo)}.xls`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Validación de formulario completo para habilitar PDF
  const isFormComplete = form.calificacion_ro === 'Evento de Pérdida'
    ? !!(form.fecha_ocurrencia && form.fecha_deteccion && form.tipo_evento_n1 && form.linea_negocio_n1 && form.tipo_perdida && form.causas && form.macroproceso && form.proceso && form.asociacion_riesgo_maf && form.factor_riesgo && form.descripcion_corta && form.descripcion && form.mb_moneda && form.estado_evento && (form.estado_evento !== 'Abierto' || form.descripcion_recupero) && form.plan_accion && form.plan_descripcion && form.plan_responsable && form.plan_area && form.plan_unidad && form.plan_fecha_implementacion && form.plan_estado)
    : form.calificacion_ro === 'Incidente'
      ? !!form.observaciones_incidente
      : false;

  const macroprocesosUnicos = Array.from(new Set(PROCESOS_RO.map(p => p.macro)));
  const procesosFiltrados = PROCESOS_RO.filter(p => p.macro === form.macroproceso);

  let hasUSD = false;
  let hasPEN = false;
  if (selectedEvent) {
    hasUSD = selectedEvent.monto_estimado?.includes('Dólares') || false;
    hasPEN = selectedEvent.monto_estimado?.includes('Soles') || false;
    if (!hasUSD && !hasPEN) hasPEN = true; // Fallback a Soles si no hay monto estimado claro
  }

  // ── VISTA DE DETALLE / ANÁLISIS ──
  const params = new URLSearchParams(location.search);
  const isDetailView = !!params.get('codigo');

  if (isDetailView) {
    if (!selectedEvent) {
      return (
        <Layout title="Cargando detalle..." subtitle="Obteniendo información del incidente">
          <div className="animate-in">
            <div className="empty-state">
              <div className="btn-spinner" style={{ borderColor: 'var(--bg-primary)', borderTopColor: 'transparent', margin: '0 auto 1rem', width: '24px', height: '24px' }} />
              <p>Cargando información...</p>
            </div>
          </div>
        </Layout>
      );
    }

    return (
      <Layout title={`Revisión: ${selectedEvent.codigo}`} subtitle="Revisa los detalles del incidente y completa el análisis de Riesgo Operacional.">
        <div className="animate-in">
          <button className="btn-secondary" style={{ marginBottom: '1.5rem', padding: '0.4rem 1rem', fontSize: 'var(--text-xs)' }} onClick={() => {
            navigate('/evdp/revision');
          }}>
            ← Volver a la lista
          </button>

          <div className="detail-panel" style={{ display: 'flex', flexDirection: 'column' }}>
            {/* Panel Superior: Información del usuario (Datos Generales + Descripción) */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(350px, 100%), 1fr))', gap: '1.5rem' }}>

              <div className="detail-section">
                <div className="detail-section__header">Datos Generales</div>
                <div className="detail-section__body">
                  <div className="detail-row">
                    <span className="detail-row__label">Reportado por</span>
                    <span className="detail-row__value">{selectedEvent.nombre_completo} ({selectedEvent.usuario}) el {formatDate(selectedEvent.fecha_registro)}</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: GRID_2, gap: '0.75rem' }}>
                    <div className="detail-row">
                      <span className="detail-row__label">Fecha Ocurrencia</span>
                      <span className="detail-row__value">{formatDate(selectedEvent.fecha_ocurrencia)}</span>
                    </div>
                    <div className="detail-row">
                      <span className="detail-row__label">Fecha Descubrimiento</span>
                      <span className="detail-row__value">{formatDate(selectedEvent.fecha_deteccion)}</span>
                    </div>
                  </div>
                  <div className="detail-row">
                    <span className="detail-row__label">Área / Proceso</span>
                    <span className="detail-row__value">{selectedEvent.area_unidad}{selectedEvent.unidad ? ` - ${selectedEvent.unidad}` : ''} — {selectedEvent.macroproceso_afectado}{selectedEvent.macroproceso_afectado ? ' / ' : ''}{selectedEvent.proceso_afectado}</span>
                  </div>
                </div>
              </div>

              <div className="detail-section">
                <div className="detail-section__header">Descripción e Impacto</div>
                <div className="detail-section__body">
                  <div className="detail-row">
                    <span className="detail-row__label">Descripción corta</span>
                    <span className="detail-row__value">{selectedEvent.descripcion_corta}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-row__label">Descripción larga</span>
                    <span className="detail-row__value">{selectedEvent.descripcion}</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.75rem' }}>
                    <div className="detail-row">
                      <span className="detail-row__label">Impacto económico</span>
                      <span className="detail-row__value">
                        {selectedEvent.impacto_economico}
                        {selectedEvent.monto_estimado && (
                          <span style={{ display: 'block', marginTop: '0.2rem', color: 'var(--text-secondary)' }}>
                            {selectedEvent.monto_estimado}
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: GRID_2, gap: '0.75rem' }}>
                    <div className="detail-row">
                      <span className="detail-row__label">Contacto (Nombre)</span>
                      <span className="detail-row__value">{selectedEvent.contacto ? selectedEvent.contacto.split(' | ')[0] : ''}</span>
                    </div>
                    <div className="detail-row">
                      <span className="detail-row__label">Área del Contacto</span>
                      <span className="detail-row__value">{selectedEvent.contacto && selectedEvent.contacto.includes(' | ') ? selectedEvent.contacto.split(' | ')[1] : '-'}</span>
                    </div>
                  </div>
                  <div className="detail-row" style={{ marginTop: '0.5rem' }}>
                    <span className="detail-row__label">Evidencia Adjunta</span>
                    {selectedEvent.archivos_base64 && selectedEvent.archivos_base64.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.5rem' }}>
                        {selectedEvent.archivos_base64.map((archivo, idx) => (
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
                    )}
                  </div>
                </div>
              </div>

            </div>

            {/* Panel Inferior: Formulario de Análisis RO */}
            <div style={{ width: '100%' }}>
              <div className="detail-section detail-section--admin" style={{ borderLeft: '4px solid var(--bg-primary)' }}>
                <div className="detail-section__header">Análisis de Riesgo Operacional</div>
                <form className="detail-section__body" style={{ display: 'grid', gridTemplateColumns: GRID_2, gap: '1.2rem', alignItems: 'start' }} onSubmit={handleSubmitAnalysis}>

                  <div className="field-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="field-label field-label--required">Clasificación</label>
                    <select className="field-select" value={form.calificacion_ro} onChange={e => set('calificacion_ro', e.target.value)}>
                      <option value="">Selecciona...</option>
                      {CLASIFICACION_RO.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>

                  {form.calificacion_ro === 'Incidente' && (
                    <>
                      <div className="field-group" style={{ gridColumn: '1 / -1' }}>
                        <label className="field-label field-label--required">Observaciones del Incidente</label>
                        <textarea className="field-textarea" rows={4} placeholder="Explica por qué ha sido clasificado como Incidente..."
                          value={form.observaciones_incidente} onChange={e => set('observaciones_incidente', e.target.value)} />
                      </div>

                      <div style={{ gridColumn: '1 / -1' }}>
                        <PlanAccionSection form={form} set={set} />
                      </div>

                      <div style={{ gridColumn: '1 / -1', marginTop: '1rem', borderTop: '1px solid var(--border-default)', paddingTop: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '1rem' }}>
                        <DraftIndicator status={draftStatus} />
                        <button type="submit" className="btn-submit">Guardar Análisis</button>
                      </div>
                    </>
                  )}

                  {form.calificacion_ro === 'Evento de Pérdida' && (
                    <div id="pdf-content" style={{ gridColumn: '1 / -1', backgroundColor: '#fff', border: '1px solid var(--border-default)', borderRadius: '8px', padding: '2rem', marginTop: '1rem', boxShadow: 'var(--shadow-sm)' }}>
                      {/* ENCABEZADO */}
                      <div style={{ display: 'flex', flexWrap: 'wrap-reverse', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', borderBottom: '2px solid var(--maf-red)', paddingBottom: '1rem', marginBottom: '2rem' }}>
                        <div>
                          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 'bold' }}>CÓDIGO DE IDENTIFICACIÓN: {formatCodigo(selectedEvent.codigo)}</div>
                          <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--text-primary)', marginTop: '0.5rem', textTransform: 'uppercase' }}>Registro y Captura de Eventos de Pérdida</h2>
                          <h3 style={{ fontSize: '1rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '2px' }}>Riesgo Operacional</h3>
                        </div>
                        <div>
                          <img src={mafLogoUrl} alt="MAF" width="110" height="56" style={{ display: 'block', width: '110px', height: 'auto' }} />
                        </div>
                      </div>

                      {/* SECCIÓN I */}
                      <div style={{ marginBottom: '2rem' }}>
                        <h4 style={{ backgroundColor: 'var(--bg-accent)', color: 'var(--maf-blue)', padding: '0.5rem 1rem', fontWeight: 'bold', borderLeft: '4px solid var(--maf-blue)', fontSize: '0.9rem', marginBottom: '0' }}>1. DATOS PERSONALES DEL QUE REPORTA EL EVENTO</h4>
                        <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '1.5rem', display: 'grid', gridTemplateColumns: GRID_2, gap: '1.5rem', border: '1px solid var(--border-default)', borderTop: 'none' }}>
                          <div className="detail-row">
                            <span className="detail-row__label">Apellidos y Nombre</span>
                            <span className="detail-row__value" style={{ fontWeight: '500' }}>{selectedEvent.nombre_completo}</span>
                          </div>
                          <div className="detail-row">
                            <span className="detail-row__label">Área a la que pertenece</span>
                            <span className="detail-row__value" style={{ fontWeight: '500' }}>{selectedEvent.area_unidad}</span>
                          </div>
                          <div className="field-group">
                            <label className="field-label">Apellidos y Nombre del Jefe / Gerente</label>
                            <input className="field-input field-input--disabled" type="text" value={form.jefe_nombre} disabled />
                          </div>
                          <div className="field-group">
                            <label className="field-label">Cargo del Jefe / Gerente</label>
                            <input className="field-input field-input--disabled" type="text" value={form.jefe_cargo} disabled />
                          </div>
                        </div>
                      </div>

                      {/* SECCIÓN II */}
                      <div style={{ marginBottom: '2rem' }}>
                        <h4 style={{ backgroundColor: 'var(--bg-accent)', color: 'var(--maf-blue)', padding: '0.5rem 1rem', fontWeight: 'bold', borderLeft: '4px solid var(--maf-blue)', fontSize: '0.9rem', marginBottom: '0' }}>2. DESCRIPCIÓN DEL EVENTO</h4>
                        <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '1.5rem', display: 'grid', gridTemplateColumns: GRID_2, gap: '1.5rem', border: '1px solid var(--border-default)', borderTop: 'none' }}>
                          <div className="field-group">
                            <label className="field-label">Fecha Ocurrencia</label>
                            <input className="field-input" type="date" max={`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`} value={form.fecha_ocurrencia} onChange={e => set('fecha_ocurrencia', e.target.value)} />
                          </div>
                          <div className="field-group">
                            <label className="field-label">Fecha Descubrimiento</label>
                            <input className="field-input" type="date" max={`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`} value={form.fecha_deteccion} onChange={e => set('fecha_deteccion', e.target.value)} />
                          </div>

                          {/* CASCADA: TIPO DE EVENTO */}
                          <div className="field-group">
                            <label className="field-label">Tipo de evento asociado (Nivel 1)</label>
                            <select className="field-select" value={form.tipo_evento_n1} onChange={e => set('tipo_evento_n1', e.target.value)}>
                              <option value="">Selecciona Nivel 1...</option>
                              {Object.keys(TIPO_EVENTO).map(k => <option key={k} value={k}>{k}</option>)}
                            </select>
                          </div>
                          {form.tipo_evento_n1 && (
                            <div className="field-group">
                              <label className="field-label">Tipo de evento asociado (Nivel 2)</label>
                              <select className="field-select" value={form.tipo_evento_n2} onChange={e => set('tipo_evento_n2', e.target.value)}>
                                <option value="">Selecciona Nivel 2...</option>
                                {TIPO_EVENTO[form.tipo_evento_n1].map(o => <option key={o} value={o}>{o}</option>)}
                              </select>
                            </div>
                          )}

                          {/* CASCADA: LINEA DE NEGOCIOS */}
                          <div className="field-group">
                            <label className="field-label">Línea de Negocios asociada (Nivel 1)</label>
                            <select className="field-select" value={form.linea_negocio_n1} onChange={e => set('linea_negocio_n1', e.target.value)}>
                              <option value="">Selecciona Nivel 1...</option>
                              {Object.keys(LINEAS_NEGOCIO).map(k => <option key={k} value={k}>{k}</option>)}
                            </select>
                          </div>
                          {form.linea_negocio_n1 && (
                            <div className="field-group">
                              <label className="field-label">Línea de Negocios asociada (Nivel 2)</label>
                              <select className="field-select" value={form.linea_negocio_n2} onChange={e => set('linea_negocio_n2', e.target.value)}>
                                <option value="">Selecciona Nivel 2...</option>
                                {LINEAS_NEGOCIO[form.linea_negocio_n1].map(o => <option key={o} value={o}>{o}</option>)}
                              </select>
                            </div>
                          )}

                          <div className="field-group">
                            <label className="field-label">Tipo de pérdida</label>
                            <select className="field-select" value={form.tipo_perdida || ''} onChange={e => set('tipo_perdida', e.target.value)}>
                              <option value="">Selecciona tipo...</option>
                              {TIPO_PERDIDA.map(o => <option key={o} value={o}>{o}</option>)}
                            </select>
                          </div>

                          <div className="field-group" style={{ gridColumn: '1 / -1' }}>
                            <label className="field-label">Causas</label>
                            <textarea className="field-textarea" rows={3} maxLength={500} style={{ resize: 'vertical', minHeight: '80px' }} value={form.causas || ''} onChange={e => set('causas', e.target.value)} />
                          </div>
                        </div>
                      </div>

                        {/* SECCIÓN III */}
                        <div style={{ marginBottom: '2rem' }}>
                          <h4 style={{ backgroundColor: 'var(--bg-accent)', color: 'var(--maf-blue)', padding: '0.5rem 1rem', fontWeight: 'bold', borderLeft: '4px solid var(--maf-blue)', fontSize: '0.9rem', marginBottom: '0' }}>3. CLASIFICACIÓN Y RESPONSABLES DEL PROCESO</h4>
                          <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '1.5rem', display: 'grid', gridTemplateColumns: GRID_2, gap: '1.5rem', border: '1px solid var(--border-default)', borderTop: 'none' }}>
                            <div className="field-group">
                              <label className="field-label">Macroproceso</label>
                              <select className="field-select" value={form.macroproceso} onChange={e => set('macroproceso', e.target.value)}>
                                <option value="">Selecciona Macroproceso...</option>
                                {macroprocesosUnicos.map(m => <option key={m} value={m}>{m}</option>)}
                              </select>
                            </div>
                            {form.macroproceso && (
                              <div className="field-group">
                                <label className="field-label">Proceso</label>
                                <select className="field-select" value={form.proceso} onChange={e => set('proceso', e.target.value)}>
                                  <option value="">Selecciona Proceso...</option>
                                  {procesosFiltrados.map(p => <option key={p.proceso} value={p.proceso}>{p.proceso}</option>)}
                                </select>
                              </div>
                            )}
                            {form.dueno_proceso && (
                              <div className="field-group">
                                <label className="field-label">Dueño del Proceso</label>
                                <input className="field-input field-input--disabled" type="text" value={form.dueno_proceso} disabled />
                              </div>
                            )}

                            <div className="field-group">
                              <label className="field-label">Riesgo Asociado (Asociación a riesgo MAF)</label>
                              <select className="field-select" value={form.asociacion_riesgo_maf} onChange={e => set('asociacion_riesgo_maf', e.target.value)}>
                                <option value="">Selecciona Riesgo...</option>
                                <option value="R. Legal">R. Legal</option>
                                <option value="R. de Crédito">R. de Crédito</option>
                                <option value="R. de Mercado">R. de Mercado</option>
                                <option value="R. Estratégico">R. Estratégico</option>
                                <option value="R. de Reputación">R. de Reputación</option>
                                <option value="R. de Seguros">R. de Seguros</option>
                              </select>
                            </div>

                            <div className="field-group">
                              <label className="field-label">Factor de Riesgo Operacional</label>
                              <select className="field-select" value={form.factor_riesgo} onChange={e => set('factor_riesgo', e.target.value)}>
                                <option value="">Selecciona Factor...</option>
                                <option value="Procesos Inadecuados">Procesos Inadecuados</option>
                                <option value="Falla del personal">Falla del personal</option>
                                <option value="Tecnología de la Información">Tecnología de la Información</option>
                                <option value="Eventos Externos">Eventos Externos</option>
                              </select>
                            </div>
                          </div>
                        </div>

                        {/* SECCIÓN IV */}
                        <div style={{ marginBottom: '2rem' }}>
                          <h4 style={{ backgroundColor: 'var(--bg-accent)', color: 'var(--maf-blue)', padding: '0.5rem 1rem', fontWeight: 'bold', borderLeft: '4px solid var(--maf-blue)', fontSize: '0.9rem', marginBottom: '0' }}>4. DESCRIPCIÓN DEL EVENTO (DETALLE NARRATIVO)</h4>
                          <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', border: '1px solid var(--border-default)', borderTop: 'none' }}>
                            <div className="field-group">
                              <label className="field-label">Descripción Corta del Evento</label>
                              <textarea className="field-textarea" rows={2} style={{ resize: 'vertical', minHeight: '60px' }} value={form.descripcion_corta} onChange={e => set('descripcion_corta', e.target.value)} />
                            </div>
                            <div className="field-group">
                              <label className="field-label">Descripción Larga del Evento</label>
                              <textarea className="field-textarea" rows={6} style={{ resize: 'vertical', minHeight: '120px' }} value={form.descripcion} onChange={e => set('descripcion', e.target.value)} />
                            </div>
                          </div>
                        </div>

                        {/* SECCIÓN V */}
                        <div style={{ marginBottom: '2rem' }}>
                          <h4 style={{ backgroundColor: 'var(--bg-accent)', color: 'var(--maf-blue)', padding: '0.5rem 1rem', fontWeight: 'bold', borderLeft: '4px solid var(--maf-blue)', fontSize: '0.9rem', marginBottom: '0' }}>5. IMPORTE DEL EVENTO</h4>
                          <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', border: '1px solid var(--border-default)', borderTop: 'none' }}>

                            {/* ── TABLA DE IMPORTES ── */}
                            <div style={{ padding: '1.5rem', backgroundColor: '#fff', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)' }}>
                              <h4 style={{ margin: '0 0 1rem 0', fontSize: 'var(--text-base)', color: 'var(--text-primary)', fontWeight: '600' }}>Tabla de importes</h4>
                              <div style={{ overflowX: 'auto' }}>
                                <table className="evdp-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                                  <thead>
                                    <tr style={{ backgroundColor: 'var(--bg-accent)', color: 'var(--maf-blue)' }}>
                                      <th style={{ padding: '0.75rem', border: '1px solid var(--border-default)', textAlign: 'left', fontWeight: '600', minWidth: '150px' }}>Concepto</th>
                                      <th style={{ padding: '0.75rem', border: '1px solid var(--border-default)', textAlign: 'center', fontWeight: '600', width: '120px' }}>Moneda</th>
                                      <th style={{ padding: '0.75rem', border: '1px solid var(--border-default)', textAlign: 'center', fontWeight: '600', width: '70px' }}>Símbolo</th>
                                      <th style={{ padding: '0.75rem', border: '1px solid var(--border-default)', textAlign: 'right', fontWeight: '600', width: '130px' }}>Monto</th>
                                      <th style={{ padding: '0.75rem', border: '1px solid var(--border-default)', textAlign: 'right', fontWeight: '600', width: '100px' }}>T.C.</th>
                                      <th style={{ padding: '0.75rem', border: '1px solid var(--border-default)', textAlign: 'right', fontWeight: '600', width: '130px' }}>Monto en Soles</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {/* Helper function to get correct symbol */}
                                    {(() => {
                                      const getSimbolo = (moneda) => moneda === 'Dólares' ? '$' : moneda === 'Soles' ? 'S/' : '';

                                      const mBruta = parseComa(form.mb_monto);
                                      const tcBruta = form.mb_tc ? parseComa(form.mb_tc) : 1;
                                      const solesBruta = mBruta * tcBruta;

                                      const mRecupero = parseComa(form.mr_monto);
                                      const tcRecupero = form.mr_tc ? parseComa(form.mr_tc) : 1;
                                      const solesRecupero = mRecupero * tcRecupero;

                                      const mOtros = parseComa(form.og_monto);
                                      const tcOtros = form.og_tc ? parseComa(form.og_tc) : 1;
                                      const solesOtros = mOtros * tcOtros;

                                      const netaSoles = solesBruta + solesOtros - solesRecupero;
                                      
                                      // Sync calculated values back to state if they change? The backend actually doesn't strictly need the calculated values if we compute them, but let's assume we save them directly. We can just compute on the fly for display.
                                      // Or we can update the state inside a useEffect, but it's simpler to just calculate for UI and we can save the raw inputs. Wait, the schema has fields for soles, so we should save the calculated values too!
                                      // We will assign them in handleSubmitAnalysis or let the backend do it. We'll update the component state on change.
                                      
                                      const ogDetalleList = form.og_detalle ? JSON.parse(form.og_detalle) : [];

                                      const handleOgDetalleChange = (idx, field, value) => {
                                        const newList = [...ogDetalleList];
                                        newList[idx][field] = value;
                                        
                                        const newTotal = newList.reduce((sum, item) => sum + (parseComa(item.monto) * (item.moneda === 'Soles' ? 1 : parseComa(item.tc || '1'))), 0);
                                        
                                        setForm(prev => ({
                                          ...prev,
                                          og_detalle: JSON.stringify(newList),
                                          og_monto: formatComa(newTotal),
                                          og_moneda: 'Soles',
                                          og_simbolo: 'S/',
                                          og_tc: '1'
                                        }));
                                      };

                                      const handleOgDetalleAdd = () => {
                                        const newList = [...ogDetalleList, { concepto: '', moneda: 'Soles', simbolo: 'S/', monto: '', tc: '1' }];
                                        setForm(prev => ({ ...prev, og_detalle: JSON.stringify(newList) }));
                                      };

                                      const handleOgDetalleRemove = (idx) => {
                                        const newList = [...ogDetalleList];
                                        newList.splice(idx, 1);
                                        
                                        const newTotal = newList.reduce((sum, item) => sum + (parseComa(item.monto) * (item.moneda === 'Soles' ? 1 : parseComa(item.tc || '1'))), 0);
                                        
                                        setForm(prev => ({
                                          ...prev,
                                          og_detalle: JSON.stringify(newList),
                                          og_monto: formatComa(newTotal),
                                          og_moneda: 'Soles',
                                          og_simbolo: 'S/',
                                          og_tc: '1'
                                        }));
                                      };

                                      const renderRow = (label, pfx) => {
                                        const isOg = pfx === 'og';
                                        const isDesgloseActive = isOg && ogDetalleList.length > 0;
                                        
                                        return (
                                          <>
                                            <tr>
                                              <td style={{ padding: '0.75rem', border: '1px solid var(--border-default)', fontWeight: '500' }}>
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                                  <span>{label}</span>
                                                  {isOg && (
                                                    <button type="button" onClick={() => setShowOgDesglose(!showOgDesglose)} style={{ alignSelf: 'flex-start', fontSize: '0.75rem', padding: '0.2rem 0.5rem', cursor: 'pointer', backgroundColor: 'var(--maf-blue)', color: 'white', border: 'none', borderRadius: '4px' }}>
                                                      {showOgDesglose ? 'Ocultar Desglose' : 'Desglosar Gastos'}
                                                    </button>
                                                  )}
                                                </div>
                                              </td>
                                              <td style={{ padding: '0.5rem', border: '1px solid var(--border-default)', textAlign: 'center' }}>
                                                <select className="field-select" style={{ margin: 0, padding: '0.35rem 0.5rem', width: '100%', minWidth: '95px', cursor: 'pointer', backgroundColor: isOg ? '#e9ecef' : '#fff' }} 
                                                  disabled={isOg} value={isOg ? 'Soles' : (form[`${pfx}_moneda`] || '')} onChange={e => {
                                                  const newMoneda = e.target.value;
                                                  set(`${pfx}_moneda`, newMoneda);
                                                  if (newMoneda !== 'Otros') {
                                                    set(`${pfx}_simbolo`, getSimbolo(newMoneda));
                                                  } else {
                                                    set(`${pfx}_simbolo`, '');
                                                  }
                                                  if (newMoneda === 'Soles') set(`${pfx}_tc`, '1');
                                                }}>
                                                  <option value="">...</option>
                                                  <option value="Dólares">Dólares</option>
                                                  <option value="Soles">Soles</option>
                                                  <option value="Otros">Otros</option>
                                                </select>
                                              </td>
                                              <td style={{ padding: '0.5rem', border: '1px solid var(--border-default)', textAlign: 'center' }}>
                                                <input className="field-input" type="text" style={{ textAlign: 'center', margin: 0, padding: '0.35rem 0.5rem', width: '100%', backgroundColor: (isOg || form[`${pfx}_moneda`] !== 'Otros') ? '#e9ecef' : '#fff', fontWeight: '600' }} 
                                                  disabled={isOg || form[`${pfx}_moneda`] !== 'Otros'}
                                                  value={isOg ? 'S/' : (form[`${pfx}_moneda`] !== 'Otros' && form[`${pfx}_moneda`] ? getSimbolo(form[`${pfx}_moneda`]) : (form[`${pfx}_simbolo`] || ''))} 
                                                  onChange={e => set(`${pfx}_simbolo`, e.target.value)} />
                                              </td>
                                              <td style={{ padding: '0.5rem', border: '1px solid var(--border-default)' }}>
                                                <input className="field-input" type="text" placeholder="0.00" style={{ textAlign: 'right', margin: 0, padding: '0.35rem 0.5rem', width: '100%', backgroundColor: isDesgloseActive ? '#e9ecef' : '#fff' }}
                                                  disabled={isDesgloseActive}
                                                  value={form[`${pfx}_monto`]} onChange={e => set(`${pfx}_monto`, formatMontoInput(e.target.value))} />
                                              </td>
                                              <td style={{ padding: '0.5rem', border: '1px solid var(--border-default)' }}>
                                                <input className="field-input" type="text" placeholder="1" style={{ textAlign: 'right', margin: 0, padding: '0.35rem 0.5rem', width: '100%', backgroundColor: (isOg || form[`${pfx}_moneda`] === 'Soles') ? '#e9ecef' : '#fff' }} 
                                                  disabled={isOg || form[`${pfx}_moneda`] === 'Soles'}
                                                  value={(isOg || form[`${pfx}_moneda`] === 'Soles') ? '1' : form[`${pfx}_tc`]} onChange={e => set(`${pfx}_tc`, formatMontoInput(e.target.value))} />
                                              </td>
                                              <td style={{ padding: '0.75rem', border: '1px solid var(--border-default)', textAlign: 'right', backgroundColor: 'var(--bg-secondary)', fontWeight: '500' }}>
                                                {formatComa((parseComa(form[`${pfx}_monto`]) * ((isOg || form[`${pfx}_moneda`] === 'Soles') ? 1 : (form[`${pfx}_tc`] ? parseComa(form[`${pfx}_tc`]) : 1))))}
                                              </td>
                                            </tr>
                                            {isOg && showOgDesglose && (
                                              <tr>
                                                <td colSpan={6} style={{ padding: '1rem', backgroundColor: '#f8f9fa', border: '1px solid var(--border-default)' }}>
                                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                                    <h5 style={{ margin: 0, fontSize: '0.85rem', fontWeight: 'bold' }}>Detalle de Otros Gastos</h5>
                                                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                                                      <thead>
                                                        <tr>
                                                          <th style={{ textAlign: 'left', borderBottom: '1px solid #ccc', padding: '0.25rem' }}>Concepto</th>
                                                          <th style={{ textAlign: 'center', borderBottom: '1px solid #ccc', padding: '0.25rem', width: '110px' }}>Moneda</th>
                                                          <th style={{ textAlign: 'center', borderBottom: '1px solid #ccc', padding: '0.25rem', width: '70px' }}>Símbolo</th>
                                                          <th style={{ textAlign: 'right', borderBottom: '1px solid #ccc', padding: '0.25rem', width: '100px' }}>Monto</th>
                                                          <th style={{ textAlign: 'right', borderBottom: '1px solid #ccc', padding: '0.25rem', width: '70px' }}>T.C.</th>
                                                          <th style={{ textAlign: 'right', borderBottom: '1px solid #ccc', padding: '0.25rem', width: '110px' }}>En Soles</th>
                                                          <th style={{ width: '30px', borderBottom: '1px solid #ccc' }}></th>
                                                        </tr>
                                                      </thead>
                                                      <tbody>
                                                        {ogDetalleList.map((item, idx) => {
                                                           const isItemSoles = item.moneda === 'Soles';
                                                           const itemSimbolo = item.moneda !== 'Otros' && item.moneda ? getSimbolo(item.moneda) : (item.simbolo || '');
                                                           const itemTC = isItemSoles ? '1' : (item.tc || '1');
                                                           const itemSoles = parseComa(item.monto) * parseComa(itemTC);
                                                           return (
                                                             <tr key={idx}>
                                                                <td style={{ padding: '0.25rem', borderBottom: '1px solid #eee' }}>
                                                                  <input className="field-input" type="text" placeholder="Concepto" style={{ margin: 0, padding: '0.25rem' }} value={item.concepto} onChange={e => handleOgDetalleChange(idx, 'concepto', e.target.value)} />
                                                                </td>
                                                                <td style={{ padding: '0.25rem', borderBottom: '1px solid #eee' }}>
                                                                  <select className="field-select" style={{ margin: 0, padding: '0.25rem 1.5rem 0.25rem 0.5rem', width: '100%', minWidth: '100px' }} value={item.moneda || 'Soles'} onChange={e => {
                                                                    const val = e.target.value;
                                                                    handleOgDetalleChange(idx, 'moneda', val);
                                                                    if (val !== 'Otros') {
                                                                      handleOgDetalleChange(idx, 'simbolo', getSimbolo(val));
                                                                    } else {
                                                                      handleOgDetalleChange(idx, 'simbolo', '');
                                                                    }
                                                                    if (val === 'Soles') handleOgDetalleChange(idx, 'tc', '1');
                                                                  }}>
                                                                    <option value="Soles">Soles</option>
                                                                    <option value="Dólares">Dólares</option>
                                                                    <option value="Otros">Otros</option>
                                                                  </select>
                                                                </td>
                                                                <td style={{ padding: '0.25rem', borderBottom: '1px solid #eee' }}>
                                                                  <input className="field-input" type="text" style={{ margin: 0, padding: '0.25rem', textAlign: 'center', backgroundColor: item.moneda === 'Otros' ? '#fff' : '#e9ecef' }} disabled={item.moneda !== 'Otros'} value={itemSimbolo} onChange={e => handleOgDetalleChange(idx, 'simbolo', e.target.value)} />
                                                                </td>
                                                                <td style={{ padding: '0.25rem', borderBottom: '1px solid #eee' }}>
                                                                  <input className="field-input" type="text" placeholder="0.00" style={{ margin: 0, padding: '0.25rem', textAlign: 'right' }} value={item.monto} onChange={e => handleOgDetalleChange(idx, 'monto', formatMontoInput(e.target.value))} />
                                                                </td>
                                                                <td style={{ padding: '0.25rem', borderBottom: '1px solid #eee' }}>
                                                                  <input className="field-input" type="text" placeholder="1" style={{ margin: 0, padding: '0.25rem', textAlign: 'right', backgroundColor: isItemSoles ? '#e9ecef' : '#fff' }} disabled={isItemSoles} value={itemTC} onChange={e => handleOgDetalleChange(idx, 'tc', formatMontoInput(e.target.value))} />
                                                                </td>
                                                                <td style={{ padding: '0.25rem', borderBottom: '1px solid #eee', textAlign: 'right', fontWeight: 'bold' }}>
                                                                  {formatComa(itemSoles)}
                                                                </td>
                                                                <td style={{ padding: '0.25rem', borderBottom: '1px solid #eee', textAlign: 'center' }}>
                                                                  <button type="button" onClick={() => handleOgDetalleRemove(idx)} style={{ color: 'red', border: 'none', background: 'transparent', cursor: 'pointer', fontWeight: 'bold' }} title="Eliminar fila">X</button>
                                                                </td>
                                                             </tr>
                                                           );
                                                        })}
                                                      </tbody>
                                                    </table>
                                                    <button type="button" onClick={handleOgDetalleAdd} style={{ alignSelf: 'flex-start', fontSize: '0.75rem', padding: '0.2rem 0.5rem', cursor: 'pointer', border: '1px solid var(--maf-blue)', background: 'transparent', color: 'var(--maf-blue)', borderRadius: '4px', marginTop: '0.5rem' }}>+ Agregar Fila</button>
                                                  </div>
                                                </td>
                                              </tr>
                                            )}
                                          </>
                                        );
                                      };

                                      return (
                                        <>
                                          {renderRow("Monto Pérdida Bruta", "mb")}
                                          {renderRow("Monto Recupero", "mr")}
                                          {renderRow("Otros gastos", "og")}
                                          <tr>
                                            <td style={{ padding: '0.75rem 1rem', border: '1px solid var(--border-default)', fontWeight: 'bold', backgroundColor: 'var(--bg-accent)', color: 'var(--maf-blue)' }} colSpan={5}>Monto Pérdida Neta Total (S/.)</td>
                                            <td style={{ padding: '0.75rem', border: '1px solid var(--border-default)', textAlign: 'right', fontWeight: 'bold', backgroundColor: 'var(--bg-accent)', color: 'var(--maf-red)', fontSize: '1.1rem' }}>
                                              {formatComa(netaSoles)}
                                            </td>
                                          </tr>
                                        </>
                                      );
                                    })()}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                            {/* ── FIN TABLA DE IMPORTES ── */}

                            {/* ── CUENTA CONTABLE ASOCIADA ── */}
                            <div style={{ gridColumn: '1 / -1', margin: '0 0 1rem 0', padding: '1.5rem', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)' }}>
                              <h4 style={{ margin: '0 0 1.5rem 0', fontSize: 'var(--text-base)', color: 'var(--text-primary)', fontWeight: '600', textTransform: 'uppercase' }}>Cuenta Contable Asociada</h4>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
                                <div className="field-group">
                                  <label className="field-label">Nombre de la Cta. Contable</label>
                                  <select className="field-select" value={form.nombre_cta_contable || ''} onChange={e => {
                                    const cta = CUENTAS_CONTABLES.find(c => c.nombre === e.target.value);
                                    setForm(prev => ({ ...prev, nombre_cta_contable: e.target.value, cta_contable: cta ? cta.cuenta : '' }));
                                  }}>
                                    <option value="">Selecciona...</option>
                                    {CUENTAS_CONTABLES.map(c => <option key={c.nombre} value={c.nombre}>{c.nombre}</option>)}
                                  </select>
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: GRID_2, gap: '1rem' }}>
                                  <div className="field-group">
                                    <label className="field-label">Cta. Contable</label>
                                    <input className="field-input field-input--disabled" type="text" value={form.cta_contable || ''} disabled />
                                  </div>
                                  <div className="field-group">
                                    <label className="field-label">Fecha contable</label>
                                    <input className="field-input" type="date" max={`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`} value={form.fecha_contable || ''} onChange={e => set('fecha_contable', e.target.value)} />
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                        {/* ── FIN CUENTA CONTABLE ── */}

                        {/* SECCIÓN VI - PROCESO DE RECUPERACIÓN */}
                        <div style={{ marginBottom: '2rem' }}>
                          <h4 style={{ backgroundColor: 'var(--bg-accent)', color: 'var(--maf-blue)', padding: '0.5rem 1rem', fontWeight: 'bold', borderLeft: '4px solid var(--maf-blue)', fontSize: '0.9rem', marginBottom: '0' }}>6. PROCESO DE RECUPERACIÓN</h4>
                          <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', border: '1px solid var(--border-default)', borderTop: 'none' }}>
                            <div className="field-group" style={{ maxWidth: '400px' }}>
                              <label className="field-label">Estado del evento</label>
                              <select className="field-select" value={form.estado_evento || ''} onChange={e => set('estado_evento', e.target.value)}>
                                <option value="">Selecciona estado...</option>
                                <option value="Abierto">Abierto</option>
                                <option value="Cerrado">Cerrado</option>
                              </select>
                            </div>

                            {form.estado_evento === 'Abierto' && (
                              <div className="field-group">
                                <label className="field-label">De presentarse en estado "abierto", describir el proceso de recupero</label>
                                <textarea className="field-textarea" rows={4} style={{ resize: 'vertical', minHeight: '100px' }} value={form.descripcion_recupero || ''} onChange={e => set('descripcion_recupero', e.target.value)} />
                              </div>
                            )}
                          </div>
                        </div>

                        {/* SECCIÓN VII */}
                        <div style={{ marginBottom: '2rem' }}>
                          <h4 style={{ backgroundColor: 'var(--bg-accent)', color: 'var(--maf-blue)', padding: '0.5rem 1rem', fontWeight: 'bold', borderLeft: '4px solid var(--maf-blue)', fontSize: '0.9rem', marginBottom: '0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ fontSize: '1.1rem' }}>⚠️</span> 7. IDENTIFICACIÓN DE RIESGOS
                          </h4>
                          <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', border: '1px solid var(--border-default)', borderTop: 'none' }}>
                            <div style={{ padding: '0.75rem 1rem', backgroundColor: '#fff3cd', color: '#856404', borderRadius: '4px', borderLeft: '4px solid #ffeeba', fontSize: '0.85rem', fontWeight: '500' }}>
                              Nota: Los siguientes campos deben ser llenados por el personal de riesgos
                            </div>
                            
                            <div style={{ display: 'grid', gridTemplateColumns: GRID_2, gap: '1.5rem' }}>
                              <div className="field-group">
                                <label className="field-label">Código de riesgo</label>
                                <input className="field-input" type="text" placeholder="Ej: RSK00066" value={form.codigo_riesgo || ''} onChange={e => set('codigo_riesgo', e.target.value)} style={{ fontFamily: 'monospace', textTransform: 'uppercase' }} />
                              </div>

                              <div className="field-group">
                                <label className="field-label">Tipo de afectación</label>
                                <select className="field-select" value={form.tipo_afectacion_riesgo || ''} onChange={e => set('tipo_afectacion_riesgo', e.target.value)}>
                                  <option value="">Selecciona...</option>
                                  <option value="Simple">Simple</option>
                                  <option value="Múltiple">Múltiple</option>
                                </select>
                              </div>

                              <div className="field-group" style={{ gridColumn: '1 / -1' }}>
                                <label className="field-label">Nivel de exposición residual del riesgo</label>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.5rem' }}>
                                  {['Bajo', 'Medio', 'Alto', 'Extremo'].map(nivel => (
                                    <label key={nivel} style={{ 
                                      cursor: 'pointer', 
                                      padding: '0.6rem 1.5rem',
                                      minHeight: '44px',
                                      display: 'inline-flex',
                                      alignItems: 'center', 
                                      borderRadius: '6px', 
                                      border: form.nivel_exposicion === nivel ? `2px solid ${nivel === 'Bajo' ? '#218838' : nivel === 'Medio' ? '#e0a800' : nivel === 'Alto' ? '#e8590c' : '#c82333'}` : '1px solid var(--border-default)',
                                      backgroundColor: form.nivel_exposicion === nivel ? (nivel === 'Bajo' ? '#28a745' : nivel === 'Medio' ? '#ffc107' : nivel === 'Alto' ? '#fd7e14' : '#dc3545') : '#f8f9fa',
                                      color: form.nivel_exposicion === nivel ? (nivel === 'Medio' ? '#000' : '#fff') : 'var(--text-secondary)',
                                      fontWeight: form.nivel_exposicion === nivel ? 'bold' : '500',
                                      transition: 'all 0.2s'
                                    }}>
                                      <input 
                                        type="radio" 
                                        name="nivel_exposicion" 
                                        value={nivel} 
                                        checked={form.nivel_exposicion === nivel} 
                                        onChange={e => set('nivel_exposicion', e.target.value)} 
                                        style={{ display: 'none' }} 
                                      />
                                      {nivel}
                                    </label>
                                  ))}
                                </div>
                              </div>
                            </div>
                            
                          </div>
                        </div>

                        <PlanAccionSection form={form} set={set} />

                        <div data-html2canvas-ignore="true" style={{ marginTop: '1rem', borderTop: '1px solid var(--border-default)', paddingTop: '1.5rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '1rem' }}>
                          <button type="button" className="btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', opacity: isFormComplete ? 1 : 0.4, cursor: isFormComplete ? 'pointer' : 'not-allowed', color: '#107c41', borderColor: '#107c41' }} onClick={isFormComplete ? handleGenerateExcel : undefined} disabled={!isFormComplete} title={!isFormComplete ? 'Completa todos los campos obligatorios para generar el Excel' : ''}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="17"/><line x1="16" y1="13" x2="8" y2="17"/></svg>
                            Generar Excel
                          </button>
                          <button type="button" className="btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', opacity: isFormComplete ? 1 : 0.4, cursor: isFormComplete ? 'pointer' : 'not-allowed' }} onClick={isFormComplete ? handleGeneratePDF : undefined} disabled={!isFormComplete} title={!isFormComplete ? 'Completa todos los campos obligatorios para generar el PDF' : ''}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                            Generar PDF
                          </button>
                          <DraftIndicator status={draftStatus} />
                          <button type="submit" className="btn-submit">Guardar Análisis</button>
                        </div>
                      </div>
                  )}

                    </form>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  // ── VISTA DE LISTADO GENERAL ──
  return (
    <Layout title="Revisión RO" subtitle="Bandeja centralizada de incidentes para su evaluación por el equipo de Riesgo Operacional.">
      <div className="animate-in">
        {loading ? (
          <div className="empty-state">
            <div className="btn-spinner" style={{ borderColor: 'var(--bg-primary)', borderTopColor: 'transparent', margin: '0 auto 1rem', width: '24px', height: '24px' }} />
            <p>Cargando bandeja...</p>
          </div>
        ) : events.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state__icon"> inbox </div>
            <div className="empty-state__title">Bandeja vacía</div>
            <div className="empty-state__sub">No se han registrado eventos en el sistema.</div>
          </div>
        ) : (
          <div className="evdp-table-wrap">
            <table className="evdp-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Fecha Reg.</th>
                  <th>Usuario</th>
                  <th>Proceso Afectado</th>
                  <th>Revisión</th>
                  <th>Estado Final</th>
                </tr>
              </thead>
              <tbody>
                {events.map(ev => (
                  <tr key={ev.codigo} onClick={() => navigate(`/evdp/revision?codigo=${ev.codigo}`)} className="clickable">
                    <td><span className="evdp-code">{ev.codigo}</span></td>
                    <td>{formatDate(ev.fecha_registro).split(' ')[0]}</td>
                    <td style={{ fontWeight: 'var(--font-medium)' }}>{ev.usuario}</td>
                    <td>{ev.proceso_afectado}</td>
                    <td><StatusBadge status={ev.estado_revision} /></td>
                    <td>{ev.estado_final || '-'}</td>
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

export default EVDPRevision;
