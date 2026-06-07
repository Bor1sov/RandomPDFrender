import { Application } from 'pixi.js-legacy'

export const STAGE_WIDTH = 720
export const STAGE_HEIGHT = 480

export const createPixiApp = (host: HTMLElement): Application => {
  const app = new Application({
    width: STAGE_WIDTH,
    height: STAGE_HEIGHT,
    backgroundColor: 0xf4f7fb,
    antialias: true,
    forceCanvas: true,
    resolution: 1,
  })

  const canvas = app.view as HTMLCanvasElement
  canvas.className = 'render-canvas'
  canvas.setAttribute('aria-label', 'Рендерер PixiJS Canvas')
  host.append(canvas)

  return app
}
