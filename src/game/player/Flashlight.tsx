import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import { Color, type Object3D, type SpotLight } from 'three'
import { FLASHLIGHT } from '@/game/core/constants'
import { PALETTE } from '@/game/world/palette'
import { useSettingsStore } from '@/store/settingsStore'
import { player } from './playerState'

const WARM = new Color(PALETTE.flashlight)
const AMBER = new Color(PALETTE.flashlightLow)
const BASE_INTENSITY = 42

/**
 * The flashlight (design.md section 6): a warm cone that follows the camera with a little wobble,
 * dims and turns amber as the battery runs low, flickers under 20, and goes out at 0.
 */
export function Flashlight() {
  const light = useRef<SpotLight>(null)
  const target = useRef<Object3D>(null)
  const flicker = useRef({ until: 0, off: false, wobble: 0 })

  useLayoutEffect(() => {
    if (light.current && target.current) light.current.target = target.current
  }, [])

  useFrame(({ camera, clock }, dt) => {
    const l = light.current
    const tg = target.current
    if (!l || !tg) return
    const reduceFlashing = useSettingsStore.getState().reduceFlashing
    const f = flicker.current
    f.wobble += dt

    l.position.copy(camera.position)
    l.position.y -= 0.12
    const wob = Math.sin(f.wobble * 1.7) * 0.015
    const cp = Math.cos(player.pitch)
    tg.position.set(
      camera.position.x - Math.sin(player.yaw + wob) * cp * 6,
      camera.position.y + Math.sin(player.pitch) * 6,
      camera.position.z - Math.cos(player.yaw + wob) * cp * 6,
    )
    tg.updateMatrixWorld()

    const charge = player.battery / FLASHLIGHT.max
    let on = player.flashlightOn && player.battery > 0
    // Below 20% it stutters, at irregular intervals, never faster than a few times a second.
    if (on && player.battery < FLASHLIGHT.lowBelow && !reduceFlashing) {
      const now = clock.elapsedTime
      if (now > f.until) {
        f.off = !f.off && Math.random() < 0.35
        f.until = now + (f.off ? 0.08 + Math.random() * 0.12 : 0.4 + Math.random() * 1.6)
      }
      if (f.off) on = false
    }
    l.intensity = on ? BASE_INTENSITY * (0.35 + 0.65 * Math.min(1, charge * 2)) : 0
    l.color.copy(WARM).lerp(AMBER, 1 - Math.min(1, charge / 0.4))
  })

  return (
    <>
      <spotLight ref={light} angle={0.5} penumbra={0.55} distance={24} decay={1.2} color={PALETTE.flashlight} />
      <object3D ref={target} />
    </>
  )
}
