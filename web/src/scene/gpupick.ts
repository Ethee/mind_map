// ABOUTME: GPU colour-buffer picking for the node InstancedMesh — encodes each instance id as a flat
// ABOUTME: colour, renders the 1x1 region under the cursor offscreen, and reads back the id in O(1) CPU work.
import * as THREE from 'three'
import { decodeInstanceIndex, encodeInstanceColor } from './instance-id'

// ShaderMaterial supplies position/projectionMatrix/modelViewMatrix and, on an InstancedMesh,
// the instanceMatrix attribute; only the per-instance id colour needs declaring.
const vertexShader = `
  attribute vec3 pickingColor;
  varying vec3 vPickingColor;
  void main() {
    vPickingColor = pickingColor;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = `
  varying vec3 vPickingColor;
  void main() {
    gl_FragColor = vec4(vPickingColor, 1.0);
  }
`

export class GpuPicker {
  private readonly target: THREE.WebGLRenderTarget
  private readonly scene = new THREE.Scene()
  private readonly material: THREE.ShaderMaterial
  private readonly pixel = new Uint8Array(4)
  private mesh: THREE.InstancedMesh | null = null

  constructor() {
    this.target = new THREE.WebGLRenderTarget(1, 1)
    // Read the id colours back as written — no sRGB/tonemapping in between.
    this.target.texture.colorSpace = THREE.NoColorSpace
    this.material = new THREE.ShaderMaterial({ vertexShader, fragmentShader })
  }

  // Mirror the live node mesh: share its geometry and per-instance transforms, and stamp a
  // per-instance id-colour attribute onto that geometry for the picking shader to emit. id 0 is
  // reserved for empty space, so instance i is encoded as i + 1.
  setMesh(nodeMesh: THREE.InstancedMesh): void {
    const count = nodeMesh.count
    const colors = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      encodeInstanceColor(i, colors, i * 3)
    }
    nodeMesh.geometry.setAttribute('pickingColor', new THREE.InstancedBufferAttribute(colors, 3))

    if (this.mesh) this.scene.remove(this.mesh)
    // Share geometry and instanceMatrix with the node mesh; the node mesh owns those buffers,
    // so this mesh is never disposed (that would free the shared buffers out from under it).
    const picking = new THREE.InstancedMesh(nodeMesh.geometry, this.material, count)
    picking.instanceMatrix = nodeMesh.instanceMatrix
    picking.frustumCulled = false
    this.mesh = picking
    this.scene.add(picking)
  }

  // Instance id under (cssX, cssY) relative to the canvas, or null for empty space.
  pick(
    renderer: THREE.WebGLRenderer,
    camera: THREE.PerspectiveCamera,
    cssX: number,
    cssY: number,
  ): number | null {
    if (!this.mesh) return null
    const gl = renderer.getContext()
    const pixelRatio = renderer.getPixelRatio()

    // Aim the camera at just the one pixel under the cursor, so the GPU rasterizes a single
    // fragment regardless of how many nodes are in view.
    camera.setViewOffset(
      gl.drawingBufferWidth,
      gl.drawingBufferHeight,
      Math.floor(cssX * pixelRatio),
      Math.floor(cssY * pixelRatio),
      1,
      1,
    )

    const previousTarget = renderer.getRenderTarget()
    renderer.setRenderTarget(this.target)
    renderer.render(this.scene, camera)
    renderer.setRenderTarget(previousTarget)
    camera.clearViewOffset()

    renderer.readRenderTargetPixels(this.target, 0, 0, 1, 1, this.pixel)
    return decodeInstanceIndex(this.pixel[0], this.pixel[1], this.pixel[2])
  }

  dispose(): void {
    if (this.mesh) {
      this.scene.remove(this.mesh)
      this.mesh = null
    }
    this.target.dispose()
    this.material.dispose()
  }
}
