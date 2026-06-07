# Custom CanvasKit PDF build

The official `canvaskit-wasm` package does not expose `SkDocument` or
`SkPDF::MakeDocument`. This directory contains the small Embind bridge used by
the application when a custom CanvasKit build is available.

## Build outline

1. Clone the official Skia repository and initialize its dependencies.
2. Copy `pdf_bindings.cpp` to `modules/canvaskit/pdf_bindings.cpp`.
3. Add `"pdf_bindings.cpp"` to the `sources` array of the
   `skia_wasm_lib("canvaskit")` target in `modules/canvaskit/BUILD.gn`.
4. Build CanvasKit with PDF, zlib, JPEG decode, and JPEG encode enabled:

```text
skia_enable_pdf=true
skia_use_zlib=true
skia_use_libjpeg_turbo_decode=true
skia_use_libjpeg_turbo_encode=true
```

The remaining CanvasKit flags can match the regular CPU/full build. The
generated `canvaskit.js` and `canvaskit.wasm` must come from the same build.

## Install the result

Pass the directory containing both generated files:

```powershell
npm run install:canvaskit-pdf -- -BuildDirectory C:\path\to\skia\out\canvaskit_wasm
```

The script copies the pair to `public/canvaskit-pdf` and writes a manifest.
At startup the app detects that manifest and loads the custom build. The status
card then reports `Custom CanvasKit includes Skia PDF Backend`.
