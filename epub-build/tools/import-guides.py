#!/usr/bin/env python3
"""Bring the two \\subimport'ed Foundations guides of Ch. 12 into src/.

The EPUB preamble defines \\subimport as a no-op, so the NumPy Visual Guide and
the Matplotlib guide (with Figures 12.1-12.4) used to be missing from the EPUB.
This writes EPUB-friendly copies to src/ (no tikzmark overlays, \\li as plain
\\texttt, listings inlined, plots as PNG) and points software-python-book1.tex
at them. Run after `extract-tikz-all.py snippets`, which rewrites src/.
"""
import re, subprocess
from pathlib import Path

BUILD = Path(__file__).resolve().parent.parent
SRC, CONV = BUILD / "src", BUILD / "figs-conv"
GUIDES = BUILD.parent / ("Intro-Math-Programming/baseText/external-sources/"
                         "foundationsAppliedMathematicsLabs/Appendices")
ESC = {"_": r"\_", "#": r"\#", "%": r"\%", "&": r"\&", "$": r"\$", "^": r"\^{}"}

def unwrap(t, macro, fn):
    """Replace every \\macro{balanced arg} by fn(arg)."""
    out, i, key = [], 0, "\\" + macro + "{"
    while (j := t.find(key, i)) >= 0:
        k, d = j + len(key), 1
        while d:
            d += {"{": 1, "}": -1}.get(t[k], 0)
            k += 1
        out += [t[i:j], fn(t[j + len(key):k - 1])]
        i = k
    return "".join(out) + t[i:]

def code(s):
    s = s.replace("<<", "").replace(">>", "")
    return r"\texttt{" + "".join(ESC.get(c, c) for c in s) + "}"

def convert(name):
    d = GUIDES / name
    t = (d / f"{name}.tex").read_text(encoding="utf-8")
    t = re.sub(r"\\begin\{comment\}.*?\\end\{comment\}", "", t, flags=re.S)
    t = re.sub(r"(?m)(?<!\\)%.*$", "%", t)
    t = re.sub(r"\\begin\{tikzpicture\}.*?\\end\{tikzpicture\}", "", t, flags=re.S)
    t = re.sub(r"\\tikzmark(?:in|end)?\{[^}]*\}", "", t)
    t = t.replace(r"\section{NumPy Visual Guide}{NumPy Visual Guide}",
                  r"\section{NumPy Visual Guide}")
    t = unwrap(t, "objective", lambda s: s.strip() + "\n\n")
    t = unwrap(t, "li", code)
    # blkarray -> ordinary bracketed arrays
    t = re.sub(r"\\(?:begin|end)\{blockarray\}(?:\{ccc\})?", "", t)
    t = re.sub(r"\\begin\{block\}\{\[ccc\]\}(.*?)\\end\{block\}",
               lambda m: r"\left[\begin{array}{ccc}" + m[1] + r"\end{array}\right]",
               t, flags=re.S)
    t = re.sub(r"(?m)^\s*& \+ &\s*\\\\\s*$", "+", t)
    # blank lines are not allowed inside align*
    t = re.sub(r"\\begin\{align\*\}.*?\\end\{align\*\}",
               lambda m: re.sub(r"\n\s*\n", "\n", m[0]), t, flags=re.S)
    t = re.sub(r"\\lstinputlisting\[[^\]]*\]\{([^}]+)\}",
               lambda m: "\\begin{lstlisting}\n" +
               (d / m[1]).read_text().expandtabs(4).strip() +
               "\n\\end{lstlisting}", t)
    def plot(m):
        out = CONV / f"mpl-guide-{Path(m[1]).stem}"
        if not out.with_suffix(".png").exists():
            subprocess.run(["pdftocairo", "-png", "-singlefile", "-r", "110",
                            str(d / m[1]), str(out)], check=True)
        return r"\centering\includegraphics[width=.8\linewidth]{%s}" % out.name
    t = re.sub(r"\\includegraphics\[[^\]]*\]\{([^}]+\.pdf)\}", plot, t)
    (SRC / f"{name}.tex").write_text(t, encoding="utf-8")

main = SRC / "software-python-book1.tex"
t = main.read_text(encoding="utf-8")
for name in ("NumpyVisualGuide", "MatplotlibCustomization"):
    convert(name)
    t, n = re.subn(r"\\subimport\{[^}]*\}\{%s\}" % name,
                   lambda m: r"\input{src/%s}" % name, t)
    print(f"{name}: {n} import(s) redirected")
main.write_text(t, encoding="utf-8")
