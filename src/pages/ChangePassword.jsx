import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import '../styles/login.styles.css'; 

// Iconos para la validación
const IconCheck = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const IconX = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
  </svg>
);

export default function ChangePassword() {
  const navigate = useNavigate();
  const requiresChange = sessionStorage.getItem('maf_req_clave') === '1';
  
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Estados de validación en tiempo real (OWASP)
  const [validations, setValidations] = useState({
    length: false,
    upper: false,
    lower: false,
    number: false,
    special: false,
  });

  // Evaluar contraseña en tiempo real
  useEffect(() => {
    setValidations({
      length: newPassword.length >= 8,
      upper: /[A-Z]/.test(newPassword),
      lower: /[a-z]/.test(newPassword),
      number: /[0-9]/.test(newPassword),
      special: /[@_!#$%^&*()<>?/\|}{~:]/.test(newPassword),
    });
  }, [newPassword]);

  const allValid = Object.values(validations).every(Boolean);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('Las contraseñas no coinciden');
      return;
    }
    
    if (!allValid) {
      toast.error('La contraseña no cumple con todos los requisitos de seguridad obligatorios.');
      return;
    }

    setIsLoading(true);
    const loadingToast = toast.loading('Actualizando contraseña...');

    try {
      const API_URL = `http://${window.location.hostname}:8000`;
      const token = sessionStorage.getItem('maf_token');
      
      const res = await fetch(`${API_URL}/auth/change-password`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          current_password: requiresChange ? null : currentPassword,
          new_password: newPassword 
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.detail || 'Error al cambiar contraseña', { id: loadingToast });
        return;
      }

      toast.success('Contraseña actualizada correctamente', { 
        id: loadingToast,
        description: 'Por favor, inicia sesión con tu nueva contraseña.'
      });
      
      setTimeout(() => {
        sessionStorage.clear();
        navigate('/login');
      }, 1500);

    } catch (err) {
      toast.error('Error de conexión', { id: loadingToast });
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
            <h1 className="login-heading__title">
              {requiresChange ? "Crea tu contraseña" : "Cambiar Contraseña"}
            </h1>
            <p className="login-heading__sub">
              {requiresChange 
                ? "Por tu seguridad, te pedimos que crees una contraseña personalizada." 
                : "Actualiza tu contraseña corporativa."}
            </p>
          </header>

          {/* Mensaje Informativo UI Premium */}
          {requiresChange ? (
            <div className="info-alert">
              <div className="info-alert__icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
              </div>
              <div className="info-alert__content">
                <span className="info-alert__title">Autenticación de Primer Ingreso</span>
                Para proteger tu cuenta, es estrictamente obligatorio que configures una nueva credencial secreta antes de acceder al sistema.
              </div>
            </div>
          ) : (
            <p className="mb-4 text-sm text-gray-500">
              Mantén tu cuenta segura. Es recomendable que tu nueva contraseña sea única y no la compartas con nadie.
            </p>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {!requiresChange && (
              <div className="form-group">
                <Input
                  label="Contraseña Actual"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
            )}
            
            <div className="form-group">
              <Input
                label="Nueva Contraseña"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                placeholder="Ingresa tu nueva clave..."
              />

              {/* Panel de Validación en tiempo real */}
              <div className="password-policy-box">
                <p className="password-policy-box__title">Requisitos de Seguridad</p>
                <ul className="password-policy-list">
                  <li className={`password-policy-item ${validations.length ? 'is-valid' : ''}`}>
                    <span className="policy-icon">{validations.length ? <IconCheck /> : <IconX />}</span> Mínimo 8 caracteres
                  </li>
                  <li className={`password-policy-item ${validations.upper ? 'is-valid' : ''}`}>
                    <span className="policy-icon">{validations.upper ? <IconCheck /> : <IconX />}</span> Al menos 1 mayúscula
                  </li>
                  <li className={`password-policy-item ${validations.lower ? 'is-valid' : ''}`}>
                    <span className="policy-icon">{validations.lower ? <IconCheck /> : <IconX />}</span> Al menos 1 minúscula
                  </li>
                  <li className={`password-policy-item ${validations.number ? 'is-valid' : ''}`}>
                    <span className="policy-icon">{validations.number ? <IconCheck /> : <IconX />}</span> Al menos 1 número
                  </li>
                  <li className={`password-policy-item ${validations.special ? 'is-valid' : ''}`}>
                    <span className="policy-icon">{validations.special ? <IconCheck /> : <IconX />}</span> Al menos 1 símbolo
                  </li>
                </ul>
              </div>
            </div>
            
            <div className="form-group">
              <Input
                label="Confirmar Nueva Contraseña"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                placeholder="Vuelve a ingresar la clave..."
              />
              {confirmPassword.length > 0 && confirmPassword !== newPassword && (
                <div className="form-error mt-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                  Las contraseñas no coinciden.
                </div>
              )}
            </div>

            <div className="form-submit" style={{ marginTop: '2rem' }}>
              <Button 
                type="submit" 
                variant="primary" 
                isLoading={isLoading} 
                disabled={!allValid || (confirmPassword.length > 0 && confirmPassword !== newPassword)}
              >
                {isLoading ? "Actualizando..." : "Actualizar Credenciales"}
              </Button>
            </div>
          </form>

          <footer className="login-footer mt-8">
            © 2026 MAF · Riesgo Operacional
          </footer>
        </div>
      </main>

      {/* ── Panel derecho corporativo (Reusado de login) ── */}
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
          <div className="deco-system">Seguridad Corporativa</div>
          <div className="deco-divider" />
        </div>
      </aside>
    </div>
  );
}
