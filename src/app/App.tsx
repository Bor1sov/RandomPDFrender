import { useEffect, useRef, useState } from 'react'
import type { Application } from 'pixi.js-legacy'
import { EventManager } from '../interaction/EventManager'
import {
  createDemoScene,
  type DemoScene,
  type SceneHooks,
} from '../pixi/createDemoScene'
import {
  createPixiApp,
  STAGE_HEIGHT,
  STAGE_WIDTH,
} from '../pixi/createPixiApp'
import { addRandomShape } from '../pixi/scenes'
import { exportPdf, type PdfBackend } from '../skia/exportPdf'
import { SkiaRenderer } from '../skia/SkiaRenderer'
import './App.css'

interface Controller {
  addShape: () => void
  export: () => Promise<PdfBackend>
}

function App() {
  const pixiHostRef = useRef<HTMLDivElement>(null)
  const skiaCanvasRef = useRef<HTMLCanvasElement>(null)
  const controllerRef = useRef<Controller>(null)
  const [status, setStatus] = useState('Загрузка CanvasKit WASM...')
  const [logs, setLogs] = useState<string[]>([])
  const [objectCount, setObjectCount] = useState(0)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    const pixiHost = pixiHostRef.current
    const skiaCanvas = skiaCanvasRef.current

    if (!pixiHost || !skiaCanvas) {
      return
    }

    let cancelled = false
    let app: Application | undefined
    let renderer: SkiaRenderer | undefined
    let eventManager: EventManager | undefined

    const setup = async () => {
      app = createPixiApp(pixiHost)
      let renderSkia = () => {}
      const hooks: SceneHooks = {
        onChange: () => renderSkia(),
        onLog: (message) =>
          setLogs((current) => [
            `${new Date().toLocaleTimeString()} ${message}`,
            ...current.slice(0, 5),
          ]),
      }
      const scene: DemoScene = createDemoScene(hooks)
      app.stage.addChild(scene.root)
      renderer = await SkiaRenderer.create(skiaCanvas)

      if (cancelled) {
        renderer.destroy()
        return
      }

      renderSkia = () => {
        void renderer?.render(scene.root)
      }
      await renderer.render(scene.root)
      eventManager = new EventManager(
        skiaCanvas,
        scene.root,
        scene.interactiveObjects,
        STAGE_WIDTH,
        STAGE_HEIGHT,
        renderSkia,
      )
      controllerRef.current = {
        addShape: () => {
          addRandomShape(scene, hooks)
          setObjectCount(scene.root.children.length)
        },
        export: () =>
          exportPdf(
            renderer as SkiaRenderer,
            scene.root,
            STAGE_WIDTH,
            STAGE_HEIGHT,
          ),
      }
      setObjectCount(scene.root.children.length)
      setStatus(
        renderer.CanvasKit.MakePDFDocument
          ? 'Готово. Пользовательская сборка CanvasKit включает PDF-бэкенд Skia.'
          : 'Готово. Загружен стандартный CanvasKit, используется резервный векторный экспорт PDF.',
      )
    }

    void setup().catch((error: unknown) => {
      setStatus(
        error instanceof Error
          ? `Ошибка инициализации: ${error.message}`
          : 'Ошибка инициализации',
      )
    })

    return () => {
      cancelled = true
      controllerRef.current = null
      eventManager?.destroy()
      renderer?.destroy()
      app?.destroy(true, { children: true, texture: true, baseTexture: true })
      pixiHost.replaceChildren()
    }
  }, [])

  const handleAddShape = () => {
    controllerRef.current?.addShape()
  }

  const handleExport = async () => {
    if (!controllerRef.current || exporting) {
      return
    }

    setExporting(true)

    try {
      const backend = await controllerRef.current.export()
      setLogs((current) => [
        `PDF экспортирован через ${backend}`,
        ...current.slice(0, 5),
      ])
    } catch (error) {
      setLogs((current) => [
        `Ошибка экспорта PDF: ${error instanceof Error ? error.message : 'неизвестная ошибка'}`,
        ...current.slice(0, 5),
      ])
    } finally {
      setExporting(false)
    }
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">Связка рендереров на TypeScript</p>
          <h1>PixiJS + Skia</h1>
          <p className="subtitle">
            Один <code>PIXI.Container</code>, отрисованный через Pixi Canvas и
            CanvasKit с общими трансформациями и событиями.
          </p>
        </div>
        <div className="status-card" role="status">
          <span className="status-dot" />
          <span>{status}</span>
        </div>
      </header>

      <section className="toolbar" aria-label="Управление сценой">
        <button type="button" onClick={handleAddShape}>
          Добавить случайную фигуру
        </button>
        <button
          type="button"
          className="primary"
          disabled={exporting}
          onClick={() => void handleExport()}
        >
          {exporting ? 'Экспорт...' : 'Экспортировать векторный PDF'}
        </button>
        <span className="object-count">
          Объектов верхнего уровня: {objectCount}
        </span>
      </section>

      <section className="canvas-grid">
        <article className="canvas-card">
          <div className="canvas-heading">
            <div>
              <span className="engine-tag pixi">PIXI</span>
              <h2>Рендерер Canvas</h2>
            </div>
            <span>forceCanvas: true</span>
          </div>
          <div ref={pixiHostRef} className="canvas-frame" />
        </article>

        <article className="canvas-card">
          <div className="canvas-heading">
            <div>
              <span className="engine-tag skia">SKIA</span>
              <h2>CanvasKit WASM</h2>
            </div>
            <span>Собственный обход сцены</span>
          </div>
          <div className="canvas-frame">
            <canvas
              ref={skiaCanvasRef}
              className="render-canvas"
              width={STAGE_WIDTH}
              height={STAGE_HEIGHT}
              aria-label="Рендерер Skia CanvasKit"
            />
          </div>
        </article>
      </section>

      <section className="details-grid">
        <article className="info-card">
          <p className="eyebrow">Журнал взаимодействий</p>
          <h2>Одинаковая обработка указателя</h2>
          <p>Нажмите на один и тот же объект на любом холсте.</p>
          <ol className="event-log">
            {logs.length ? (
              logs.map((log, index) => <li key={`${log}-${index}`}>{log}</li>)
            ) : (
              <li>Событий пока нет.</li>
            )}
          </ol>
        </article>

        <article className="info-card architecture">
          <p className="eyebrow">Путь отрисовки</p>
          <h2>Общая сцена, разные движки</h2>
          <div className="flow">
            <span>PIXI.Container</span>
            <span aria-hidden="true">-&gt;</span>
            <span>Обход сцены</span>
            <span aria-hidden="true">-&gt;</span>
            <span>SkCanvas / PDF</span>
          </div>
          <p>
            Объекты Graphics сохраняются в PDF как векторные контуры.
            PNG-спрайты встраиваются как растровые ресурсы, что допускается
            техническим заданием.
          </p>
        </article>
      </section>
    </main>
  )
}

export default App
