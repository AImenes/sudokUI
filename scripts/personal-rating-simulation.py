#!/usr/bin/env python3
"""The simulation behind Your rating in sudokUI.

    python3 personal-rating-simulation.py                  every table, about a minute
    python3 personal-rating-simulation.py --table titles   one table
    python3 personal-rating-simulation.py --quick          a quarter of the players, rougher figures
    python3 personal-rating-simulation.py --seed 7         other luck, to see how much it matters

It prints the tables of docs/sudokui-rating-app.md, section 3, "Why this
rule", as Markdown. It needs Python 3.9 or later, numpy, and
personal-rating-puzzles.json beside it. The seed is fixed, so it prints the
same figures every time. (Another version of numpy may draw other luck. Then
they differ about as much as with another seed.)

THE PLAYERS ARE MADE UP. Nobody real is in here. A player is a few numbers:

- A level. Of the puzzles rated just that, they solve half alone. The further
  a puzzle lies above it, the smaller the chance.
- Luck. For one player a puzzle can be easier or harder than its rating says,
  typically by up to 180 points.
- A way to choose puzzles: easy ones only, about their own level, harder ones,
  the daily, or the highest of the app's levels that they manage.
- What they do when they are stuck: ask for hints, or leave the puzzle and take
  another. The app never knows why a puzzle was left.
- Other habits: a hint now and then without being stuck, automatic pencil
  marks, a Check.

The puzzles are real: New game's stored ones, the S puzzles, the practice
puzzles and the dailies, with the app's own ratings. (New game makes most of
its puzzles on the spot. Those are not here.) A puzzle can come more than once,
and then it stands for another one like it.

WHAT THE FIGURES CAN SHOW: how two rules differ when the same players meet both,
and whether a rule does something silly, such as rising for ever.

WHAT THEY CAN'T SHOW: that the rule is good, or that your number is right. The
habits, the size of the luck and the chance to solve a puzzle are guesses, and
other guesses give other figures.

From https://github.com/AImenes/sudokUI. Free software under the GNU General
Public License, version 3 (LICENSE there): a program with this code in it that
you pass on must come under it too, with its source.
"""
import argparse
import functools
import json
import sys
from pathlib import Path
from typing import NamedTuple

import numpy as np

SEED = 2026

# ------------------------------------------------------------------ the rule
# The same as src/personalRating in the app, whose files are named here.
# tests/personalRatingSimulation.test.ts compares the two on random histories.
# Every function works on whole arrays at once.


class Parts(NamedTuple):
    """the work of a puzzle in milliseconds, its open cells, and its rounds"""
    digits: np.ndarray
    simple: np.ndarray
    hard: np.ndarray
    open: np.ndarray
    simple_rounds: np.ndarray
    hard_rounds: np.ndarray


class Help(NamedTuple):
    """the help a puzzle has had (credit.ts)"""
    digits: np.ndarray   # digits the app gave
    simple: np.ndarray   # half shares of simple steps
    hard: np.ndarray     # half shares of harder steps
    marks: np.ndarray    # 1 if the app wrote the pencil marks
    checks: np.ndarray
    shown: np.ndarray    # a simple or harder step was shown, not only named


NO_HELP = Help(0, 0, 0, 0, 0, False)


def count_help(digits_shown, simple_named, simple_shown, hard_named, hard_shown, marks, checks):
    """help.ts, where every hint is about a step not seen before: a name is half a share, a step shown is two halves, the name of a digit is free"""
    return Help(digits_shown, simple_named + 2 * simple_shown, hard_named + 2 * hard_shown, marks, checks, simple_shown + hard_shown > 0)


def points_for(seconds):
    return 500 * np.log2(1 + seconds / 100)


def round_points(points):
    return np.floor(points / 10 + 0.5) * 10


def whole_seconds(ms):
    return (ms + 500) // 1000


def left(ms, rounds, halves):
    """what is left of a kind of work after some half shares of its rounds"""
    all_halves = np.maximum(2 * rounds, 1)
    return np.where(rounds > 0, ms * (all_halves - np.minimum(halves, all_halves)) // all_halves, 0)


def credit_for(parts, help):
    """what a finished puzzle is worth to the player who solved it (credit.ts)"""
    whole = points_for(whole_seconds(parts.digits + parts.simple + parts.hard))
    simple = left(parts.simple, parts.simple_rounds, help.simple + np.where(parts.hard_rounds > 0, 0, help.hard))
    hard = left(parts.hard, parts.hard_rounds, help.hard)
    done = (parts.digits + simple + hard) * (parts.open - np.minimum(help.digits, parts.open)) // parts.open
    own = points_for(whole_seconds(done)) * np.minimum(1, 3000 / np.maximum(whole, 1))
    return round_points(np.maximum(0, own - 100 * help.marks - 10 * help.checks))


def steps_took(parts, help):
    """what the simple and harder steps take from the whole puzzle, as if there had been no other help"""
    return credit_for(parts, NO_HELP) - credit_for(parts, NO_HELP._replace(simple=help.simple, hard=help.hard))


class Games(NamedTuple):
    """finished puzzles, one row for each player, in the order they were finished"""
    rating: np.ndarray
    credit: np.ndarray
    shown: np.ndarray
    took: np.ndarray      # the points that went to simple and harder steps
    counts: np.ndarray    # False: nothing was finished here, or the help left nothing


TOLD_FROM = 10   # the number is told from this many puzzles on
FINDING = 20     # until this many it is found afresh each time,
MANAGED = 5      # as the best but four so far
FAR_UNDER = 300  # a step shown on a puzzle this far under the number says nothing about it


def personal_number(games, most_up=50, most_down=20, every_hint=False):
    """
    The number after each puzzle (number.ts); nan until the tenth. The app
    has it with the settings as they are here. Other settings are for the
    table of what else was tried.
    """
    players, turns = games.credit.shape
    number, solved = np.zeros(players), np.zeros(players, int)
    first = np.full((players, FINDING), -1.0)
    numbers = np.full((players, turns), np.nan)
    for turn in range(turns):
        counts, credit, rating = games.counts[:, turn], games.credit[:, turn], games.rating[:, turn]
        solved = solved + counts
        finding = counts & (solved <= FINDING)
        first[finding, solved[finding] - 1] = credit[finding]
        fifth = np.sort(first, axis=1)[:, -MANAGED]
        up = number + np.minimum((credit - number) / 10, most_up)
        if every_hint:
            falls, lowest = games.took[:, turn] > 0, 0
        else:
            falls, lowest = games.shown[:, turn] & (rating < number) & (rating > number - FAR_UNDER), rating
        down = np.maximum(lowest, number - np.minimum(games.took[:, turn] / 10, most_down))
        moved = np.where(credit > number, up, np.where(falls, down, number))
        number = np.where(finding, fifth, np.where(counts, moved, number))
        numbers[:, turn] = np.where(solved >= TOLD_FROM, number, np.nan)
    return numbers


def told(number):
    """the number as it is told, down to a whole 50"""
    return np.floor(number / 50) * 50


TITLES = ["Novice", "Apprentice", "Scout", "Knight", "Tactician", "Strategist", "Expert", "Master", "Grandmaster"]
TITLE_FROM = np.array([0, 1000, 1200, 1400, 1600, 1800, 2000, 2250, 2500])


TAKES = 5        # a title takes this many puzzles that counted as much,
AMONG = 20       # among this many of the latest challenges for it:
CHALLENGE = 400  # puzzles rated no more than this far under it


def titles_of(games, kept=True):
    """
    The title after each puzzle (titles.ts), 0 to 8; -1 until there is a
    number. Once reached it is kept. If not `kept`, it is the one that the
    latest challenges come to, for the table of what that would mean.
    """
    players, turns = games.credit.shape
    titles = np.full((players, turns), -1)
    solved = np.zeros(players, int)
    limits = TITLE_FROM[1:]
    challenges = np.zeros((players, len(limits)), int)         # so many so far, for each title
    worth_it = np.full((players, len(limits), TAKES), -AMONG)  # which of them the last five were that counted as much
    reached = np.zeros((players, len(limits)), bool)
    for turn in range(turns):
        counts = games.counts[:, turn]
        solved = solved + counts
        near = counts[:, None] & (games.rating[:, turn, None] >= limits - CHALLENGE)
        challenges += near
        hit = near & (games.credit[:, turn, None] >= limits)
        worth_it[hit] = np.concatenate([worth_it[hit][:, 1:], challenges[hit][:, None]], axis=1)
        now = (worth_it[:, :, 0] > 0) & (challenges - worth_it[:, :, 0] < AMONG)
        reached = reached | now if kept else now
        highest = np.where(reached.any(axis=1), len(limits) - np.argmax(reached[:, ::-1], axis=1), 0)
        titles[:, turn] = np.where(solved >= TOLD_FROM, highest, -1)
    return titles


def title_of_number(numbers):
    """the title a told number would be, if the number gave it; -1 while there is none"""
    return np.where(np.isnan(numbers), -1, np.searchsorted(TITLE_FROM, np.nan_to_num(told(numbers)), side="right") - 1)


def best_average(credit, counts, many=5):
    """after each puzzle the average of the best credits so far; nan until there are enough"""
    players, turns = credit.shape
    best = np.full((players, many), -1.0)
    averages = np.full((players, turns), np.nan)
    for turn in range(turns):
        better = counts[:, turn] & (credit[:, turn] > best[:, 0])
        best[better, 0] = credit[better, turn]
        best.sort(axis=1)
        averages[:, turn] = np.where(best[:, 0] >= 0, best.mean(axis=1), np.nan)
    return averages


# --------------------------------------------------------------- the puzzles


class Puzzles:
    """personal-rating-puzzles.json, made by scripts/build-personal-rating-puzzles.ts"""

    def __init__(self, path):
        data = json.loads(path.read_text(encoding="utf-8"))
        group, _, digits, simple, hard, open_cells, simple_rounds, hard_rounds = np.array(data["puzzles"], dtype=np.int64).T
        self.parts = Parts(digits, simple, hard, open_cells, simple_rounds, hard_rounds)
        self.rating = credit_for(self.parts, NO_HELP)
        # as hard as it is, also above 3000
        self.hardness = round_points(points_for(whole_seconds(digits + simple + hard)))
        self.levels = [np.flatnonzero(group == data["groups"].index(name)) for name in ("Easy", "Medium", "Hard", "Unfair", "Extreme")]
        self.typical = np.array([np.median(self.hardness[level]) for level in self.levels])
        self.dailies = np.random.default_rng(0).permutation(np.flatnonzero(group == data["groups"].index("Daily")))
        self.by_rating = np.argsort(self.hardness, kind="stable")
        self.sorted_ratings = self.hardness[self.by_rating]

    def near(self, wanted, rng):
        """one of the 13 puzzles with ratings closest to the one wanted"""
        place = np.searchsorted(self.sorted_ratings, wanted) + rng.integers(-6, 7, len(wanted))
        return self.by_rating[np.clip(place, 0, len(self.by_rating) - 1)]

    def parts_of(self, which):
        return Parts(*(part[which] for part in self.parts))


PUZZLES = Puzzles(Path(__file__).with_name("personal-rating-puzzles.json"))

# --------------------------------------------------------------- the players
# Every number in this section is made up.

SLOPE = 110           # how fast the chance to solve a puzzle alone falls: 73% at 110 points under the level, 27% at 110 over
LUCK = 180            # how much harder or easier than its rating a puzzle can be for a player (one standard deviation)
ONLY_NAMED = 0.3      # so many hints stop at the name of the step
CHECKS = 0.1          # one Check in so many puzzles
STUCK_AT = (0.15, 0.7, 1.0)   # where players get stuck: a second of work on digits, simple and hard steps weighs this much
TRIES = (1, 9, 50)    # who leaves 60 puzzles in a row finishes nothing in that turn (one, then 9 and 50 at once: it is only faster)

EASY, OWN_LEVEL, HARDER, DAILY, BY_LEVEL = range(5)
CHOICES = [EASY, OWN_LEVEL, HARDER, DAILY, BY_LEVEL]
LEVELS = [1200, 1500, 1800, 2100, 2400]

# The tables about help have five kinds of players instead, each with a level and
# a fixed mix of the app's levels, so that players who are compared meet the same
# puzzles. With these levels they get stuck in about 35, 40, 50, 40 and 20 of 100.
KINDS = {               # level, and how often Easy, Medium, Hard, Unfair and Extreme
    "easy only": (1100, (1, 0, 0, 0, 0)),
    "casual": (1400, (0.55, 0.30, 0.15, 0, 0)),
    "daily": (1750, (0, 0.35, 0.65, 0, 0)),
    "all-round": (1900, (0.20, 0.25, 0.30, 0.15, 0.10)),
    "expert": (2450, (0.05, 0.10, 0.25, 0.35, 0.25)),
}
MIX = len(CHOICES)      # choice MIX + 0 is the mix of the first kind, and so on


class Asks(NamedTuple):
    """hints without being stuck: on so many of the simple and of the hard rounds, and of so many digits each with this chance"""
    simple: float = 0
    hard: float = 0
    digits: int = 0
    digit: float = 0.4


class Players(NamedTuple):
    level: np.ndarray     # half of the puzzles with this rating are solved alone
    choice: np.ndarray    # how they choose puzzles
    leaves: np.ndarray    # the chance to leave a puzzle when stuck; else they ask until it is solved
    marks: np.ndarray     # always plays with automatic pencil marks
    extra: np.ndarray     # the chance to ask for a hint without being stuck


def players_of(levels, choices, leaves, marks, extra, copies):
    """one player for every combination, so many times"""
    grid = np.meshgrid(levels, choices, leaves, marks, extra, np.arange(copies), indexing="ij")
    level, choice, leave, mark, more, _ = (axis.ravel() for axis in grid)
    return Players(level.astype(float), choice, leave.astype(float), mark.astype(bool), more.astype(float))


def choose(choice, thinks, day, rng):
    """a puzzle for each player, who thinks their level is `thinks`"""
    much = rng.standard_normal(len(choice))
    puzzle = np.zeros(len(choice), int)

    easy = choice == EASY
    now_and_then = easy & (rng.random(len(choice)) < 0.15)   # an easy player tries something harder
    puzzle[easy] = rng.choice(PUZZLES.levels[0], easy.sum())
    puzzle[now_and_then] = PUZZLES.near(thinks[now_and_then] + 150 * much[now_and_then], rng)

    for kind, over in ((OWN_LEVEL, -50), (HARDER, 250)):
        who = choice == kind
        puzzle[who] = PUZZLES.near(thinks[who] + over + 150 * much[who], rng)

    who = choice == DAILY
    puzzle[who] = PUZZLES.dailies[day[who] % len(PUZZLES.dailies)]

    # New game, at the highest level whose typical puzzle is at most 100 over what they think they can do
    highest = np.clip((PUZZLES.typical[None] <= thinks[:, None] + 100).sum(axis=1) - 1, 0, 4)
    for level, puzzles in enumerate(PUZZLES.levels):
        who = (choice == BY_LEVEL) & (highest == level)
        puzzle[who] = rng.choice(puzzles, who.sum())

    for kind, (_, mix) in enumerate(KINDS.values()):
        who = np.flatnonzero(choice == MIX + kind)
        drawn = rng.choice(5, len(who), p=mix)
        for level, puzzles in enumerate(PUZZLES.levels):
            puzzle[who[drawn == level]] = rng.choice(puzzles, np.sum(drawn == level))
    return puzzle


def share_out(hints, weights, rng):
    """hints on digits, simple and hard steps, in proportion to the weights"""
    digits, simple, hard = weights / weights.sum(axis=0)
    on_hard = rng.binomial(hints, hard)
    on_simple = rng.binomial(hints - on_hard, np.clip(simple / np.maximum(1 - hard, 1e-9), 0, 1))
    return hints - on_hard - on_simple, on_simple, on_hard


class History(NamedTuple):
    puzzle: np.ndarray
    finished: np.ndarray
    help: Help
    alone: np.ndarray     # no help of any kind


def play(players, turns, rng, change=None, hints_only=None):
    """
    Everyone finishes one puzzle in each turn, if it takes no more than 60
    puzzles to find one they don't leave.

    change: (turn, points), a real change of everybody's level. What they
    think their level is follows slowly.
    hints_only: how they ask without being stuck, for the tables about help.
    There a turn is one puzzle, finished or left, every hint is taken in
    full, and there are no Checks.
    """
    tries, checks, only_named = (TRIES, CHECKS, ONLY_NAMED) if hints_only is None else ((1,), 0, 0)
    many = len(players.level)
    level = players.level.copy()
    thinks = level.copy()
    day = rng.integers(0, len(PUZZLES.dailies), many)
    puzzles = np.zeros((many, turns), np.int32)
    finished = np.zeros((many, turns), bool)
    counts = {name: np.zeros((many, turns), np.int32) for name in Help._fields}
    alone = np.zeros((many, turns), bool)

    for turn in range(turns):
        if change and turn == change[0]:
            level = level + change[1]
        thinks += 0.05 * (level - thinks)
        waiting = np.arange(many)
        for batch in tries:
            who = np.repeat(waiting, batch)
            nth = np.tile(np.arange(batch), len(waiting))
            puzzle = choose(players.choice[who], thinks[who], day[who] + nth, rng)
            over = PUZZLES.hardness[puzzle] + LUCK * rng.standard_normal(len(who)) - level[who]
            # The chance never to be stuck is 1 / (1 + e^(over / SLOPE)). Being stuck comes at random,
            # so the further a puzzle is over the level, the more often it happens in it.
            stuck = rng.poisson(np.minimum(np.logaddexp(0, over / SLOPE), 30))
            stays = ((stuck == 0) | (rng.random(len(who)) >= players.leaves[who])).reshape(-1, batch)
            found, first = stays.any(axis=1), stays.argmax(axis=1)
            day[waiting] += np.where(found, first + 1, batch)
            taken = (np.arange(len(waiting)) * batch + first)[found]
            waiting = waiting[~found]

            who, puzzle, stuck = who[taken], puzzle[taken], stuck[taken]
            work = np.stack([PUZZLES.parts.digits[puzzle], PUZZLES.parts.simple[puzzle], PUZZLES.parts.hard[puzzle]]).astype(float)
            asked = share_out(stuck, work * np.array(STUCK_AT)[:, None], rng)
            more = share_out((rng.random(len(who)) < players.extra[who]).astype(int), work, rng)
            hints = [a + b for a, b in zip(asked, more)]
            if hints_only:
                hints[0] = hints[0] + rng.binomial(hints_only.digits, hints_only.digit, len(who))
                hints[1] = hints[1] + rng.binomial(PUZZLES.parts.simple_rounds[puzzle], hints_only.simple)
                hints[2] = hints[2] + rng.binomial(PUZZLES.parts.hard_rounds[puzzle], hints_only.hard)
            named = [rng.binomial(kind, only_named) for kind in hints]
            shown = [kind - name for kind, name in zip(hints, named)]
            checked = (rng.random(len(who)) < checks).astype(int)
            help = count_help(shown[0], named[1], shown[1], named[2], shown[2], players.marks[who].astype(int), checked)

            puzzles[who, turn], finished[who, turn] = puzzle, True
            for name, count in help._asdict().items():
                counts[name][who, turn] = count
            alone[who, turn] = (sum(hints) == 0) & (checked == 0) & ~players.marks[who]
    counts["shown"] = counts["shown"].astype(bool)
    return History(puzzles, finished, Help(**counts), alone)


def games_of(history):
    parts = PUZZLES.parts_of(history.puzzle)
    credit = credit_for(parts, history.help)
    return Games(PUZZLES.rating[history.puzzle], credit, history.help.shown, steps_took(parts, history.help), history.finished & (credit > 0))


# ------------------------------------------------------- what it is compared with


ELO_FIRST = 5    # Elo starts with the average of this many


def elo(games):
    """
    Elo with the same data. Every finished puzzle is an opponent, and the
    result is 1 less a point for every 400 that help took. A player is
    expected to get 2/3 against a puzzle rated like their number. A puzzle
    moves the number by up to 1200 / (puzzles + 1), later by up to 40. The
    first five give their average, and a puzzle more than 300 under the
    number is no opponent.
    """
    players, turns = games.credit.shape
    number, solved = np.zeros(players), np.zeros(players, int)
    numbers = np.full((players, turns), np.nan)
    for turn in range(turns):
        counts, credit, rating = games.counts[:, turn], games.credit[:, turn], games.rating[:, turn]
        solved = solved + counts
        result = np.maximum(0, 1 - (rating - credit) / 400)
        expected = 1 / (1 + 0.5 * np.exp((rating - number) / 220))
        moved = number + np.maximum(40, 1200 / (solved + 1)) * (result - expected)
        average = number + (credit - number) / np.maximum(solved, 1)
        after = np.where(solved <= ELO_FIRST, average, np.where(rating < number - 300, number, moved))
        number = np.where(counts, after, number)
        numbers[:, turn] = np.where(solved >= TOLD_FROM, number, np.nan)
    return numbers


# ----------------------------------------------------------------- the tables

QUICK = False
SEED_USED = SEED


def rng_for(table):
    """luck of its own for each table, so that one alone gives the same figures as all of them"""
    return np.random.default_rng([SEED_USED, table])


def copies(many):
    return max(1, many // 4) if QUICK else many


def show(head, rows):
    print("| " + " | ".join(head) + " |")
    print("|" + "---|" * len(head))
    for row in rows:
        print("| " + " | ".join(str(cell) for cell in row) + " |")
    print()


def signed(values):
    return ", ".join(f"{value:+.0f}" for value in values)


def middle_80(values):
    """how far apart the middle 80% are"""
    low, high = np.nanquantile(values, [0.1, 0.9])
    return high - low


def rank_correlation(a, b):
    def ranks(values):
        _, place, many = np.unique(values, return_inverse=True, return_counts=True)
        return (np.cumsum(many) - (many - 1) / 2)[place]
    return np.corrcoef(ranks(a), ranks(b))[0, 1]


def moves_after(numbers, games, puzzles):
    """how much each puzzle after so many finished ones moved the number"""
    late = games.counts[:, 1:] & (np.cumsum(games.counts, axis=1)[:, 1:] > puzzles)
    return np.diff(numbers, axis=1)[late]


@functools.lru_cache(maxsize=None)
def many_players():
    """3600 players over 300 puzzles, for the tables of the number"""
    players = players_of(LEVELS, CHOICES, [0, 0.5, 1], [0, 1], [0, 0.1, 0.2], copies(8))
    return players, games_of(play(players, 300, rng_for(1)))


def table_number():
    """The number, compared with Elo"""
    players, games = many_players()
    columns = []
    for rule in (personal_number, elo):
        numbers = rule(games)
        off = numbers - players.level[:, None]
        after_20, after_30 = moves_after(numbers, games, FINDING), moves_after(numbers, games, 30)
        silent = np.nanmean(off[players.leaves == 1, -1]) - np.nanmean(off[players.leaves == 0, -1])
        columns.append([
            signed(np.nanmean(off[:, after - 1]) for after in (10, 30, 100, 300)),
            ", ".join(f"{np.nanmean(np.abs(off[:, after - 1])):.0f}" for after in (10, 30, 100, 300)),
            f"{np.mean([middle_80(numbers[players.level == level, -1]) for level in LEVELS]):.0f}",
            f"{silent:+.0f}",
            f"{100 * np.mean(after_30 < 0):.0f}%, by up to {-after_30.min():.0f}",
            f"{after_30.max():.0f}",
            f"{after_20.max():.0f}",
        ])
    names = [
        "How far the number lies from the player's level after 10, 30, 100 and 300 puzzles, on average",
        "The same, whether it is over or under",
        "Two equal players with different habits after 300 puzzles: how far apart the middle 80% end up",
        "What it adds if hard puzzles are always left in silence",
        "Finished puzzles that lower the number, after the 30th",
        "Biggest rise from one puzzle after the 30th",
        "Biggest rise from one puzzle after the twentieth",
    ]
    print(f"{len(players.level)} players.\n")
    show(["Simulated players", "This rule", "Elo with the same data"], zip(names, *columns))


def table_creep():
    """The creep: a player who never improves"""
    players = players_of(LEVELS, CHOICES, [0, 0.5, 1], [0, 1], [0, 0.1, 0.2], copies(4))
    games = games_of(play(players, 1500, rng_for(2)))
    after = (30, 100, 300, 1000, 1500)
    everyone = np.ones(len(players.level), bool)

    def row(name, numbers, who):
        off = numbers[who] - players.level[who, None]
        return [name, *(f"{np.nanmean(off[:, puzzles - 1]):+.0f}" for puzzles in after)]

    ours, theirs = personal_number(games), elo(games)
    print(f"{len(players.level)} other players. How far the number lies from the player's level, on average.\n")
    show(["After", *map(str, after[:-1]), f"{after[-1]} puzzles"], [
        row("This rule, all players", ours, everyone),
        row("Those who always leave a hard puzzle in silence", ours, players.leaves == 1),
        row("Those who never leave one", ours, players.leaves == 0),
        row("Elo, all players", theirs, everyone),
    ])


def table_change():
    """A real change of 300 points"""
    players = players_of([1500, 1800, 2100], CHOICES, [0, 0.5, 1], [0, 1], [0.1], copies(16))
    # the same luck three times, so that only the change differs
    numbers = {points: personal_number(games_of(play(players, 200, rng_for(3), change=(100, points)))) for points in (0, 300, -300)}

    def seen(points, after):
        return f"{100 * np.nanmean(numbers[points][:, 99 + after] - numbers[0][:, 99 + after]) / points:.0f}%"

    print(f"{len(players.level)} players whose level changes after the 100th puzzle. How much of the change the number shows.\n")
    show(["", "After 40 more puzzles", "After 100 more"], [
        ["300 points better", seen(300, 40), seen(300, 100)],
        ["300 points worse", seen(-300, 40), seen(-300, 100)],
    ])


def table_tried():
    """What else was tried for the number"""
    players, games = many_players()
    rules = {
        "**This rule**": personal_number(games),
        "The highest puzzle solved": best_average(games.credit, games.counts, 1),
        "The average of the best five": best_average(games.credit, games.counts, 5),
        "No fall at all": personal_number(games, most_down=0),
        "A fall for every hint": personal_number(games, every_hint=True),
        "A rise without a limit": personal_number(games, most_up=np.inf),
    }
    rows = []
    for name, numbers in rules.items():
        off = numbers - players.level[:, None]
        moves = moves_after(numbers, games, FINDING)
        falls = 100 * np.mean(moves < 0)
        rows.append([
            name,
            signed([np.nanmean(off[:, 99]), np.nanmean(off[:, 299])]),
            f"{np.mean([middle_80(numbers[players.level == level, -1]) for level in LEVELS]):.0f}",
            f"{moves.max():.0f}",
            f"{falls:.0f}%" if falls else "never",
        ])
    print("The players of the first table.\n")
    show(["Rule", "From the player's level after 100 and 300 puzzles", "Two equal players after 300 (middle 80%)", "Biggest rise after the twentieth", "Puzzles that lower it"], rows)


@functools.lru_cache(maxsize=None)
def title_players():
    """3240 players over 1000 puzzles each"""
    players = players_of(range(1000, 2601, 200), CHOICES, [0, 0.5, 1], [0, 1], [0, 0.1, 0.2], copies(4))
    games = games_of(play(players, 1000, rng_for(5)))
    return players, personal_number(games), titles_of(games), titles_of(games, kept=False)


def table_titles():
    """The titles by level"""
    players, _, kept, _ = title_players()
    rows = []
    for level in range(1000, 2601, 400):
        cells = []
        for after in (10, 100, 1000):
            titles = kept[players.level == level, after - 1]
            share = [(name, 100 * np.mean(titles == title)) for title, name in enumerate(["None yet", *TITLES], start=-1)]
            cells.append(", ".join(f"{name} {percent:.0f}" for name, percent in share if percent >= 1))
        rows.append([level, *cells])
    print(f"{len(players.level)} players. Which titles they have, in percent, by the level they can reach.\n")
    show(["Level", "After 10 puzzles", "After 100", "After 1000"], rows)

    extreme = PUZZLES.rating[PUZZLES.levels[4]]
    print(f"Of the {len(extreme)} Extreme puzzles here, {np.sum(extreme >= 2500)} are rated 2500 or more.\n")


def table_title_changes():
    """Title changes"""
    _, _, kept, latest = title_players()

    def changes(titles):
        """the times it goes up and down once there is one (the step from no title to the first is no change)"""
        had, step = titles[:, :-1] >= 0, np.diff(titles)
        return had & (step > 0), had & (step < 0)

    (ups, downs), (new, _) = changes(latest), changes(kept)
    show(["Title changes a player", "A title follows the last twenty", "**A title is kept**"], [
        ["Titles reached after the first", f"{ups.sum(axis=1).mean():.1f}", f"{new.sum(axis=1).mean():.1f}"],
        ["Times a title is lost", f"{downs.sum(axis=1).mean():.1f}", "none"],
        ["Players who ever lose one", f"{100 * downs.any(axis=1).mean():.0f}%", "none"],
    ])
    a, b, c = (new[:, start - 1:end - 1].sum(axis=1).mean() for start, end in ((10, 30), (30, 100), (100, 300)))
    print(f"After the tenth puzzle a new title comes {a:.1f} times in the next 20 puzzles, {b:.1f} in the 70 after that and {c:.1f} in the 200 after those.\n")


def table_title_and_number():
    """The title beside the number"""
    _, numbers, kept, _ = title_players()
    by_number = title_of_number(numbers)
    rows = []
    for after in (20, 50, 100, 300, 1000):
        title, number = kept[:, after - 1], by_number[:, after - 1]
        some = number >= 0
        apart = (title - number)[some]
        rows.append([after, *(f"{100 * np.mean(which):.0f}%" for which in (apart == 0, apart > 0, apart > 1, apart < 0, apart < -1))])
    print("The highest title reached, beside the title that the number told now would be.\n")
    show(["After", "The same", "The title is higher", "By two or more", "The title is lower", "By two or more"], rows)


# ---- help. These tables are about hints alone, for the five KINDS of players.
# A game is one puzzle, finished or left.

HABITS = {                                # the chance to leave a puzzle when stuck, and hints without being stuck
    "never asks": (1, Asks()),
    "asks when stuck": (0, Asks()),
    "asks a little more": (0, Asks(simple=0.10, hard=0.15, digits=2)),
    "asks often": (0, Asks(simple=0.40, hard=0.90, digits=10)),
}
HALF_THE_HABIT = "asks half as much more", (0, Asks(simple=0.05, hard=0.075, digits=1))
ALIKE = ["never asks", "asks when stuck", "asks a little more"]
HELP_GAMES = 200


def credit_when_a_hint_ends_it(parts, help):
    """any hint at all, and the puzzle is worth nothing"""
    return np.where((help.digits > 0) | (help.simple > 0) | (help.hard > 0), 0, credit_for(parts, NO_HELP))


def credit_whole_part(parts, help):
    """one hint takes its whole part"""
    return credit_for(parts, help._replace(simple=1000 * (help.simple > 0), hard=1000 * (help.hard > 0)))


def credit_half_share(parts, help):
    """a hint takes half a share: as if there were twice as many rounds"""
    return credit_for(parts._replace(simple_rounds=2 * parts.simple_rounds, hard_rounds=2 * parts.hard_rounds), help)


def credit_fixed_points(parts, help):
    """10 points for a digit, 50 for a simple step, 300 for a hard one"""
    return np.maximum(0, credit_for(parts, NO_HELP) - 10 * help.digits - 25 * help.simple - 150 * help.hard)


HELP_RULES = {
    "A hint ends it": credit_when_a_hint_ends_it,
    "**One share per hint**": credit_for,
    "A hint takes its whole part": credit_whole_part,
    "Half a share for each hint": credit_half_share,
    "Fixed points: 10, 50 and 300": credit_fixed_points,
}


def play_with_habit(habit, kind, level, rng):
    leaves, asks = {**HABITS, HALF_THE_HABIT[0]: HALF_THE_HABIT[1]}[habit]
    many = len(level)
    players = Players(level.astype(float), MIX + kind, np.full(many, float(leaves)), np.zeros(many, bool), np.zeros(many))
    return play(players, HELP_GAMES, rng, hints_only=asks)


def best_five(history, rule):
    credit = rule(PUZZLES.parts_of(history.puzzle), history.help)
    return best_average(credit, history.finished & (credit > 0))


class HelpWorld(NamedTuple):
    kind: np.ndarray      # each player's place in KINDS
    equal: dict           # for each habit in ALIKE, players who are equal within a kind
    weaker: History       # players who can do 300 points less, and ask when stuck
    level: np.ndarray     # and players of every level around their kind's,
    mixed: list           # who play with each habit in HABITS,
    habit: np.ndarray     # of which this one is theirs


@functools.lru_cache(maxsize=None)
def help_world():
    rng = rng_for(6)
    kind = np.repeat(np.arange(len(KINDS)), copies(1200))
    usual = np.array([level for level, _ in KINDS.values()], float)[kind]
    equal = {habit: play_with_habit(habit, kind, usual, rng) for habit in ALIKE}
    weaker = play_with_habit("asks when stuck", kind, usual - 300, rng)
    level = usual + 450 * rng.standard_normal(len(kind))
    mixed = [play_with_habit(habit, kind, level, rng) for habit in HABITS]
    habit = rng.choice(len(HABITS), len(kind), p=(0.3, 0.4, 0.2, 0.1))
    return HelpWorld(kind, equal, weaker, level, mixed, habit)


class HelpFigures(NamedTuple):
    raises: float         # percent of the finished games with a hint that raise the best five
    apart: float          # how far apart the middle 80% of equal players are
    passes: float         # percent of the weaker who ask that are above the stronger who never ask
    mixed: np.ndarray     # the best five of the mixed players


def over_kinds(figure):
    """a figure for each kind of player, and the average of the five"""
    kind = help_world().kind
    return np.mean([figure(kind == one) for one in range(len(KINDS))])


@functools.lru_cache(maxsize=None)
def help_figures(rule):
    world = help_world()
    after = {habit: best_five(history, rule) for habit, history in world.equal.items()}
    last = {habit: numbers[:, -1] for habit, numbers in after.items()}

    asks, numbers = world.equal["asks when stuck"], after["asks when stuck"]
    before, now = numbers[:, 9:49], numbers[:, 10:50]   # games 11 to 50
    hinted = (asks.finished & ~asks.alone)[:, 10:50] & ~np.isnan(before)
    raises = over_kinds(lambda ours: np.mean((now > before)[ours][hinted[ours]]))

    apart = over_kinds(lambda ours: middle_80(np.concatenate([last[habit][ours] for habit in ALIKE])))

    weak, strong = np.nan_to_num(best_five(world.weaker, rule)[:, -1]), np.nan_to_num(last["never asks"])
    passes = over_kinds(lambda ours: np.mean(weak[ours][:, None] > strong[ours][None]))

    each = np.stack([best_five(history, rule)[:, -1] for history in world.mixed])
    return HelpFigures(100 * raises, apart, 100 * passes, each[world.habit, np.arange(len(world.kind))])


def apart_with_half_the_habit(rules):
    """how far apart equal players end up under each rule, when the third of them ask half as often without need"""
    world, rng = help_world(), rng_for(7)
    usual = np.array([level for level, _ in KINDS.values()], float)[world.kind]
    half = play_with_habit("asks half as much more", world.kind, usual, rng)
    played = [*(world.equal[habit] for habit in ALIKE[:2]), half]
    last = {rule: [best_five(history, rule)[:, -1] for history in played] for rule in rules}
    return [over_kinds(lambda ours: middle_80(np.concatenate([numbers[ours] for numbers in last[rule]]))) for rule in rules]


def order_of(rule):
    """how well the best five orders the players of a kind by level, for those who have one also when a hint ends it"""
    level, number = help_world().level, help_figures(rule).mixed
    both = ~np.isnan(help_figures(credit_when_a_hint_ends_it).mixed) & ~np.isnan(number)
    return over_kinds(lambda ours: rank_correlation(number[ours & both], level[ours & both]))


def table_help():
    """Is weighing help a good idea?"""
    rules = list(HELP_RULES.values())[:2]
    ends, share = (help_figures(rule) for rule in rules)
    print(f"{len(help_world().kind) // len(KINDS)} players of each kind and habit. A best five with both kinds of solve in one list.\n")
    show(["Simulated players, 200 games", *list(HELP_RULES)[:2]], [
        ["A finished game with a hint raises the number, games 11 to 50", *(f"{one.raises:.0f} in 100" if one.raises else "never" for one in (ends, share))],
        ["Equal players with different habits (never ask, ask when stuck, ask a little more): how far apart the middle 80% end up", f"{ends.apart:.0f} points", f"{share.apart:.0f}"],
        ["The same, when the last of them ask only half as much more", *(f"{apart:.0f}" for apart in apart_with_half_the_habit(rules))],
        ["Someone who can do 300 points less, but asks, passes a stronger player who never asks", f"{ends.passes:.0f}%", f"{share.passes:.0f}%"],
        ["How well the number orders players by what they can do alone, when some never ask and some ask often (1 is perfect)", *(f"{order_of(rule):.2f}" for rule in rules)],
    ])


def number_now(history):
    """the personal number after the last game, as the app works it out"""
    return personal_number(games_of(history))[:, -1]


def best_five_alone(history):
    """the best five without help"""
    credit = credit_for(PUZZLES.parts_of(history.puzzle), history.help)
    return best_average(credit, history.finished & history.alone & (credit > 0))[:, -1]


def table_passes():
    """Who is ahead: the one who asks, or the stronger one who never does?"""
    world = help_world()
    measures = {
        "One best five for both kinds of solve (not in the app)": lambda history: best_five(history, credit_for)[:, -1],
        "**Your rating**, the number in the app": number_now,
        "**Your best five without help**": best_five_alone,
    }
    rows = []
    for name, measure in measures.items():
        weak, strong = np.nan_to_num(measure(world.weaker)), np.nan_to_num(measure(world.equal["never asks"]))
        ahead = [100 * np.mean(weak[world.kind == kind][:, None] > strong[world.kind == kind][None]) for kind in range(len(KINDS))]
        each = np.stack([measure(history) for history in world.mixed])[world.habit, np.arange(len(world.kind))]
        some = ~np.isnan(each)
        order = over_kinds(lambda ours: rank_correlation(each[ours & some], world.level[ours & some]))
        rows.append([name, *(f"{share:.0f}%" for share in (np.mean(ahead), *ahead)), f"{order:.2f}", f"{100 * np.mean(some):.0f} in 100"])
    print("How often someone who can do 300 points less, but asks, stands above a stronger player who never asks. The players of the two tables before, after 200 games.\n")
    show(["", "All", *KINDS, "Order (1 is perfect)", "Have one, of those the order counts"], rows)

    # why: what the hints take, on the puzzles that the weaker one who asks finishes with help
    weaker = world.weaker
    parts = PUZZLES.parts_of(weaker.puzzle)
    worth = credit_for(parts, NO_HELP)
    took = worth - credit_for(parts, weaker.help)
    hinted = weaker.finished & ~weaker.alone
    single = hinted & (weaker.help.digits + (weaker.help.simple + weaker.help.hard) / 2 == 1)

    def middle(figure, which):
        return [f"{np.median(figure[(world.kind == kind)[:, None] & which]):.0f}" for kind in range(len(KINDS))]

    print("What help takes from the one who asks, in the middle case of the puzzles finished with help.\n")
    show(["", *KINDS], [
        ["The puzzle is worth, without help", *middle(worth, hinted)],
        ["All its hints together take", *middle(took, hinted)],
        ["Where there was one hint alone, it takes", *middle(took, single)],
    ])


def table_help_rules():
    """What else was tried for help"""
    parts = PUZZLES.parts
    one_hint = NO_HELP._replace(hard=2, shown=True)

    def takes(rule, which):
        some = Parts(*(part[which] for part in parts))
        return f"{np.median(credit_for(some, NO_HELP) - rule(some, one_hint)):.0f}"

    one, many = parts.hard_rounds == 1, parts.hard_rounds >= 4
    rows = []
    for name, rule in list(HELP_RULES.items())[1:]:
        figures = help_figures(rule)
        rows.append([name, f"{figures.apart:.0f}", f"{figures.passes:.0f}%", f"{order_of(rule):.2f}", takes(rule, one), takes(rule, many)])
    print("The players of the table before.\n")
    show(["Rule", "Equal players apart (middle 80%)", "300 points weaker, but asks, and passes", "Order (1 is perfect)", "A hint on a hard step takes, where there is one hard round", "Where there are four or more"], rows)

    several = Parts(*(part[parts.hard_rounds >= 2] for part in parts))
    too_little = np.median(credit_for(several, one_hint) - credit_whole_part(several, one_hint))
    print(f"Who does every hard step but one gets {too_little:.0f} points too little if a hint takes its whole part: the middle of {len(several.open)} puzzles with two or more hard rounds.\n")


def table_list():
    """Why five puzzles in a list, and not one or ten?"""
    history = help_world().equal["asks when stuck"]
    credit = credit_for(PUZZLES.parts_of(history.puzzle), history.help)
    rows = []
    for many, name in ((1, "Best one"), (3, "Best three"), (5, "Best five"), (10, "Best ten")):
        numbers = best_average(credit, history.finished & (credit > 0), many)
        first = np.median(np.argmax(~np.isnan(numbers), axis=1) + 1)
        apart = over_kinds(lambda ours: middle_80(numbers[ours, -1]))
        biggest = np.diff(numbers[:, 19:], axis=1).max(axis=1)
        rise = over_kinds(lambda ours: np.nanquantile(biggest[ours], 0.9))
        cells = [name, f"{first:.0f}" + (" puzzle" if many == 1 else ""), f"{apart:.0f}", f"{rise:.0f}"]
        rows.append([f"**{cell}**" for cell in cells] if many == 5 else cells)
    print("A player who asks when stuck and always finishes, 200 games. The rises are those after the 20th.\n")
    show(["", "First number after", "Two equal players differ by (middle 80%)", "Biggest single rise, 1 player in 10"], rows)


TABLES = {
    "number": table_number,
    "creep": table_creep,
    "change": table_change,
    "tried": table_tried,
    "titles": table_titles,
    "title-changes": table_title_changes,
    "title-and-number": table_title_and_number,
    "help": table_help,
    "help-rules": table_help_rules,
    "passes": table_passes,
    "list": table_list,
}

# ------------------------------------------------------------------ the check


def check():
    """
    For tests/personalRatingSimulation.test.ts, which plays the same histories
    with the app's own code. They come as JSON on standard input: each is a
    list of puzzles, with their parts and their hints. The answer has every
    figure the rule gives.
    """
    answers = []
    for history in json.load(sys.stdin):
        parts = Parts(*(np.array(column, np.int64)[None] for column in zip(*(game["parts"] for game in history))))
        hints = [np.array(column, np.int64)[None] for column in zip(*(game["hints"] for game in history))]
        help = count_help(*hints)
        credit = credit_for(parts, help)
        games = Games(credit_for(parts, NO_HELP), credit, help.shown, steps_took(parts, help), credit > 0)
        numbers = personal_number(games)
        alone = np.array([[game["alone"] for game in history]])
        best = [best_average(credit, games.counts & which)[0, -1] for which in (alone, ~alone)]
        answers.append({
            "help": np.stack([np.broadcast_to(count, credit.shape)[0].astype(int) for count in help], axis=1).tolist(),
            "rating": games.rating[0].tolist(),
            "credit": credit[0].tolist(),
            "took": games.took[0].tolist(),
            "numbers": [None if np.isnan(number) else number for number in numbers[0]],
            "told": [None if np.isnan(number) else number for number in told(numbers[0])],
            "titles": titles_of(games)[0].tolist(),
            "best": [None if np.isnan(average) else average for average in best],
        })
    json.dump(answers, sys.stdout)


def main():
    global QUICK, SEED_USED
    options = argparse.ArgumentParser(description="The simulation behind Your rating in sudokUI. The players are made up.")
    options.add_argument("--table", choices=TABLES, action="append", help="only this table (can be given more than once)")
    options.add_argument("--quick", action="store_true", help="a quarter of the players: faster, and rougher figures")
    options.add_argument("--seed", type=int, default=SEED, help=f"other luck than the document's ({SEED})")
    options.add_argument("--check", action="store_true", help="for tests/personalRatingSimulation.test.ts: work out the histories on standard input with the rule")
    chosen = options.parse_args()
    if chosen.check:
        return check()
    QUICK, SEED_USED = chosen.quick, chosen.seed
    for name in chosen.table or TABLES:
        print(f"## {TABLES[name].__doc__}\n")
        TABLES[name]()
        sys.stdout.flush()


if __name__ == "__main__":
    main()
