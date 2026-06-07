import {
  Container,
  Graphics,
  Point,
  Sprite,
  Transform,
  type DisplayObject,
} from 'pixi.js-legacy'

const updateTransforms = (
  object: DisplayObject,
  parentTransform: Transform,
): void => {
  object.transform.updateTransform(parentTransform)

  if (object instanceof Container) {
    for (const child of object.children) {
      updateTransforms(child, object.transform)
    }
  }
}

const hitTestObject = (
  object: DisplayObject,
  point: Point,
  interactiveObjects: Set<DisplayObject>,
): DisplayObject | null => {
  if (!object.visible || !object.renderable) {
    return null
  }

  if (object instanceof Container && object.interactiveChildren) {
    for (let index = object.children.length - 1; index >= 0; index -= 1) {
      const target = hitTestObject(
        object.children[index],
        point,
        interactiveObjects,
      )

      if (target) {
        return target
      }
    }
  }

  if (
    interactiveObjects.has(object) &&
    (object instanceof Graphics || object instanceof Sprite) &&
    object.containsPoint(point)
  ) {
    return object
  }

  return null
}

export const hitTest = (
  root: Container,
  x: number,
  y: number,
  interactiveObjects: Set<DisplayObject>,
): DisplayObject | null => {
  updateTransforms(root, Transform.IDENTITY)

  return hitTestObject(root, new Point(x, y), interactiveObjects)
}
