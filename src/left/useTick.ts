import { useEffect, useState } from 'react'

// Simple counter that goes up every `ms` milliseconds
export function useTick(ms: number) {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), ms)
    return () => clearInterval(id)
  }, [ms])
  return tick
}
