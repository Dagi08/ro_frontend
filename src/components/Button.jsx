/**
 * Button.jsx — Componente presentacional MAF
 * Props: variant, isLoading, disabled, onClick, type, children, className
 */

const Spinner = () => <span className="btn-spinner" aria-hidden="true" />;

export function Button({
  children,
  variant = 'primary',
  isLoading = false,
  disabled = false,
  type = 'button',
  onClick,
  className = '',
  ...rest
}) {
  return (
    <button
      type={type}
      className={`btn btn--${variant} ${className}`}
      disabled={disabled || isLoading}
      onClick={onClick}
      aria-busy={isLoading}
      {...rest}
    >
      {isLoading && <Spinner />}
      {isLoading ? 'Ingresando…' : children}
    </button>
  );
}

export default Button;
