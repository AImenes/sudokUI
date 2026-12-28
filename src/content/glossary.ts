// The language of sudoku solving, each term defined once. Shown in the
// Learn dialog and on the static glossary pages; terms used inside the
// technique explanations link here (see glossaryLinks.ts).
//
// Audited and expanded from the research brief in docs/glossary_input.md,
// which also supplies the Norwegian and Spanish texts (locales/). Each
// definition states logic that holds and describes sudokUI as it is.
// Limits and house style are enforced by tests/content.test.ts.

export type GlossaryGroup =
  | 'The board'
  | 'Notation'
  | 'Basic logic'
  | 'Links and chains'
  | 'Fish'
  | 'Wings and other patterns'
  | 'Uniqueness'
  | 'Solving and rating';

/** the words of one entry in one language */
export interface GlossaryText {
  term: string;
  /** other names for the same thing */
  aka: string[];
  /** precise and self-contained */
  definition: string;
}

export interface GlossaryEntry extends GlossaryText {
  /** stable across languages: the anchor on the glossary page */
  id: string;
  /** related entries, by id */
  see: string[];
  group: GlossaryGroup;
  /** about sudokUI itself rather than sudoku in general */
  app?: boolean;
}

export const GLOSSARY_GROUPS: GlossaryGroup[] = [
  'The board',
  'Notation',
  'Basic logic',
  'Links and chains',
  'Fish',
  'Wings and other patterns',
  'Uniqueness',
  'Solving and rating'
];

export const GLOSSARY: GlossaryEntry[] = [
  {
    id: 'cell',
    term: 'cell',
    definition: 'One of the 81 squares of the grid. It holds a given, a digit you have placed, or pencil marks while it is unsolved.',
    aka: ['square'],
    see: ['given', 'cell-name', 'peer'],
    group: 'The board'
  },
  {
    id: 'row',
    term: 'row',
    definition: 'A horizontal line of nine cells. Each digit from 1 to 9 appears exactly once in every row.',
    aka: [],
    see: ['column', 'line', 'unit'],
    group: 'The board'
  },
  {
    id: 'column',
    term: 'column',
    definition: 'A vertical line of nine cells. Each digit from 1 to 9 appears exactly once in every column.',
    aka: [],
    see: ['row', 'line', 'unit'],
    group: 'The board'
  },
  {
    id: 'box',
    term: 'box',
    definition: 'One of the nine squares of three by three cells marked by thick lines. Each digit from 1 to 9 appears exactly once in every box. Boxes are numbered 1 to 9 from the top left, row by row.',
    aka: ['block', 'region', 'nonet'],
    see: ['unit', 'band', 'stack'],
    group: 'The board'
  },
  {
    id: 'unit',
    term: 'unit',
    definition: 'A row, a column or a box: any group of nine cells that must contain each digit from 1 to 9 exactly once. The grid has 27 units.',
    aka: ['house'],
    see: ['row', 'column', 'box', 'peer'],
    group: 'The board'
  },
  {
    id: 'line',
    term: 'line',
    definition: 'A row or a column. The word is used when a rule works the same way in both directions.',
    aka: [],
    see: ['row', 'column', 'unit'],
    group: 'The board'
  },
  {
    id: 'band',
    term: 'band',
    definition: 'Three boxes side by side, covering three neighbouring rows. The grid has three bands: top, middle and bottom. Not to be confused with a difficulty level.',
    aka: [],
    see: ['stack', 'chute', 'difficulty-band'],
    group: 'The board'
  },
  {
    id: 'stack',
    term: 'stack',
    definition: 'Three boxes on top of each other, covering three neighbouring columns. The grid has three stacks: left, middle and right.',
    aka: ['tower'],
    see: ['band', 'chute'],
    group: 'The board'
  },
  {
    id: 'chute',
    term: 'chute',
    definition: 'A band or a stack: three boxes in a line, together with the three rows or columns that run through them.',
    aka: [],
    see: ['band', 'stack', 'box'],
    group: 'The board'
  },
  {
    id: 'intersection',
    term: 'intersection',
    definition: 'The three cells that a box shares with a row or column crossing it. Locked candidates work on intersections, and a grouped node lies inside one.',
    aka: ['mini-line', 'minirow', 'minicolumn', 'box-line intersection'],
    see: ['locked-candidates', 'pointing', 'claiming', 'grouped-node'],
    group: 'The board'
  },
  {
    id: 'peer',
    term: 'peer',
    definition: 'A cell that shares a row, column or box with another cell. Every cell has 20 peers, and no peer can hold the same digit as the cell itself.',
    aka: ['buddy'],
    see: ['sees', 'unit'],
    group: 'The board'
  },
  {
    id: 'sees',
    term: 'sees',
    definition: 'Two cells see each other when they share a row, column or box, so they cannot hold the same digit. Two candidates for the same digit see each other when their cells do.',
    aka: [],
    see: ['peer', 'unit', 'weak-link'],
    group: 'The board'
  },
  {
    id: 'digit',
    term: 'digit',
    definition: 'One of the nine symbols 1 to 9. Digits are labels, not quantities, so no arithmetic is involved.',
    aka: ['number', 'value'],
    see: ['cell', 'candidate'],
    group: 'The board'
  },
  {
    id: 'given',
    term: 'given',
    definition: 'A digit printed in the puzzle from the start. Givens are always correct and cannot be changed.',
    aka: ['clue'],
    see: ['cell', 'unique-solution'],
    group: 'The board'
  },
  {
    id: 'solution',
    term: 'solution',
    definition: 'A completely filled grid that keeps every given and obeys the rule in all 27 units.',
    aka: [],
    see: ['unique-solution', 'proper-puzzle'],
    group: 'The board'
  },
  {
    id: 'proper-puzzle',
    term: 'proper puzzle',
    definition: 'A puzzle with exactly one solution. Uniqueness techniques are valid only for proper puzzles.',
    aka: ['valid puzzle'],
    see: ['unique-solution', 'uniqueness'],
    group: 'The board'
  },
  {
    id: 'pencil-mark',
    term: 'pencil mark',
    definition: 'A small digit written in a cell as a note, usually to record a candidate. sudokUI has two positions for pencil marks, corner and centre.',
    aka: ['note', 'pencilmark'],
    see: ['candidate', 'corner-mark', 'centre-mark', 'snyder-notation', 'pencil-mark-grid'],
    group: 'Notation'
  },
  {
    id: 'pencil-mark-grid',
    term: 'pencil mark grid',
    definition: 'The grid with every candidate of every unsolved cell written in. Most techniques beyond singles are read from it.',
    aka: ['PM'],
    see: ['pencil-mark', 'auto-candidates'],
    group: 'Notation'
  },
  {
    id: 'corner-mark',
    term: 'corner mark',
    definition: "A pencil mark drawn at its digit's fixed spot in a three by three layout; when centre marks share the cell, the corner marks go round its edge in digit order. With “Corner marks” in Settings set to Corners first or Two rows, they stand in the corners first, or in two rows, in every cell. Corner is a position, not a meaning, though Snyder notation usually goes there.",
    aka: ['corner pencil mark'],
    see: ['pencil-mark', 'centre-mark', 'snyder-notation'],
    group: 'Notation',
    app: true
  },
  {
    id: 'centre-mark',
    term: 'centre mark',
    definition: "A pencil mark written in the middle of the cell, the usual place for a full list of candidates. Check reads centre marks as the cell's remaining candidates; hints and Scan read corner and centre marks alike, once you have said your marks are your remaining candidates.",
    aka: ['centre pencil mark', 'center mark'],
    see: ['pencil-mark', 'corner-mark', 'candidate', 'auto-candidates'],
    group: 'Notation',
    app: true
  },
  {
    id: 'snyder-notation',
    term: 'Snyder notation',
    definition: 'In this method named after Thomas Snyder, you mark a digit in a box only when it has exactly two possible places, though some players also mark three. An unmarked digit can still be possible. When sudokUI asks about your marks, choose “They are partial notes”.',
    aka: ['Snyder marks'],
    see: ['pencil-mark', 'corner-mark', 'box'],
    group: 'Notation'
  },
  {
    id: 'cell-name',
    term: 'cell name',
    definition: 'The address of a cell, written as its row and column numbers counted from the top left: r3c5 is the cell in row 3, column 5. Some solvers combine cells, so r57c2 means r5c2 and r7c2; sudokUI hints name each cell separately.',
    aka: ['r1c1 notation'],
    see: ['cell', 'row', 'column'],
    group: 'Notation'
  },
  {
    id: 'auto-candidates',
    term: 'auto candidates',
    definition: 'A sudokUI tool, switched on with the Auto candidates button, that works out the candidates of every unsolved cell and keeps them up to date. New games start with it off; a practice puzzle that jumps straight to its technique starts with it on.',
    aka: ['Auto'],
    see: ['candidate', 'pencil-mark', 'centre-mark'],
    group: 'Notation',
    app: true
  },
  {
    id: 'check',
    term: 'Check',
    definition: 'A sudokUI button that compares your placed digits with the solution and checks that each marked cell still lists its true digit: the auto candidates when they are on, otherwise your centre marks, and your corner marks too once you have said your marks are your remaining candidates. Mistakes are tinted red.',
    aka: [],
    see: ['centre-mark', 'solution'],
    group: 'Notation',
    app: true
  },
  {
    id: 'steps',
    term: 'Steps',
    definition: 'The sudokUI list of the whole solve path from the start of the puzzle, with the crux marked. Clicking a step sets the board to the position just before it.',
    aka: [],
    see: ['solve-path', 'crux'],
    group: 'Notation',
    app: true
  },
  {
    id: 'candidate',
    term: 'candidate',
    definition: 'A digit that is still possible in an unsolved cell: no peer of the cell holds it, and no logic has ruled it out. Solving removes candidates until every cell has one left.',
    aka: ['possibility'],
    see: ['pencil-mark', 'elimination', 'peer', 'auto-candidates'],
    group: 'Basic logic'
  },
  {
    id: 'placement',
    term: 'placement',
    definition: 'Writing a digit into a cell as its final value. A hint that ends in a placement has proved that the digit must go there.',
    aka: [],
    see: ['elimination', 'single'],
    group: 'Basic logic'
  },
  {
    id: 'elimination',
    term: 'elimination',
    definition: 'Removing a candidate from a cell because logic proves the digit cannot go there. Most advanced techniques end in eliminations, not placements.',
    aka: ['exclusion'],
    see: ['candidate', 'placement', 'technique'],
    group: 'Basic logic'
  },
  {
    id: 'contradiction',
    term: 'contradiction',
    definition: 'A state that breaks the rules: a cell with no candidates, a digit with no place in a unit, or the same digit twice in a unit. An assumption that leads to one is false.',
    aka: ['conflict'],
    see: ['forcing-chain', 'nishio', 'brute-force'],
    group: 'Basic logic'
  },
  {
    id: 'single',
    term: 'single',
    definition: 'A placement forced because only one possibility is left: a cell with one candidate (naked single) or a digit with one possible cell in a unit (hidden single).',
    aka: [],
    see: ['naked', 'hidden', 'full-house', 'placement'],
    group: 'Basic logic'
  },
  {
    id: 'full-house',
    term: 'full house',
    definition: 'A unit with only one empty cell left, which must take the one digit the unit is missing. It is the simplest kind of single; strictly, last digit means the last empty cell of the whole grid.',
    aka: ['last digit'],
    see: ['single', 'unit'],
    group: 'Basic logic'
  },
  {
    id: 'naked',
    term: 'naked',
    definition: "Describes a pattern found in the cells: N cells of one unit have only N distinct candidate digits between them. A naked single is a cell with one candidate; a naked pair removes its two digits from the unit's other cells.",
    aka: [],
    see: ['hidden', 'single', 'subset', 'locked-set'],
    group: 'Basic logic'
  },
  {
    id: 'hidden',
    term: 'hidden',
    definition: 'Describes a pattern found in the digits: N distinct digits of one unit have only N cells to go in. A hidden single is a digit with one possible cell; a hidden pair removes all other candidates from its two cells.',
    aka: [],
    see: ['naked', 'single', 'subset'],
    group: 'Basic logic'
  },
  {
    id: 'subset',
    term: 'subset',
    definition: 'N cells of one unit that must hold N distinct digits between them, found as a naked or a hidden pattern. Sizes two, three and four are called pair, triple and quadruple.',
    aka: ['pair', 'triple', 'quadruple', 'quad'],
    see: ['naked', 'hidden', 'locked-set'],
    group: 'Basic logic'
  },
  {
    id: 'locked-set',
    term: 'locked set',
    definition: "N unsolved cells in one unit that have exactly N distinct candidate digits between them. Those digits must fill those cells, so they are removed from every other cell of the unit. HoDoKu's Locked Pair and Locked Triple are the special case that also lies in one intersection.",
    aka: ['naked subset'],
    see: ['subset', 'naked', 'almost-locked-set'],
    group: 'Basic logic'
  },
  {
    id: 'locked-candidates',
    term: 'locked candidates',
    definition: 'A digit whose possible cells in one unit all lie inside its intersection with a second unit. The digit must go in the intersection, so it is removed from the rest of the second unit.',
    aka: ['intersection removal'],
    see: ['intersection', 'pointing', 'claiming'],
    group: 'Basic logic'
  },
  {
    id: 'pointing',
    term: 'pointing',
    definition: 'Locked candidates starting from a box: every place for a digit in the box lies in one row or column, so the digit is removed from the rest of that row or column.',
    aka: ['locked candidates type 1', 'pointing pair', 'pointing triple'],
    see: ['locked-candidates', 'claiming', 'intersection'],
    group: 'Basic logic'
  },
  {
    id: 'claiming',
    term: 'claiming',
    definition: 'Locked candidates starting from a line: every place for a digit in a row or column lies in one box, so the digit is removed from the rest of that box.',
    aka: ['locked candidates type 2', 'box-line reduction'],
    see: ['locked-candidates', 'pointing', 'intersection'],
    group: 'Basic logic'
  },
  {
    id: 'bivalue-cell',
    term: 'bivalue cell',
    definition: 'An unsolved cell with exactly two candidates. Exactly one of them is true, so the two are joined by a strong link and a weak link at once.',
    aka: ['bi-value cell'],
    see: ['strong-link', 'weak-link', 'conjugate-pair', 'bug'],
    group: 'Basic logic'
  },
  {
    id: 'conjugate-pair',
    term: 'conjugate pair',
    definition: 'The only two candidates for a digit in a unit. Exactly one is true: if one is false the other is true (strong link), and if one is true the other is false (weak link).',
    aka: [],
    see: ['bilocation', 'strong-link', 'weak-link', 'colouring'],
    group: 'Basic logic'
  },
  {
    id: 'bilocation',
    term: 'bilocation',
    definition: 'A digit that has exactly two possible cells left in a unit. Those two candidates form a conjugate pair.',
    aka: [],
    see: ['conjugate-pair', 'bivalue-cell', 'strong-link'],
    group: 'Basic logic'
  },
  {
    id: 'link',
    term: 'link',
    definition: 'A strong link means at least one of two statements is true, while a weak link means at most one is true. A conjugate pair and the two candidates in a bivalue cell each give both links. For other nodes, check each condition separately.',
    aka: [],
    see: ['strong-link', 'weak-link', 'inference', 'chain'],
    group: 'Links and chains'
  },
  {
    id: 'strong-link',
    term: 'strong link',
    definition: 'A link between candidates A and B meaning that if A is false then B is true, so at least one of them is true. Conjugate pairs and bivalue cells give strong links.',
    aka: ['strong inference'],
    see: ['weak-link', 'conjugate-pair', 'bivalue-cell', 'inference'],
    group: 'Links and chains'
  },
  {
    id: 'weak-link',
    term: 'weak link',
    definition: 'A link between candidates A and B meaning that if A is true then B is false, so at most one of them is true. Two candidates in one cell, or for one digit in one unit, are weakly linked.',
    aka: ['weak inference'],
    see: ['strong-link', 'sees', 'inference'],
    group: 'Links and chains'
  },
  {
    id: 'inference',
    term: 'inference',
    definition: 'One step of reasoning from one candidate to the next. A strong inference says that if this is false, that is true; a weak inference says that if this is true, that is false.',
    aka: [],
    see: ['strong-link', 'weak-link', 'chain', 'link'],
    group: 'Links and chains'
  },
  {
    id: 'chain',
    term: 'chain',
    definition: 'A sequence of nodes joined by links, each inference feeding the next, so that one state of the first node forces a state of the last.',
    aka: [],
    see: ['node', 'inference', 'aic', 'nice-loop'],
    group: 'Links and chains'
  },
  {
    id: 'node',
    term: 'node',
    definition: 'One element of a chain. It is usually a single candidate, meaning one digit in one cell, but it can also be a grouped node or an almost locked set.',
    aka: [],
    see: ['chain', 'grouped-node', 'almost-locked-set'],
    group: 'Links and chains'
  },
  {
    id: 'aic',
    term: 'alternating inference chain',
    definition: 'A chain whose links alternate strong and weak, beginning and ending with a strong link. At least one of its two end nodes is true, so any candidate that is weakly linked to both ends is eliminated.',
    aka: ['AIC'],
    see: ['chain', 'strong-link', 'weak-link', 'nice-loop', 'grouped-node'],
    group: 'Links and chains'
  },
  {
    id: 'grouped-node',
    term: 'grouped node',
    definition: 'A node made of the two or three candidates for one digit inside one intersection. It counts as true when any one of its cells holds the digit.',
    aka: ['group node'],
    see: ['node', 'intersection', 'aic'],
    group: 'Links and chains'
  },
  {
    id: 'nice-loop',
    term: 'nice loop',
    definition: 'A chain of alternating strong and weak links that closes into a loop by returning to where it started. It is continuous if the alternation holds all the way round, and discontinuous if it breaks at one node.',
    aka: ['loop'],
    see: ['continuous-loop', 'discontinuous-loop', 'x-cycle', 'aic'],
    group: 'Links and chains'
  },
  {
    id: 'continuous-loop',
    term: 'continuous loop',
    definition: 'A nice loop whose links alternate without a break. Every link in it, strong or weak, then has exactly one true end, so any other candidate that is weakly linked to both ends of any of its links is eliminated.',
    aka: ['continuous nice loop', 'AIC loop'],
    see: ['nice-loop', 'discontinuous-loop', 'weak-link'],
    group: 'Links and chains'
  },
  {
    id: 'discontinuous-loop',
    term: 'discontinuous loop',
    definition: 'A nice loop whose alternation breaks at one node. Two strong links meeting there prove that candidate true, and two weak links meeting there prove it false. When a strong link on one digit and a weak link on another meet in one cell, the digit of the weak link is false there.',
    aka: ['discontinuous nice loop'],
    see: ['nice-loop', 'continuous-loop', 'strong-link', 'weak-link'],
    group: 'Links and chains'
  },
  {
    id: 'x-cycle',
    term: 'X-cycle',
    definition: 'A nice loop on a single digit: a closed chain of strong and weak links between the possible cells of one digit.',
    aka: ['fishy cycle'],
    see: ['nice-loop', 'x-chain', 'conjugate-pair'],
    group: 'Links and chains'
  },
  {
    id: 'x-chain',
    term: 'X-chain',
    definition: 'An AIC on a single digit. At least one end is true, so the digit is removed from every cell that sees both ends.',
    aka: [],
    see: ['aic', 'x-cycle', 'turbot-fish'],
    group: 'Links and chains'
  },
  {
    id: 'xy-chain',
    term: 'XY-chain',
    definition: 'An AIC of bivalue cells linked on shared digits, entering each middle cell on one digit and leaving on the other. The candidate unused by the link at each end must be the same digit Z. At least one end must then be Z, so remove Z from every cell outside the chain that sees both ends.',
    aka: [],
    see: ['aic', 'bivalue-cell', 'remote-pair', 'xy-wing'],
    group: 'Links and chains'
  },
  {
    id: 'remote-pair',
    term: 'remote pair',
    definition: 'An XY-chain of an even number of cells that all hold the same two digits. Both digits are removed from every cell that sees both ends.',
    aka: [],
    see: ['xy-chain', 'bivalue-cell'],
    group: 'Links and chains'
  },
  {
    id: 'colouring',
    term: 'colouring',
    definition: "Giving a cluster's candidates two colours so that the ends of every conjugate pair differ. Exactly one colour is true everywhere: two candidates of one colour that see each other make that colour false (colour wrap), and an outside candidate that sees both colours is eliminated (colour trap).",
    aka: ['Simple Colors', 'simple colours', 'coloring'],
    see: ['cluster', 'conjugate-pair', 'sees', 'multi-colouring'],
    group: 'Links and chains'
  },
  {
    id: 'multi-colouring',
    term: 'multi-colouring',
    definition: 'Colouring two separate clusters of one digit. A colour that sees both colours of the other cluster is false. If a candidate in one cluster sees a candidate in the other, their colours cannot both be true, so remove that digit from cells seeing both opposite colours.',
    aka: ['Multi Colors'],
    see: ['colouring', 'cluster'],
    group: 'Links and chains'
  },
  {
    id: 'cluster',
    term: 'cluster',
    definition: 'A set of candidates connected to each other by conjugate pairs (and, in 3D Medusa, by bivalue cells). Settling one of them settles them all, which is why a cluster can be coloured in two colours.',
    aka: [],
    see: ['colouring', 'conjugate-pair', '3d-medusa'],
    group: 'Links and chains'
  },
  {
    id: '3d-medusa',
    term: '3D Medusa',
    definition: 'Colouring across several digits, joining candidates through both conjugate pairs and bivalue cells. Its rules extend colour wrap and colour trap to candidates in the same cell.',
    aka: [],
    see: ['colouring', 'cluster', 'bivalue-cell'],
    group: 'Links and chains'
  },
  {
    id: 'forcing-chain',
    term: 'forcing chain',
    definition: 'A technique that follows each case of a premise, such as every candidate of one cell, to its consequences. What holds in every case is true, and a single case that ends in a contradiction is false.',
    aka: [],
    see: ['chain', 'forcing-net', 'nishio', 'contradiction'],
    group: 'Links and chains'
  },
  {
    id: 'forcing-net',
    term: 'forcing net',
    definition: 'A forcing chain whose reasoning may branch and rejoin, so that one conclusion can depend on several earlier ones together. It is the last logical technique sudokUI tries before brute force.',
    aka: [],
    see: ['forcing-chain', 'nishio', 'brute-force'],
    group: 'Links and chains'
  },
  {
    id: 'nishio',
    term: 'Nishio',
    definition: 'A test of one candidate: assume it is true and follow the consequences. If they lead to a contradiction, the candidate is false and is eliminated. In the strict sense only that one digit is followed; sudokUI follows the singles of every digit.',
    aka: ['Nishio forcing chain'],
    see: ['forcing-chain', 'forcing-net', 'elimination'],
    group: 'Links and chains'
  },
  {
    id: 'fish',
    term: 'fish',
    definition: 'A pattern for one digit. In a fish without fins, N base sets have no candidates in common for that digit and N cover sets contain all their candidates, so the digit can be removed from the covers outside the bases. Sizes 2 to 7 are X-wing, swordfish, jellyfish, squirmbag, whale and leviathan.',
    aka: ['squirmbag', 'whale', 'leviathan'],
    see: ['base-set', 'cover-set', 'x-wing', 'fin', 'franken-fish', 'mutant-fish'],
    group: 'Fish'
  },
  {
    id: 'x-wing',
    term: 'X-wing',
    definition: 'The smallest basic fish in this catalogue. A digit has exactly two possible places in each of two rows, in the same two columns, so remove it from the rest of those columns. Rows and columns can swap roles.',
    aka: [],
    see: ['fish', 'swordfish', 'base-set', 'cover-set'],
    group: 'Fish'
  },
  {
    id: 'swordfish',
    term: 'swordfish',
    definition: 'A fish of size three: in three lines a digit has places only in the same three crossing lines, so it is removed from the rest of those.',
    aka: [],
    see: ['fish', 'x-wing', 'jellyfish'],
    group: 'Fish'
  },
  {
    id: 'jellyfish',
    term: 'jellyfish',
    definition: 'A fish of size four: in four lines a digit has places only in the same four crossing lines, so it is removed from the rest of those.',
    aka: [],
    see: ['fish', 'swordfish'],
    group: 'Fish'
  },
  {
    id: 'base-set',
    term: 'base set',
    definition: 'One of the N units that each need the digit once in a fish. The units may overlap, but after setting aside the fins, no remaining candidate of the digit can belong to more than one base set. If all fins are false, the bases must therefore place the digit in N different cells.',
    aka: ['base unit', 'base sector'],
    see: ['fish', 'cover-set', 'fin', 'endo-fin'],
    group: 'Fish'
  },
  {
    id: 'cover-set',
    term: 'cover set',
    definition: 'One of the N units that together cover every base candidate of a fish except possibly its fins. If no fin is true, the bases use N different cells, one in each cover, leaving no room for the digit elsewhere in the covers.',
    aka: ['cover unit', 'cover sector'],
    see: ['fish', 'base-set', 'fin', 'cannibalism'],
    group: 'Fish'
  },
  {
    id: 'fin',
    term: 'fin',
    definition: 'A base candidate set aside when testing a fish. An exo fin lies outside every cover set and an endo fin belongs to more than one base set. Either a fin is true or the plain fish holds, so a direct elimination by the plain fish still works if the target sees every fin.',
    aka: [],
    see: ['fish', 'finned-fish', 'endo-fin', 'sashimi'],
    group: 'Fish'
  },
  {
    id: 'finned-fish',
    term: 'finned fish',
    definition: "A fish with one or more fins. Its eliminations are the plain fish's eliminations that also see every fin.",
    aka: ['finned X-wing', 'finned swordfish'],
    see: ['fin', 'fish', 'sashimi'],
    group: 'Fish'
  },
  {
    id: 'endo-fin',
    term: 'endo fin',
    definition: 'A candidate that belongs to more than one base set in a Franken or mutant fish. If true, it supplies the digit to several bases at once, so the bases need fewer than N different cells.',
    aka: [],
    see: ['fin', 'base-set', 'franken-fish'],
    group: 'Fish'
  },
  {
    id: 'cannibalism',
    term: 'cannibalism',
    definition: 'A base candidate that lies in two cover sets is eliminated by its own fish, because if it were true one cover set would hold the digit twice. In a finned fish it must also see every fin.',
    aka: ['cannibalistic fish'],
    see: ['cover-set', 'fish'],
    group: 'Fish'
  },
  {
    id: 'sashimi',
    term: 'sashimi',
    definition: 'A finned fish that would not be a proper fish of its size without its fins, for example because a base set would be left with only one candidate. Eliminations follow the same rule as for any finned fish.',
    aka: ['sashimi fish'],
    see: ['fin', 'fish', 'base-set'],
    group: 'Fish'
  },
  {
    id: 'franken-fish',
    term: 'franken fish',
    definition: 'A fish in which boxes are allowed among the base sets or the cover sets. Apart from boxes, one side uses only rows and the other only columns.',
    aka: [],
    see: ['fish', 'base-set', 'cover-set', 'mutant-fish'],
    group: 'Fish'
  },
  {
    id: 'mutant-fish',
    term: 'mutant fish',
    definition: 'A fish whose base sets or cover sets mix rows, columns and boxes in any way.',
    aka: [],
    see: ['fish', 'franken-fish'],
    group: 'Fish'
  },
  {
    id: 'kraken-fish',
    term: 'kraken fish',
    definition: 'A finned fish combined with chains: a candidate is eliminated if it is false both when the plain fish holds and when any one fin is true.',
    aka: [],
    see: ['finned-fish', 'forcing-chain'],
    group: 'Fish'
  },
  {
    id: 'turbot-fish',
    term: 'turbot fish',
    definition: 'A single-digit chain of two conjugate pairs joined by a weak link. The digit is removed from every cell that sees both free ends. Skyscraper and two-string kite are special cases.',
    aka: [],
    see: ['x-chain', 'skyscraper', 'two-string-kite', 'empty-rectangle'],
    group: 'Wings and other patterns'
  },
  {
    id: 'skyscraper',
    term: 'skyscraper',
    definition: 'Two parallel conjugate pairs of one digit, in two rows or two columns, with one end of each in the same crossing line. The digit is removed from cells that see both other ends.',
    aka: [],
    see: ['turbot-fish', 'conjugate-pair'],
    group: 'Wings and other patterns'
  },
  {
    id: 'two-string-kite',
    term: 'two-string kite',
    definition: 'A conjugate pair in a row and one in a column for the same digit, with one end of each in the same box. The digit is removed from the cell that sees both other ends.',
    aka: ['2-String Kite'],
    see: ['turbot-fish', 'conjugate-pair', 'box'],
    group: 'Wings and other patterns'
  },
  {
    id: 'empty-rectangle',
    term: 'empty rectangle',
    definition: "A box whose candidates for a digit all lie on a cross formed by one row and one column. If an outside column has a conjugate pair with one end on that row, remove the digit where the other end's row meets the cross's column outside the box. Rows and columns can swap roles.",
    aka: ['ER'],
    see: ['turbot-fish', 'box', 'conjugate-pair'],
    group: 'Wings and other patterns'
  },
  {
    id: 'wing',
    term: 'wing',
    definition: 'A small pattern, such as the XY-wing, XYZ-wing, WXYZ-wing or W-wing, proving that a digit Z must go in one of a few cells. Z is removed from every cell that sees all of them. The X-wing is a fish, not a wing.',
    aka: [],
    see: ['pivot', 'pincer', 'xy-wing', 'w-wing'],
    group: 'Wings and other patterns'
  },
  {
    id: 'pivot',
    term: 'pivot',
    definition: 'The middle cell of an XY-wing or XYZ-wing, which sees both pincers. In an XY-wing it holds XY; in an XYZ-wing it holds XYZ, so eliminations must also see it.',
    aka: ['hinge'],
    see: ['wing', 'pincer', 'xy-wing', 'xyz-wing'],
    group: 'Wings and other patterns'
  },
  {
    id: 'pincer',
    term: 'pincer',
    definition: 'One of the two outer cells of an XY-wing or XYZ-wing, each of which sees the pivot. The pincers hold XZ and YZ.',
    aka: ['pincer cell'],
    see: ['wing', 'pivot'],
    group: 'Wings and other patterns'
  },
  {
    id: 'xy-wing',
    term: 'XY-wing',
    definition: 'A bivalue pivot XY that sees two bivalue pincers XZ and YZ. Whatever the pivot is, one pincer is Z, so Z is removed from every cell that sees both pincers.',
    aka: ['Y-wing'],
    see: ['wing', 'pivot', 'pincer', 'xy-chain'],
    group: 'Wings and other patterns'
  },
  {
    id: 'xyz-wing',
    term: 'XYZ-wing',
    definition: 'An XY-wing whose pivot also holds Z. One of the three cells is Z, so Z is removed only from cells that see the pivot and both pincers.',
    aka: [],
    see: ['xy-wing', 'pivot', 'pincer'],
    group: 'Wings and other patterns'
  },
  {
    id: 'wxyz-wing',
    term: 'WXYZ-wing',
    definition: 'Four cells holding four digits between them, in which every digit except Z is restricted, meaning all its places see each other. One of the four must then be Z, so Z is removed from every cell that sees all the Zs among them. sudokUI finds it as a bivalue cell plus a three-cell set.',
    aka: ['bent quad'],
    see: ['wing', 'almost-locked-set', 'als-xz', 'bivalue-cell'],
    group: 'Wings and other patterns'
  },
  {
    id: 'w-wing',
    term: 'W-wing',
    definition: 'Two bivalue cells with the same digits XZ, joined by a strong link on X whose ends each see one of them. One of the two cells is Z, so Z is removed from every cell that sees both.',
    aka: [],
    see: ['wing', 'bivalue-cell', 'strong-link'],
    group: 'Wings and other patterns'
  },
  {
    id: 'almost-locked-set',
    term: 'almost locked set',
    definition: 'N unsolved cells in one unit with exactly N+1 distinct candidate digits between them. Two cells with {1,2} and {2,3} have four marks but only three different digits. If any one digit disappears from the whole set, the remaining N digits form a locked set.',
    aka: ['ALS'],
    see: ['locked-set', 'restricted-common-candidate', 'als-xz'],
    group: 'Wings and other patterns'
  },
  {
    id: 'restricted-common-candidate',
    term: 'restricted common candidate',
    definition: 'A digit shared by two almost locked sets, where all its cells in one see all its cells in the other, and none of them lies in cells the two sets share. It can be true in at most one set, and a set that loses it becomes a locked set.',
    aka: ['RCC', 'restricted common'],
    see: ['almost-locked-set', 'locked-set', 'sees'],
    group: 'Wings and other patterns'
  },
  {
    id: 'als-xz',
    term: 'ALS-XZ',
    definition: 'Two almost locked sets joined by an RCC X and sharing another digit Z. One set becomes locked, so Z is removed from every cell that sees all the Zs in both. With two RCCs (doubly linked) both sets become locked.',
    aka: [],
    see: ['almost-locked-set', 'restricted-common-candidate'],
    group: 'Wings and other patterns'
  },
  {
    id: 'als-xy-wing',
    term: 'ALS-XY-wing',
    definition: 'Three almost locked sets A, B and C, where A and C each share a different RCC with B, and A and C share a digit Z. Z is removed from every cell that sees all the Zs in A and C.',
    aka: [],
    see: ['als-xz', 'almost-locked-set'],
    group: 'Wings and other patterns'
  },
  {
    id: 'death-blossom',
    term: 'death blossom',
    definition: 'A stem cell whose every candidate is an RCC with its own almost locked set, the petals. Whichever candidate the stem takes, one petal becomes locked, so a digit Z common to all petals is removed from cells that see all their Zs.',
    aka: [],
    see: ['almost-locked-set', 'restricted-common-candidate'],
    group: 'Wings and other patterns'
  },
  {
    id: 'sue-de-coq',
    term: 'Sue de Coq',
    definition: 'In the basic form, two or three cells at a box-line intersection have two more distinct candidate digits than cells. A bivalue cell elsewhere in each unit takes its pair from those digits, with no digit shared by the pairs. Each pair is locked in its own unit and any fifth digit in both.',
    aka: [],
    see: ['intersection', 'almost-locked-set', 'locked-set'],
    group: 'Wings and other patterns'
  },
  {
    id: 'template',
    term: 'template',
    definition: 'One complete way to place a digit in all nine rows, columns and boxes that agrees with the current grid. A candidate found in no template is eliminated, and a cell found in every template takes the digit.',
    aka: ['pattern overlay', 'POM'],
    see: ['elimination', 'placement', 'exocet'],
    group: 'Wings and other patterns'
  },
  {
    id: 'exocet',
    term: 'Exocet',
    definition: 'Two base cells share a box and a line and have three or four distinct candidates between them. Choose one target in each other box of the same band or stack, one on each remaining line. Remove non-base candidates from the targets only after proving, for every base digit, that placing it in either base cell forces it into one of those targets.',
    aka: ['Junior Exocet', 'JE'],
    see: ['intersection', 'chute', 'template', 'elimination'],
    group: 'Wings and other patterns'
  },
  {
    id: 'uniqueness',
    term: 'uniqueness',
    definition: 'Use uniqueness deductions only if you know or assume the puzzle has exactly one solution. Under that assumption, you can rule out any candidate that would force a deadly pattern.',
    aka: ['uniqueness technique'],
    see: ['unique-solution', 'deadly-pattern', 'unique-rectangle', 'bug'],
    group: 'Uniqueness'
  },
  {
    id: 'unique-solution',
    term: 'unique solution',
    definition: 'The one and only way to complete a proper sudoku from its givens. sudokUI checks that every puzzle it generates, and every puzzle you import or type in, has exactly one solution.',
    aka: [],
    see: ['uniqueness', 'given', 'brute-force'],
    group: 'Uniqueness'
  },
  {
    id: 'deadly-pattern',
    term: 'deadly pattern',
    definition: 'A set of cells, none of them givens, whose digits could be swapped in a completed grid without breaking any rule. Such a swap would give at least two solutions, so it is impossible in a puzzle with a unique solution.',
    aka: [],
    see: ['uniqueness', 'unique-rectangle', 'bug', 'given'],
    group: 'Uniqueness'
  },
  {
    id: 'unique-rectangle',
    term: 'unique rectangle',
    definition: 'Four cells without givens form a rectangle spanning two rows, two columns and two boxes. In the standard form every corner shares the same candidate pair, though an earlier elimination can leave a candidate missing when the placed digits still allow it. Assuming a unique solution, at least one corner must take an extra digit because swapping the pair would otherwise give another solution.',
    aka: ['UR', 'uniqueness test'],
    see: ['deadly-pattern', 'uniqueness', 'hidden-rectangle'],
    group: 'Uniqueness'
  },
  {
    id: 'corner',
    term: 'corner',
    definition: 'One of the four cells where the two rows and two columns of a rectangle cross. In a common unique rectangle pattern, two corners hold only the pair and two have extra candidates. Other types split the corners differently.',
    aka: ['corners'],
    see: ['unique-rectangle', 'floor', 'roof'],
    group: 'Uniqueness'
  },
  {
    id: 'floor',
    term: 'floor',
    definition: 'The corners of a unique rectangle that hold only its pair. A common pattern has two floor cells, but Type 1 has three and sudokUI’s Type 5 has just one.',
    aka: ['floor cells'],
    see: ['roof', 'corner', 'unique-rectangle', 'bivalue-cell'],
    group: 'Uniqueness'
  },
  {
    id: 'roof',
    term: 'roof',
    definition: 'The corners of a unique rectangle with candidates beyond the pair. Type 1 has one roof cell, Type 2 has two and sudokUI’s Type 5 has three.',
    aka: ['roof cells'],
    see: ['floor', 'corner', 'extra-candidate', 'unique-rectangle', 'deadly-pattern'],
    group: 'Uniqueness'
  },
  {
    id: 'extra-candidate',
    term: 'extra candidate',
    definition: 'A candidate outside the pair at any corner of a unique rectangle. Assuming a unique solution, at least one corner must take an extra candidate to avoid a deadly pattern.',
    aka: ['extras', 'extra candidates'],
    see: ['roof', 'unique-rectangle'],
    group: 'Uniqueness'
  },
  {
    id: 'hidden-rectangle',
    term: 'hidden rectangle',
    definition: 'In a rectangle spanning exactly two boxes with X and Y in every corner, start at a corner containing only X and Y. At the diagonally opposite corner, check that X is confined to the rectangle in both its row and its column. Assuming a unique solution, remove Y where the two conjugate pairs on X meet.',
    aka: ['HR'],
    see: ['unique-rectangle', 'conjugate-pair'],
    group: 'Uniqueness'
  },
  {
    id: 'avoidable-rectangle',
    term: 'avoidable rectangle',
    definition: 'A rectangle where some corners contain digits you placed yourself and the rest could complete a deadly pattern. With a unique solution, you can rule out a candidate that would complete it.',
    aka: ['AR'],
    see: ['unique-rectangle', 'given'],
    group: 'Uniqueness'
  },
  {
    id: 'bug',
    term: 'BUG',
    definition: 'A state where every unsolved cell has exactly two candidates and every candidate occurs exactly twice in each of its units. Such a state has no solution or more than one, so a proper puzzle can never reach it.',
    aka: ['bivalue universal grave'],
    see: ['bivalue-cell', 'deadly-pattern', 'uniqueness', 'bug-plus-one'],
    group: 'Uniqueness'
  },
  {
    id: 'bug-plus-one',
    term: 'BUG+1',
    definition: 'A BUG with one extra candidate in one cell. Assuming a unique solution, that candidate, the one that occurs three times in its units, must be true.',
    aka: [],
    see: ['bug', 'bivalue-cell'],
    group: 'Uniqueness'
  },
  {
    id: 'technique',
    term: 'technique',
    definition: 'A named pattern of logic that justifies a placement or an elimination, such as a hidden single or an X-Wing. Only techniques used on HoDoKu’s rating path contribute to the published score.',
    aka: ['strategy'],
    see: ['rating', 'solve-path', 'technique-score'],
    group: 'Solving and rating'
  },
  {
    id: 'technique-score',
    term: 'technique score',
    definition: 'The points assigned to one use of a technique. HoDoKu adds the points for each step on its rating path, from 4 for a naked single to 10000 for brute force. The guide also lists sudokUI’s own values, and its solver can take a different path.',
    aka: ['step score'],
    see: ['technique', 'rating', 'hodoku'],
    group: 'Solving and rating'
  },
  {
    id: 'solve-path',
    term: 'solve path',
    definition: 'The ordered list of steps that solves a puzzle. sudokUI builds it by trying techniques in a fixed order, roughly easiest first, and taking the first that works at every step, and shows it under Steps.',
    aka: ['solution path'],
    see: ['technique', 'crux', 'rating', 'steps'],
    group: 'Solving and rating'
  },
  {
    id: 'crux',
    term: 'crux',
    definition: 'The most expensive step of the solve path: the one whose technique has the highest score, or the first of them if several tie. sudokUI marks it in the Steps list.',
    aka: ['hardest step'],
    see: ['solve-path', 'technique', 'rating'],
    group: 'Solving and rating',
    app: true
  },
  {
    id: 'rating',
    term: 'rating',
    definition: "A puzzle's difficulty as a number, called the HoDoKu rating: the sum of the technique scores of every step on HoDoKu's own solve path, worked out by a faithful copy of HoDoKu's solver, so it is HoDoKu's own number. The Steps of sudokUI follow its own solver, which can take another path, so their scores do not always add up to it. sudokUI's own rating is a preview in Settings.",
    aka: ['HoDoKu rating', 'difficulty rating'],
    see: ['solve-path', 'technique-score', 'difficulty-band', 'hodoku', 'sudokui-rating', 'se-rating'],
    group: 'Solving and rating'
  },
  {
    id: 'sudokui-rating',
    term: 'sudokUI rating',
    definition: "sudokUI's own estimate of how much work a puzzle takes, both to place digits and to rule out candidates. A higher number means more work, and your time and hints never change it. It is a preview that you can choose in Settings, and the level is still HoDoKu's.",
    aka: ["sudokUI's own rating"],
    see: ['rating', 'se-rating', 'personal-rating', 'difficulty-band'],
    group: 'Solving and rating',
    app: true
  },
  {
    id: 'se-rating',
    term: 'SE rating',
    definition: "A puzzle's difficulty on the SE scale, from 1.0 to about 12. The hardest step on SE's own path sets it, so one tough step can give a high number even when the rest is easy. sudokUI shows it beside the other two for comparison.",
    aka: ['SE'],
    see: ['rating', 'sudokui-rating', 'crux'],
    group: 'Solving and rating'
  },
  {
    id: 'personal-rating',
    term: 'personal rating',
    definition: 'A number for you, not for a puzzle. It shows what you have achieved on the sudokUI scale, from the puzzles you have finished and the help you used. You get it after ten qualifying solves, with your first title, one of nine from Novice to Grandmaster, and you keep every title even if the number falls.',
    aka: ['your rating'],
    see: ['sudokui-rating', 'rating'],
    group: 'Solving and rating',
    app: true
  },
  {
    id: 'difficulty-band',
    term: 'difficulty level',
    definition: "One of HoDoKu's five levels of difficulty: Easy, Medium, Hard, Unfair and Extreme. A puzzle's level is the highest level of any technique on its solve path, raised one level at a time while its total score is above the level's limit: 800, 1000, 1600 and 1800, as in HoDoKu. New game also offers Beginner, the Easy puzzles scoring 400 or less, and Nightmare, the Extreme puzzles scoring over 3000.",
    aka: ['difficulty band', 'level'],
    see: ['rating', 'technique', 'hodoku', 'band'],
    group: 'Solving and rating',
    app: true
  },
  {
    id: 'brute-force',
    term: 'brute force',
    definition: "Solving by trial and error: try a digit, carry on, and go back when a contradiction appears. In sudokUI it checks that a puzzle has a unique solution, and it is the solver's last resort, scored at 10000.",
    aka: ['backtracking', 'trial and error', 'guessing'],
    see: ['unique-solution', 'forcing-net', 'rating'],
    group: 'Solving and rating'
  },
  {
    id: 'hodoku',
    term: 'HoDoKu',
    definition: "A free, open source (GPLv3) sudoku program in Java by Bernhard Hobiger, known for its solver, technique guide and difficulty scores. sudokUI rates every puzzle with a faithful copy of the solver of HoDoKu 2.2, so its HoDoKu rating and level are HoDoKu's own. Its hints and Steps use sudokUI's own solver, which also knows techniques HoDoKu does not.",
    aka: [],
    see: ['rating', 'difficulty-band', 'technique'],
    group: 'Solving and rating'
  }
];

export const glossaryEntry = (id: string): GlossaryEntry | undefined => GLOSSARY.find((e) => e.id === id);
