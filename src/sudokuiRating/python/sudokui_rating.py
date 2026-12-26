#!/usr/bin/env python3
"""The sudokUI rating, version 1.0, in plain Python.

    python3 sudokui_rating.py <81 characters>        rate one puzzle
    python3 sudokui_rating.py --check <file.json>    compare with the conformance file

Written to be read next to docs/sudokui-rating-definition.md, whose section
numbers stand in the comments. It needs Python 3.9 or later and nothing else.
The app itself uses the TypeScript in the folder above, which is about fifty
times as fast. Both give the same figures for every puzzle.

From https://github.com/AImenes/sudokUI. Free software under the GNU General
Public License, version 3 (LICENSE there): a program with this code in it that
you pass on must come under it too, with its source.
"""
import json
import math
import sys
from itertools import combinations, permutations

VERSION = "1.0"

# ---------------------------------------------------------------- the board
# Cells are 0 to 80 in reading order. A mark is a pair (cell, digit).
ROWS = [[9 * r + c for c in range(9)] for r in range(9)]
COLUMNS = [[9 * r + c for r in range(9)] for c in range(9)]
BOXES = [[9 * (3 * (b // 3) + i // 3) + 3 * (b % 3) + i % 3 for i in range(9)] for b in range(9)]
HOUSES = ROWS + COLUMNS + BOXES
HOUSES_OF = [[house for house in HOUSES if cell in house] for cell in range(81)]
PEERS = [sorted({c for house in HOUSES_OF[cell] for c in house} - {cell}) for cell in range(81)]


class Contradiction(Exception):
    """a cell without marks, a digit without a place, or a digit twice in a house"""


class Board:
    """The digits placed so far, and the marks of every open cell (section 3)."""

    def __init__(self, grid):
        self.digit = [0] * 81
        self.marks = [set("123456789") for _ in range(81)]
        for cell, sign in enumerate(grid):
            if sign not in ".0":
                self.place(cell, sign)

    def copy(self):
        twin = Board.__new__(Board)
        twin.digit = self.digit[:]
        twin.marks = [set(m) for m in self.marks]
        return twin

    def place(self, cell, digit):
        self.digit[cell] = digit
        self.marks[cell] = set()
        for peer in PEERS[cell]:
            self.marks[peer].discard(digit)

    def open_cells(self):
        return [cell for cell in range(81) if not self.digit[cell]]

    def all_marks(self):
        return [(cell, digit) for cell in range(81) for digit in sorted(self.marks[cell])]

    def places(self, house, digit):
        return [cell for cell in house if digit in self.marks[cell]]


# ---------------------------------------------------------------- section 4
def digits_in_view(board):
    """{cell: (digit, speed)} for every digit that can be written now"""
    view = {}
    for cell in board.open_cells():
        row, column, box = HOUSES_OF[cell]
        last = any(sum(not board.digit[c] for c in house) == 1 for house in (row, column, box))
        for digit in board.marks[cell]:
            if last or board.places(box, digit) == [cell]:
                view[cell] = (digit, 3)
            elif len(board.marks[cell]) == 1 or [cell] in (board.places(row, digit), board.places(column, digit)):
                view[cell] = (digit, 1)
    return view


# ---------------------------------------------------------------- section 5
LUCK = [sum(3_000_000 // n for n in range(k + 1, 102)) for k in range(101)]


def stretch(board):
    """microseconds of all 101 solvers, and the board they all end with"""
    total = 0
    known = {}  # the solvers meet the same positions often: remember what is in view
    for solver in range(101):
        mine = board.copy()
        need = {cell: LUCK[(solver + cell + 1) ** 3 % 101] for cell in mine.open_cells()}
        while True:
            position = tuple(mine.digit)
            if position not in known:
                known[position] = digits_in_view(mine)
            view = known[position]
            if not view:
                break
            time = min(-(-need[cell] // speed) for cell, (_, speed) in view.items())
            total += time * len(mine.open_cells())
            for cell, (_, speed) in view.items():
                need[cell] -= time * speed
            for cell, (digit, _) in view.items():
                if need[cell] <= 0:
                    mine.place(cell, digit)
    return total, mine


# ---------------------------------------------------------------- section 6
def locked_candidates(board):
    gone = set()
    for house in HOUSES:
        for digit in "123456789":
            places = board.places(house, digit)
            if len(places) < 2:
                continue
            for second in HOUSES_OF[places[0]]:
                if second is not house and set(places) <= set(second):
                    gone |= {(cell, digit) for cell in board.places(second, digit) if cell not in places}
    return gone


def subsets(board, size):
    """naked and hidden pairs (size 2) or triples (size 3)"""
    gone = set()
    for house in HOUSES:
        cells = [cell for cell in house if not board.digit[cell]]
        digits = [digit for digit in "123456789" if board.places(house, digit)]
        for group in combinations(cells, size):
            held = set().union(*(board.marks[cell] for cell in group))
            if len(held) == size:
                gone |= {(cell, d) for cell in cells if cell not in group for d in board.marks[cell] & held}
        for group in combinations(digits, size):
            where = {cell for digit in group for cell in board.places(house, digit)}
            if len(where) == size:
                gone |= {(cell, d) for cell in where for d in board.marks[cell] - set(group)}
    return gone


def chains(board, longest):
    marks = board.all_marks()
    conflicts = {}
    strong = {}
    for cell, digit in marks:
        in_cell = {(cell, d) for d in board.marks[cell] if d != digit}
        conflicts[cell, digit] = in_cell | {(peer, digit) for peer in PEERS[cell] if digit in board.marks[peer]}
        strong[cell, digit] = set(in_cell) if len(in_cell) == 1 else set()
        for house in HOUSES_OF[cell]:
            places = board.places(house, digit)
            if len(places) == 2:
                strong[cell, digit] |= {(other, digit) for other in places if other != cell}
    gone = set()
    for a in marks:
        shown_true, shown_false, newly_false, links = set(), {a}, {a}, 0
        while newly_false and links < longest:
            links += 1
            newly_true = {b for mark in newly_false for b in strong[mark]} - shown_true
            shown_true |= newly_true
            for b in newly_true:
                gone |= conflicts[a] if b == a else (conflicts[a] & conflicts[b])
            newly_false = {mark for b in newly_true for mark in conflicts[b]} - shown_false
            shown_false |= newly_false
    return gone


def follow_singles(board):
    """place everything that is forced, until nothing is; raises Contradiction"""
    moved = True
    while moved:
        moved = False
        for cell in range(81):
            if board.digit[cell]:
                continue
            if not board.marks[cell]:
                raise Contradiction
            if len(board.marks[cell]) == 1:
                board.place(cell, next(iter(board.marks[cell])))
                moved = True
        for house in HOUSES:
            placed = {board.digit[cell] for cell in house if board.digit[cell]}
            for digit in set("123456789") - placed:
                places = board.places(house, digit)
                if not places:
                    raise Contradiction
                if len(places) == 1:
                    board.place(places[0], digit)
                    moved = True


def refuted(board, mark, nested):
    """does placing this mark break the grid?"""
    inside = board.copy()
    inside.place(*mark)
    try:
        follow_singles(inside)
        quiet = not nested
        while not quiet:
            quiet = True
            for cell, digit in inside.all_marks():
                if digit in inside.marks[cell] and refuted(inside, (cell, digit), nested=False):
                    inside.marks[cell].discard(digit)
                    follow_singles(inside)
                    quiet = False
    except Contradiction:
        return True
    return False


def trials(board, nested):
    return {mark for mark in board.all_marks() if refuted(board, mark, nested)}


RUNGS = [
    (1, lambda board: locked_candidates(board) | subsets(board, 2)),
    (1, lambda board: subsets(board, 3) | chains(board, 3)),
    (2, lambda board: chains(board, math.inf)),
    (4, lambda board: trials(board, nested=False)),
    (32, lambda board: trials(board, nested=True)),
]


# ---------------------------------------------------------------- section 2
def fixed_form(puzzle, solution):
    """the puzzle as it stands in the version whose solution has the smallest text"""
    orders = list(permutations(range(3)))
    line_orders = [[3 * band + i for band, order in zip(bands, inner) for i in order]
                   for bands in orders for inner in ((x, y, z) for x in orders for y in orders for z in orders)]
    turn = lambda grid: "".join(grid[9 * c + r] for r in range(9) for c in range(9))
    best, readings = None, []
    # row 1 always reads 123456789, so rows 1 and 2 with every order of the columns come first
    for grid, givens in ((solution, puzzle), (turn(solution), turn(puzzle))):
        for first in range(9):
            for second in (3 * (first // 3) + (first + 1) % 3, 3 * (first // 3) + (first + 2) % 3):
                a, b = grid[9 * first:9 * first + 9], grid[9 * second:9 * second + 9]
                place_in_a = [a.index(digit) for digit in b]
                for columns in line_orders:
                    new_name = [0] * 9
                    for i, column in enumerate(columns):
                        new_name[column] = i + 1
                    text = [new_name[place_in_a[column]] for column in columns]
                    if best is None or text < best:
                        best, readings = text, []
                    if text == best:
                        names = {a[column]: str(new_name[column]) for column in range(9)}
                        readings.append((grid, givens, columns, names, [first, second]))
    # then one row at a time: the same band until it is full, then a band not used yet
    for r in range(2, 9):
        best, going_on = None, []
        for grid, givens, columns, names, rows in readings:
            for row in range(9):
                fits = row // 3 == rows[-1] // 3 if r % 3 else row // 3 not in [other // 3 for other in rows]
                if row in rows or not fits:
                    continue
                text = "".join(names[grid[9 * row + column]] for column in columns)
                if best is None or text < best:
                    best, going_on = text, []
                if text == best:
                    going_on.append((grid, givens, columns, names, rows + [row]))
        readings = going_on
    return min("".join(names.get(givens[9 * row + column], "0") for row in rows for column in columns)
               for _, givens, columns, names, rows in readings)


# ---------------------------------------------------------------- section 1
def solutions(board, limit=2):
    """up to two solutions"""
    board = board.copy()
    try:
        follow_singles(board)
    except Contradiction:
        return []
    cells = board.open_cells()
    if not cells:
        return ["".join(board.digit)]
    cell = min(cells, key=lambda c: len(board.marks[c]))
    found = []
    for digit in sorted(board.marks[cell]):
        attempt = board.copy()
        attempt.place(cell, digit)
        found += solutions(attempt, limit - len(found))
        if len(found) >= limit:
            break
    return found


def answer(puzzle):
    """the answer of section 1: a dict with version, status and, when rated, the figures"""
    def only(status):
        return {"version": VERSION, "status": status}

    if len(puzzle) != 81 or any(sign not in ".0123456789" for sign in puzzle):
        return only("invalid")
    for house in HOUSES:
        givens = [puzzle[cell] for cell in house if puzzle[cell] not in ".0"]
        if len(set(givens)) != len(givens):
            return only("invalid")
    if not any(sign in ".0" for sign in puzzle):
        return only("solved")
    found = solutions(Board(puzzle))
    if len(found) != 1:
        return only("several-solutions" if found else "no-solution")

    board = Board(fixed_form(puzzle, found[0]))
    microseconds = rounds = wall = number_of_rounds = 0
    # the same work by kind, for a player's own rating (docs/sudokui-rating-app.md, section 3)
    parts = {"open": len(board.open_cells()), "digits": 0, "simple": 0, "simpleRounds": 0, "hard": 0, "hardRounds": 0}
    highest = "none"
    while board.open_cells():
        added, board = stretch(board)
        microseconds += added
        if not board.open_cells():
            break
        marks = len(board.all_marks())
        for rung, (factor, look) in enumerate(RUNGS):
            gone = look(board)
            if gone:
                break
        else:
            return only("beyond")
        number_of_rounds += 1
        cost = 1000 * marks * marks * factor // 80
        rounds += cost
        kind = "hard" if rung > 0 else "simple"
        parts[kind] += cost
        parts[kind + "Rounds"] += 1
        if rung > 0 and not wall:
            wall = 7500 * marks  # section 7
        highest = rung if highest == "none" else max(highest, rung)
        for cell, digit in gone:
            board.marks[cell].discard(digit)

    # section 8
    digits = microseconds // 101_000
    parts["digits"] = digits
    parts["hard"] += wall
    work = (digits + rounds + wall + 500) // 1000
    rating = 10 * round(50 * math.log2(1 + work / 100))
    return {
        **only("rated"),
        "rating": rating,
        "estimate": highest in (3, 4) or rating >= 2700,
        "work": work,
        "digits": digits,
        "rounds": rounds,
        "wall": wall,
        "numberOfRounds": number_of_rounds,
        "highestRung": highest,
        "parts": parts,
    }


def check(path, part=0, parts=1):
    """every figure of every puzzle in the conformance file; the number of differences"""
    with open(path, encoding="utf-8") as file:
        puzzles = json.load(file)["puzzles"][part::parts]
    wrong = 0
    for row in puzzles:
        got = answer(row["puzzle"])
        want = {key: row.get(key) for key in got if key not in ("version", "status")}
        # (a row without a status is a rated puzzle)
        if got != {"version": VERSION, "status": row.get("status", "rated"), **want}:
            wrong += 1
            print("differs:", row["puzzle"], got)
    print(f"{len(puzzles)} puzzles, {wrong} differ")
    return wrong


if __name__ == "__main__":
    if len(sys.argv) in (3, 5) and sys.argv[1] == "--check":
        sys.exit(1 if check(sys.argv[2], *map(int, sys.argv[3:])) else 0)
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    print(json.dumps(answer(sys.argv[1]), indent=1))
