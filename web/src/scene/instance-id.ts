// ABOUTME: Pure encode/decode between an instance index and the 24-bit RGB colour the GPU picker emits.
// ABOUTME: Colour 0 is reserved for empty space, so instance i is stored as i + 1.
export function encodeInstanceColor(instanceIndex: number, target: Float32Array, offset: number): void {
  const id = instanceIndex + 1
  target[offset] = ((id >> 16) & 0xff) / 255
  target[offset + 1] = ((id >> 8) & 0xff) / 255
  target[offset + 2] = (id & 0xff) / 255
}

export function decodeInstanceIndex(r: number, g: number, b: number): number | null {
  const id = (r << 16) | (g << 8) | b
  return id === 0 ? null : id - 1
}
