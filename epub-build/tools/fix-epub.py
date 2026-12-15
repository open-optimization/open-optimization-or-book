#!/usr/bin/env python3
"""Post-process a tex4ebook EPUB: escape bare ampersands in xhtml files
(normally tidy's job, if installed) and re-zip correctly (mimetype first,
stored uncompressed). Usage: python3 fix-epub.py book.epub"""
import re, sys, zipfile, shutil, tempfile, os

AMP = re.compile(rb'&(?!(?:[a-zA-Z][a-zA-Z0-9]*|#[0-9]+|#x[0-9a-fA-F]+);)')

# Newer make4ht DOM filters (TeX Live 2025) serialize some files with
# single-quoted attributes; add-alt-text.py and gen-figure-spreadsheet.py
# match double quotes only, so normalize every tag here.
TAG = re.compile(rb"<[A-Za-z][^<>\"']*(?:(?:\"[^\"]*\"|'[^']*')[^<>\"']*)*>")
ATTR = re.compile(rb"""(=\s*)(?:"[^"]*"|'([^']*)')""")

def double_quote_attrs(data):
    def attr(m):
        if m.group(2) is None:
            return m.group(0)
        return m.group(1) + b'"' + m.group(2).replace(b'"', b'&quot;') + b'"'
    return TAG.sub(lambda m: ATTR.sub(attr, m.group(0)), data)

def repair_links(tmp):
    """tex4ht sometimes writes href="#x25-423002r15.5.1" while the target is
    id="x25-423002r9": same unique stem, different suffix. Repoint such links."""
    docs = {}
    for root, _, files in os.walk(tmp):
        for f in files:
            if f.endswith('.xhtml'):
                p = os.path.join(root, f)
                docs[f] = [p, open(p, encoding='utf8').read()]
    ids = {f: set(re.findall(r'\bid="([^"]+)"', d[1])) for f, d in docs.items()}
    count = 0
    for f, (p, text) in docs.items():
        def fix(m):
            nonlocal count
            target, anchor = m.group(1) or f, m.group(2)
            if target not in ids or anchor in ids[target]:
                return m.group(0)
            # an href with no file name may belong to any chapter
            where = [target] if m.group(1) else list(ids)
            hits = [(d, i) for d in where for i in ids[d]
                    if re.match(r'x\d+-\d+', i)
                    and anchor.startswith(re.match(r'x\d+-\d+', i).group(0))]
            if len(hits) != 1:
                print('unresolved link:', f, m.group(0))
                return m.group(0)
            count += 1
            d, i = hits[0]
            return 'href="%s#%s"' % ('' if d == f else d, i)
        new = re.sub(r'href="([^"#:]*)#([^"]+)"', fix, text)
        if new != text:
            open(p, 'w', encoding='utf8').write(new)
    print('repaired links:', count)

def main(path):
    tmp = tempfile.mkdtemp()
    with zipfile.ZipFile(path) as z:
        z.extractall(tmp)
    fixed = 0
    for root, _, files in os.walk(tmp):
        for f in files:
            if f.endswith('.xhtml'):
                p = os.path.join(root, f)
                data = open(p, 'rb').read()
                new = AMP.sub(b'&amp;', data)
                new = new.replace(b'&nbsp;', b'&#xA0;')
                # repair malformed XML (tex4ht MathML mrow/mo mismatches)
                import xml.parsers.expat
                parser = xml.parsers.expat.ParserCreate()
                try:
                    parser.Parse(new, True)
                except Exception:
                    from lxml import etree
                    tree = etree.fromstring(
                        new, etree.XMLParser(recover=True, resolve_entities=False))
                    new = etree.tostring(tree, xml_declaration=True,
                                         encoding='utf-8')
                # MathML validity: token elements (mo/mi/mn/mtext) must not
                # contain element children (tex4ht emits <mo>[<mtable>..</mo>
                # for stretchy fences around arrays; readers render it blank).
                # Hoist element children out, after the token element.
                try:
                    from lxml import etree
                    xroot = etree.fromstring(new, etree.XMLParser(recover=True,
                                            resolve_entities=False))
                    M = '{http://www.w3.org/1998/Math/MathML}'
                    changed = False
                    for tag in ('mo', 'mi', 'mn', 'mtext'):
                        for el in xroot.iter(M + tag):
                            kids = list(el)
                            if not kids:
                                continue
                            parent = el.getparent()
                            idx = parent.index(el)
                            for k, kid in enumerate(kids):
                                el.remove(kid)
                                parent.insert(idx + 1 + k, kid)
                            changed = True
                    if changed:
                        new = etree.tostring(xroot, xml_declaration=True,
                                             encoding='utf-8')
                except Exception:
                    pass
                new = double_quote_attrs(new)
                if new != data:
                    open(p, 'wb').write(new)
                    fixed += 1
    repair_links(tmp)
    out = path  # rewrite in place
    with zipfile.ZipFile(out, 'w') as z:
        # mimetype must be first and uncompressed
        z.write(os.path.join(tmp, 'mimetype'), 'mimetype',
                compress_type=zipfile.ZIP_STORED)
        for root, _, files in os.walk(tmp):
            for f in files:
                p = os.path.join(root, f)
                rel = os.path.relpath(p, tmp)
                if rel == 'mimetype':
                    continue
                z.write(p, rel, compress_type=zipfile.ZIP_DEFLATED)
    shutil.rmtree(tmp)
    print(f"fixed ampersands in {fixed} files; repacked {out}")

if __name__ == "__main__":
    main(sys.argv[1])
