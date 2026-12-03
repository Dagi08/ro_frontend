/**
 * Input.jsx — Componente presentacional MAF
 * Props: id, label, type, value, onChange, error, placeholder,
 *        required, disabled, icon, rightElement
 */

export function Input({
  id,
  label,
  type = 'text',
  value,
  onChange,
  error,
  placeholder,
  required = false,
  disabled = false,
  icon,
  rightElement,
  autoComplete,
  ...rest
}) {
  return (
    <div className="form-group">
      {label && (
        <label
          htmlFor={id}
          className={`form-label${required ? ' form-label--required' : ''}`}
        >
          {label}
        </label>
      )}
      <div className="input-wrapper">
        {icon && <span className="input-icon" aria-hidden="true">{icon}</span>}
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          autoComplete={autoComplete}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`form-input${error ? ' form-input--error' : ''}`}
          {...rest}
        />
        {rightElement}
      </div>
      {error && (
        <span
          id={`${id}-error`}
          className="form-error"
          role="alert"
          aria-live="polite"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
          </svg>
          {error}
        </span>
      )}
    </div>
  );
}

export default Input;
