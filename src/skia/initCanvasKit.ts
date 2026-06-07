import CanvasKitInit, { type CanvasKit } from 'canvaskit-wasm/full'
import wasmUrl from 'canvaskit-wasm/bin/full/canvaskit.wasm?url'
import type { CanvasKitWithPdf } from './types'

declare global {
  interface Window {
    CanvasKitInit?: (options: {
      locateFile: (file: string) => string
    }) => Promise<CanvasKit>
  }
}

let canvasKitPromise: Promise<CanvasKitWithPdf> | undefined

const loadScript = (source: string): Promise<void> =>
  new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = source
    script.onload = () => resolve()
    script.onerror = () => reject(new Error(`Unable to load ${source}`))
    document.head.append(script)
  })

const tryCustomCanvasKit = async (): Promise<CanvasKitWithPdf | null> => {
  try {
    const manifestResponse = await fetch('/canvaskit-pdf/manifest.json')

    if (!manifestResponse.ok) {
      return null
    }

    const manifest = (await manifestResponse.json()) as {
      pdfBackend?: boolean
    }

    if (!manifest.pdfBackend) {
      return null
    }

    await loadScript('/canvaskit-pdf/canvaskit.js')

    if (!window.CanvasKitInit) {
      return null
    }

    return (await window.CanvasKitInit({
      locateFile: (file) => `/canvaskit-pdf/${file}`,
    })) as CanvasKitWithPdf
  } catch {
    return null
  }
}

export const initCanvasKit = (): Promise<CanvasKitWithPdf> => {
  canvasKitPromise ??= (async () => {
    const customBuild = await tryCustomCanvasKit()

    if (customBuild) {
      return customBuild
    }

    return (await CanvasKitInit({
      locateFile: (file) => (file.endsWith('.wasm') ? wasmUrl : file),
    })) as CanvasKitWithPdf
  })()

  return canvasKitPromise
}
