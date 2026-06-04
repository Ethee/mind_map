// ABOUTME: Resolves hover and click selection against the node mesh via GPU colour-buffer picking.
// ABOUTME: Hover runs at most once per frame and is skipped while orbiting, keeping picks O(1) on the CPU.
import type { LayoutNode, LayoutResult } from '../layout'
import type { Viewer } from './viewer'
import type { GpuPicker } from './gpupick'

export interface PickHandlers {
  onSelect: (n: LayoutNode) => void
  onHover: (n: LayoutNode | null, clientX: number, clientY: number) => void
}

const clickMoveThreshold = 5
const clickTimeThreshold = 500

export function setupPicking(
  viewer: Viewer,
  picker: GpuPicker,
  layout: LayoutResult,
  handlers: PickHandlers,
): () => void {
  const canvas = viewer.renderer.domElement

  let pointerDownX = 0
  let pointerDownY = 0
  let pointerDownTime = 0

  // Latest pointer state, consumed once per frame by resolveHover.
  let lastCssX = 0
  let lastCssY = 0
  let lastClientX = 0
  let lastClientY = 0
  let pointerButtons = 0
  let hoverDirty = false
  let hoverFrame = 0

  const nodeAt = (cssX: number, cssY: number): LayoutNode | null => {
    const id = picker.pick(viewer.renderer, viewer.camera, cssX, cssY)
    if (id === null || id < 0 || id >= layout.nodes.length) return null
    return layout.nodes[id]
  }

  // Coalesce pointer moves: do the costly pick at most once per animation frame, and not at all
  // while a button is held (an orbit/pan), where hover would be discarded anyway.
  const resolveHover = (): void => {
    hoverFrame = requestAnimationFrame(resolveHover)
    if (!hoverDirty) return
    hoverDirty = false

    if (pointerButtons !== 0) {
      handlers.onHover(null, 0, 0)
      return
    }
    handlers.onHover(nodeAt(lastCssX, lastCssY), lastClientX, lastClientY)
  }

  const handlePointerMove = (event: PointerEvent): void => {
    const rect = canvas.getBoundingClientRect()
    lastCssX = event.clientX - rect.left
    lastCssY = event.clientY - rect.top
    lastClientX = event.clientX
    lastClientY = event.clientY
    pointerButtons = event.buttons
    hoverDirty = true
  }

  const handlePointerLeave = (): void => {
    hoverDirty = false
    handlers.onHover(null, 0, 0)
  }

  const handlePointerDown = (event: PointerEvent): void => {
    pointerDownX = event.clientX
    pointerDownY = event.clientY
    pointerDownTime = event.timeStamp
  }

  const handlePointerUp = (event: PointerEvent): void => {
    const movedX = event.clientX - pointerDownX
    const movedY = event.clientY - pointerDownY
    const distance = Math.hypot(movedX, movedY)
    const elapsed = event.timeStamp - pointerDownTime
    if (distance > clickMoveThreshold || elapsed > clickTimeThreshold) return

    const rect = canvas.getBoundingClientRect()
    const selected = nodeAt(event.clientX - rect.left, event.clientY - rect.top)
    if (selected) handlers.onSelect(selected)
  }

  canvas.addEventListener('pointermove', handlePointerMove)
  canvas.addEventListener('pointerdown', handlePointerDown)
  canvas.addEventListener('pointerup', handlePointerUp)
  canvas.addEventListener('pointerleave', handlePointerLeave)
  hoverFrame = requestAnimationFrame(resolveHover)

  return () => {
    cancelAnimationFrame(hoverFrame)
    canvas.removeEventListener('pointermove', handlePointerMove)
    canvas.removeEventListener('pointerdown', handlePointerDown)
    canvas.removeEventListener('pointerup', handlePointerUp)
    canvas.removeEventListener('pointerleave', handlePointerLeave)
  }
}
