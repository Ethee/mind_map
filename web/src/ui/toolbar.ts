// ABOUTME: Toolbar with root path input, load/reset controls, visibility toggles, and status line.
// ABOUTME: Emits load events on button click, Enter in the input, or toggle change; emits reset on reset click.

export interface ToolbarState {
  root: string
  hidden: boolean
  ignored: boolean
}

export class Toolbar {
  private rootInput: HTMLInputElement
  private hiddenCheckbox: HTMLInputElement
  private ignoredCheckbox: HTMLInputElement
  private statusLine: HTMLElement
  private loadCallback: ((state: ToolbarState) => void) | null = null
  private resetCallback: (() => void) | null = null

  constructor(container: HTMLElement) {
    const root = document.createElement('div')
    root.className = 'toolbar'

    const controls = document.createElement('div')
    controls.className = 'toolbar-controls'

    this.rootInput = document.createElement('input')
    this.rootInput.type = 'text'
    this.rootInput.className = 'toolbar-root-input'
    this.rootInput.placeholder = 'Root path'
    this.rootInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') this.emitLoad()
    })

    const loadButton = document.createElement('button')
    loadButton.type = 'button'
    loadButton.className = 'toolbar-load'
    loadButton.textContent = 'Load'
    loadButton.addEventListener('click', () => this.emitLoad())

    this.hiddenCheckbox = this.buildToggle(controls, 'Show hidden')
    this.ignoredCheckbox = this.buildToggle(controls, 'Show ignored')

    const resetButton = document.createElement('button')
    resetButton.type = 'button'
    resetButton.className = 'toolbar-reset'
    resetButton.textContent = 'Reset view'
    resetButton.addEventListener('click', () => {
      if (this.resetCallback) this.resetCallback()
    })

    controls.insertBefore(loadButton, controls.firstChild)
    controls.insertBefore(this.rootInput, loadButton)
    controls.appendChild(resetButton)

    this.statusLine = document.createElement('div')
    this.statusLine.className = 'toolbar-status'

    root.appendChild(controls)
    root.appendChild(this.statusLine)

    container.appendChild(root)
  }

  private buildToggle(parent: HTMLElement, labelText: string): HTMLInputElement {
    const label = document.createElement('label')
    label.className = 'toolbar-toggle'

    const checkbox = document.createElement('input')
    checkbox.type = 'checkbox'
    checkbox.className = 'toolbar-toggle-input'
    checkbox.addEventListener('change', () => this.emitLoad())

    const text = document.createElement('span')
    text.className = 'toolbar-toggle-label'
    text.textContent = labelText

    label.appendChild(checkbox)
    label.appendChild(text)
    parent.appendChild(label)

    return checkbox
  }

  private emitLoad(): void {
    if (this.loadCallback) this.loadCallback(this.getState())
  }

  setRoot(path: string): void {
    this.rootInput.value = path
  }

  getState(): ToolbarState {
    return {
      root: this.rootInput.value.trim(),
      hidden: this.hiddenCheckbox.checked,
      ignored: this.ignoredCheckbox.checked,
    }
  }

  onLoad(cb: (state: ToolbarState) => void): void {
    this.loadCallback = cb
  }

  onReset(cb: () => void): void {
    this.resetCallback = cb
  }

  setStatus(message: string, isError = false): void {
    this.statusLine.textContent = message
    this.statusLine.classList.toggle('toolbar-status-error', isError)
  }
}
