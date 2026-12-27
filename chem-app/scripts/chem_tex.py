"""Mock exam notation (TeX / mhchem / **bold**) -> plain text with private-use markers.

chem_markup() in build-chemistry-pdfs.py escapes the text and then turns the markers into
ReportLab tags. An unknown TeX command raises, so new notation can't silently reach paper.
"""
from __future__ import annotations

import re

SUB_ON, SUB_OFF, SUP_ON, SUP_OFF, BOLD_ON, BOLD_OFF, OVER_ON, OVER_OFF = (chr(0xE000 + i) for i in range(8))

SYMBOLS = {
    "times": "×", "cdot": "·", "to": "→", "rightarrow": "→", "implies": "⇒", "Rightarrow": "⇒", "approx": "≈",
    "Delta": "Δ", "alpha": "α", "varepsilon": "ε", "fallingdotseq": "≒", "circ": "°", "ll": "≪",
    "quad": "　", "max": "max", "log": "log", "ln": "ln",
    ",": " ", " ": " ", "%": "%", "{": "{", "}": "}",
}


def _group(s: str, i: int) -> tuple[str, int]:
    """s[i] == '{' -> (inner text, index after the matching brace)."""
    depth = 0
    for j in range(i, len(s)):
        if s[j] == "{":
            depth += 1
        elif s[j] == "}":
            depth -= 1
            if depth == 0:
                return s[i + 1 : j], j + 1
    raise ValueError(f"unbalanced braces: {s}")


def _arg(s: str, i: int) -> tuple[str, int]:
    while i < len(s) and s[i] == " ":
        i += 1
    if s[i] == "{":
        return _group(s, i)
    command = re.match(r"\\([a-zA-Z]+|.)", s[i:])
    if command:
        return command.group(0), i + len(command.group(0))
    return s[i], i + 1


def _bracketed(x: str) -> bool:
    if not (x.startswith("(") and x.endswith(")")):
        return False
    depth = 0
    for pos, ch in enumerate(x):
        depth += {"(": 1, ")": -1}.get(ch, 0)
        if depth == 0:
            return pos == len(x) - 1
    return False


def _term(x: str, denominator: bool) -> str:
    """Parenthesize a numerator / denominator so the slash form reads the same as the fraction."""
    x = x.strip()
    core = re.sub(f"[{SUB_ON}{SUP_ON}][^{SUB_OFF}{SUP_OFF}]*[{SUB_OFF}{SUP_OFF}]", "", x)
    if _bracketed(core):
        return x
    if denominator:
        simple = re.fullmatch(r"[0-9.]+|[A-Za-zΔα]′?|[A-Za-z]+\([^()]*\)|\[[^\[\]]*\]", core)
        return x if simple else f"({x})"
    return f"({x})" if re.search(r"[-+×·=/ ]", core) else x


def math(s: str) -> str:
    out: list[str] = []
    i = 0
    while i < len(s):
        ch = s[i]
        if ch == "\\":
            command = re.match(r"\\([a-zA-Z]+|.)", s[i:])
            name = command.group(1)
            i += len(command.group(0))
            if name == "ce":
                inner, i = _arg(s, i)
                out.append(mhchem(inner))
            elif name in ("text", "mathrm"):
                inner, i = _arg(s, i)
                out.append(math(inner))
            elif name in ("frac", "dfrac", "tfrac"):
                top, i = _arg(s, i)
                bottom, i = _arg(s, i)
                frac = f"{_term(math(top), False)}/{_term(math(bottom), True)}"
                before = "".join(out).rstrip()
                after = s[i:].lstrip()
                touches_before = bool(before) and (before[-1].isalnum() or before[-1] in (")", "]", "·", SUB_OFF, SUP_OFF))
                touches_after = bool(re.match(r"[A-Za-z0-9(\[]|\\[dt]?frac|\\left|\\ln|\\cdot|\\times\s*10\^", after))
                out.append(f"({frac})" if touches_before or touches_after else frac)
            elif name == "overline":
                inner, i = _arg(s, i)
                out.append(OVER_ON + math(inner) + OVER_OFF)
            elif name == "sqrt":
                inner, i = _arg(s, i)
                body = math(inner).strip()
                out.append(f"√{body}" if re.fullmatch(r"[0-9.]+", body) else f"√({body})")
            elif name in ("left", "right"):
                continue
            elif name in SYMBOLS:
                # "2.0\\times 10" and "\\Delta T" use the space only to end the command name.
                glued = bool(out) and not out[-1].endswith(" ")
                out.append(SYMBOLS[name])
                if name in ("Delta", "quad") or (name in ("times", "cdot") and glued):
                    while i < len(s) and s[i] == " ":
                        i += 1
            else:
                raise ValueError(f"unsupported TeX command \\{name} in: {s}")
        elif ch in "_^":
            inner, i = _arg(s, i + 1)
            if inner == "\\circ":
                out.append("°")
            elif ch == "_":
                out.append(SUB_ON + math(inner) + SUB_OFF)
            else:
                out.append(SUP_ON + math(inner) + SUP_OFF)
        elif ch == "{":
            inner, i = _group(s, i)
            out.append(math(inner))
        else:
            out.append({"'": "′", "~": " "}.get(ch, ch))
            i += 1
    return "".join(out)


def _species(token: str, structural: bool) -> str:
    if token == "v":
        return "↓"
    if token == "^":
        return "↑"
    out: list[str] = []
    i = 0
    previous = ""
    while i < len(token):
        ch = token[i]
        if ch in "^_":
            if token[i + 1] == "{":
                inner, i = _group(token, i + 1)
            else:
                found = re.match(r"[0-9]*[+-]?", token[i + 1 :]).group(0)
                inner, i = found, i + 1 + len(found)
            out.append((SUP_ON if ch == "^" else SUB_ON) + inner + (SUP_OFF if ch == "^" else SUB_OFF))
            previous = ""
            continue
        if ch in "0123456789" and (previous.isalpha() or previous in (")", "]")):
            digits = re.match(r"[0-9]+", token[i:]).group(0)
            out.append(SUB_ON + digits + SUB_OFF)
            i += len(digits)
            previous = digits[-1]
            continue
        ends_species = i + 1 == len(token) or token[i + 1] in ",)]"
        if ch in "+-" and ends_species and previous and not (structural and ch == "-"):
            out.append(SUP_ON + ch + SUP_OFF)
        else:
            out.append(ch)
        previous = ch
        i += 1
    return "".join(out)


def mhchem(s: str) -> str:
    # "-CH2-CH=CH-CH2-" is a repeating unit (bonds); "-SO3-" ends with a real charge.
    structural = s.startswith("-") and (s.count("-") > 2 or "=" in s)
    s = s.replace("<=>", " ⇄ ").replace("->", " → ")
    return " ".join(_species(token, structural) for token in s.split())


# Plain-text notation used without $ … $: n_全, x_A, e^-, K^p, (RT)^(c-a)
_SUP = re.compile(
    r"(?<=[^\s^])\^(?:\{([^{}]*)\}|\(([^()]*)\)|([0-9]+[+-](?![0-9A-Za-z])|[+\-−]?[0-9]+|[+\-−]|Δ?[A-Za-z]))"
)
_SUB = re.compile(
    r"(?<=[A-Za-zΔπ\]\)′*" + SUP_OFF + r"])_(?:\{([^{}]*)\}|([0-9]+)"
    r"|([A-Za-z]+?(?=[A-Za-z]_)|[a-z](?=[A-Z])|[A-Za-z]+′?|[ァ-ヶー一-龠々]+[0-9]*|[+\-−](?![0-9A-Za-z])))"
)


def plain_scripts(s: str) -> str:
    s = _SUP.sub(lambda m: SUP_ON + next(g for g in m.groups() if g is not None) + SUP_OFF, s)
    return _SUB.sub(lambda m: SUB_ON + next(g for g in m.groups() if g is not None) + SUB_OFF, s)


def convert(text: str) -> str:
    if not any(mark in text for mark in ("$", "**", "\\", "_", "^")):
        return text
    if "$" not in text and re.search(r"\\[a-zA-Z]", text):
        text = math(text)  # summary-sheet formulas are written without $ … $
    text = re.sub(r"[ \t]*\n?\$\$(.+?)\$\$", lambda m: "\n　　" + math(m.group(1).strip()), text, flags=re.S)
    text = re.sub(r"\$(.+?)\$", lambda m: math(m.group(1)), text, flags=re.S)
    if "$" in text or "\\" in text:
        raise ValueError(f"TeX left over: {text}")
    text = plain_scripts(text)
    text = re.sub(r"(?m)^[ \t]*- ", "・", text)
    return re.sub(r"\*\*(.+?)\*\*", BOLD_ON + r"\1" + BOLD_OFF, text, flags=re.S)
