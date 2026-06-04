// ABOUTME: Owns the Three.js scene, camera, renderer, and orbit controls for the 3D mind map.
// ABOUTME: Tracks added content for disposal on reload and frames the scene to a bounding box.
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const backgroundColor = 0x0d0f14

export class Viewer {
  readonly scene: THREE.Scene
  readonly camera: THREE.PerspectiveCamera
  readonly renderer: THREE.WebGLRenderer
  readonly controls: OrbitControls

  private readonly container: HTMLElement
  private readonly content = new THREE.Group()
  private readonly resizeObserver: ResizeObserver
  private animationFrame = 0
  // Render-on-demand: only redraw when the camera or scene actually changes. At 100k+ nodes a
  // constant 60fps redraw of the whole InstancedMesh wastes the GPU while the view sits idle.
  private needsRender = true
  // Bounding radius of the framed scene, used to keep the far clip plane past the far side.
  private sceneRadius = 0

  constructor(container: HTMLElement) {
    this.container = container

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(backgroundColor)
    this.scene.add(this.content)

    const ambient = new THREE.AmbientLight(0xffffff, 0.6)
    const directional = new THREE.DirectionalLight(0xffffff, 1.1)
    directional.position.set(1, 1.5, 1)
    this.scene.add(ambient, directional)

    const { clientWidth, clientHeight } = container
    const width = Math.max(1, clientWidth)
    const height = Math.max(1, clientHeight)

    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 10000)
    this.camera.position.set(0, 0, 100)

    this.renderer = new THREE.WebGLRenderer({ antialias: true })
    // Cap the device pixel ratio: above 2x the extra fragments buy little on a dark
    // scene of tiny spheres but cost real fill rate on retina/4K displays.
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setSize(width, height)
    container.appendChild(this.renderer.domElement)

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    // Scroll zooms toward the node under the cursor, so a specific node can be approached and
    // inspected up close rather than only diving at the framed centre.
    this.controls.zoomToCursor = true
    // OrbitControls fires 'change' on every camera move (including each damping step),
    // which is exactly when a redraw is needed.
    this.controls.addEventListener('change', () => this.requestRender())

    this.resizeObserver = new ResizeObserver(() => this.handleResize())
    this.resizeObserver.observe(container)
  }

  requestRender(): void {
    this.needsRender = true
  }

  add(obj: THREE.Object3D): void {
    this.content.add(obj)
    this.requestRender()
  }

  clearContent(): void {
    for (const child of [...this.content.children]) {
      this.content.remove(child)
      this.disposeObject(child)
    }
    this.requestRender()
  }

  frameBox(box: THREE.Box3): void {
    if (box.isEmpty()) return

    const center = new THREE.Vector3()
    const size = new THREE.Vector3()
    box.getCenter(center)
    box.getSize(size)

    // The box is inflated by node radii at the call site, so its extent already
    // reflects sphere sizes; the floor of 1 only guards a fully degenerate box.
    const maxExtent = Math.max(size.x, size.y, size.z, 1)
    const fov = THREE.MathUtils.degToRad(this.camera.fov)
    const distance = (maxExtent / 2 / Math.tan(fov / 2)) * 1.6

    const direction = new THREE.Vector3(0.5, 0.4, 1).normalize()
    this.camera.position.copy(center).addScaledVector(direction, distance)

    // Remembered so updateClipping can always reach past the far side of the scene; the clip
    // planes themselves are set per frame from the live viewing distance.
    this.sceneRadius = size.length() / 2

    this.controls.target.copy(center)
    this.controls.update()
    this.requestRender()
  }

  // Recompute the clip planes each rendered frame from the current viewing distance: near stays a
  // small fraction of it so the camera can dolly right up to (or into) a node without it being
  // clipped, while far always spans the whole scene so no nodes are hidden.
  private updateClipping(): void {
    const distance = this.camera.position.distanceTo(this.controls.target)
    this.camera.near = Math.max(0.01, distance * 0.01)
    this.camera.far = distance + this.sceneRadius * 2 + 10
    this.camera.updateProjectionMatrix()
  }

  start(): void {
    cancelAnimationFrame(this.animationFrame)
    const renderLoop = () => {
      this.animationFrame = requestAnimationFrame(renderLoop)
      // update() advances damping and emits 'change' while the camera is still moving,
      // which re-arms needsRender; once it settles we stop redrawing.
      this.controls.update()
      if (this.needsRender) {
        this.needsRender = false
        this.updateClipping()
        this.renderer.render(this.scene, this.camera)
      }
    }
    this.animationFrame = requestAnimationFrame(renderLoop)
  }

  dispose(): void {
    cancelAnimationFrame(this.animationFrame)
    this.animationFrame = 0
    this.resizeObserver.disconnect()
    this.controls.dispose()
    this.clearContent()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    const canvas = this.renderer.domElement
    if (canvas.parentNode === this.container) this.container.removeChild(canvas)
  }

  private handleResize(): void {
    const width = Math.max(1, this.container.clientWidth)
    const height = Math.max(1, this.container.clientHeight)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height)
    this.requestRender()
  }

  private disposeObject(obj: THREE.Object3D): void {
    obj.traverse((child) => {
      const mesh = child as Partial<THREE.Mesh> & THREE.Object3D
      if (mesh.geometry) mesh.geometry.dispose()
      if (mesh.material) {
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        for (const material of materials) material.dispose()
      }
      // InstancedMesh frees its per-instance GPU buffers (instanceMatrix,
      // instanceColor) only when its own dispose() dispatches the 'dispose'
      // event the renderer listens for; geometry/material disposal alone leaks them.
      const disposable = child as Partial<{ dispose: () => void }>
      if (typeof disposable.dispose === 'function') disposable.dispose()
    })
  }
}
