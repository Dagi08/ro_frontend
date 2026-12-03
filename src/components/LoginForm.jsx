/**
 * LoginForm.jsx — Autenticación MAF · Riesgo Operacional
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import '../styles/login.styles.css';
import { Button } from '../components/Button.jsx';
import { Input }  from '../components/Input.jsx';
import { Modal }  from '../components/Modal.jsx';

/* ── Iconos ── */
const IconUser = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
  </svg>
);

const IconLock = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
  </svg>
);

const IconEye = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
  </svg>
);

const IconEyeOff = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>
);

/* ── Alert inline (solo para modal) ── */
function Alert({ type, message }) {
  return (
    <div className={`alert alert--${type}`} role="alert">
      <div className="alert__text">{message}</div>
    </div>
  );
}

/* ── Panel derecho corporativo ── */
function DecoPanel() {
  return (
    <aside className="login-panel-deco" aria-hidden="true">
      <div className="deco-pattern" />
      <div className="deco-band" />
      <div className="deco-content">
        <div className="deco-emblem">
          <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            <polyline points="9 12 11 14 15 10"/>
          </svg>
        </div>
        <div className="deco-wordmark">MAF</div>
        <div className="deco-system">Riesgo Operacional</div>
        <div className="deco-divider" />
      </div>
    </aside>
  );
}

/* ════════════════════════════
   COMPONENTE PRINCIPAL
   ════════════════════════════ */
export function LoginForm({ onSuccess }) {
  const navigate = useNavigate();

  const [username,     setUsername]     = useState('');
  const [password,     setPassword]     = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading,    setIsLoading]    = useState(false);
  const [fieldErrors,  setFieldErrors]  = useState({});
  const [showModal,    setShowModal]    = useState(false);

  const validate = () => {
    const e = {};
    if (!username.trim()) e.username = 'El usuario es obligatorio';
    if (!password)        e.password = 'La contraseña es obligatoria';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    setIsLoading(true);
    const loadingToast = toast.loading('Verificando credenciales…');

    try {
      const API_URL = `http://${window.location.hostname}:8000`;
      const res  = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.detail || 'Usuario o contraseña incorrectos.', {
          id: loadingToast,
          description: 'Verifica tus credenciales e intenta nuevamente.',
        });
        return;
      }

      sessionStorage.setItem('maf_token',    data.access_token);
      sessionStorage.setItem('maf_role',     data.role);
      sessionStorage.setItem('maf_fullname', data.full_name);
      sessionStorage.setItem('maf_usuario',  data.username);
      sessionStorage.setItem('maf_req_clave', data.requiere_cambio_clave ? '1' : '0');

      toast.success(`¡Bienvenido, ${data.full_name}!`, {
        id: loadingToast,
        description: `Rol: ${data.role === 'RO' ? 'Riesgo Operacional' : 'Usuario'}`,
      });

      setTimeout(() => {
        onSuccess?.(data);
        if (data.requiere_cambio_clave) {
          navigate('/change-password');
        } else if (data.role === 'RO') {
          navigate('/evdp/revision'); // Panel principal de RO
        } else {
          navigate('/dashboard'); // Panel principal de Usuario
        }
      }, 1000);

    } catch {
      toast.error('Error de conexión', {
        id: loadingToast,
        description: 'Verifica que el backend esté activo en el puerto 8000.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-root animate-in">

      {/* ── Panel formulario ── */}
      <main className="login-panel-form">
        <div className="login-panel-form__inner animate-in" style={{ animationDelay: '0.1s' }}>

          {/* Marca */}
          <div className="login-brand">
            <div className="login-brand__badge">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
            </div>
            <div className="login-brand__text">
              <span className="login-brand__name">RIESGO OPERACIONAL<sup>©</sup></span>
            </div>
          </div>

          {/* Encabezado */}
          <header className="login-heading">
            <h1 className="login-heading__title">Acceso al sistema</h1>
            <p className="login-heading__sub">Ingresa tus credenciales corporativas para continuar</p>
          </header>

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate aria-label="Formulario de inicio de sesión">

            <Input
              id="username"
              label="Usuario"
              type="text"
              value={username}
              onChange={(e) => { setUsername(e.target.value); setFieldErrors(p => ({...p, username: ''})); }}
              placeholder="Nombre de usuario"
              required
              disabled={isLoading}
              autoComplete="username"
              error={fieldErrors.username}
              icon={<IconUser />}
            />

            <Input
              id="password"
              label="Contraseña"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => { setPassword(e.target.value); setFieldErrors(p => ({...p, password: ''})); }}
              placeholder="••••••••"
              required
              disabled={isLoading}
              autoComplete="current-password"
              error={fieldErrors.password}
              icon={<IconLock />}
              rightElement={
                <button
                  type="button"
                  className="input-toggle"
                  onClick={() => setShowPassword(v => !v)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <IconEyeOff /> : <IconEye />}
                </button>
              }
            />

            <div className="form-forgot">
              <button type="button" className="btn btn--ghost" onClick={() => setShowModal(true)}>
                ¿Olvidaste tu contraseña?
              </button>
            </div>

            <div className="form-submit">
              <Button type="submit" variant="primary" isLoading={isLoading}>
                Ingresar
              </Button>
            </div>



          </form>

          <footer className="login-footer">
            © 2026 MAF · Riesgo Operacional
          </footer>
        </div>
      </main>

      {/* ── Panel decorativo ── */}
      <DecoPanel />

      {/* ── Modal ── */}
      <Modal
        isOpen={showModal}
        title="Recuperar contraseña"
        onClose={() => setShowModal(false)}
        onConfirm={() => setShowModal(false)}
        confirmLabel="Entendido"
        cancelLabel={null}
      >
        <p>Contacta al equipo de Riesgo Operacional para restablecer tu contraseña.</p>
        <br />
        <Alert type="warning" message="Por seguridad, el sistema enviará un código de verificación en el futuro." />
      </Modal>
    </div>
  );
}

export default LoginForm;
