import type { CSSProperties } from 'react'
import { useLogos } from '../theme/branding'

// Falling Tabbar logos behind the cards (fixed values so the layout never jumps)
const drops = Array.from({ length: 7 }, (_, i) => {
  const r = (n: number) => {
    const x = Math.sin((i + 1) * 12.9898 + n * 78.233) * 43758.5453
    return x - Math.floor(x)
  }
  return {
    left: `${Math.round(((i + r(1)) / 7) * 95)}%`,
    size: 40 + Math.round(r(2) * 30),
    duration: 10 + r(3) * 8,
    delay: -r(4) * 18,
    opacity: 0.2 + r(5) * 0.2,
    spin: `${Math.round(r(6) * 120 - 60)}deg`,
  }
})

export default function LogoRain() {
  const { icon } = useLogos()
  return (
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {drops.map((d, i) => (
          <img
            key={i}
            src={icon}
            alt=""
            className="logo-drop"
            style={
              {
                left: d.left,
                objectFit: 'contain',
                width: d.size,
                height: d.size,
                opacity: d.opacity,
                animationDuration: `${d.duration}s`,
                animationDelay: `${d.delay}s`,
                '--spin': d.spin,
              } as CSSProperties
            }
          />
        ))}
      </div>
  )
}
