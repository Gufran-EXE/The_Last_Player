import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { PerspectiveCamera } from 'three'
import { applyEffects } from '@/game/core/applyEffects'
import { FLASHLIGHT, HIDE, PLAYER } from '@/game/core/constants'
import { entity, reportNoise } from '@/game/entity/entityRuntime'
import { isVisible } from '@/game/entity/stateMachine'
import { clamp, collideCircle, distance, inAABB } from '@/game/world/geometry'
import type { ZoneDef } from '@/game/world/types'
import { world } from '@/game/world/worldState'
import { useGameStore } from '@/store/gameStore'
import { usePlayStore } from '@/store/playStore'
import { useSettingsStore } from '@/store/settingsStore'
import { isDown, takeMouse } from './input'
import { canSprint, moveSpeed, noiseRadius, stepStamina, velocity } from './movement'
import { player } from './playerState'
import { isLocked } from './pointerLock'

const HUD_INTERVAL = 0.25
const STEP_INTERVAL = 0.45

/** First-person controller: look, move, collide, stamina, battery, breath, camera feel. */
export function PlayerController({ zone }: { zone: ZoneDef }) {
  const timers = useRef({ hud: 0, step: 0 })

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const play = usePlayStore.getState()
    const settings = useSettingsStore.getState()
    const [mx, my] = takeMouse()
    const free = play.overlay === null

    // Look.
    if (isLocked() && free) {
      const k = PLAYER.radiansPerPixel * settings.sensitivity
      player.yaw -= mx * k
      player.pitch -= my * k * (settings.invertY ? -1 : 1)
      player.pitch = clamp(player.pitch, -PLAYER.pitchLimit, PLAYER.pitchLimit)
      if (player.hiddenIn) {
        player.yaw = clamp(player.yaw, player.hideYaw - HIDE.lookArc, player.hideYaw + HIDE.lookArc)
        player.pitch = clamp(player.pitch, -0.3, 0.3)
      }
    }

    // Move.
    const intent = {
      forward: (isDown('KeyW') || isDown('ArrowUp') ? 1 : 0) - (isDown('KeyS') || isDown('ArrowDown') ? 1 : 0),
      strafe: (isDown('KeyD') || isDown('ArrowRight') ? 1 : 0) - (isDown('KeyA') || isDown('ArrowLeft') ? 1 : 0),
      sprint: isDown('ShiftLeft') || isDown('ShiftRight'),
      crouched: player.crouched,
    }
    const stamina = { stamina: player.stamina, exhausted: player.exhausted, delay: player.staminaDelay }
    let moving = false
    let sprinting = false
    if (free && !player.hiddenIn && (intent.forward !== 0 || intent.strafe !== 0)) {
      sprinting = canSprint(stamina, intent)
      const [vx, vz] = velocity(intent, player.yaw, moveSpeed(intent, sprinting))
      const solved = collideCircle(player.x + vx * dt, player.z + vz * dt, PLAYER.radius, world.colliders)
      const b = zone.bounds
      player.x = clamp(solved.x, b.minX + PLAYER.radius, b.maxX - PLAYER.radius)
      player.z = clamp(solved.z, b.minZ + PLAYER.radius, b.maxZ - PLAYER.radius)
      moving = true
    }
    const nextStamina = stepStamina(stamina, sprinting, dt)
    player.stamina = nextStamina.stamina
    player.exhausted = nextStamina.exhausted
    player.staminaDelay = nextStamina.delay
    player.moving = moving
    player.sprinting = sprinting

    // Footsteps make noise.
    const t = timers.current
    t.step += dt
    if (moving && t.step >= STEP_INTERVAL) {
      t.step = 0
      reportNoise(player.x, player.z, noiseRadius(true, player.crouched, sprinting))
    }

    // Corridors that loop back on themselves.
    const flags = useGameStore.getState().flags
    for (const portal of zone.portals ?? []) {
      if (flags[portal.until] || !inAABB(player.x, player.z, portal.area)) continue
      player.x = portal.to[0] + (player.x - (portal.area.minX + portal.area.maxX) / 2)
      player.z = portal.to[1]
      applyEffects([{ t: 'chat', id: 'a3_loop' }])
    }

    // Holding breath inside a hiding spot.
    if (player.hiddenIn && isDown('Space') && player.breathCooldown <= 0 && player.breath < HIDE.breathMaxSec) {
      player.holdingBreath = true
      player.breath += dt
      if (player.breath >= HIDE.breathMaxSec) {
        player.holdingBreath = false
        player.breathCooldown = HIDE.breathRecoverSec
      }
    } else {
      player.holdingBreath = false
      player.breath = Math.max(0, player.breath - dt)
      player.breathCooldown = Math.max(0, player.breathCooldown - dt)
    }

    // Flashlight battery.
    if (player.flashlightOn && player.battery > 0) {
      player.battery = Math.max(0, player.battery - FLASHLIGHT.drainPerSec * dt)
    }

    // Camera.
    const near = isVisible(entity.state) && entity.state !== 'Watching'
    const threat = near ? clamp(1 - distance(entity.x, entity.z, player.x, player.z) / 20, 0, 1) : 0
    let eye: number = player.crouched ? PLAYER.crouchEyeHeight : PLAYER.eyeHeight
    if (player.hiddenIn) eye = 1.55
    if (moving && !settings.reduceMotion) player.bobPhase += dt * (sprinting ? 11 : 7)
    const bob = moving && !settings.reduceMotion ? Math.sin(player.bobPhase) * (sprinting ? 0.045 : 0.028) : 0
    const cam = state.camera
    cam.position.set(player.x, eye + bob, player.z)
    cam.rotation.set(player.pitch, player.yaw, 0, 'YXZ')
    if (cam instanceof PerspectiveCamera) {
      const pinch = !settings.reduceMotion && threat > 0.6 ? 6 : 0
      const target = settings.fov - pinch
      if (Math.abs(cam.fov - target) > 0.05) {
        cam.fov += (target - cam.fov) * Math.min(1, dt * 3)
        cam.updateProjectionMatrix()
      }
    }

    // HUD snapshot at about 4 Hz.
    t.hud += dt
    if (t.hud >= HUD_INTERVAL) {
      t.hud = 0
      play.setHud({
        stamina: Math.round(player.stamina),
        battery: Math.round(player.battery),
        flashlightOn: player.flashlightOn && player.battery > 0,
        crouched: player.crouched,
        hidden: player.hiddenIn !== null,
        breath: player.breath / HIDE.breathMaxSec,
        threat: Math.round(threat * 10) / 10,
      })
    }
  })

  return null
}
