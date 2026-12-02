#!/usr/bin/env python3
"""── MINIFY INTO docs/, NEVER INTO web/ ────────────────────────────────────────────────────

web/ is the source and it is heavily commented on purpose — the comments in this project are
the record of what was tried and why, and several of them are the only place a hard-won fact is
written down. They are also, measured, about a third of the bytes shipped, and first paint is
the one budget that refuses to publish when it is exceeded.

So the source keeps every word and the PUBLISHED copy drops them. Nothing here renames an
identifier, removes a semicolon, or reorders anything: those are the transformations that break
code, and the saving that matters is already in the comments and the indentation.

⚠ AND IT IS A SCANNER, NOT A REGEX. `//` inside a string is not a comment; `/* */` inside a
template literal is not a comment; and `/` is division or the start of a regex literal
depending on the previous significant token, which is the single classic way a naive JS
minifier corrupts a file silently. The state machine below tracks strings, template literals
(including ${...} nesting), regex literals and both comment forms, so each is left alone.

A NUMBER'S LEADING ZERO GOES (round 412): 0.5 is published as .5, which is the same number. First paint stood 72 bytes over.

A SLASH'S SPACES GO (round 417) except where they part // or /* or a regex from a word after it.
First paint stood 1,995 bytes under.

SPACES BETWEEN TOKENS GO (round 383): first paint stood at 8.58 MB of 8.6, and the spaces around
operators were about 70 KB of it. They are dropped in code only, never inside a string, template,
regex or shader, and kept wherever the two neighbours could read as one token.

⚠ NEWLINES ARE KEPT, except after ; { and , in code (round 422). Joining lines in general would
need automatic-semicolon-insertion analysis. But ASI only ever inserts a semicolon where a line
break separates two tokens that cannot continue each other, and a token after ; { or , always can,
so a break after one of those three changes nothing. First paint stood 2,461 bytes over. Proved
by parsing every published file both ways (acorn) and comparing the trees: build/staging/r422/ast.js.
"""
import re


def minify_js(src: str) -> str:
    out = []
    i, n = 0, len(src)
    # the previous significant character, for the regex-or-division decision
    prev = ''
    # template-literal nesting: each entry is depth of {} inside a ${ }
    tpl = []
    while i < n:
        c = src[i]
        nxt = src[i + 1] if i + 1 < n else ''

        if c == '/' and nxt == '/':                      # line comment
            j = src.find('\n', i)
            i = n if j < 0 else j
            continue
        if c == '/' and nxt == '*':                      # block comment
            j = src.find('*/', i + 2)
            i = n if j < 0 else j + 2
            continue

        if c in '"\'':                                   # string
            j = i + 1
            while j < n:
                if src[j] == '\\': j += 2; continue
                if src[j] == c: break
                j += 1
            out.append(src[i:j + 1]); prev = c; i = j + 1
            continue

        if c == '`':                                     # template literal
            j = i + 1
            while j < n:
                if src[j] == '\\': j += 2; continue
                if src[j] == '`': break
                if src[j] == '$' and j + 1 < n and src[j + 1] == '{':
                    depth = 1; j += 2
                    while j < n and depth:
                        if src[j] == '{': depth += 1
                        elif src[j] == '}': depth -= 1
                        elif src[j] in '"\'`':
                            q = src[j]; j += 1
                            while j < n and src[j] != q:
                                j += 2 if src[j] == '\\' else 1
                        j += 1
                    continue
                j += 1
            out.append(src[i:j + 1]); prev = '`'; i = j + 1
            continue

        if c == '/':                                     # regex literal, or division
            # a regex may begin only where a value may begin
            if prev in '' or prev in '(,=:[!&|?{};+-*%~^<>' or prev == '':
                j = i + 1; cls = False
                while j < n:
                    if src[j] == '\\': j += 2; continue
                    if src[j] == '[': cls = True
                    elif src[j] == ']': cls = False
                    elif src[j] == '/' and not cls: break
                    elif src[j] == '\n': break
                    j += 1
                if j < n and src[j] == '/':
                    j += 1
                    while j < n and src[j].isalpha(): j += 1   # flags
                    out.append(src[i:j]); prev = '/'; i = j
                    continue
            out.append(c); prev = c; i += 1
            continue

        if c in ' \t':                                   # spaces between two tokens (round 383)
            j = i
            while j < n and src[j] in ' \t': j += 1
            a = out[-1][-1] if out and out[-1] else '\n'
            b = src[j] if j < n else '\n'
            word = lambda ch: ch.isalnum() or ch in '_$\\' or ord(ch) > 127
            # a space is kept where removing it could join two tokens into another one: two words,
            # ++ and --, // and /* and a regex, a number's point, ?., <!-- and -->
            # r417: a slash keeps its space only where dropping it would make a comment (// /* */) or read a
            # word after a regex as its flags (/x/ in; a flag is never a digit, so x / 2 is x/2). Division never needed it: 2,700 spaced slashes, ~5 KB.
            if ((word(a) and word(b)) or (a in '+-' and b in '+-')
                    or (a == '/' and (b in '/*' or (word(b) and not b.isdigit()))) or (b == '/' and a in '/*')
                    or b == '.' or (a, b) in (('<', '!'), ('-', '>'))):
                out.append(' ')
            i = j
            continue

        # r412: a number's leading zero goes, 0.5 -> .5, where the 0 begins the number: not after a word character (x0.y is a
        # member, 10.5 a number already begun) or a point. In code only, as every rule here. 121 of them in battle.js alone.
        if (c == '0' and nxt == '.' and i + 2 < n and src[i + 2].isdigit()):
            a = out[-1][-1] if out and out[-1] else '\n'
            if not (a.isalnum() or a in '_$.\\' or ord(a) > 127):
                i += 1
                continue

        if c == '\n' and out and out[-1] and out[-1][-1] in ';{,' and len(out[-1]) == 1:
            i += 1                                       # after ; { or , in code, a line break is nothing (round 422)
            continue
        out.append(c)
        if not c.isspace():
            prev = c
        i += 1

    text = ''.join(out)
    # drop indentation and blank lines; keep the line breaks themselves
    lines = [ln.rstrip() for ln in text.split('\n')]
    return '\n'.join(ln.lstrip() for ln in lines if ln.strip())


def minify_css(src: str) -> str:
    src = re.sub(r'/\*.*?\*/', '', src, flags=re.S)
    lines = [ln.strip() for ln in src.split('\n')]
    return '\n'.join(ln for ln in lines if ln)


if __name__ == '__main__':
    import sys, os
    tot_a = tot_b = 0
    for path in sys.argv[1:]:
        raw = open(path, encoding='utf-8').read()
        out = minify_css(raw) if path.endswith('.css') else minify_js(raw)
        open(path, 'w', encoding='utf-8').write(out)
        tot_a += len(raw.encode()); tot_b += len(out.encode())
        print(f'  {os.path.basename(path):22s} {len(raw)/1000:7.1f} kB -> {len(out)/1000:7.1f} kB')
    if tot_a:
        print(f'  total {tot_a/1e6:.2f} MB -> {tot_b/1e6:.2f} MB '
              f'({100*(tot_a-tot_b)/tot_a:.0f}% saved)')
