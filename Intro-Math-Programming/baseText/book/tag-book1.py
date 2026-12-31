"""Add PDF structure to pdfTeX output. Requires pypdf 6 and Pillow.

Keep logical headings and figures in content-stream order. Preserve other
material in reading blocks. The structure pass handles complete display and tabular
markers. Inline math, split displays and complex headers need manual review. This is not a PDF/UA validator.
"""
from io import BytesIO
from pathlib import Path
import re
import sys
import tempfile

from PIL import Image
from pypdf import PdfReader, PdfWriter
from pypdf.generic import (ArrayObject as Array, BooleanObject, DecodedStreamObject,
                           DictionaryObject as Dict, NameObject as Name,
                           NumberObject as Num, TextStringObject as Text)

# Literal markers are emitted by preamble/book1-accessibility.tex.
tokens = re.compile(rb'^(/BookFig\.(\S+) MP|/BookPic BMC|/H[1-4] BMC|/Figure .*? BDC|EMC|/Im\d+ Do)$', re.M)


def descriptions(aux):
    """Require one source description for each numbered figure in the build."""
    lines = aux.read_text(encoding='utf-8').splitlines()
    captions = set()
    local = {}
    for line in lines:
        if line.startswith(r'\@writefile{lof}'):
            number = re.search(r'\\numberline\s*\{([^{}]+)\}', line)
            if number:
                captions.add(number[1])
        if not line.startswith(r'\BookAltEntry'):
            continue
        match = re.fullmatch(r'\\BookAltEntry\{([^{}]+)\}\{([^{}]+)\}', line)
        if not match:
            raise ValueError(f'Expected plain text in {line}')
        number, alt = match.groups()
        if number in local or not alt.strip():
            raise ValueError(f'Duplicate or empty description for figure {number}')
        local[number] = alt.strip()
    # Unnumbered illustrations use their own keys, outside the list of figures.
    captions.update(k for k in local if k.startswith('art-'))
    if not captions or captions != set(local):
        raise ValueError(f'Figure descriptions missing for {sorted(captions - set(local))}, '
                         f'without captions for {sorted(set(local) - captions)}. '
                         'Put one BookFigureAlt after each caption and rerun LaTeX.')
    print('Figure descriptions supplied by LaTeX:', len(local))
    return local


def compress_art(page, command):
    """Encode only the RGB illustrations explicitly marked by BookArt."""
    name = command.split()[0].decode('ascii')
    image = page['/Resources']['/XObject'][name]
    if (image.get('/Subtype') != '/Image' or image.get('/Filter') != '/FlateDecode'
            or image.get('/ColorSpace') != '/DeviceRGB' or image.get('/BitsPerComponent') != 8):
        return  # Leave vector drawings, JPEGs and other color spaces alone.
    size = (image['/Width'], image['/Height'])
    with Image.frombytes('RGB', size, image.get_data()) as rgb, BytesIO() as buf:
        rgb.save(buf, 'JPEG', quality=96, subsampling=0, optimize=True)
        encoded = buf.getvalue()
    # Replace the encoded bytes in the cloned PDF only. pypdf's set_data
    # expects decoded input and would apply the old Flate filter again.
    if len(encoded) < len(image._data):
        image._data = encoded
        image[Name('/Filter')] = Name('/DCTDecode')
        image.pop('/DecodeParms', None)


def blocks(data, alts, used, page):
    stack, ranges = [], []
    for m in tokens.finditer(data):
        op = m[1]
        if m[2]:
            number = m[2].decode()
            if number not in alts or number in used:
                continue
            # Only associate the closest artwork before a caption. The title
            # and decoration of a larger enclosing box must remain readable.
            for block in reversed(ranges):
                if block[2] in ('BookPic','Figure','Image') and not block[3]:
                    if m.start()-block[1] < 1500:
                        if number.startswith('art-') and block[2] == 'Image':
                            compress_art(page, data[block[0]:block[1]])
                        block[2:4] = ['Figure',alts[number]]
                        used.add(number)
                    break
        elif op.endswith(b' Do'):
            ranges.append([m.start(),m.end(),'Image',None])
        elif op==b'EMC':
            start,tag=stack.pop()
            ranges.append([start,m.end(),tag,None])
        else:
            stack.append((m.start(),op.split()[0][1:].decode()))
    if stack:
        raise ValueError('Unbalanced PDF markers')
    pos = 0
    for a,b,tag,alt in sorted(ranges,key=lambda x:(x[0],-x[1])):
        if a<pos or not (alt or tag.startswith('H')):
            continue
        if a>pos:
            yield 'P',None,data[pos:a]
        yield tag,alt,data[a:b]
        pos=b
    if pos<len(data):
        yield 'P',None,data[pos:]


# Process only complete runs within a page and outside headings or figures.
# A display crossing a page boundary remains in its original reading blocks.
semantic = re.compile(
    rb'/BookTable MP(.*?)/BookEndTable MP|'
    rb'/BookMath MP((?:(?!/Book(?:Table|Math) MP).)*?)/BookEndMath MP', re.S)
cells = re.compile(rb'/BookCell MP(.*?)/BookEndCell MP', re.S)


def marked_blocks(data, alts, used, page):
    for tag, alt, content in blocks(data, alts, used, page):
        if tag != 'P':
            yield tag, alt, content
            continue
        last = 0
        for match in semantic.finditer(content):
            table, formula = match.groups()
            if table is not None:
                rows = [list(cells.finditer(row)) for row in table.split(b'/BookRow MP')]
                rows = [row for row in rows if row]
                # Exclude single-cell layout boxes.
                if not rows or sum(map(len, rows)) < 2:
                    continue
            yield 'P', None, content[last:match.start()]
            if formula is not None:
                yield 'Formula', None, formula
            else:
                yield 'Table', None, b''
                for row in table.split(b'/BookRow MP'):
                    entries = list(cells.finditer(row))
                    if entries:
                        yield 'TR', None, b''
                    start = 0
                    for entry in entries:
                        yield None, None, row[start:entry.start()]
                        yield 'TD', None, entry[1]
                        start = entry.end()
                    yield None, None, row[start:]
            last = match.end()
        yield 'P', None, content[last:]


def validate(reader):
    tree = reader.root_object['/StructTreeRoot']
    tags = set()
    def visit(obj):
        role = obj['/S']
        tags.add(role)
        if role in ('/Document', '/Table', '/TR'):
            for child in obj['/K']:
                visit(child.get_object())
    visit(tree['/K'])
    missing = {'/H1', '/Figure', '/Formula', '/Table', '/TR', '/TD'} - tags
    if missing:
        raise ValueError(f'Missing PDF structure {missing}. Rebuild with latexmk -g.')


def structure(path):
    alts=descriptions(path.with_suffix('.aux'))
    r=PdfReader(path)
    if '/StructTreeRoot' in r.root_object:
        validate(r)
        from collections import Counter
        elements = r.root_object['/StructTreeRoot']['/K']['/K']
        figures = [ref.get_object() for ref in elements if ref.get_object()['/S'] == '/Figure']
        if Counter(fig.get('/Alt') for fig in figures) != Counter(alts.values()):
            raise ValueError('Stale figure descriptions. Rebuild with latexmk -g.')
        print('PDF already has a structure tree.')
        return
    w=PdfWriter(clone_from=r)
    catalog=w.root_object
    catalog[Name('/Lang')]=Text('en-US')
    tree=Dict({Name('/Type'):Name('/StructTreeRoot')})
    tree_ref=w._add_object(tree)
    children=Array()
    doc=w._add_object(Dict({Name('/Type'):Name('/StructElem'),Name('/S'):Name('/Document'),
                           Name('/P'):tree_ref,Name('/K'):children}))
    tree[Name('/K')]=doc
    parents=Array()
    used=set()
    for i,page in enumerate(w.pages):
        seq=Array()
        parents.extend([Num(i),seq])
        page[Name('/StructParents')]=Num(i)
        data=page['/Contents'].get_data()
        out=bytearray()
        parents_by_tag = {'Document': doc}
        for tag,alt,content in marked_blocks(data,alts,used,page):
            if tag is None:
                out.extend(content)
                continue
            parent = parents_by_tag[{'TR':'Table', 'TD':'TR'}.get(tag, 'Document')]
            if tag=='P' and not re.search(rb'\b(?:BT|Do)\b',content):
                out.extend(content)
                continue
            node=Dict({Name('/Type'):Name('/StructElem'),Name('/S'):Name('/'+tag),
                       Name('/P'):parent,Name('/Pg'):page.indirect_reference,Name('/K'):Num(len(seq))})
            if alt:
                node[Name('/Alt')]=Text(alt)
            ref=w._add_object(node)
            parent.get_object()['/K'].append(ref)
            if tag in ('Table', 'TR'):
                node[Name('/K')] = Array()
                parents_by_tag[tag] = ref
                continue
            out.extend(f'\n/{tag} <</MCID {len(seq)}>> BDC\n'.encode())
            out.extend(content)
            out.extend(b'\nEMC\n')
            seq.append(ref)
        stream=DecodedStreamObject()
        stream.set_data(bytes(out))
        page.replace_contents(stream.flate_encode())
    tree[Name('/ParentTree')]=w._add_object(Dict({Name('/Nums'):parents}))
    tree[Name('/ParentTreeNextKey')]=Num(len(w.pages))
    catalog[Name('/StructTreeRoot')]=tree_ref
    catalog[Name('/MarkInfo')]=Dict({Name('/Marked'):BooleanObject(True)})
    print('Figure descriptions:',len(used),'of',len(alts),'Unmatched:',sorted(set(alts)-used))
    if used != set(alts):
        raise ValueError('Missing caption markers. Recompile the source first.')
    with tempfile.TemporaryDirectory(dir=path.parent) as tmp:
        output=Path(tmp)/path.name
        w.write(output)
        check=PdfReader(output)
        if len(check.pages)!=len(r.pages) or set(check.named_destinations)!=set(r.named_destinations):
            raise ValueError('Page or destination mismatch')
        validate(check)
        output.replace(path)


if __name__=='__main__':
    structure(Path(sys.argv[1] if len(sys.argv)>1 else 'book1-main.pdf'))
