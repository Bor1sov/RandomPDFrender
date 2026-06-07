import { Graphics, type DisplayObject } from 'pixi.js-legacy'
import {
  makeInteractive,
  type DemoScene,
  type SceneHooks,
} from './createDemoScene'

const COLORS = [0xff006e, 0x8338ec, 0x3a86ff, 0x06d6a0, 0xffbe0b]

const random = (minimum: number, maximum: number): number =>
  minimum + Math.random() * (maximum - minimum)

export const addRandomShape = (
  scene: DemoScene,
  hooks: SceneHooks,
): DisplayObject => {
  const graphics = new Graphics()
  const color = COLORS[Math.floor(Math.random() * COLORS.length)]
  const isLine = Math.random() > 0.55

  if (isLine) {
    graphics
      .lineStyle(random(4, 12), color, 1)
      .moveTo(random(-45, -15), random(-35, 35))
      .lineTo(random(25, 75), random(-40, 40))
  } else if (Math.random() > 0.5) {
    graphics
      .beginFill(color)
      .lineStyle(3, 0xffffff, 0.85)
      .drawEllipse(0, 0, random(22, 55), random(18, 45))
      .endFill()
  } else {
    const width = random(45, 100)
    const height = random(35, 85)
    graphics
      .beginFill(color)
      .lineStyle(3, 0xffffff, 0.85)
      .drawRect(-width / 2, -height / 2, width, height)
      .endFill()
  }

  graphics.position.set(random(80, 640), random(80, 420))
  graphics.angle = random(-35, 35)
  graphics.scale.set(random(0.75, 1.25), random(0.75, 1.25))

  const label = `Случайный объект ${scene.root.children.length + 1}`
  makeInteractive(graphics, label, scene.interactiveObjects, hooks)
  scene.root.addChild(graphics)
  hooks.onLog(`${label} добавлен`)
  hooks.onChange()

  return graphics
}
