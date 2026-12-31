"""Add PDF structure to pdfTeX output. Requires pypdf 6 and openpyxl 3.

Keep logical headings and figures in content-stream order. Preserve other
material in reading blocks. The structure pass handles complete display and tabular
markers. Inline math, split displays and complex headers need manual review. This is not a PDF/UA validator.
"""
from pathlib import Path
import re
import sys
import tempfile

from openpyxl import load_workbook
from pypdf import PdfReader, PdfWriter
from pypdf.generic import (ArrayObject as Array, BooleanObject, DecodedStreamObject,
                           DictionaryObject as Dict, NameObject as Name,
                           NumberObject as Num, TextStringObject as Text)

# Literal markers are emitted by preamble/book1-accessibility.tex.
tokens = re.compile(rb'^(/BookFig\.(\S+) MP|/BookPic BMC|/H[1-4] BMC|/Figure .*? BDC|EMC|/Im\d+ Do)$', re.M)


def descriptions(aux):
    wb = load_workbook('Figures-and-AltText-book1-filled.xlsx', read_only=True)
    data = {str(row[0]):row[2] for row in list(wb.active.values)[1:] if row[2]}
    wb.close()
    data['13.4'] = ('The darker feasible region earns at least 67,200 dollars. '
                    'Its leftmost corner, about 4.86 tables and 14.17 chairs, '
                    'minimizes waste at about 76.91 board feet.')
    data['15.2'] = ('Three centers with capacities 100, 80 and 90 can each supply '
                    'four stores whose demands are 400, 300, 200 and 250. '
                    'Total capacity falls short by 880 units.')
    # The source inventory stores PIC or PICT for these vector drawings.
    data.update({
        '6.7': 'The unbounded feasible region has vertices (0,0), (0,1), and (2,3). From (2,3) the upper edge has slope one half. The lower edge from the origin has slope one quarter.',
        '7.2': 'When all constraints are less-than-or-equal inequalities with nonnegative right sides, slacks give an initial feasible basis. Otherwise one may need artificial variables and a Phase I problem.',
        '7.3': 'A shaded polygon and a three-dimensional polyhedron illustrate edges connecting adjacent vertices. Arrows on the polyhedron lead toward the vertex labeled x star.',
        '7.5': 'From (0,0), one simplex path goes through (0,7) with value 21. The other visits (8,0) and (7,2) with values 16 and 20. Both reach (4,5) with value 23.',
        '7.6': 'The constraint 2x plus y at least 5 removes the origin and the triangle below the segment from (0,5) to (2.5,0). Points on the segment remain feasible.',
        '14.39': 'Kruskal has connected Astoria to Seaside, Seaside to Portland, Portland to Salem, Salem to Corvallis, and Corvallis to both Newport and Eugene. Ashland, Bend and Crater Lake remain isolated.',
        '14.40': 'The final tree adds links from Ashland to Crater Lake, Bend to Eugene and Eugene to Ashland. Nine edges connect ten cities with 695 miles of cable.',
        '14.50': 'Undirected train times in hours and minutes. Paris to Amsterdam 1:25, Paris to Lyon 1:55, Lyon to Bern 3:50, Bern to Frankfurt 3:55, Frankfurt to Amsterdam 4:00, Frankfurt to Munich 3:10, Munich to Berlin 5:45, Amsterdam to Berlin 6:10.',
        '14.52': 'Undirected travel times in minutes. Bristol to Roanoke 145, Roanoke to Charlottesville 120, Roanoke to Lynchburg 55, Lynchburg to Charlottesville 70, Lynchburg to Richmond 125, Charlottesville to Washington 140, Richmond to Washington 115.',
        'A.3': 'A rising line crosses the vertical axis at minus 2 and the horizontal axis at 3. Its slope is two thirds.',
        'A.4': 'A line through (3,1), (5,2) and (7,3) rises one unit for each two units to the right.',
        'A.9': 'Supply rises and demand falls as price increases. Their intersection gives an equilibrium price of 8 dollars and quantity of 14.',
        'B.4': 'Two tilted planes meet along a line. Every point on the line satisfies both equations.',
        'B.5': 'Three planes meet in pairs along parallel lines. No point lies on all three planes.',
        'B.6': 'The third plane crosses the intersection line of the other two planes at one point, marked by a dot.',
        'B.7': 'All three planes pass through the same line. Every point of that line solves all three equations.',
        'D.5': 'Place a copy of v at the tip of u. The diagonal from the origin to the new endpoint represents u plus v in three dimensions.',
        'D.9': 'The segment from Q to P is the hypotenuse of a right triangle with its right angle at (p1,q2). Its legs measure the absolute differences of the two coordinates.',
        'D.10': 'P and Q are opposite corners of a rectangular box. The horizontal projection of the diagonal and the vertical change form a right triangle with hypotenuse PQ.'
    })
    # The caption counter comes from this build, so the author can edit a
    # description in the chapter without looking up a workbook row.
    local = {}
    for line in aux.read_text(encoding='utf-8').splitlines():
        if not line.startswith(r'\BookAltEntry'):
            continue
        match = re.fullmatch(r'\\BookAltEntry\{([^{}]+)\}\{([^{}]+)\}', line)
        if not match:
            raise ValueError(f'Expected plain text in {line}')
        number, alt = match.groups()
        if number in local or not alt.strip():
            raise ValueError(f'Duplicate or empty description for figure {number}')
        local[number] = alt.strip()
    data.update(local)
    print('Figure descriptions supplied by LaTeX:', len(local))
    return data


def blocks(data, alts, used):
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


def marked_blocks(data, alts, used):
    for tag, alt, content in blocks(data, alts, used):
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
    r=PdfReader(path)
    if '/StructTreeRoot' in r.root_object:
        validate(r)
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
    alts=descriptions(path.with_suffix('.aux'))
    used=set()
    for i,page in enumerate(w.pages):
        seq=Array()
        parents.extend([Num(i),seq])
        page[Name('/StructParents')]=Num(i)
        data=page['/Contents'].get_data()
        out=bytearray()
        parents_by_tag = {'Document': doc}
        for tag,alt,content in marked_blocks(data,alts,used):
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
