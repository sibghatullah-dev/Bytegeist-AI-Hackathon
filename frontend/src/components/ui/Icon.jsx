export function Icon({ name, fill = false, className = '', size }) {
  const style = {
    fontVariationSettings: fill ? "'FILL' 1, 'wght' 500" : "'FILL' 0, 'wght' 400",
    ...(size ? { fontSize: typeof size === 'number' ? `${size}px` : size } : {}),
  };
  return (
    <span className={`material-symbols-outlined ${className}`} style={style} aria-hidden="true">
      {name}
    </span>
  );
}
