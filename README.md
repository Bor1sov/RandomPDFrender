# PixiJS + Skia

Тестовый проект на TypeScript, который отображает один `PIXI.Container` двумя
способами:

- штатным `PIXI.CanvasRenderer` с `forceCanvas: true`;
- собственным обходчиком scene graph, рисующим через Skia CanvasKit.

Обе поверхности используют одну сцену, одинаковый порядок объектов,
вложенные трансформации и обработчики `pointerdown` / `pointerup`.

## Возможности

- `pixi.js-legacy@7.2.4`;
- вложенные `PIXI.Container`;
- translate, rotate, scale и pivot через локальные матрицы Pixi;
- `PIXI.Graphics`: polygon/drawShape, moveTo/lineTo, rect, circle, ellipse,
  rounded rect, fill и stroke;
- `PIXI.Sprite` с PNG-источником;
- общий hit-test для CanvasKit canvas;
- генерация случайных фигур и линий;
- экспорт `Graphics` как векторных PDF-примитивов;
- экспорт `Sprite` как bitmap-ресурса.

## Быстрый запуск

```bash
npm install
npm run dev
```

Production-проверка:

```bash
npm run check
npm run preview
```

## Архитектура

```text
src/
  app/             React UI
  interaction/     hit-test и события CanvasKit canvas
  pixi/            создание Application и демонстрационной сцены
  skia/            CanvasKit adapter, Graphics/Sprite renderers, PDF export
skia-pdf/          Embind binding и инструкция custom CanvasKit build
```

`SkiaRenderer` рекурсивно обходит `PIXI.Container`, применяет
`transform.localTransform`, учитывает alpha и вызывает специализированный
renderer для `Graphics` или `Sprite`. Порядок обхода совпадает с порядком
`children` Pixi.

## PDF backend

Стандартный npm-пакет `canvaskit-wasm` не экспортирует API Skia
`SkDocument/SkPDF`. Поэтому проект поддерживает два режима:

1. **Skia PDF Backend**. Точный режим ТЗ. Используется, когда в
   `public/canvaskit-pdf` установлен собственный CanvasKit build с
   `skia-pdf/pdf_bindings.cpp`.
2. **pdf-lib fallback**. Запускается сразу после `npm install`, сохраняет
   `PIXI.Graphics` как векторные PDF path-операторы и PNG как bitmap. Этот режим
   нужен только для удобной проверки приложения без локальной сборки Skia.

Инструкция сборки и установки точного backend находится в
[`skia-pdf/README.md`](./skia-pdf/README.md).

## Проверка

1. Сравните обе сцены визуально.
2. Нажмите на фигуру в каждом canvas: в журнале должны появиться одинаковые
   `pointerdown` и `pointerup`.
3. Добавьте несколько случайных объектов.
4. Экспортируйте PDF и увеличьте масштаб: контуры `Graphics` остаются
   векторными.
