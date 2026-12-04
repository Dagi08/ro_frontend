import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import LoginForm  from './components/LoginForm.jsx';
import Dashboard  from './pages/Dashboard.jsx';
import EVDPForm   from './pages/EVDPForm.jsx';
import EVDPMisEventos from './pages/EVDPMisEventos.jsx';
import EVDPDetalle from './pages/EVDPDetalle.jsx';
import EVDPRevision from './pages/EVDPRevision.jsx';
import RegistroConsolidado from './pages/RegistroConsolidado.jsx';
import AdminConfig  from './pages/AdminConfig.jsx';
import AdminUsuarios from './pages/AdminUsuarios.jsx';
import ChangePassword from './pages/ChangePassword.jsx';

/* Guard simple: verifica token en sessionStorage */
function PrivateRoute({ children }) {
  const token = sessionStorage.getItem('maf_token');
  return token ? children : <Navigate to="/login" replace />;
}

/* Guard de Admin: verifica token y rol */
function AdminRoute({ children }) {
  const token = sessionStorage.getItem('maf_token');
  const role  = sessionStorage.getItem('maf_role');
  if (!token) return <Navigate to="/login" replace />;
  if (role !== 'RO') return <Navigate to="/dashboard" replace />;
  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        richColors
        expand={false}
        duration={4000}
        toastOptions={{
          style: { fontFamily: "'Inter', sans-serif", fontSize: '0.875rem' },
        }}
      />
      <Routes>
        <Route path="/login"           element={<LoginForm />} />
        <Route path="/change-password" element={<PrivateRoute><ChangePassword /></PrivateRoute>} />
        
        {/* Rutas de Usuario y Admin */}
        <Route path="/dashboard"         element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/evdp/nuevo"        element={<PrivateRoute><EVDPForm /></PrivateRoute>} />
        <Route path="/evdp/mis-eventos"  element={<PrivateRoute><EVDPMisEventos /></PrivateRoute>} />
        <Route path="/evdp/detalle"      element={<PrivateRoute><EVDPDetalle /></PrivateRoute>} />

        {/* Rutas exclusivas de Admin */}
        <Route path="/evdp/revision"     element={<AdminRoute><EVDPRevision /></AdminRoute>} />
        <Route path="/evdp/consolidado"  element={<AdminRoute><RegistroConsolidado /></AdminRoute>} />
        <Route path="/admin/config"      element={<AdminRoute><AdminConfig /></AdminRoute>} />
        <Route path="/admin/usuarios"    element={<AdminRoute><AdminUsuarios /></AdminRoute>} />
        
        <Route path="*"                  element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
