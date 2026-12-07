/**
 * Button with primary / secondary / danger / ghost variants.
 * Icon-only buttons must pass `aria-label`.
 * Defaults to type="button" so it never submits a form by accident.
 */
export default function Button({
  variant = 'secondary',
  size = 'md',
  icon: Icon,
  children,
  type = 'button',
  className = '',
  ...rest
}) {
  const iconOnly = Icon && !children
  const classes = [
    'btn',
    `btn--${variant}`,
    `btn--${size}`,
    iconOnly ? 'btn--icon' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button type={type} className={classes} {...rest}>
      {Icon && <Icon size={size === 'sm' ? 14 : 16} aria-hidden="true" />}
      {children}
    </button>
  )
}
