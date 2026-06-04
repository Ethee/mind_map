// ABOUTME: Application entry point wiring the toolbar, 3D viewer, picking, selection marker, and content panel.
// ABOUTME: Loads a directory tree, builds the scene from the layout, and shows file content on selection.
import './style.css'
import { fetchConfig, fetchFile, fetchTree, rawUrl } from './api'
import { computeLayout } from './layout'
import type { LayoutNode, LayoutResult } from './layout'
import type { TreeNode } from './types'
import { Viewer } from './scene/viewer'
import { buildNodes, paintNodes } from './scene/nodes'
import { buildEdges } from './scene/edges'
import { buildOrigin } from './scene/origin'
import { setupPicking } from './scene/picking'
import { GpuPicker } from './scene/gpupick'
import { SelectionMarker } from './scene/marker'
import { Panel } from './ui/panel'
import { Toolbar } from './ui/toolbar'
import type { ToolbarState } from './ui/toolbar'
import { ControlsPanel } from './ui/controls'
import type { LayoutControlsState } from './ui/controls'
import { LegendPanel } from './ui/legend'
import { Tooltip } from './ui/tooltip'
import * as THREE from 'three'

const defaultLayout: LayoutControlsState = {
  folderSpacing: 14,
  leafSpacing: 14,
  mode: 'radial',
  showOrigin: true,
  colorMode: 'type',
  showLegend: true,
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function buildSkeleton(app: HTMLElement): {
  toolbarEl: HTMLElement
  sceneEl: HTMLElement
  panelEl: HTMLElement
} {
  const toolbarEl = document.createElement('div')
  toolbarEl.className = 'toolbar-host'

  const workspace = document.createElement('div')
  workspace.className = 'workspace'

  const sceneEl = document.createElement('div')
  sceneEl.className = 'scene'

  const panelEl = document.createElement('div')
  panelEl.className = 'panel-host'

  workspace.appendChild(sceneEl)
  workspace.appendChild(panelEl)
  app.appendChild(toolbarEl)
  app.appendChild(workspace)

  return { toolbarEl, sceneEl, panelEl }
}

// The selection marker scales a node's radius by this factor, so the framed box
// must account for the marker's reach, not just the bare node sphere.
const markerRadiusScale = 1.6

function boundingBoxOf(nodes: LayoutNode[]): THREE.Box3 {
  const box = new THREE.Box3()
  const center = new THREE.Vector3()
  const extent = new THREE.Vector3()
  for (const node of nodes) {
    center.set(node.position.x, node.position.y, node.position.z)
    const reach = node.radius * markerRadiusScale
    extent.setScalar(reach)
    box.expandByPoint(center.clone().add(extent))
    box.expandByPoint(center.clone().sub(extent))
  }
  return box
}

function main(): void {
  const app = document.getElementById('app')
  if (!app) throw new Error('missing #app container')

  const { toolbarEl, sceneEl, panelEl } = buildSkeleton(app)

  const viewer = new Viewer(sceneEl)
  const toolbar = new Toolbar(toolbarEl)
  const panel = new Panel(panelEl)
  const marker = new SelectionMarker(viewer)
  const tooltip = new Tooltip(sceneEl)
  const controls = new ControlsPanel(sceneEl, defaultLayout)
  const legend = new LegendPanel(sceneEl)
  const picker = new GpuPicker()

  const canvas = viewer.renderer.domElement

  let currentRoot = ''
  // The fetched tree is kept so spacing changes can re-lay-out it locally without a refetch.
  let currentTree: TreeNode | null = null
  // Path of the selected node, so the marker can re-pin to it after a spacing re-layout.
  let selectedPath: string | null = null
  // The origin gizmo, kept so its visibility can be toggled without rebuilding the scene.
  let originGizmo: THREE.Object3D | null = null
  // The live node mesh and its layout, kept so a colour-mode switch can repaint in place.
  let currentNodes: THREE.InstancedMesh | null = null
  let currentLayout: LayoutResult | null = null
  let lastBox = new THREE.Box3()
  let disposePicking: (() => void) | null = null
  // Monotonic token identifying the latest load; results from earlier loads are
  // ignored once a newer load has started so concurrent reloads cannot interleave.
  let loadToken = 0

  const handleSelect = (selected: LayoutNode): void => {
    selectedPath = selected.node.path
    marker.showAt(selected.position, selected.radius)
    if (selected.node.type !== 'file') {
      panel.hide()
      return
    }

    panel.showLoading(selected.node.name)
    const path = selected.node.path
    // Pin the root and load generation to this selection so a tree reload mid-fetch
    // cannot reopen the panel or build a raw URL against a different root.
    const root = currentRoot
    const selectionToken = loadToken
    fetchFile(path, root)
      .then((content) => {
        if (selectionToken !== loadToken) return
        panel.showContent(content, rawUrl(path, root))
      })
      .catch((error) => {
        if (selectionToken !== loadToken) return
        panel.showError(errorMessage(error))
      })
  }

  const handleHover = (hovered: LayoutNode | null, clientX: number, clientY: number): void => {
    canvas.style.cursor = hovered ? 'pointer' : 'default'
    if (hovered) tooltip.show(hovered.node.name, clientX, clientY)
    else tooltip.hide()
  }

  // Build the scene from the current tree and spacing. On a fresh load the camera reframes
  // and any selection is dropped; on a spacing change the view is kept and the marker re-pins
  // to the selected node's new position so tweaking sliders does not disorient.
  const rebuildScene = (tree: TreeNode, reframe: boolean): number => {
    const { folderSpacing, leafSpacing, mode, showOrigin, colorMode } = controls.getState()
    const layout = computeLayout(tree, folderSpacing, leafSpacing, mode)
    currentLayout = layout

    viewer.clearContent()
    viewer.add(buildEdges(layout))
    originGizmo = buildOrigin(layout)
    originGizmo.visible = showOrigin
    viewer.add(originGizmo)
    const nodes = buildNodes(layout, colorMode)
    currentNodes = nodes
    viewer.add(nodes)
    picker.setMesh(nodes)
    legend.setContent(colorMode, layout.maxDepth)

    if (disposePicking) disposePicking()
    disposePicking = setupPicking(viewer, picker, layout, {
      onSelect: handleSelect,
      onHover: handleHover,
    })

    lastBox = boundingBoxOf(layout.nodes)

    if (reframe) {
      marker.clear()
      selectedPath = null
      panel.hide()
      viewer.frameBox(lastBox)
    } else if (selectedPath) {
      const reselected = layout.byPath.get(selectedPath)
      if (reselected) marker.showAt(reselected.position, reselected.radius)
      else marker.clear()
    }

    return layout.nodes.length
  }

  const load = async (state: ToolbarState): Promise<void> => {
    const token = ++loadToken
    toolbar.setStatus('Loading…')
    try {
      const tree = await fetchTree(state)
      if (token !== loadToken) return

      currentRoot = tree.path
      currentTree = tree
      const nodeCount = rebuildScene(tree, true)
      toolbar.setStatus(`${nodeCount} nodes`)
    } catch (error) {
      if (token !== loadToken) return
      toolbar.setStatus(errorMessage(error), true)
    }
  }

  panel.onClose(() => {
    marker.clear()
    selectedPath = null
  })
  toolbar.onLoad((state) => void load(state))
  toolbar.onReset(() => viewer.frameBox(lastBox))
  controls.onSpacingChange(() => {
    if (currentTree) rebuildScene(currentTree, false)
  })
  controls.onModeChange(() => {
    if (currentTree) rebuildScene(currentTree, true)
  })
  controls.onOriginToggle(() => {
    if (originGizmo) originGizmo.visible = controls.getState().showOrigin
  })
  controls.onColorModeChange(() => {
    if (!currentNodes || !currentLayout) return
    const { colorMode } = controls.getState()
    paintNodes(currentNodes, currentLayout, colorMode)
    legend.setContent(colorMode, currentLayout.maxDepth)
    viewer.requestRender()
  })
  controls.onLegendToggle((state) => legend.setVisible(state.showLegend))
  legend.onClose(() => {
    controls.setShowLegend(false)
    legend.setVisible(false)
  })

  viewer.start()

  fetchConfig()
    .then((config) => {
      toolbar.setRoot(config.defaultRoot)
      return load({ root: config.defaultRoot, hidden: false, ignored: false })
    })
    .catch((error) => toolbar.setStatus(errorMessage(error), true))

  // On a Vite hot update the module is re-evaluated and main() runs again, so
  // release the previous viewer's render loop, observers, listeners, and WebGL
  // context to avoid leaking GPU contexts (browsers cap live contexts).
  import.meta.hot?.dispose(() => {
    if (disposePicking) disposePicking()
    picker.dispose()
    viewer.dispose()
    app.replaceChildren()
  })
}

main()
