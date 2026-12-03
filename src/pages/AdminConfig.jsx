import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Layout } from '../components/Layout.jsx';
import { Button } from '../components/Button.jsx';
import { Input } from '../components/Input.jsx';

const API = `http://${window.location.hostname}:8003`;

export function AdminConfig() {
  const token = sessionStorage.getItem('maf_token');
  const [areas, setAreas] = useState([]);
  const [newArea, setNewArea] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchAreas = async () => {
    try {
      const res = await fetch(`${API}/config/areas`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setAreas(data);
      } else {
        toast.error('Error al cargar áreas');
      }
    } catch (err) {
      toast.error('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAreas();
  }, [token]);

  const saveAreas = async (updatedAreas) => {
    try {
      const res = await fetch(`${API}/config/areas`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ areas: updatedAreas })
      });
      if (!res.ok) throw new Error('Error al guardar');
      setAreas(updatedAreas);
      toast.success('Áreas guardadas correctamente');
    } catch (err) {
      toast.error('Error al guardar las áreas');
    }
  };

  const handleAddArea = (e) => {
    e.preventDefault();
    const area = newArea.trim();
    if (!area) return;
    if (areas.includes(area)) {
      toast.error('El área ya existe');
      return;
    }
    saveAreas([...areas, area]);
    setNewArea('');
  };

  const handleDeleteArea = (areaToRemove) => {
    if (!window.confirm(`¿Estás seguro de eliminar el área "${areaToRemove}"?`)) return;
    saveAreas(areas.filter(a => a !== areaToRemove));
  };

  return (
    <Layout title="Configuración del Sistema" subtitle="Administra las listas y catálogos de la plataforma.">
      <div className="animate-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem', maxWidth: '600px' }}>
        
        <div className="maf-card">
          <div className="maf-card__header">
            <h3 className="maf-card__title">Gestión de Áreas</h3>
          </div>
          <div className="maf-card__body">
            <form onSubmit={handleAddArea} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
              <div style={{ flex: 1 }}>
                <Input
                  value={newArea}
                  onChange={(e) => setNewArea(e.target.value)}
                  placeholder="Escribe el nombre de la nueva área..."
                />
              </div>
              <Button type="submit" variant="primary">Agregar</Button>
            </form>

            {loading ? (
              <p>Cargando áreas...</p>
            ) : areas.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No hay áreas registradas.</p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {areas.map(area => (
                  <li key={area} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', background: 'var(--bg-muted)', borderRadius: 'var(--radius-md)' }}>
                    <span>{area}</span>
                    <button 
                      onClick={() => handleDeleteArea(area)}
                      style={{ background: 'transparent', border: 'none', color: 'var(--status-danger)', cursor: 'pointer', padding: '0.25rem' }}
                      title="Eliminar área"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

      </div>
    </Layout>
  );
}

export default AdminConfig;
