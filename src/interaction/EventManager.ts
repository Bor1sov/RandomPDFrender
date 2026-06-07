import {
  Point,
  type Container,
  type DisplayObject,
  type FederatedPointerEvent,
} from 'pixi.js-legacy'
import { hitTest } from './hitTest'

export class EventManager {
  private readonly canvas: HTMLCanvasElement
  private readonly height: number
  private readonly interactiveObjects: Set<DisplayObject>
  private readonly onDispatch: () => void
  private readonly root: Container
  private readonly width: number
  private pressedTarget: DisplayObject | null = null

  constructor(
    canvas: HTMLCanvasElement,
    root: Container,
    interactiveObjects: Set<DisplayObject>,
    width: number,
    height: number,
    onDispatch: () => void,
  ) {
    this.canvas = canvas
    this.root = root
    this.interactiveObjects = interactiveObjects
    this.width = width
    this.height = height
    this.onDispatch = onDispatch
    canvas.addEventListener('pointerdown', this.handlePointerDown)
    canvas.addEventListener('pointerup', this.handlePointerUp)
    canvas.addEventListener('pointercancel', this.handlePointerCancel)
  }

  private coordinates(event: PointerEvent): { x: number; y: number } {
    const bounds = this.canvas.getBoundingClientRect()

    return {
      x: ((event.clientX - bounds.left) / bounds.width) * this.width,
      y: ((event.clientY - bounds.top) / bounds.height) * this.height,
    }
  }

  private handlePointerDown = (event: PointerEvent): void => {
    const { x, y } = this.coordinates(event)
    this.pressedTarget = hitTest(
      this.root,
      x,
      y,
      this.interactiveObjects,
    )

    if (this.pressedTarget) {
      this.canvas.setPointerCapture(event.pointerId)
      this.pressedTarget.emit('pointerdown', {
        global: new Point(x, y),
      } as FederatedPointerEvent)
      this.onDispatch()
    }
  }

  private handlePointerUp = (event: PointerEvent): void => {
    const { x, y } = this.coordinates(event)
    const target = hitTest(this.root, x, y, this.interactiveObjects)

    if (target) {
      target.emit('pointerup', {
        global: new Point(x, y),
      } as FederatedPointerEvent)
    } else if (this.pressedTarget) {
      this.pressedTarget.emit('pointerupoutside', {
        global: new Point(x, y),
      } as FederatedPointerEvent)
    }

    this.pressedTarget = null
    this.onDispatch()
  }

  private handlePointerCancel = (): void => {
    this.pressedTarget?.emit(
      'pointerupoutside',
      undefined as unknown as FederatedPointerEvent,
    )
    this.pressedTarget = null
    this.onDispatch()
  }

  destroy(): void {
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown)
    this.canvas.removeEventListener('pointerup', this.handlePointerUp)
    this.canvas.removeEventListener('pointercancel', this.handlePointerCancel)
  }
}
