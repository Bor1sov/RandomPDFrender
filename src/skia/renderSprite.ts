import type { BaseTexture, Sprite } from 'pixi.js-legacy'
import type { CanvasKit } from 'canvaskit-wasm'
import type { SkCanvas, SkImage } from './types'

const canvasToBytes = async (
  canvas: HTMLCanvasElement | OffscreenCanvas,
): Promise<Uint8Array> => {
  const blob =
    canvas instanceof HTMLCanvasElement
      ? await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob((value) => {
            if (value) resolve(value)
            else reject(new Error('Не удалось закодировать холст спрайта'))
          }, 'image/png'),
        )
      : await canvas.convertToBlob({ type: 'image/png' })

  return new Uint8Array(await blob.arrayBuffer())
}

const sourceToBytes = async (source: unknown): Promise<Uint8Array> => {
  if (source instanceof HTMLCanvasElement || source instanceof OffscreenCanvas) {
    return canvasToBytes(source)
  }

  if (source instanceof HTMLImageElement) {
    const response = await fetch(source.currentSrc || source.src)
    return new Uint8Array(await response.arrayBuffer())
  }

  if (source instanceof ImageBitmap) {
    const canvas = new OffscreenCanvas(source.width, source.height)
    canvas.getContext('2d')?.drawImage(source, 0, 0)
    return canvasToBytes(canvas)
  }

  throw new Error('Источник текстуры PIXI.Sprite не поддерживается')
}

export const getTextureBytes = async (
  baseTexture: BaseTexture,
): Promise<Uint8Array> => {
  const resource = baseTexture.resource as { source?: unknown }

  if (!resource.source) {
    throw new Error('У текстуры PIXI нет доступного источника изображения')
  }

  return sourceToBytes(resource.source)
}

export class SpriteImageCache {
  private readonly CanvasKit: CanvasKit
  private readonly images = new Set<SkImage>()
  private readonly pending = new WeakMap<BaseTexture, Promise<SkImage | null>>()

  constructor(CanvasKit: CanvasKit) {
    this.CanvasKit = CanvasKit
  }

  get(baseTexture: BaseTexture): Promise<SkImage | null> {
    const cached = this.pending.get(baseTexture)

    if (cached) {
      return cached
    }

    const pending = getTextureBytes(baseTexture).then((bytes) => {
      const image = this.CanvasKit.MakeImageFromEncoded(bytes)

      if (image) {
        this.images.add(image)
      }

      return image
    })
    this.pending.set(baseTexture, pending)

    return pending
  }

  destroy(): void {
    for (const image of this.images) {
      image.delete()
    }
    this.images.clear()
  }
}

export const renderSprite = async (
  CanvasKit: CanvasKit,
  canvas: SkCanvas,
  sprite: Sprite,
  alpha: number,
  imageCache: SpriteImageCache,
): Promise<void> => {
  const image = await imageCache.get(sprite.texture.baseTexture)

  if (!image) {
    return
  }

  const { frame, orig } = sprite.texture
  const left = -sprite.anchor.x * orig.width
  const top = -sprite.anchor.y * orig.height
  const paint = new CanvasKit.Paint()
  paint.setAntiAlias(true)
  paint.setAlphaf(alpha)

  canvas.drawImageRect(
    image,
    CanvasKit.LTRBRect(
      frame.x,
      frame.y,
      frame.x + frame.width,
      frame.y + frame.height,
    ),
    CanvasKit.LTRBRect(left, top, left + orig.width, top + orig.height),
    paint,
  )
  paint.delete()
}
