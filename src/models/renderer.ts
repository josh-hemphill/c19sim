import type { Agent, HistoryPoint, Patch, SimulationParams } from './types'
import { STATE_COLORS } from './types'

export interface RenderOptions {
  showRadius: boolean
  showTrails: boolean
  infectionRadius: number
  agentRadius: number
  modelShowsGroups: boolean
  modelShowsPatches: boolean
}

const GROUP_PALETTE = [
  '#3d8b7a',
  '#5b8a9c',
  '#8b7a3d',
  '#7a5b8b',
  '#8b5b3d',
  '#3d6b8b',
  '#6b8b3d',
  '#8b3d5b',
]

/** Draws the live agent world onto a 2D canvas. */
export function renderWorld(
  ctx: CanvasRenderingContext2D,
  agents: Agent[],
  patches: Patch[],
  width: number,
  height: number,
  options: RenderOptions,
  trailCanvas?: HTMLCanvasElement | null,
): void {
  if (options.showTrails && trailCanvas) {
    const trailCtx = trailCanvas.getContext('2d')
    if (trailCtx) {
      trailCtx.fillStyle = 'rgba(18, 22, 28, 0.08)'
      trailCtx.fillRect(0, 0, width, height)
      for (const agent of agents) {
        if (agent.state === 'dead') continue
        trailCtx.beginPath()
        trailCtx.arc(agent.x, agent.y, 1.2, 0, Math.PI * 2)
        trailCtx.fillStyle = STATE_COLORS[agent.state]
        trailCtx.globalAlpha = 0.35
        trailCtx.fill()
        trailCtx.globalAlpha = 1
      }
    }
    ctx.drawImage(trailCanvas, 0, 0)
  } else {
    ctx.fillStyle = '#12161c'
    ctx.fillRect(0, 0, width, height)
  }

  drawAtmosphere(ctx, width, height)

  if (options.modelShowsPatches && patches.length > 1) {
    drawPatches(ctx, patches)
  } else if (patches[0]) {
    drawRoomBorder(ctx, patches[0])
  }

  if (options.showRadius) {
    for (const agent of agents) {
      if (agent.state !== 'infected') continue
      ctx.beginPath()
      ctx.arc(agent.x, agent.y, options.infectionRadius, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(196, 92, 74, 0.22)'
      ctx.lineWidth = 1
      ctx.stroke()
    }
  }

  for (const agent of agents) {
    drawAgent(ctx, agent, options)
  }
}

function drawAtmosphere(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const gradient = ctx.createRadialGradient(
    width * 0.5,
    height * 0.35,
    20,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.7,
  )
  gradient.addColorStop(0, 'rgba(45, 72, 68, 0.18)')
  gradient.addColorStop(1, 'rgba(18, 22, 28, 0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)
}

function drawRoomBorder(ctx: CanvasRenderingContext2D, patch: Patch): void {
  ctx.strokeStyle = 'rgba(180, 200, 190, 0.18)'
  ctx.lineWidth = 1.5
  ctx.strokeRect(patch.x, patch.y, patch.width, patch.height)
}

function drawPatches(ctx: CanvasRenderingContext2D, patches: Patch[]): void {
  for (const patch of patches) {
    ctx.fillStyle = 'rgba(28, 36, 44, 0.55)'
    ctx.fillRect(patch.x, patch.y, patch.width, patch.height)
    ctx.strokeStyle = 'rgba(180, 200, 190, 0.22)'
    ctx.lineWidth = 1.5
    ctx.strokeRect(patch.x, patch.y, patch.width, patch.height)

    ctx.fillStyle = 'rgba(200, 214, 206, 0.45)'
    ctx.font = '600 11px "DM Sans", sans-serif'
    ctx.fillText(patch.label, patch.x + 10, patch.y + 18)
  }
}

function drawAgent(ctx: CanvasRenderingContext2D, agent: Agent, options: RenderOptions): void {
  const radius = options.agentRadius
  const color = STATE_COLORS[agent.state]

  if (agent.flash > 0) {
    ctx.beginPath()
    ctx.arc(agent.x, agent.y, radius + 6 * agent.flash, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.globalAlpha = 0.25 * agent.flash
    ctx.fill()
    ctx.globalAlpha = 1
  }

  ctx.beginPath()
  ctx.arc(agent.x, agent.y, radius, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.globalAlpha = agent.state === 'dead' ? 0.35 : 1
  ctx.fill()
  ctx.globalAlpha = 1

  if (options.modelShowsGroups && agent.state !== 'dead') {
    const ring = GROUP_PALETTE[agent.groupId % GROUP_PALETTE.length]!
    ctx.beginPath()
    ctx.arc(agent.x, agent.y, radius + 1.5, 0, Math.PI * 2)
    ctx.strokeStyle = ring
    ctx.globalAlpha = 0.55
    ctx.lineWidth = 1.25
    ctx.stroke()
    ctx.globalAlpha = 1
  }

  if (agent.state === 'infected') {
    ctx.beginPath()
    ctx.arc(agent.x, agent.y, radius * 0.35, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255, 240, 230, 0.85)'
    ctx.fill()
  }
}

/** Draws a stacked area epidemic curve. */
export function renderChart(
  ctx: CanvasRenderingContext2D,
  history: HistoryPoint[],
  width: number,
  height: number,
  total: number,
  showExposed: boolean,
  showDead: boolean,
  showVaccinated = false,
): void {
  ctx.clearRect(0, 0, width, height)

  const pad = { top: 12, right: 12, bottom: 22, left: 36 }
  const plotW = width - pad.left - pad.right
  const plotH = height - pad.top - pad.bottom

  ctx.fillStyle = 'rgba(18, 22, 28, 0.4)'
  ctx.fillRect(0, 0, width, height)

  // Grid
  ctx.strokeStyle = 'rgba(180, 200, 190, 0.1)'
  ctx.lineWidth = 1
  for (let i = 0; i <= 4; i += 1) {
    const y = pad.top + (plotH * i) / 4
    ctx.beginPath()
    ctx.moveTo(pad.left, y)
    ctx.lineTo(pad.left + plotW, y)
    ctx.stroke()
  }

  if (history.length < 2 || total <= 0) {
    ctx.fillStyle = 'rgba(200, 214, 206, 0.4)'
    ctx.font = '500 12px "DM Sans", sans-serif'
    ctx.fillText('Run the simulation to see the epidemic curve', pad.left, pad.top + plotH / 2)
    return
  }

  const maxTick = history[history.length - 1]!.tick || 1
  const xAt = (tick: number) => pad.left + (tick / maxTick) * plotW
  const yAt = (count: number) => pad.top + plotH - (count / total) * plotH

  const layers: Array<{ key: keyof HistoryPoint; color: string; enabled: boolean }> = [
    { key: 'susceptible', color: 'rgba(61, 139, 122, 0.75)', enabled: true },
    { key: 'exposed', color: 'rgba(212, 160, 23, 0.75)', enabled: showExposed },
    { key: 'infected', color: 'rgba(196, 92, 74, 0.8)', enabled: true },
    { key: 'recovered', color: 'rgba(91, 107, 140, 0.75)', enabled: true },
    { key: 'vaccinated', color: 'rgba(74, 143, 184, 0.75)', enabled: showVaccinated },
    { key: 'dead', color: 'rgba(42, 46, 53, 0.85)', enabled: showDead },
  ]

  const enabledLayers = layers.filter((l) => l.enabled)

  // Stacked areas from bottom
  for (let li = 0; li < enabledLayers.length; li += 1) {
    const layer = enabledLayers[li]!
    ctx.beginPath()
    ctx.moveTo(xAt(history[0]!.tick), yAt(0))

    for (const point of history) {
      let sum = 0
      for (let j = 0; j <= li; j += 1) {
        const key = enabledLayers[j]!.key
        if (key === 'tick') continue
        sum += point[key] as number
      }
      ctx.lineTo(xAt(point.tick), yAt(sum))
    }

    for (let i = history.length - 1; i >= 0; i -= 1) {
      const point = history[i]!
      let sum = 0
      for (let j = 0; j < li; j += 1) {
        const key = enabledLayers[j]!.key
        if (key === 'tick') continue
        sum += point[key] as number
      }
      ctx.lineTo(xAt(point.tick), yAt(sum))
    }

    ctx.closePath()
    ctx.fillStyle = layer.color
    ctx.fill()
  }

  // Infected line on top for clarity
  ctx.beginPath()
  history.forEach((point, i) => {
    const x = xAt(point.tick)
    const y = yAt(point.infected)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.strokeStyle = '#e8a090'
  ctx.lineWidth = 1.75
  ctx.stroke()

  ctx.fillStyle = 'rgba(200, 214, 206, 0.55)'
  ctx.font = '500 10px "DM Sans", sans-serif'
  ctx.fillText('0', pad.left - 18, pad.top + plotH + 4)
  ctx.fillText(String(total), pad.left - 28, pad.top + 8)
  ctx.fillText(`t=${maxTick}`, pad.left + plotW - 28, pad.top + plotH + 16)
}

export function clearTrailCanvas(
  trailCanvas: HTMLCanvasElement | null,
  width: number,
  height: number,
): void {
  if (!trailCanvas) return
  const ctx = trailCanvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = '#12161c'
  ctx.fillRect(0, 0, width, height)
}

export type { SimulationParams }
