import {
  Container,
  Graphics,
  Sprite,
  Texture,
  type DisplayObject,
} from 'pixi.js-legacy'

export interface DemoScene {
  interactiveObjects: Set<DisplayObject>
  root: Container
}

export interface SceneHooks {
  onChange: () => void
  onLog: (message: string) => void
}

const createSpriteTexture = (): Texture => {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const context = canvas.getContext('2d')

  if (!context) {
    throw new Error('Не удалось создать демонстрационную PNG-текстуру')
  }

  const gradient = context.createLinearGradient(0, 0, 128, 128)
  gradient.addColorStop(0, '#ffb703')
  gradient.addColorStop(1, '#fb5607')
  context.fillStyle = gradient
  context.fillRect(0, 0, 128, 128)
  context.fillStyle = 'rgba(255, 255, 255, 0.9)'
  context.beginPath()
  context.arc(64, 64, 38, 0, Math.PI * 2)
  context.fill()
  context.fillStyle = '#293241'
  context.fillRect(42, 48, 12, 12)
  context.fillRect(74, 48, 12, 12)
  context.strokeStyle = '#293241'
  context.lineWidth = 7
  context.lineCap = 'round'
  context.beginPath()
  context.moveTo(43, 82)
  context.quadraticCurveTo(64, 101, 86, 82)
  context.stroke()

  return Texture.from(canvas)
}

export const makeInteractive = (
  object: DisplayObject,
  label: string,
  interactiveObjects: Set<DisplayObject>,
  hooks: SceneHooks,
): void => {
  object.eventMode = 'static'
  object.cursor = 'pointer'
  object.name = label
  interactiveObjects.add(object)

  object.on('pointerdown', () => {
    object.alpha = 0.62
    hooks.onLog(`${label}: указатель нажат`)
    hooks.onChange()
  })
  object.on('pointerup', () => {
    object.alpha = 1
    hooks.onLog(`${label}: указатель отпущен`)
    hooks.onChange()
  })
  object.on('pointerupoutside', () => {
    object.alpha = 1
    hooks.onChange()
  })
}

export const createDemoScene = (hooks: SceneHooks): DemoScene => {
  const root = new Container()
  const subContainer = new Container()
  const interactiveObjects = new Set<DisplayObject>()

  const g1 = new Graphics()
  g1
    .beginFill(0xef233c)
    .lineStyle(5, 0xffffff, 0.9)
    .drawEllipse(0, 0, 100, 50)
    .endFill()
  g1.position.set(210, 125)
  g1.angle = 30
  makeInteractive(g1, 'Красный эллипс', interactiveObjects, hooks)

  const g2 = new Graphics()
  g2
    .beginFill(0x4361ee)
    .lineStyle(4, 0x14213d, 0.8)
    .drawRect(-50, -75, 100, 150)
    .endFill()
  g2.position.set(420, 150)
  g2.angle = 15
  g2.scale.set(1.15, 1.05)
  makeInteractive(g2, 'Синий прямоугольник', interactiveObjects, hooks)

  const g3 = new Graphics()
  g3.lineStyle(10, 0x293241, 1).moveTo(0, 0).lineTo(150, 100)
  g3.angle = -20

  const g4 = new Graphics()
  g4.lineStyle(10, 0xffc300, 1).moveTo(0, 70).lineTo(150, -30)
  g4.angle = 20

  subContainer.position.set(70, 290)
  subContainer.rotation = -0.08
  subContainer.addChild(g3, g4)
  makeInteractive(g3, 'Тёмная линия', interactiveObjects, hooks)
  makeInteractive(g4, 'Жёлтая линия', interactiveObjects, hooks)

  const sprite = new Sprite(createSpriteTexture())
  sprite.anchor.set(0.5)
  sprite.position.set(600, 105)
  sprite.scale.set(0.72)
  sprite.angle = -8
  makeInteractive(sprite, 'PNG-спрайт', interactiveObjects, hooks)

  const nested = new Container()
  nested.position.set(430, 345)
  nested.angle = -12
  nested.scale.set(1.15, 0.9)

  const nestedShape = new Graphics()
  nestedShape
    .beginFill(0x06d6a0)
    .lineStyle(6, 0x073b4c, 1)
    .drawRoundedRect(-75, -45, 150, 90, 22)
    .endFill()
  nested.addChild(nestedShape)
  makeInteractive(
    nestedShape,
    'Вложенный скруглённый прямоугольник',
    interactiveObjects,
    hooks,
  )

  root.addChild(subContainer, g1, g2, sprite, nested)

  return { root, interactiveObjects }
}
