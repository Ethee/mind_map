// ABOUTME: Builds a single InstancedMesh of spheres, one instance per layout node.
// ABOUTME: instanceId i maps back to layout.nodes[i] for picking and selection.
import * as THREE from 'three'
import type { LayoutResult } from '../layout'
import { depthColor, type ColorMode } from '../encode'

// Sphere tessellation scaled to node count: at large scale each sphere covers only a few
// pixels, so a coarse mesh is indistinguishable while cutting the per-frame triangle load.
function sphereSegments(nodeCount: number): { width: number; height: number } {
  if (nodeCount > 50000) return { width: 6, height: 4 }
  if (nodeCount > 10000) return { width: 10, height: 6 }
  return { width: 16, height: 12 }
}

// (Re)assign the per-instance colors for the current color mode. Kept separate from geometry so
// switching mode only rewrites the instanceColor buffer rather than rebuilding the whole mesh.
export function paintNodes(mesh: THREE.InstancedMesh, layout: LayoutResult, colorMode: ColorMode): void {
  const color = new THREE.Color()
  for (let i = 0; i < layout.nodes.length; i++) {
    const layoutNode = layout.nodes[i]
    color.set(colorMode === 'depth' ? depthColor(layoutNode.depth, layout.maxDepth) : layoutNode.color)
    mesh.setColorAt(i, color)
  }
  if (mesh.instanceColor) {
    ;(mesh.instanceColor as THREE.InstancedBufferAttribute).needsUpdate = true
  }
}

export function buildNodes(layout: LayoutResult, colorMode: ColorMode): THREE.InstancedMesh {
  const segments = sphereSegments(layout.nodes.length)
  const geometry = new THREE.SphereGeometry(1, segments.width, segments.height)
  const material = new THREE.MeshStandardMaterial({ roughness: 0.5 })
  const mesh = new THREE.InstancedMesh(geometry, material, layout.nodes.length)

  const matrix = new THREE.Matrix4()
  const position = new THREE.Vector3()
  const quaternion = new THREE.Quaternion()
  const scale = new THREE.Vector3()

  for (let i = 0; i < layout.nodes.length; i++) {
    const layoutNode = layout.nodes[i]
    position.set(layoutNode.position.x, layoutNode.position.y, layoutNode.position.z)
    scale.setScalar(layoutNode.radius)
    matrix.compose(position, quaternion, scale)
    mesh.setMatrixAt(i, matrix)
  }
  mesh.instanceMatrix.needsUpdate = true

  paintNodes(mesh, layout, colorMode)

  return mesh
}
