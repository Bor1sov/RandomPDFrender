import type {
  Canvas,
  CanvasKit,
  EmbindObject,
  Image,
  Surface,
} from 'canvaskit-wasm'

export interface PdfDocument extends EmbindObject<'PdfDocument'> {
  beginPage(width: number, height: number): Canvas
  close(): Uint8Array
  endPage(): void
}

export interface CanvasKitWithPdf extends CanvasKit {
  MakePDFDocument?: () => PdfDocument
}

export type SkCanvas = Canvas
export type SkImage = Image
export type SkSurface = Surface
