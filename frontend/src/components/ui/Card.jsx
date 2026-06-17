export function Card({ as: Comp = 'div', className = '', padded = true, children, ...rest }) {
  return (
    <Comp
      className={`liquid-glass rounded-5xl ${padded ? 'p-8' : ''} shadow-glass-lg ${className}`}
      {...rest}
    >
      {children}
    </Comp>
  );
}

export function CardHeader({ icon, title, subtitle, action, className = '' }) {
  return (
    <div className={`flex items-start justify-between gap-4 mb-6 ${className}`}>
      <div className="flex items-center gap-3">
        {icon}
        <div>
          <h3 className="text-headline-lg font-display">{title}</h3>
          {subtitle && (
            <p className="text-body-sm text-on-surface-variant dark:text-outline-variant mt-1">{subtitle}</p>
          )}
        </div>
      </div>
      {action}
    </div>
  );
}
