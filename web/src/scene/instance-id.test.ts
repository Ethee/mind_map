// ABOUTME: Round-trip tests for instance-id colour encoding used by the GPU picker.
// ABOUTME: Simulates the GPU storing each channel as a byte, then decoding the read-back pixel.
import { describe, it, expect } from 'vitest'
import { encodeInstanceColor, decodeInstanceIndex } from './instance-id'

// The GPU stores each 0..1 channel as an 8-bit byte and reads it back the same way.
function roundTrip(instanceIndex: number): number | null {
  const colors = new Float32Array(3)
  encodeInstanceColor(instanceIndex, colors, 0)
  const r = Math.round(colors[0] * 255)
  const g = Math.round(colors[1] * 255)
  const b = Math.round(colors[2] * 255)
  return decodeInstanceIndex(r, g, b)
}

describe('instance-id colour encoding', () => {
  it('decodes empty space (colour 0) to null', () => {
    expect(decodeInstanceIndex(0, 0, 0)).toBeNull()
  })

  it('round-trips indices across each byte boundary', () => {
    for (const index of [0, 1, 2, 254, 255, 256, 257, 65534, 65535, 65536, 65537, 116040]) {
      expect(roundTrip(index)).toBe(index)
    }
  })

  it('round-trips a dense run of indices', () => {
    for (let index = 0; index < 5000; index++) {
      expect(roundTrip(index)).toBe(index)
    }
  })
})
