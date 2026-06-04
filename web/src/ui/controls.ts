// ABOUTME: Floating overlay panel on the 3D scene with sliders for folder/leaf edge lengths, a
// ABOUTME: layout-mode toggle, and an origin-axes toggle. Emits change events so the viewer reacts live.
import type { LayoutMode } from '../layout'
import type { ColorMode } from '../encode'

export interface LayoutControlsState {
  folderSpacing: number
  leafSpacing: number
  mode: LayoutMode
  showOrigin: boolean
  colorMode: ColorMode
  showLegend: boolean
}

const minSpacing = 2
const maxSpacing = 400

export class ControlsPanel {
  private readonly folderInput: HTMLInputElement
  private readonly leafInput: HTMLInputElement
  private readonly moonsCheckbox: HTMLInputElement
  private readonly originCheckbox: HTMLInputElement
  private readonly colorDepthCheckbox: HTMLInputElement
  private readonly legendCheckbox: HTMLInputElement
  private spacingCallback: ((state: LayoutControlsState) => void) | null = null
  private modeCallback: ((state: LayoutControlsState) => void) | null = null
  private originCallback: ((state: LayoutControlsState) => void) | null = null
  private colorModeCallback: ((state: LayoutControlsState) => void) | null = null
  private legendCallback: ((state: LayoutControlsState) => void) | null = null

  constructor(container: HTMLElement, initial: LayoutControlsState) {
    const root = document.createElement('div')
    root.className = 'controls-panel'

    const title = document.createElement('div')
    title.className = 'controls-panel-title'
    title.textContent = 'Layout'
    root.appendChild(title)

    this.moonsCheckbox = this.buildCheckbox(root, 'Cluster as moons', initial.mode === 'moons', () => {
      if (this.modeCallback) this.modeCallback(this.getState())
    })
    this.originCheckbox = this.buildCheckbox(root, 'Show origin axes', initial.showOrigin, () => {
      if (this.originCallback) this.originCallback(this.getState())
    })
    this.colorDepthCheckbox = this.buildCheckbox(root, 'Color by depth', initial.colorMode === 'depth', () => {
      if (this.colorModeCallback) this.colorModeCallback(this.getState())
    })
    this.legendCheckbox = this.buildCheckbox(root, 'Show legend', initial.showLegend, () => {
      if (this.legendCallback) this.legendCallback(this.getState())
    })
    this.folderInput = this.buildSlider(root, 'Folder → folder', initial.folderSpacing)
    this.leafInput = this.buildSlider(root, 'Folder → file', initial.leafSpacing)

    container.appendChild(root)
  }

  private buildCheckbox(
    parent: HTMLElement,
    labelText: string,
    checked: boolean,
    onChange: () => void,
  ): HTMLInputElement {
    const row = document.createElement('label')
    row.className = 'controls-toggle'

    const checkbox = document.createElement('input')
    checkbox.type = 'checkbox'
    checkbox.className = 'controls-toggle-input'
    checkbox.checked = checked
    checkbox.addEventListener('change', onChange)

    const text = document.createElement('span')
    text.textContent = labelText

    row.appendChild(checkbox)
    row.appendChild(text)
    parent.appendChild(row)
    return checkbox
  }

  private buildSlider(parent: HTMLElement, labelText: string, initial: number): HTMLInputElement {
    const row = document.createElement('label')
    row.className = 'controls-row'

    const label = document.createElement('span')
    label.className = 'controls-label'
    label.textContent = labelText

    const input = document.createElement('input')
    input.type = 'range'
    input.className = 'controls-slider'
    input.min = String(minSpacing)
    input.max = String(maxSpacing)
    input.step = '1'
    input.value = String(initial)

    const value = document.createElement('span')
    value.className = 'controls-value'
    value.textContent = String(initial)

    input.addEventListener('input', () => {
      value.textContent = input.value
      if (this.spacingCallback) this.spacingCallback(this.getState())
    })

    row.appendChild(label)
    row.appendChild(input)
    row.appendChild(value)
    parent.appendChild(row)
    return input
  }

  getState(): LayoutControlsState {
    return {
      folderSpacing: Number(this.folderInput.value),
      leafSpacing: Number(this.leafInput.value),
      mode: this.moonsCheckbox.checked ? 'moons' : 'radial',
      showOrigin: this.originCheckbox.checked,
      colorMode: this.colorDepthCheckbox.checked ? 'depth' : 'type',
      showLegend: this.legendCheckbox.checked,
    }
  }

  // Keeps the toggle in step when the legend is dismissed via its own close button.
  setShowLegend(visible: boolean): void {
    this.legendCheckbox.checked = visible
  }

  // Slider drags re-lay-out in place; the mode toggle re-frames since the structure changes shape;
  // the origin and colour toggles only restyle the existing nodes, so no re-layout at all.
  onSpacingChange(cb: (state: LayoutControlsState) => void): void {
    this.spacingCallback = cb
  }

  onModeChange(cb: (state: LayoutControlsState) => void): void {
    this.modeCallback = cb
  }

  onOriginToggle(cb: (state: LayoutControlsState) => void): void {
    this.originCallback = cb
  }

  onColorModeChange(cb: (state: LayoutControlsState) => void): void {
    this.colorModeCallback = cb
  }

  onLegendToggle(cb: (state: LayoutControlsState) => void): void {
    this.legendCallback = cb
  }
}
