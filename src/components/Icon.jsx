export default function Icon({ name, size = 18, className = '' }) {
  return (
    <img
      src={`/${name}.svg`}
      alt=""
      width={size}
      height={size}
      className={className}
    />
  )
}
