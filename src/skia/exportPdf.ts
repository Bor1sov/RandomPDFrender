import {
  LineCapStyle,
  LineJoinStyle,
  PDFDocument,
  appendBezierCurve,
  closePath,
  concatTransformationMatrix,
  fill,
  fillAndStroke,
  lineTo,
  moveTo,
  popGraphicsState,
  pushGraphicsState,
  rectangle,
  setFillingRgbColor,
  setLineCap,
  setLineJoin,
  setLineWidth,
  setStrokingRgbColor,
  stroke,
  type PDFImage,
  type PDFPage,
} from 'pdf-lib'
import {
  Container,
  Graphics,
  Sprite,
  type BaseTexture,
  type DisplayObject,
  type Matrix,
} from 'pixi.js-legacy'
import { extractGraphicsPrimitives } from './graphicsPrimitives'
import { getTextureBytes } from './renderSprite'
import type { SkiaRenderer } from './SkiaRenderer'

export type PdfBackend = 'PDF-бэкенд Skia' | 'резервный экспорт pdf-lib'

const download = (bytes: Uint8Array, filename: string): void => {
  const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

const rgb = (color: number): [number, number, number] => [
  ((color >> 16) & 0xff) / 255,
  ((color >> 8) & 0xff) / 255,
  (color & 0xff) / 255,
]

const pushMatrix = (page: PDFPage, matrix: Matrix): void => {
  page.pushOperators(
    concatTransformationMatrix(
      matrix.a,
      matrix.b,
      matrix.c,
      matrix.d,
      matrix.tx,
      matrix.ty,
    ),
  )
}

const appendEllipse = (
  page: PDFPage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
): void => {
  const kappa = 0.552284749831
  page.pushOperators(
    moveTo(cx + rx, cy),
    appendBezierCurve(
      cx + rx,
      cy + kappa * ry,
      cx + kappa * rx,
      cy + ry,
      cx,
      cy + ry,
    ),
    appendBezierCurve(
      cx - kappa * rx,
      cy + ry,
      cx - rx,
      cy + kappa * ry,
      cx - rx,
      cy,
    ),
    appendBezierCurve(
      cx - rx,
      cy - kappa * ry,
      cx - kappa * rx,
      cy - ry,
      cx,
      cy - ry,
    ),
    appendBezierCurve(
      cx + kappa * rx,
      cy - ry,
      cx + rx,
      cy - kappa * ry,
      cx + rx,
      cy,
    ),
    closePath(),
  )
}

const appendRoundedRect = (
  page: PDFPage,
  x: number,
  y: number,
  width: number,
  height: number,
  requestedRadius: number,
): void => {
  const radius = Math.min(requestedRadius, width / 2, height / 2)
  const kappa = 0.552284749831

  page.pushOperators(
    moveTo(x + radius, y),
    lineTo(x + width - radius, y),
    appendBezierCurve(
      x + width - radius + radius * kappa,
      y,
      x + width,
      y + radius - radius * kappa,
      x + width,
      y + radius,
    ),
    lineTo(x + width, y + height - radius),
    appendBezierCurve(
      x + width,
      y + height - radius + radius * kappa,
      x + width - radius + radius * kappa,
      y + height,
      x + width - radius,
      y + height,
    ),
    lineTo(x + radius, y + height),
    appendBezierCurve(
      x + radius - radius * kappa,
      y + height,
      x,
      y + height - radius + radius * kappa,
      x,
      y + height - radius,
    ),
    lineTo(x, y + radius),
    appendBezierCurve(
      x,
      y + radius - radius * kappa,
      x + radius - radius * kappa,
      y,
      x + radius,
      y,
    ),
    closePath(),
  )
}

const drawGraphics = (page: PDFPage, graphics: Graphics): void => {
  for (const primitive of extractGraphicsPrimitives(graphics)) {
    page.pushOperators(pushGraphicsState())

    if (primitive.matrix) {
      pushMatrix(page, primitive.matrix)
    }

    if (primitive.fill) {
      page.pushOperators(setFillingRgbColor(...rgb(primitive.fill.color)))
    }

    if (primitive.stroke) {
      const cap =
        primitive.stroke.cap === 'round'
          ? LineCapStyle.Round
          : primitive.stroke.cap === 'square'
            ? LineCapStyle.Projecting
            : LineCapStyle.Butt
      const join =
        primitive.stroke.join === 'round'
          ? LineJoinStyle.Round
          : primitive.stroke.join === 'bevel'
            ? LineJoinStyle.Bevel
            : LineJoinStyle.Miter

      page.pushOperators(
        setStrokingRgbColor(...rgb(primitive.stroke.color)),
        setLineWidth(primitive.stroke.width),
        setLineCap(cap),
        setLineJoin(join),
      )
    }

    switch (primitive.shape.kind) {
      case 'rect':
        page.pushOperators(
          rectangle(
            primitive.shape.x,
            primitive.shape.y,
            primitive.shape.width,
            primitive.shape.height,
          ),
        )
        break
      case 'roundedRect':
        appendRoundedRect(
          page,
          primitive.shape.x,
          primitive.shape.y,
          primitive.shape.width,
          primitive.shape.height,
          primitive.shape.radius,
        )
        break
      case 'ellipse':
        appendEllipse(
          page,
          primitive.shape.cx,
          primitive.shape.cy,
          primitive.shape.rx,
          primitive.shape.ry,
        )
        break
      case 'path': {
        const [x, y, ...points] = primitive.shape.points
        page.pushOperators(moveTo(x, y))

        for (let index = 0; index < points.length; index += 2) {
          page.pushOperators(lineTo(points[index], points[index + 1]))
        }

        if (primitive.shape.close) {
          page.pushOperators(closePath())
        }
        break
      }
    }

    page.pushOperators(
      primitive.fill && primitive.stroke
        ? fillAndStroke()
        : primitive.fill
          ? fill()
          : stroke(),
      popGraphicsState(),
    )
  }
}

const renderFallbackObject = async (
  document: PDFDocument,
  page: PDFPage,
  object: DisplayObject,
  images: WeakMap<BaseTexture, Promise<PDFImage>>,
): Promise<void> => {
  if (!object.visible || !object.renderable) {
    return
  }

  object.transform.updateLocalTransform()
  page.pushOperators(pushGraphicsState())
  pushMatrix(page, object.transform.localTransform)

  if (object instanceof Graphics) {
    drawGraphics(page, object)
  } else if (object instanceof Sprite) {
    let imagePromise = images.get(object.texture.baseTexture)

    if (!imagePromise) {
      imagePromise = getTextureBytes(object.texture.baseTexture).then((bytes) =>
        document.embedPng(bytes),
      )
      images.set(object.texture.baseTexture, imagePromise)
    }

    const image = await imagePromise
    const { frame, orig } = object.texture
    const x = -object.anchor.x * orig.width
    const y = -object.anchor.y * orig.height

    if (
      frame.x === 0 &&
      frame.y === 0 &&
      frame.width === image.width &&
      frame.height === image.height
    ) {
      page.drawImage(image, {
        x,
        y: y + orig.height,
        width: orig.width,
        height: -orig.height,
        opacity: object.alpha,
      })
    }
  }

  if (object instanceof Container) {
    for (const child of object.children) {
      await renderFallbackObject(document, page, child, images)
    }
  }

  page.pushOperators(popGraphicsState())
}

const exportWithPdfLib = async (
  root: Container,
  width: number,
  height: number,
): Promise<Uint8Array> => {
  const document = await PDFDocument.create()
  document.setTitle('Сцена PixiJS и Skia')
  document.setCreator('Демонстрация PixiJS + Skia')
  const page = document.addPage([width, height])
  page.pushOperators(concatTransformationMatrix(1, 0, 0, -1, 0, height))
  await renderFallbackObject(document, page, root, new WeakMap())

  return document.save()
}

export const exportPdf = async (
  renderer: SkiaRenderer,
  root: Container,
  width: number,
  height: number,
): Promise<PdfBackend> => {
  if (renderer.CanvasKit.MakePDFDocument) {
    const document = renderer.CanvasKit.MakePDFDocument()
    const canvas = document.beginPage(width, height)
    await renderer.renderToCanvas(root, canvas)
    document.endPage()
    const bytes = document.close()
    document.delete()
    download(bytes, 'pixi-skia-scene.pdf')

    return 'PDF-бэкенд Skia'
  }

  const bytes = await exportWithPdfLib(root, width, height)
  download(bytes, 'pixi-skia-scene.pdf')

  return 'резервный экспорт pdf-lib'
}
