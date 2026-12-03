import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Layout } from '../components/Layout';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Modal } from '../components/Modal';
import '../styles/admin-usuarios.css';

export default function AdminUsuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal state for password reset
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [isResetting, setIsResetting] = useState(false);

  const fetchUsuarios = async () => {
    setIsLoading(true);
    try {
      const token = sessionStorage.getItem('maf_token');
      const res = await fetch(`http://${window.location.hostname}:8003/usuarios`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Error al cargar usuarios');
      const data = await res.json();
      setUsuarios(data);
    } catch (err) {
      toast.error('No se pudieron cargar los usuarios');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsuarios();
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    try {
      const token = sessionStorage.getItem('maf_token');
      const res = await fetch(`http://${window.location.hostname}:8003/usuarios/${userId}/rol`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ rol: newRole })
      });
      
      if (!res.ok) throw new Error('Error al cambiar rol');
      toast.success('Rol actualizado correctamente');
      
      // Update local state
      setUsuarios(prev => prev.map(u => u.id_usuario === userId ? { ...u, rol: newRole } : u));
    } catch (err) {
      toast.error('Error al actualizar el rol');
    }
  };

  const confirmResetPassword = (usuario) => {
    setSelectedUser(usuario);
    setResetModalOpen(true);
  };

  const handleResetPassword = async () => {
    if (!selectedUser) return;
    setIsResetting(true);
    try {
      const token = sessionStorage.getItem('maf_token');
      const res = await fetch(`http://${window.location.hostname}:8003/usuarios/${selectedUser.id_usuario}/reset-password`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!res.ok) throw new Error('Error al restablecer contraseña');
      toast.success(`Contraseña de ${selectedUser.nombre_completo} restablecida a la genérica.`);
      
      // Update local state to reflect requiere_cambio_clave = true
      setUsuarios(prev => prev.map(u => 
        u.id_usuario === selectedUser.id_usuario 
          ? { ...u, requiere_cambio_clave: true } 
          : u
      ));
    } catch (err) {
      toast.error('Error al restablecer la contraseña');
    } finally {
      setIsResetting(false);
      setResetModalOpen(false);
      setSelectedUser(null);
    }
  };

  const filteredUsuarios = usuarios.filter(u => {
    const nombre = u.nombre_completo ? u.nombre_completo.toLowerCase() : '';
    const correo = u.correo ? u.correo.toLowerCase() : '';
    const search = searchTerm.toLowerCase();
    return nombre.includes(search) || correo.includes(search);
  });

  return (
    <Layout title="Gestión de Usuarios" subtitle="Administra los accesos y roles del sistema">
      <div className="admin-usuarios-header">
        <div className="admin-usuarios-search">
          <Input 
            placeholder="Buscar por nombre o correo..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            icon={
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
            }
          />
        </div>
        <div className="admin-usuarios-count">
          Total de usuarios: {filteredUsuarios.length}
        </div>
      </div>

      <div className="admin-usuarios-card">
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Área / Cargo</th>
                <th>Rol del Sistema</th>
                <th>Estado Clave</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="5" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted-foreground)' }}>
                    Cargando usuarios...
                  </td>
                </tr>
              ) : filteredUsuarios.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted-foreground)' }}>
                    No se encontraron usuarios que coincidan con la búsqueda.
                  </td>
                </tr>
              ) : (
                filteredUsuarios.map(u => (
                  <tr key={u.id_usuario}>
                    <td>
                      <div className="user-name">{u.nombre_completo}</div>
                      <div className="user-email">{u.correo}</div>
                    </td>
                    <td>
                      <div className="user-name">{u.area || '-'}</div>
                      <div className="user-cargo">{u.cargo || '-'}</div>
                    </td>
                    <td>
                      <select 
                        value={u.rol}
                        onChange={(e) => handleRoleChange(u.id_usuario, e.target.value)}
                        className={`role-select ${u.rol === 'RO' || u.rol === 'admin' ? 'role-ro' : ''}`}
                      >
                        <option value="Usuario">Usuario (Solicitante)</option>
                        <option value="RO">Administrador (RO)</option>
                      </select>
                    </td>
                    <td>
                      {u.requiere_cambio_clave ? (
                        <span className="badge badge-warning">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                          Pendiente Cambio
                        </span>
                      ) : (
                        <span className="badge badge-success">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                          Personalizada
                        </span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        onClick={() => confirmResetPassword(u)}
                        className="btn-action-danger"
                        title="Restablecer a Cambiame2026*"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/><polyline points="17 1 21 5 17 9"/></svg>
                        Restablecer Clave
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={resetModalOpen}
        title="Restablecer Contraseña"
        onClose={() => setResetModalOpen(false)}
        onConfirm={handleResetPassword}
        confirmLabel={isResetting ? "Restableciendo..." : "Sí, restablecer"}
        cancelLabel="Cancelar"
      >
        <div className="modal-warning-content">
          <div className="modal-warning-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          </div>
          <div>
            <p style={{ fontWeight: 600, marginBottom: '0.25rem' }}>¿Estás seguro de restablecer la clave de este usuario?</p>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted-foreground)', marginBottom: '0.5rem', lineHeight: 1.4 }}>
              Se asignará la contraseña genérica <strong>Cambiame2026*</strong> a <strong>{selectedUser?.nombre_completo}</strong> y se le obligará a crear una nueva clave en su próximo inicio de sesión.
            </p>
            <p style={{ fontSize: '0.75rem', color: '#dc2626' }}>Esta acción no se puede deshacer.</p>
          </div>
        </div>
      </Modal>

    </Layout>
  );
}
