#!/bin/bash
set -eu
cd "$(dirname "$0")"
latexmk -pdf -interaction=nonstopmode -halt-on-error book1-main.tex
if grep -E 'LaTeX Warning: (Reference|Citation).*undefined|undefined references|multiply defined|Suppressing link with empty target|warning \(dest\)|destination with the same identifier' book1-main.log; then
  echo "Check the references and PDF destinations above."
  exit 1
fi
echo "Book 1 compiled with no unresolved references or duplicate PDF destinations."
# The base PDF is also buildable with latexmk alone. Use a Python
# environment with pypdf 6 and openpyxl 3 for the structure pass.
python_bin="${PYTHON:-python3}"
if "$python_bin" -c 'import pypdf, openpyxl' 2>/dev/null; then
  "$python_bin" tag-book1.py
else
  echo "Structure pass skipped. Install pypdf 6 and openpyxl 3 to add PDF tags." >&2
fi
