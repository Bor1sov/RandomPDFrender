import {
  Container,
  Graphics,
  Sprite,
  type DisplayObject,
  type Matrix,
} from 'pixi.js-legacy'
import { initCanvasKit } from './initCanvasKit'
import { renderGraphics } from './renderGraphics'
import { renderSprite, SpriteImageCache } from './renderSprite'
import type {
  CanvasKitWithPdf,
  SkCanvas,
  SkSurface,
} from './types'

const toSkiaMatrix = (matrix: Matrix): number[] => [
  matrix.a,
  matrix.c,
  matrix.tx,
  matrix.b,
  matrix.d,
  matrix.ty,
  0,
  0,
  1,
]

export class SkiaRenderer {
  readonly CanvasKit: CanvasKitWithPdf
  private readonly imageCache: SpriteImageCache
  private readonly surface: SkSurface

  private constructor(CanvasKit: CanvasKitWithPdf, surface: SkSurface) {
    this.CanvasKit = CanvasKit
    this.surface = surface
    this.imageCache = new SpriteImageCache(CanvasKit)
  }

  static async create(canvas: HTMLCanvasElement): Promise<SkiaRenderer> {
    const CanvasKit = await initCanvasKit()
    const surface = CanvasKit.MakeCanvasSurface(canvas)

    if (!surface) {
      throw new Error('CanvasKit не удалось создать поверхность для отрисовки')
    }

    return new SkiaRenderer(CanvasKit, surface)
  }

  private async renderObject(
    object: DisplayObject,
    canvas: SkCanvas,
    parentAlpha: number,
  ): Promise<void> {
    if (!object.visible || !object.renderable) {
      return
    }

    object.transform.updateLocalTransform()
    const alpha = parentAlpha * object.alpha

    canvas.save()
    canvas.concat(toSkiaMatrix(object.transform.localTransform))

    if (object instanceof Graphics) {
      renderGraphics(this.CanvasKit, canvas, object, alpha)
    } else if (object instanceof Sprite) {
      await renderSprite(
        this.CanvasKit,
        canvas,
        object,
        alpha,
        this.imageCache,
      )
    }

    if (object instanceof Container) {
      for (const child of object.children) {
        await this.renderObject(child, canvas, alpha)
      }
    }

    canvas.restore()
  }

  async renderToCanvas(
    container: Container,
    canvas: SkCanvas,
    clear = false,
  ): Promise<void> {
    if (clear) {
      canvas.clear(this.CanvasKit.Color(244, 247, 251, 1))
    }

    await this.renderObject(container, canvas, 1)
  }

  async render(container: Container): Promise<void> {
    await this.renderToCanvas(container, this.surface.getCanvas(), true)
    this.surface.flush()
  }

  destroy(): void {
    this.imageCache.destroy()
    this.surface.delete()
  }
}
