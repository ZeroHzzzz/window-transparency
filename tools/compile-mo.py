#!/usr/bin/env python3
"""Minimal PO -> MO compiler.

msgfmt(1) is not installed everywhere, and an extension only needs the small
subset of the format that .po files actually use. Supports msgid/msgstr with
multi-line continuations, comments and blank lines.
"""

import struct
import sys


def unquote(text):
    text = text.strip()
    if not (text.startswith('"') and text.endswith('"')):
        raise ValueError(f'bad quoted string: {text!r}')
    body = text[1:-1]
    out = []
    i = 0
    while i < len(body):
        ch = body[i]
        if ch == '\\' and i + 1 < len(body):
            nxt = body[i + 1]
            mapping = {'n': '\n', 't': '\t', 'r': '\r', '"': '"', '\\': '\\'}
            out.append(mapping.get(nxt, nxt))
            i += 2
        else:
            out.append(ch)
            i += 1
    return ''.join(out)


def parse(path):
    entries = {}
    msgid = msgstr = None
    field = None

    with open(path, encoding='utf-8') as handle:
        for raw in handle:
            line = raw.rstrip('\n')
            stripped = line.strip()
            if not stripped:
                if msgid is not None:
                    entries[msgid] = msgstr or ''
                msgid = msgstr = None
                field = None
                continue
            if stripped.startswith('#'):
                continue
            if stripped.startswith('msgid '):
                if msgid is not None:
                    entries[msgid] = msgstr or ''
                msgid = unquote(stripped[len('msgid '):])
                msgstr = ''
                field = 'id'
            elif stripped.startswith('msgstr '):
                msgstr = unquote(stripped[len('msgstr '):])
                field = 'str'
            elif stripped.startswith('"'):
                chunk = unquote(stripped)
                if field == 'id':
                    msgid += chunk
                elif field == 'str':
                    msgstr += chunk
            elif stripped.startswith('msgid_plural') or stripped.startswith('msgstr['):
                raise SystemExit(f'{path}: plural forms are not supported ({stripped})')

    if msgid is not None:
        entries[msgid] = msgstr or ''

    return entries


def compile_mo(entries, out_path):
    items = sorted((k.encode('utf-8'), v.encode('utf-8')) for k, v in entries.items())
    count = len(items)

    header_size = 7 * 4
    ids_offset = header_size
    strs_offset = ids_offset + count * 8
    strings_offset = strs_offset + count * 8

    ids_table, strs_table, blob = [], [], b''
    for msgid, msgstr in items:
        ids_table.append((len(msgid), strings_offset + len(blob)))
        blob += msgid + b'\x00'
        strs_table.append((len(msgstr), strings_offset + len(blob)))
        blob += msgstr + b'\x00'

    out = bytearray()
    out += struct.pack('<7I', 0x950412DE, 0, count, ids_offset, strs_offset, 0, strings_offset)
    for length, offset in ids_table:
        out += struct.pack('<2I', length, offset)
    for length, offset in strs_table:
        out += struct.pack('<2I', length, offset)
    out += blob

    with open(out_path, 'wb') as handle:
        handle.write(out)

    return count


def main(argv):
    if len(argv) != 3:
        raise SystemExit('usage: compile-mo.py <input.po> <output.mo>')
    entries = parse(argv[1])
    count = compile_mo(entries, argv[2])
    print(f'{argv[2]}: {count} strings')


if __name__ == '__main__':
    main(sys.argv)
