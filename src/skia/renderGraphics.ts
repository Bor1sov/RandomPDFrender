import type { CanvasKit, Paint, Path } from 'canvaskit-wasm'
import type { Graphics, Matrix } from 'pixi.js-legacy'
import {
  extractGraphicsPrimitives,
  type GraphicsPrimitive,
  type PaintStyle,
  type StrokeStyle,
} from './graphicsPrimitives'
import type { SkCanvas } from './types'

const toColor = (CanvasKit: CanvasKit, color: number, alpha: number) =>
  CanvasKit.Color(
    (color >> 16) & 0xff,
    (color >> 8) & 0xff,
    color & 0xff,
    alpha,
  )

const toMatrix = (matrix: Matrix): number[] => [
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

const makePaint = (
  CanvasKit: CanvasKit,
  style: PaintStyle,
  alpha: number,
  stroke?: StrokeStyle,
): Paint => {
  const paint = new CanvasKit.Paint()
  paint.setAntiAlias(true)
  paint.setColor(toColor(CanvasKit, style.color, style.alpha * alpha))
  paint.setStyle(stroke ? CanvasKit.PaintStyle.Stroke : CanvasKit.PaintStyle.Fill)

  if (stroke) {
    paint.setStrokeWidth(stroke.width)
    paint.setStrokeMiter(stroke.miterLimit)

    const cap =
      stroke.cap === 'round'
        ? CanvasKit.StrokeCap.Round
        : stroke.cap === 'square'
          ? CanvasKit.StrokeCap.Square
          : CanvasKit.StrokeCap.Butt
    const join =
      stroke.join === 'round'
        ? CanvasKit.StrokeJoin.Round
        : stroke.join === 'bevel'
          ? CanvasKit.StrokeJoin.Bevel
          : CanvasKit.StrokeJoin.Miter

    paint.setStrokeCap(cap)
    paint.setStrokeJoin(join)
  }

  return paint
}

const createPath = (
  CanvasKit: CanvasKit,
  primitive: GraphicsPrimitive,
): Path | null => {
  if (primitive.shape.kind !== 'path' || primitive.shape.points.length < 2) {
    return null
  }

  const builder = new CanvasKit.PathBuilder()
  const [firstX, firstY, ...rest] = primitive.shape.points
  builder.moveTo(firstX, firstY)

  for (let index = 0; index < rest.length; index += 2) {
    builder.lineTo(rest[index], rest[index + 1])
  }

  if (primitive.shape.close) {
    builder.close()
  }

  const path = builder.snapshot()
  builder.delete()

  return path
}

const drawShape = (
  CanvasKit: CanvasKit,
  canvas: SkCanvas,
  primitive: GraphicsPrimitive,
  paint: Paint,
): void => {
  const shape = primitive.shape

  switch (shape.kind) {
    case 'rect':
      canvas.drawRect(
        CanvasKit.LTRBRect(
          shape.x,
          shape.y,
          shape.x + shape.width,
          shape.y + shape.height,
        ),
        paint,
      )
      break
    case 'roundedRect':
      canvas.drawRRect(
        CanvasKit.RRectXY(
          CanvasKit.LTRBRect(
            shape.x,
            shape.y,
            shape.x + shape.width,
            shape.y + shape.height,
          ),
          shape.radius,
          shape.radius,
        ),
        paint,
      )
      break
    case 'ellipse':
      canvas.drawOval(
        CanvasKit.LTRBRect(
          shape.cx - shape.rx,
          shape.cy - shape.ry,
          shape.cx + shape.rx,
          shape.cy + shape.ry,
        ),
        paint,
      )
      break
    case 'path': {
      const path = createPath(CanvasKit, primitive)

      if (path) {
        canvas.drawPath(path, paint)
        path.delete()
      }
      break
    }
  }
}

export const renderGraphics = (
  CanvasKit: CanvasKit,
  canvas: SkCanvas,
  graphics: Graphics,
  alpha: number,
): void => {
  for (const primitive of extractGraphicsPrimitives(graphics)) {
    canvas.save()

    if (primitive.matrix) {
      canvas.concat(toMatrix(primitive.matrix))
    }

    if (primitive.fill) {
      const fillPaint = makePaint(CanvasKit, primitive.fill, alpha)
      drawShape(CanvasKit, canvas, primitive, fillPaint)
      fillPaint.delete()
    }

    if (primitive.stroke) {
      const strokePaint = makePaint(
        CanvasKit,
        primitive.stroke,
        alpha,
        primitive.stroke,
      )
      drawShape(CanvasKit, canvas, primitive, strokePaint)
      strokePaint.delete()
    }

    canvas.restore()
  }
}
