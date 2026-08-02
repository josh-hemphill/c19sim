<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { renderChart } from '@/models/renderer'
import type { HistoryPoint } from '@/models/types'

const props = defineProps<{
  history: HistoryPoint[]
  total: number
  showExposed: boolean
  showDead: boolean
  showVaccinated: boolean
  frameToken: number
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
const containerRef = ref<HTMLElement | null>(null)
let resizeObserver: ResizeObserver | null = null

function paint(): void {
  const canvas = canvasRef.value
  const container = containerRef.value
  if (!canvas || !container) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const dpr = window.devicePixelRatio || 1
  const width = container.clientWidth
  const height = container.clientHeight
  if (width === 0 || height === 0) return

  canvas.width = Math.floor(width * dpr)
  canvas.height = Math.floor(height * dpr)
  canvas.style.width = `${width}px`
  canvas.style.height = `${height}px`
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  renderChart(ctx, props.history, width, height, props.total, props.showExposed, props.showDead, props.showVaccinated)
}

watch(
  () => [props.frameToken, props.showExposed, props.showDead, props.showVaccinated],
  () => paint(),
)

onMounted(() => {
  paint()
  resizeObserver = new ResizeObserver(() => paint())
  if (containerRef.value) resizeObserver.observe(containerRef.value)
})

onUnmounted(() => resizeObserver?.disconnect())
</script>

<template>
  <div ref="containerRef" class="chart-wrap">
    <canvas ref="canvasRef" aria-label="Epidemic curve chart" />
  </div>
</template>

<style scoped>
.chart-wrap {
  width: 100%;
  height: 160px;
  border-radius: 4px;
  overflow: hidden;
  background: rgba(18, 22, 28, 0.5);
  box-shadow: inset 0 0 0 1px rgba(180, 200, 190, 0.1);
}
</style>
