'use client'

import { ThinkingOrb, type OrbState } from 'thinking-orbs'

export function WaterOrb({
  state,
  speed,
  paused,
  className,
}: {
  state: OrbState
  speed?: number
  paused?: boolean
  className?: string
}) {
  return (
    <span aria-hidden="true" className={className}>
      <ThinkingOrb
        state={state}
        size={20}
        speed={speed}
        theme="light"
        color="#24718f"
        paused={paused}
      />
    </span>
  )
}
