#!/bin/bash
# Rebuild training decks + PDFs. Needs: node with pptxgenjs, LibreOffice (soffice), the pptx skill's apply_theme.js.
# NODE_PATH=<dir with pptxgenjs> APPLY_THEME=<path/apply_theme.js> tools/training-materials/build.sh [code ...]
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="${OUT_DIR:-$HERE/../../public/training}"
node "$HERE/build-decks.cjs" "$@"
for pptx in "$OUT"/*/*.pptx; do
  code=$(basename "$pptx" .pptx)
  if [ $# -gt 0 ] && [[ ! " $* " =~ " $code " ]]; then continue; fi
  (cd "$(dirname "$pptx")" && soffice --headless --convert-to pdf "$code.pptx" >/dev/null 2>&1) && echo "pdf  $(dirname "$pptx")/$code.pdf"
done
