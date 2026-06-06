export function FlagJP({ size = 16 }: { size?: number }) {
  const h = Math.round(size * 0.7)
  return (
    <svg width={size} height={h} viewBox={`0 0 ${size} ${h}`} fill="none" aria-label="日本国旗">
      <rect width={size} height={h} rx="1.5" fill="white" stroke="#e0e0e0" strokeWidth="0.5" />
      <circle cx={size / 2} cy={h / 2} r={h * 0.32} fill="#BC002D" />
    </svg>
  )
}

export function FlagUS({ size = 16 }: { size?: number }) {
  const h = Math.round(size * 0.7)
  const stripeH = h / 13
  const cantonW = size * 0.4
  const cantonH = stripeH * 7
  return (
    <svg width={size} height={h} viewBox={`0 0 ${size} ${h}`} fill="none" aria-label="米国国旗">
      <rect width={size} height={h} rx="1.5" fill="#B22234" />
      {[1, 3, 5, 7, 9, 11].map(i => (
        <rect key={i} y={stripeH * i} width={size} height={stripeH} fill="white" />
      ))}
      <rect width={cantonW} height={cantonH} fill="#3C3B6E" />
      {Array.from({ length: 6 }, (_, row) =>
        Array.from({ length: row % 2 === 0 ? 5 : 4 }, (_, col) => {
          const x = row % 2 === 0
            ? cantonW * 0.1 + col * cantonW * 0.18
            : cantonW * 0.19 + col * cantonW * 0.18
          const y = cantonH * 0.1 + row * cantonH * 0.16
          return <circle key={`${row}-${col}`} cx={x} cy={y} r={Math.max(size * 0.022, 0.5)} fill="white" />
        })
      )}
    </svg>
  )
}

export function FlagIcon({ country, size = 16 }: { country: 'JP' | 'US'; size?: number }) {
  return country === 'JP' ? <FlagJP size={size} /> : <FlagUS size={size} />
}
