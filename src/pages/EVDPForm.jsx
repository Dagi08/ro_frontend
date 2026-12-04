/**
 * EVDPForm.jsx — Formulario Evento de Pérdida (EVDP)
 * Disponible para usuarios y administradores.
 */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Layout } from '../components/Layout.jsx';
import { PROCESOS_RO, AREAS_UNIDADES } from '../constants/roData.js';
import '../styles/evdp.styles.css';


// Rejilla de hasta 2 columnas que colapsa a 1 en pantallas angostas (sin desborde)
const GRID_2 = 'repeat(auto-fit, minmax(min(100%, max(240px, calc(50% - 1rem))), 1fr))';

const API = `http://${window.location.hostname}:8003`;

const MACROPROCESOS = Array.from(new Set(PROCESOS_RO.map(p => p.macro)));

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

const getLocalToday = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};
const today = getLocalToday();

const initialForm = {
  fecha_ocurrencia:  today,
  fecha_deteccion:   today,
  area_unidad:       '',
  unidad:            '',
  macroproceso_afectado: '',
  proceso_afectado:  '',
  descripcion_corta: '',
  descripcion:       '',
  impacto_economico: '',
  contacto_nombre:   '',
  contacto_area:     '',
  adjuntos_nota:     '',
};

export function EVDPForm() {
  const navigate  = useNavigate();
  const token     = sessionStorage.getItem('maf_token');
  const fullName  = sessionStorage.getItem('maf_fullname') || '';
  const username  = sessionStorage.getItem('maf_usuario')  || '';
  const now       = new Date().toLocaleString('es-PE');

  const [form,     setForm]     = useState(initialForm);
  const [errors,   setErrors]   = useState({});
  const [loading,  setLoading]  = useState(false);
  const [files,    setFiles]    = useState([]);
  const [areas,    setAreas]    = useState(Object.keys(AREAS_UNIDADES));
  const [unidades, setUnidades] = useState([]);
  const [step,     setStep]     = useState(1);
  const [montos,   setMontos]   = useState([{ id: Date.now(), moneda: 'Soles', monto: '', otro: '', concepto: '' }]);

  // Cuando cambia el área, actualizamos la lista de unidades disponibles
  useEffect(() => {
    if (form.area_unidad && AREAS_UNIDADES[form.area_unidad]) {
      setUnidades(AREAS_UNIDADES[form.area_unidad]);
    } else {
      setUnidades([]);
    }
  }, [form.area_unidad]);

  const set = (field, value) => {
    setForm(f => ({ ...f, [field]: value }));
    setErrors(e => ({ ...e, [field]: '' }));
  };

  const handleFileChange = (e) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    }
  };

  const validateStep = (s) => {
    const e = {};
    if (s === 1) {
      if (!form.fecha_ocurrencia)  e.fecha_ocurrencia  = 'Requerido';
      if (!form.fecha_deteccion)   e.fecha_deteccion   = 'Requerido';
      if (form.fecha_ocurrencia && form.fecha_ocurrencia > today) {
        e.fecha_ocurrencia = 'No puede ser fecha futura';
      }
      if (form.fecha_deteccion && form.fecha_deteccion > today) {
        e.fecha_deteccion = 'No puede ser fecha futura';
      }
      if (form.fecha_ocurrencia && form.fecha_deteccion) {
        if (new Date(form.fecha_deteccion) < new Date(form.fecha_ocurrencia)) {
          e.fecha_deteccion = 'Debe ser mayor o igual a la ocurrencia';
        }
      }
      if (!form.area_unidad.trim())      e.area_unidad           = 'Requerido';
      if (!form.unidad.trim())           e.unidad                = 'Selecciona una unidad';
      if (!form.macroproceso_afectado)   e.macroproceso_afectado = 'Selecciona un macroproceso';
      if (!form.proceso_afectado)        e.proceso_afectado      = 'Selecciona un proceso';
    } else if (s === 2) {
      if (!form.descripcion_corta.trim()) e.descripcion_corta = 'Describe brevemente el incidente';
      if (!form.descripcion.trim())       e.descripcion       = 'Describe detalladamente el incidente';
    } else if (s === 3) {
      if (!form.impacto_economico) {
        e.impacto_economico = 'Selecciona una opción';
      } else if (form.impacto_economico === 'Sí') {
        const validMontos = montos.some(m => m.monto.trim() !== '');
        if (!validMontos) {
          e.impacto_economico = 'Debes agregar al menos un monto válido';
        } else if (montos.some(m => m.monto.trim() !== '' && !m.concepto.trim())) {
          e.impacto_economico = 'Debes indicar el Concepto de cada monto ingresado';
        }
      }
    } else if (s === 4) {
      if (!form.contacto_nombre.trim()) e.contacto_nombre = 'Requerido';
      if (!form.contacto_area.trim())   e.contacto_area   = 'Requerido';
    }
    return e;
  };

  const handleNext = () => {
    const errs = validateStep(step);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      toast.error('Completa los campos obligatorios para continuar.');
    } else {
      setErrors({});
      setStep(s => s + 1);
    }
  };

  const handlePrev = () => {
    setStep(s => s - 1);
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    
    // Si presiona ENTER en pasos anteriores al final, avanzar al siguiente paso
    if (step < 4) {
      handleNext();
      return;
    }

    // Validar todos los pasos en caso haya quedado algo pendiente por navegación anómala
    const errs = { ...validateStep(1), ...validateStep(2), ...validateStep(3), ...validateStep(4) };
    
    if (Object.keys(errs).length) {
      setErrors(errs);
      toast.error('Hay campos incompletos. Revisa los pasos resaltados.');
      
      // Auto-regresar al primer paso que tenga errores
      if (errs.fecha_ocurrencia || errs.fecha_deteccion || errs.area_unidad || errs.unidad || errs.macroproceso_afectado || errs.proceso_afectado) {
        setStep(1);
      } else if (errs.descripcion_corta || errs.descripcion) {
        setStep(2);
      } else if (errs.impacto_economico) {
        setStep(3);
      } else {
        setStep(4);
      }
      return;
    }

    // Preparar el campo monto_estimado agrupando la lista dinámica
    let monto_final = '';
    if (form.impacto_economico === 'Sí') {
      monto_final = montos
        .filter(m => m.monto.trim() !== '')
        .map(m => {
          const mon = m.moneda === 'Otro' && m.otro.trim() ? m.otro.trim() : m.moneda;
          const conc = m.concepto.trim() ? ` (${m.concepto.trim()})` : '';
          return `${mon}: ${m.monto}${conc}`;
        })
        .join(' | ');
    }

    const payload = { 
      ...form, 
      monto_estimado: monto_final,
      contacto: `${form.contacto_nombre} | ${form.contacto_area}`
    };

    setLoading(true);
    const tid = toast.loading('Registrando evento…');
    try {
      // 1. Crear el evento base
      const res  = await fetch(`${API}/evdp/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization:  `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Error al registrar');

      // 2. Subir los archivos si los hay
      if (files.length > 0) {
        toast.loading('Subiendo archivos...', { id: tid });
        for (const file of files) {
          const formData = new FormData();
          formData.append('file', file);
          const uploadRes = await fetch(`${API}/evdp/${data.codigo}/upload`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
            },
            body: formData,
          });
          if (!uploadRes.ok) {
            console.error('Error al subir archivo', file.name);
          }
        }
      }

      toast.success(`Evento registrado: ${data.codigo}`, {
        id: tid,
        description: 'El equipo de Riesgo Operacional revisará tu solicitud.',
      });
      setTimeout(() => navigate('/evdp/mis-eventos'), 1200);
    } catch (err) {
      toast.error('No se pudo registrar el evento', { id: tid, description: err.message });
    } finally {
      setLoading(false);
    }
  };

  const procesosFiltrados = PROCESOS_RO.filter(p => p.macro === form.macroproceso_afectado);

  return (
    <Layout title="Registrar Evento de Pérdida" subtitle="Complete todos los campos obligatorios (*) y envíe el formulario al equipo de Riesgo Operacional.">
      <div className="animate-in" style={{ maxWidth: '850px', margin: '0 auto', width: '100%' }}>

        {/* Progress Bar (dinámico) */}
        <div className="form-progress">
          <div className={`progress-step ${step >= 1 ? 'active' : ''}`}><span className="progress-step__num">1</span> Datos</div>
          <div className={`progress-separator ${step >= 2 ? 'active' : ''}`} />
          <div className={`progress-step ${step >= 2 ? 'active' : ''}`}><span className="progress-step__num">2</span> Descripción</div>
          <div className={`progress-separator ${step >= 3 ? 'active' : ''}`} />
          <div className={`progress-step ${step >= 3 ? 'active' : ''}`}><span className="progress-step__num">3</span> Impacto</div>
          <div className={`progress-separator ${step >= 4 ? 'active' : ''}`} />
          <div className={`progress-step ${step >= 4 ? 'active' : ''}`}><span className="progress-step__num">4</span> Evidencia</div>
        </div>

        {/* Auto-capturado */}
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
          <span className="badge badge--gray" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
            {fullName || username}
          </span>
          <span className="badge badge--gray" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
            {now}
          </span>
        </div>

        <div className="evdp-form">

          {/* ── Paso 1: Datos Generales ── */}
          {step === 1 && (
            <div className="form-section">
              <div className="form-section__header">
                <span className="form-section__title">1. Datos Generales del Incidente</span>
              </div>
              <div className="form-section__body">

                <div className="field-group">
                  <label className="field-label field-label--required">Fecha Ocurrencia</label>
                  <input className={`field-input${errors.fecha_ocurrencia ? ' field-input--error' : ''}`}
                    type="date" max={today} value={form.fecha_ocurrencia}
                    onChange={e => set('fecha_ocurrencia', e.target.value)} />
                  {errors.fecha_ocurrencia && <span className="field-error">{errors.fecha_ocurrencia}</span>}
                </div>

                <div className="field-group">
                  <label className="field-label field-label--required">Fecha Descubrimiento</label>
                  <input className={`field-input${errors.fecha_deteccion ? ' field-input--error' : ''}`}
                    type="date" max={today} value={form.fecha_deteccion}
                    onChange={e => set('fecha_deteccion', e.target.value)} />
                  {errors.fecha_deteccion && <span className="field-error">{errors.fecha_deteccion}</span>}
                </div>

                <div className="field-group">
                  <label className="field-label">Apellidos y Nombres</label>
                  <input className="field-input field-input--disabled"
                    type="text" value={fullName || username} disabled />
                </div>

                <div className="field-group">
                  <label className="field-label field-label--required">Macroproceso afectado</label>
                  <select className={`field-select${errors.macroproceso_afectado ? ' field-select--error' : ''}`}
                    value={form.macroproceso_afectado} onChange={e => { set('macroproceso_afectado', e.target.value); set('proceso_afectado', ''); }}>
                    <option value="">Selecciona un macroproceso…</option>
                    {MACROPROCESOS.map(m => {
                      const cleanLabel = m.replace(/^[A-Z0-9]+\.\s*/, '');
                      return <option key={m} value={m}>{cleanLabel}</option>;
                    })}
                  </select>
                  {errors.macroproceso_afectado && <span className="field-error">{errors.macroproceso_afectado}</span>}
                </div>

                <div className="field-group">
                  <label className="field-label field-label--required">Proceso afectado</label>
                  <select className={`field-select${errors.proceso_afectado ? ' field-select--error' : ''}`}
                    value={form.proceso_afectado}
                    onChange={e => set('proceso_afectado', e.target.value)}
                    disabled={!form.macroproceso_afectado}
                  >
                    <option value="">{form.macroproceso_afectado ? 'Selecciona un proceso…' : 'Primero selecciona un macroproceso'}</option>
                    {procesosFiltrados.map(p => {
                      const cleanLabel = p.proceso.replace(/^[A-Z0-9.]+\.\s*/, '');
                      return <option key={p.proceso} value={p.proceso}>{cleanLabel}</option>;
                    })}
                  </select>
                  {errors.proceso_afectado && <span className="field-error">{errors.proceso_afectado}</span>}
                </div>

                <div className="field-group">
                  <label className="field-label field-label--required">Área a la que pertenece</label>
                  <select className={`field-select${errors.area_unidad ? ' field-select--error' : ''}`}
                    value={form.area_unidad} onChange={e => { set('area_unidad', e.target.value); set('unidad', ''); }}>
                    <option value="">Selecciona el área…</option>
                    {areas.map(a => <option key={a} value={a}>{a}</option>)}
                  </select>
                  {errors.area_unidad && <span className="field-error">{errors.area_unidad}</span>}
                </div>

                <div className="field-group">
                  <label className="field-label field-label--required">Unidad</label>
                  <select className={`field-select${errors.unidad ? ' field-select--error' : ''}`}
                    value={form.unidad} 
                    onChange={e => set('unidad', e.target.value)}
                    disabled={!form.area_unidad}
                  >
                    <option value="">{form.area_unidad ? 'Selecciona una unidad…' : 'Primero selecciona un área'}</option>
                    {unidades.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                  {errors.unidad && <span className="field-error">{errors.unidad}</span>}
                </div>

              </div>
            </div>
          )}

          {/* ── Paso 2: Descripción ── */}
          {step === 2 && (
            <div className="form-section">
              <div className="form-section__header">
                <span className="form-section__title">2. Descripción del Evento</span>
              </div>
              <div className="form-section__body form-section__body--full">

                <div className="field-group">
                  <label className="field-label field-label--required">Descripción corta del incidente</label>
                  <input className={`field-input${errors.descripcion_corta ? ' field-input--error' : ''}`}
                    type="text" placeholder="Resumen breve del evento…"
                    value={form.descripcion_corta} onChange={e => set('descripcion_corta', e.target.value)} />
                  {errors.descripcion_corta && <span className="field-error">{errors.descripcion_corta}</span>}
                </div>

                <div className="field-group">
                  <label className="field-label field-label--required">Descripción larga del incidente</label>
                  <textarea className={`field-textarea${errors.descripcion ? ' field-textarea--error' : ''}`}
                    rows={5} placeholder="Describe detalladamente qué ocurrió, cómo se detectó y cuál fue el impacto inicial…"
                    value={form.descripcion} onChange={e => set('descripcion', e.target.value)} />
                  {errors.descripcion && <span className="field-error">{errors.descripcion}</span>}
                </div>

              </div>
            </div>
          )}

          {/* ── Paso 3: Impacto ── */}
          {step === 3 && (
            <div className="form-section">
              <div className="form-section__header">
                <span className="form-section__title">3. Impacto Preliminar</span>
              </div>
              <div className="form-section__body">

                <div className="field-group col-span-2">
                  <label className="field-label field-label--required">¿Se generó impacto económico?</label>
                  <div className="radio-group">
                    {['Sí', 'No', 'Por determinar'].map(opt => (
                      <label key={opt} className="radio-option">
                        <input type="radio" name="impacto_economico" value={opt}
                          checked={form.impacto_economico === opt}
                          onChange={() => set('impacto_economico', opt)} />
                        {opt}
                      </label>
                    ))}
                  </div>
                  {errors.impacto_economico && <span className="field-error">{errors.impacto_economico}</span>}
                </div>

                {form.impacto_economico === 'Sí' && (
                  <div className="field-group col-span-2">
                    <label className="field-label">Montos estimados</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {montos.map((m, i) => (
                        <div key={m.id} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'flex-start' }}>
                          <select className="field-select" style={{ width: '150px', maxWidth: '100%' }}
                            value={m.moneda} onChange={e => {
                              const newMontos = [...montos];
                              newMontos[i].moneda = e.target.value;
                              setMontos(newMontos);
                            }}>
                            <option value="Soles">Soles</option>
                            <option value="Dólares">Dólares</option>
                            <option value="Otro">Otro...</option>
                          </select>
                          
                          {m.moneda === 'Otro' && (
                            <input className="field-input" type="text" placeholder="Moneda" style={{ width: '120px' }}
                              value={m.otro} onChange={e => {
                                const newMontos = [...montos];
                                newMontos[i].otro = e.target.value;
                                setMontos(newMontos);
                              }} />
                          )}
                          
                          <input className="field-input" type="text" inputMode="decimal" style={{ flex: 1, minWidth: '100px' }}
                            placeholder="Monto" value={m.monto}
                            onChange={e => {
                              const newMontos = [...montos];
                              newMontos[i].monto = formatMontoInput(e.target.value);
                              setMontos(newMontos);
                            }} />

                          <input className={`field-input${errors.impacto_economico && m.monto.trim() !== '' && !m.concepto.trim() ? ' field-input--error' : ''}`} type="text" placeholder="Concepto (Ej: Multa) *" style={{ flex: 2, minWidth: '150px' }}
                            value={m.concepto} onChange={e => {
                              const newMontos = [...montos];
                              newMontos[i].concepto = e.target.value;
                              setMontos(newMontos);
                            }} />

                          {montos.length > 1 && (
                            <button type="button" className="btn-secondary" style={{ padding: '0.6rem' }}
                              onClick={() => setMontos(montos.filter(item => item.id !== m.id))}>
                              ❌
                            </button>
                          )}
                        </div>
                      ))}
                      <button type="button" className="btn-secondary" style={{ width: 'fit-content' }}
                        onClick={() => setMontos([...montos, { id: Date.now(), moneda: 'Soles', monto: '', otro: '', concepto: '' }])}>
                        + Agregar otro monto
                      </button>
                    </div>
                  </div>
                )}

              </div>
            </div>
          )}

          {/* ── Paso 4: Evidencia ── */}
          {step === 4 && (
            <div className="form-section">
              <div className="form-section__header">
                <span className="form-section__title">4. Evidencia y Soporte</span>
              </div>
              <div className="form-section__body form-section__body--full">

                <div style={{ display: 'grid', gridTemplateColumns: GRID_2, gap: '1rem' }}>
                  <div className="field-group">
                    <label className="field-label field-label--required">Nombre del contacto</label>
                    <input className={`field-input${errors.contacto_nombre ? ' field-input--error' : ''}`}
                      type="text" placeholder="Ej: Juan Pérez"
                      value={form.contacto_nombre} onChange={e => set('contacto_nombre', e.target.value)} />
                    {errors.contacto_nombre && <span className="field-error">{errors.contacto_nombre}</span>}
                  </div>

                  <div className="field-group">
                    <label className="field-label field-label--required">Área del contacto</label>
                    <input className={`field-input${errors.contacto_area ? ' field-input--error' : ''}`}
                      type="text" placeholder="Ej: Finanzas"
                      value={form.contacto_area} onChange={e => set('contacto_area', e.target.value)} />
                    {errors.contacto_area && <span className="field-error">{errors.contacto_area}</span>}
                  </div>
                </div>

                <div className="field-group" style={{ marginTop: '1rem' }}>
                  <label className="field-label">Archivos adjuntos (Imágenes o PDFs)</label>
                  <input
                    type="file"
                    multiple
                    accept="image/*,.pdf"
                    className="field-input"
                    style={{ padding: '0.4rem', height: 'auto', cursor: 'pointer' }}
                    onChange={handleFileChange}
                  />
                  {files.length > 0 && (
                    <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      {files.map((f, i) => (
                        <span key={i} style={{ fontSize: 'var(--text-xs)', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                          {f.name} ({(f.size / 1024).toFixed(1)} KB)
                        </span>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            </div>
          )}

          {/* ── Acciones ── */}
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
            {step > 1 && (
              <button type="button" className="btn-secondary" onClick={handlePrev} disabled={loading}>
                ← Anterior
              </button>
            )}
            
            {step < 4 ? (
              <button type="button" className="btn-submit" onClick={handleNext}>
                Siguiente →
              </button>
            ) : (
              <button type="button" className="btn-submit" onClick={handleSubmit} disabled={loading}>
                {loading
                  ? <><div className="btn-spinner" /> Enviando...</>
                  : 'Enviar al equipo RO'}
              </button>
            )}
          </div>

        </div>
      </div>
    </Layout>
  );
}

export default EVDPForm;
