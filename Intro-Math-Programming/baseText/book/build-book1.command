#!/bin/bash
set -eu
cd "$(dirname "$0")"
# Install once with python3 -m pip install 'pypdf>=6,<7' 'Pillow>=10'
python_bin="${PYTHON:-python3}"
"$python_bin" -c 'import PIL.Image, pypdf' || {
  echo "The Book 1 release build needs pypdf 6 and Pillow. See build-book1.command." >&2
  exit 1
}
latexmk -pdf -interaction=nonstopmode -halt-on-error book1-main.tex
if grep -E 'LaTeX Warning: (Reference|Citation).*undefined|undefined references|multiply defined|Suppressing link with empty target|warning \(dest\)|destination with the same identifier' book1-main.log; then
  echo "Check the references and PDF destinations above."
  exit 1
fi
echo "Book 1 compiled with no unresolved references or duplicate PDF destinations."
# Tag the PDF and compress BookArt. Use latexmk alone for drafts.
"$python_bin" tag-book1.py
