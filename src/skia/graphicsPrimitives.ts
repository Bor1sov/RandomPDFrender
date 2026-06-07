import {
  SHAPES,
  type Graphics,
  type GraphicsData,
  type Matrix,
} from 'pixi.js-legacy'

export interface PaintStyle {
  alpha: number
  color: number
}

export interface StrokeStyle extends PaintStyle {
  cap: string
  join: string
  miterLimit: number
  width: number
}

type PrimitiveShape =
  | { kind: 'ellipse'; cx: number; cy: number; rx: number; ry: number }
  | { kind: 'path'; close: boolean; points: number[] }
  | { kind: 'rect'; height: number; width: number; x: number; y: number }
  | {
      kind: 'roundedRect'
      height: number
      radius: number
      width: number
      x: number
      y: number
    }

export interface GraphicsPrimitive {
  fill?: PaintStyle
  matrix?: Matrix
  shape: PrimitiveShape
  stroke?: StrokeStyle
}

const visibleFill = (data: GraphicsData): PaintStyle | undefined =>
  data.fillStyle.visible
    ? {
        color: data.fillStyle.color,
        alpha: data.fillStyle.alpha,
      }
    : undefined

const visibleStroke = (data: GraphicsData): StrokeStyle | undefined =>
  data.lineStyle.visible && data.lineStyle.width > 0
    ? {
        color: data.lineStyle.color,
        alpha: data.lineStyle.alpha,
        width: data.lineStyle.width,
        cap: String(data.lineStyle.cap),
        join: String(data.lineStyle.join),
        miterLimit: data.lineStyle.miterLimit,
      }
    : undefined

const shapeFromData = (data: GraphicsData): PrimitiveShape | null => {
  switch (data.type) {
    case SHAPES.RECT: {
      const shape = data.shape as {
        x: number
        y: number
        width: number
        height: number
      }

      return { kind: 'rect', ...shape }
    }
    case SHAPES.CIRC: {
      const shape = data.shape as { x: number; y: number; radius: number }

      return {
        kind: 'ellipse',
        cx: shape.x,
        cy: shape.y,
        rx: shape.radius,
        ry: shape.radius,
      }
    }
    case SHAPES.ELIP: {
      const shape = data.shape as {
        x: number
        y: number
        width: number
        height: number
      }

      return {
        kind: 'ellipse',
        cx: shape.x,
        cy: shape.y,
        rx: shape.width,
        ry: shape.height,
      }
    }
    case SHAPES.RREC: {
      const shape = data.shape as {
        x: number
        y: number
        width: number
        height: number
        radius: number
      }

      return { kind: 'roundedRect', ...shape }
    }
    case SHAPES.POLY: {
      const shape = data.shape as { points: number[]; closeStroke: boolean }

      return {
        kind: 'path',
        points: [...shape.points],
        close: shape.closeStroke,
      }
    }
    default:
      return null
  }
}

export const extractGraphicsPrimitives = (
  graphics: Graphics,
): GraphicsPrimitive[] =>
  graphics.geometry.graphicsData.flatMap((data) => {
    const shape = shapeFromData(data)

    if (!shape) {
      return []
    }

    return [
      {
        shape,
        fill: visibleFill(data),
        stroke: visibleStroke(data),
        matrix: data.matrix || undefined,
      },
    ]
  })
