# sudokUI 2.1.0 content review

This is the finding register for the 20 December 2026 audit of 2.0.2 (`cdb9c93`). It covers English, Norwegian Bokmål, Spanish, German and French. The source material was the supplied report and its 575-row page inventory. All 33 findings have corresponding changes. V01 has limits on attribution, detailed below.

## P1 · Rules and disclosures

| ID | Verification and correction |
|---|---|
| S01 | The proposed Exocet shortcut fails on the Multi Colors board at step 28. The revised lesson and glossary require proof for each base digit. For the actual Exocet, every qualifying placement through r4c7 or r4c9 reaches r5c2 or r6c5. The three published removals stand. |
| S02 | In the Hidden Rectangle the conjugate pairs on 5 meet at r6c5. The correct elimination is 3 there, opposite the bivalue corner r9c6. The glossary and spotting tip now point to the intersection. |
| S03 | The guide distinguishes “at least one” from “at most one”. Conjugate pairs and bivalue cells provide both relations. The two-cell almost locked set also allows both end digits, which rules out teaching every strong link as exclusive. |
| S04 | A test grid has no hidden single in any of its 27 houses yet r3c1 must be 8. After scanning boxes, the training routine checks rows, columns and naked singles. |
| S05 | In that grid two possible 6s in one box prove pointing. The line has a third possibility, so they do not prove claiming. The article explains partial Snyder notes and how to avoid presenting them as a complete candidate list to Hint and Scan. The solution at r5c1 is 7. |
| S06 | The two free digits at the ends of an XY-Chain must match. A counterexample with a repeated internal digit permits that digit outside the chain. The real example has 4 free at both ends and removes 4 from r1c9. |
| S07 | Traced first moves, wins, reports, submissions, sharing and the position encoder. The solver, Why, Share and privacy text distinguish local solving, default online counts and optional transfers. A position link includes entries, notes, exclusions, colours and the automatic candidate setting. The recipient can read it. No collection or storage rules changed. |

## P2 · Reproduction and claims

| ID | Verification and correction |
|---|---|
| R01 | Replayed 66 examples on 63 distinct starting grids. In the default order 19 published indices show another move and 10 target techniques never occur. All 66 match the full order with uniqueness enabled. Each example now explains the path, the localized settings and the consequence for timed records. Opening an example respects the player's jump setting. |
| R02 | Counted 82 guide entries, 79 implementation flags, 75 enabled entries including the brute-force fallback, 74 actual Scan finders with uniqueness enabled and 62 Practice targets. Corrected the home pages, metadata, solver, help, machine-readable guide and developer documentation. |
| R03 | Checked the rating map and 410 translated rows. Each language has 65 priced entries and 17 dashes. Removed ambiguity in 56 original descriptions. The guide, hints and app labels distinguish a catalogue value from what HoDoKu awards on its own path. |
| R04 | The sample counts a technique once per puzzle on the full sudokUI path. For example, X-Wing appears on 18,791 of 346,764 paths. The new wording describes observed use. Other valid paths can differ. Ranking arithmetic is unchanged. |
| R05 | The 75 measured entries include nine zeros, two ones and two full counts. Seven have no measurement. The templates distinguish all four cases from intermediate proportions and prevent rounding a near-full sample to “every”. No rate bound is inferred from zero. |
| R06 | The rating table assigns Simple and Multi Colors to Hard and has no Exocet price. Extreme examples now include forcing chains, forcing nets and totals above 1,800. Nightmare selects Extreme above 3,000 without requiring a particular technique. Beginner retains its inclusive 400 limit. |
| R07 | HoDoKu tries W-Wing before XY-Wing and Locked Triple before the cheaper Pointing. The guide distinguishes a suggested training order, family grouping, the rater's search and the player's Hint and Steps settings. The solver states the unique-solution condition and possible fallback. |
| R08 | All 310 drill cards now explain the default jump and where to disable it. Why covers caching and features needing a connection. Daily and Advent explain optional unassisted submissions, the seven-day window and the December deadline. The daily level and score can be hidden. |
| R09 | Checked all 20 entries without a drill and eight entries without a Scan finder. Learn and Scan distinguish disabled, guide-only, grouped, rare and fallback cases. The Pattern Overlay description explains complete placements. No new equivalence or impossibility claim is needed. |

## P2 · Teaching

| ID | Verification and correction |
|---|---|
| T01 | Floor, roof, corner and extra now allow splits other than two and two. The Type 2 and 5 lessons explain the diagonal naming difference checked against both finders. HoDoKu calls diagonal matching extras Type 5. sudokUI includes them in Type 2. |
| T02 | The guide states the uniqueness assumption where the deduction is made. Two independent swaps can yield four completions. Engine walkthroughs, translations and fixtures now say “at least two”. |
| T03 | The Turbot Fish ends at r5c7 and r7c6 cannot see each other. The timeline uses an open X-Chain and distinguishes an alternating loop. |
| T04 | The grouped lessons explain continuous, strong–strong and weak–weak outcomes separately. A true group need not identify a particular cell. A false group eliminates every member. The explanation distinguishes theory from the finder’s coverage. |
| T05 | Scoped complements to basic finless fish and distinguished exo fins from endo fins. A finned X-Wing illustrates one size. The generated Finned Franken explanation now requires a valid plain-fish elimination that sees every fin. A base cell in two covers can also be a target. |
| T06 | Sue de Coq has eight candidate marks for five distinct digits in r9c7–r9c9. The revised subset, almost locked set and intersection explanations distinguish marks, digits and cells. |
| T07 | The Empty Rectangle example removes 5 at r6c2, or r2c6 after transposition. Clarified both orientations, the simultaneous three-pair swap in Extended Rectangle and the complete row, column, box and remaining-grid checks for BUG+1. |
| T08 | Found 15 English links on “check” and two on “steps” in unrelated prose. The shared linker skips those words, treats adjectival “single” separately and restricts the extra-candidate definition to Unique Rectangle lessons. Tests check actual words and destinations, including Spanish. |

## P3 · Language and attribution

| ID | Verification and correction |
|---|---|
| L01 | Corrected the domino analogy, the bent subset target, multi-colouring, X-Wing, loop punctuation, Twinned XY-Chains metadata, the singular ALS example, rating order, optional submission grammar and the Daily count. |
| L02 | Used “Practise” for actions and kept “Practice” as the mode name. The repeated frequency and availability text now describes observed paths and documented capabilities. |
| L03 | Reproduced 66 empty “also” labels and 48 duplicate translations. Both counts fell to zero. The app and website share the synonym and translation formatter. |
| L04 | Revised Bokmål search order, cost, calendar levels and the intuition behind names. Case-insensitive alias matching removes the repeated Brute Force label. Scores use Norwegian grouping. |
| L05 | Spanish fish of sizes three through seven now confine the placements to the selected columns. Revised drill copy, calendar vocabulary and privacy lists. The generated pages use a nonbreaking space before percent signs. |
| L06 | German scores use the technique name as a label and German number grouping. The glossary and generated XY-Wing and XYZ-Wing examples consistently use “Pivotfeld”. The privacy list uses parallel grammar. |
| L07 | French forcing-chain descriptions use a gender-independent category label. Image alternatives use “Exemple de la technique” and preserve the move. The shared date formatter gives “1er décembre” and “1er déc.” while the door remains “Porte 1”. Revised the training title and score grouping. |
| L08 | Split the five privacy pages into shorter paragraphs. The longest paragraph in any language is 87 words. Retry and retention details sit beside the relevant actions, with separate explanations for local play, counts, visits and optional results. |
| V01 | Reframed the champion routine as advice and the channel as the first featured here. The timeline describes documented usage. The guide identifies the decimal SE scale separately from HoDoKu totals. The [source note](../learn-sources.md) gives the full name, versioned references, history and exact Exocet seed. |

## Decisions and limits

- The published moves are correct. Replacing diagrams to match the default order would lose valid teaching positions. The added instructions let a player reproduce a path without changing stored preferences automatically.
- The existing public-page rule reserves named comparisons for HoDoKu. The linked source note identifies Sudoku Explainer and the four versioned checks. Dates document recorded discussions. They do not establish discovery priority.
- The repository establishes the Exocet grid and a seed-list credit. I could not independently confirm an original author or publication page. Historical sites declined direct requests during verification. I kept the attribution qualified. The creator's channel is verifiable, but a specific December video was not established from the supplied material.
- The saved frequency data was cross-checked against the register and measurement code. The 346,764-puzzle survey was not regenerated. The underlying rating procedure and published scores are unchanged.
- The date fingerprint normalizes Windows line endings. Identical home pages keep the same hash. The new home and article copy has genuine content changes.

## Verification

The regression cases live in `tests/auditRules.test.ts`, `tests/auditMarks.test.ts`, `tests/auditGuidance.test.ts`, `tests/auditTeaching.test.ts` and `tests/auditPages.test.ts`. Existing content, rating, translation, calendar, privacy, drawing, browser and sitemap tests cover the shared templates and interactions. Run `npm test`, `npm run build` and `npm run test:e2e` from the repository root.

An independent Sudoku search verified the 63 starting grids, 451 daily grids and 24 Advent doors. All 4 worked placements and 106 removals preserve the solutions. The stored positions and actions match 2.0.2. The rater reproduced every published daily and Advent level and score.

The local production build was checked against 475 canonical addresses and 100 open door previews, including 97 SVGs, 330 translated examples and 2,430 accessible trial-board cells. This is a local build review. It makes no claim of production deployment, physical-device testing or review by five native speakers.
