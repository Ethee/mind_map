// ABOUTME: A reusable wireframe highlight sphere that marks the currently selected node.
// ABOUTME: Lives in the viewer scene; showAt repositions and reveals it, clear hides it.
import * as THREE from 'three'
import type { Vec3 } from '../layout'
import type { Viewer } from './viewer'

const markerColor = 0xffffff
const radiusScale = 1.6

export class SelectionMarker {
  private readonly mesh: THREE.Mesh
  private readonly viewer: Viewer

  constructor(viewer: Viewer) {
    this.viewer = viewer
    const geometry = new THREE.SphereGeometry(1, 24, 16)
    const material = new THREE.MeshBasicMaterial({
      color: markerColor,
      wireframe: true,
      transparent: true,
      opacity: 0.5,
    })
    this.mesh = new THREE.Mesh(geometry, material)
    this.mesh.visible = false
    this.mesh.renderOrder = 1
    viewer.scene.add(this.mesh)
  }

  showAt(position: Vec3, radius: number): void {
    this.mesh.position.set(position.x, position.y, position.z)
    this.mesh.scale.setScalar(radius * radiusScale)
    this.mesh.visible = true
    this.viewer.requestRender()
  }

  clear(): void {
    this.mesh.visible = false
    this.viewer.requestRender()
  }
}
