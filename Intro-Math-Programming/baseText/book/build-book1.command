#!/bin/bash
set -eu
cd "$(dirname "$0")"
latexmk -pdf -interaction=nonstopmode -halt-on-error book1-main.tex
if grep -E 'LaTeX Warning: (Reference|Citation).*undefined|undefined references|multiply defined|Suppressing link with empty target|warning \(dest\)|destination with the same identifier' book1-main.log; then
  echo "Check the references and PDF destinations above."
  exit 1
fi
echo "Book 1 compiled with no unresolved references or duplicate PDF destinations."
# The release build requires the structure pass. Use latexmk alone for drafts.
python_bin="${PYTHON:-python3}"
"$python_bin" tag-book1.py
