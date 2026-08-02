<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { clearTrailCanvas, renderWorld } from '@/models/renderer'
import type { Agent, Patch } from '@/models/types'

const props = defineProps<{
  agents: Agent[]
  patches: Patch[]
  infectionRadius: number
  agentRadius: number
  showRadius: boolean
  showTrails: boolean
  modelShowsGroups: boolean
  modelShowsPatches: boolean
  frameToken: number
}>()

const emit = defineEmits<{
  resize: [width: number, height: number]
}>()

const containerRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const trailRef = ref<HTMLCanvasElement | null>(null)
let resizeObserver: ResizeObserver | null = null

function paint(): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const dpr = window.devicePixelRatio || 1
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  if (width === 0 || height === 0) return

  if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
    canvas.width = Math.floor(width * dpr)
    canvas.height = Math.floor(height * dpr)
    if (trailRef.value) {
      trailRef.value.width = canvas.width
      trailRef.value.height = canvas.height
    }
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  renderWorld(ctx, props.agents, props.patches, width, height, {
    showRadius: props.showRadius,
    showTrails: props.showTrails,
    infectionRadius: props.infectionRadius,
    agentRadius: props.agentRadius,
    modelShowsGroups: props.modelShowsGroups,
    modelShowsPatches: props.modelShowsPatches,
  }, trailRef.value)
}

function handleResize(): void {
  const el = containerRef.value
  if (!el) return
  const width = el.clientWidth
  const height = el.clientHeight
  if (width > 0 && height > 0) {
    clearTrailCanvas(trailRef.value, width, height)
    emit('resize', width, height)
    requestAnimationFrame(paint)
  }
}

watch(
  () => props.frameToken,
  () => paint(),
)

watch(
  () => [props.showTrails, props.showRadius],
  () => {
    if (!props.showTrails) {
      const canvas = canvasRef.value
      if (canvas) clearTrailCanvas(trailRef.value, canvas.clientWidth, canvas.clientHeight)
    }
    paint()
  },
)

onMounted(() => {
  handleResize()
  resizeObserver = new ResizeObserver(() => handleResize())
  if (containerRef.value) resizeObserver.observe(containerRef.value)
})

onUnmounted(() => {
  resizeObserver?.disconnect()
})
</script>

<template>
  <div ref="containerRef" class="world-stage">
    <canvas ref="trailRef" class="trail-canvas" aria-hidden="true" />
    <canvas ref="canvasRef" class="world-canvas" role="img" aria-label="Infection simulation world" />
  </div>
</template>

<style scoped>
.world-stage {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 360px;
  border-radius: 4px;
  overflow: hidden;
  background: #12161c;
  box-shadow: inset 0 0 0 1px rgba(180, 200, 190, 0.12);
}

.world-canvas,
.trail-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.trail-canvas {
  opacity: 0;
  pointer-events: none;
}
</style>
