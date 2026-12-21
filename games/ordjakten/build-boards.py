"""Build the offline board pack from Språkbanken's SALDO morphology XML."""

from pathlib import Path
import json
import random
import re
import sys
import xml.etree.ElementTree as ET


def lexicon(filename):
    for _, item in ET.iterparse(filename):
        if item.tag != "LexicalEntry":
            continue
        category = item.find('.//feat[@att="partOfSpeech"]')
        if category is not None and category.get("val") in {
            "nn", "vb", "av", "ab", "pn", "pp", "kn", "ie", "in", "sn", "rg", "ro", "ha", "hp", "dt"
        }:
            for form in item.findall("WordForm"):
                fields = {f.get("att"): f.get("val") for f in form}
                word = fields.get("writtenForm", "")
                if not re.fullmatch("[a-zåäö]{3,16}", word):
                    continue
                if set(fields.get("msd", "").split()) & {"c", "ci", "cm", "sms", "konj"}:
                    continue
                yield word.upper()
        item.clear()


def neighbours(i, side):
    return [j for j in range(side * side) if max(abs(i % side - j % side), abs(i // side - j // side)) == 1]


def solve(grid, lex, side):
    links = [neighbours(i, side) for i in range(len(grid))]
    found = set()

    def visit(i, mask, prefix):
        key = prefix + grid[i]
        if key in lex:
            found.add(key)
        if key in prefixes:
            for j in links[i]:
                if not mask & (1 << j):
                    visit(j, mask | (1 << j), key)

    for i in range(len(grid)):
        visit(i, 1 << i, "")
    return sorted(found)


rng = random.Random(4637)
vocabulary = set(lexicon(sys.argv[1]))
prefixes = {word[:n] for word in vocabulary for n in range(1, len(word))}
boards = {}
while len(boards) < 288:
    side = 4 + len(boards) // 96
    vowels = {4: 6, 5: 10, 6: 14}[side]
    tiles = rng.sample("AAAEEEEIIOOUYÅÄÖ" * 2, vowels) + rng.sample("BDDFFGGHHKKLLLMMNNNNPRRRRSSSSTTTTVVJ" * 2, side * side - vowels)
    rng.shuffle(tiles)
    grid = "".join(tiles) if boards else "SOLATMRKEMASNATI"
    answers = solve(grid, vocabulary, side)
    if len(answers) >= {4: 100, 5: 180, 6: 260}[side] and sum(len(word) >= 5 for word in answers) >= 25:
        boards[grid] = " ".join(answers)
    elif not boards:
        raise ValueError("Check the input lexicon and the opening board")

data = json.dumps(boards, indent=2, ensure_ascii=False)
Path(__file__).with_name("src").joinpath("boards.json").write_text(data + "\n", encoding="utf-8")
