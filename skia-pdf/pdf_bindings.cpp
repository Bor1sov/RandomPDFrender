/*
 * CanvasKit Embind bridge for Skia's vector PDF document backend.
 *
 * Copy this file into modules/canvaskit and add it to the "canvaskit"
 * target's sources before compiling CanvasKit with skia_enable_pdf=true.
 */

#include "include/core/SkCanvas.h"
#include "include/core/SkData.h"
#include "include/core/SkDocument.h"
#include "include/core/SkStream.h"
#include "include/docs/SkPDFDocument.h"

#include <emscripten/bind.h>
#include <emscripten/val.h>

#include <memory>

namespace {

class PdfDocument {
 public:
  PdfDocument() : document_(SkPDF::MakeDocument(&stream_)) {}

  SkCanvas* beginPage(float width, float height) {
    return document_ ? document_->beginPage(width, height) : nullptr;
  }

  void endPage() {
    if (document_) {
      document_->endPage();
    }
  }

  emscripten::val close() {
    if (document_) {
      document_->close();
      document_.reset();
    }

    data_ = stream_.detachAsData();
    auto output =
        emscripten::val::global("Uint8Array").new_(data_->size());
    auto view = emscripten::val(
        emscripten::typed_memory_view(data_->size(), data_->bytes()));
    output.call<void>("set", view);
    return output;
  }

 private:
  SkDynamicMemoryWStream stream_;
  sk_sp<SkDocument> document_;
  sk_sp<SkData> data_;
};

PdfDocument* MakePDFDocument() {
  return new PdfDocument();
}

}  // namespace

EMSCRIPTEN_BINDINGS(CanvasKitPdfBindings) {
  emscripten::class_<PdfDocument>("PdfDocument")
      .function("beginPage", &PdfDocument::beginPage,
                emscripten::allow_raw_pointers())
      .function("endPage", &PdfDocument::endPage)
      .function("close", &PdfDocument::close);

  emscripten::function("MakePDFDocument", &MakePDFDocument,
                       emscripten::allow_raw_pointers());
}
