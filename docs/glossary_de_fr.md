# sudokUI German and French Sudoku glossary and style guide (handoff for Claude Code)

The main finding: in **German, keep the English HoDoKu names for nearly every technique and translate only the basic families** (Singles, Subsets and a few glosses). HoDoKu is the German-language reference: its German guide covers „etwa 70 Lösungsstrategien … mit über 170 Beispielen" and calls itself „derzeit die größte auf deutsch verfügbare Sammlung von Lösungsstrategien für Sudokus". It is also the source of sudokUI's rating model. **French solvers translate more** (singleton caché, paire nue, gratte-ciel, cerf-volant, rectangle vide, rectangle unique, coloriage, chaîne XY). French still keeps the fish and wing names in English (X-Wing, Swordfish, XY-Wing, W-Wing, BUG, Sue de Coq).

## TL;DR

- **German:** HoDoKu's German introduction page (hodoku.sourceforge.net/de/tech_intro.php) states: „Die originalen englischen Bezeichnungen für die Strategien werden beibehalten um den Umstieg auf die großteils englische Originalliteratur zu erleichtern (auch HoDoKu verwendet die englischen Bezeichnungen)". German appears only as glosses in brackets. Use English labels for everything from Intersections upward. Translate only the Singles and Subsets (Nackter Single, Versteckter Single, Nacktes Paar, Verstecktes Paar …). Use the five level names from HoDoKu's manual, „(Leicht, Mittel, Schwer, Unfair, Extrem)". Address the user as **du**.
- **French:** no HoDoKu French localisation exists. The established French terms come from French Wikipedia, French sudoku sites and forums: case, bloc, candidat, singleton nu/caché, paire/triplet/quadruplet nu(e)/caché(e), candidats verrouillés, gratte-ciel, cerf-volant, rectangle vide, rectangle unique, coloriage, chaîne X/XY. Fish, wings, BUG, ALS and Sue de Coq stay English. Address the user as **vous**, apply French typography (non-breaking spaces, « »), and use "indice" only for *hint*, never for a given.
- **Verify before you translate:** I could not read the repo's locale files. The public README shows no i18n directory. It describes "80 techniques catalogued, 77 implemented, 73 enabled in the default solve order" and **eight difficulty bands** (Beginner…Nightmare), not 65 techniques and 5 levels. Grep `src/engine/ratings.ts` and `src/content/` for the actual keys, and map them onto the tables below.

---

## 1. Instructions for the translator agent

1. **Source of truth for technique keys.** Technique IDs, lookups and stored results stay in English.\[1\] Translate only display strings. sudokUI's catalogue lives in `src/engine/ratings.ts` (scores, bands, ordering), and its explanations and glossary live in `src/content/`.\[2\] Before translating, list every technique display name in those files and confirm each one has a row in Section 3. Where a technique is missing, apply the rule in point 3.
2. **Prefer community terms over literal translation.** Never invent a German or French name when the community uses the English one. Never use publisher-specific trade names (see Section 7).
3. **Default rule when no row exists:** keep the English name, unchanged in spelling, capitalisation and hyphens. Tag it "proposed".
4. **One name per technique, everywhere.** The same string must appear in the hint button, the hint text, the learn page title, the glossary, the practice picker, the end-of-game summary ("31 Nackte Singles …") and the static SEO pages. Store each name once per locale and reuse it. Do not retype it.
5. **Glosses.** In German, the learn/guide page for an English-named technique may add HoDoKu's German gloss once, in brackets, on first mention, e.g. "Swordfish (Schwertfisch)". The gloss must never become the label.
6. **Type names:** "Unique Rectangle Type 1" becomes "Unique Rectangle Typ 1" (DE), as in HoDoKu's German glosses ("Ausschluss-Rechteck Typ 1").\[3\] In French it becomes "Rectangle unique type 1".
7. **Confidence tags used below:** **established** = two or more independent sources; **single source** = one source found; **proposed** = no established term found, so this is a recommendation.
8. **Source key** (used in the tables):
   - **HDK-DE** – HoDoKu German technique guide and manual by Bernhard Hobiger (hodoku.sourceforge.net/de/: techniques.php, tech_intro.php, tech_*.php, docs_play.php, docs_ref.php, docs_cre.php)
   - **WP-DE** – German Wikipedia "Sudoku"
   - **TG** – Rätselagentur Simon (thinkgym.de), German solving-strategy pages
   - **NOS** – nosco.ch (Swiss) Sudoku help pages
   - **HEISE** – heise.de article on rating sudoku difficulty with Python
   - **DE-SITES** – sudokuprofi.de, zensudoku.net/de, blog.sudoku-app.de, maodi.de, blechtrottel.net, Jörg Buchwitz Sudoku-Anleitung (PDF)
   - **SDC-DE / SDC-FR** – Sudoku.com (Easybrain) App Store listings in German and French
   - **WP-FR** – French Wikipedia "Sudoku" (read via the fr-academic mirror), section "Méthodes de résolution utilisées par les joueurs"
   - **WB-FR** – French Wikibooks "Résolution du sudoku"
   - **MEGA** – Éditions Megastar (sudoku.megastar.fr) technique pages and magazine solutions
   - **ESF** – forum.e-sudoku.fr (French solver forum)
   - **SVF** – sudokuvariante.forumactif.com (French solver forum)
   - **FR-SITES** – king-sudoku.fr, jeu-de-sudoku.fr, ludiblog.com, sovagamestudio.com/sudoku/fr, luma-play.com/fr, sudojo.com/fr, sudokuclean.com/fr, sudokufr.fr, jeuxdepuzzle.be, educol.net, yakazu-player.fr, sudokunew.com
   - **PEPO** – pepogrid (open-source sudoku app) PR #117, merged 30 Oct 2026, which maps Sudoku Explainer names to French and German. Caution: pepogrid's PR #124 says "German ships as Claude's draft; no fluent speaker has reviewed it", and issue #99 says "Claude drafts French and German. The owner reviews the French." Treat PEPO as owner-reviewed for French only, not as independent human evidence for German terms.
   - **SUI** – sudokUI README (github.com/AImenes/sudokUI)

---

## 2. Core vocabulary

| EN | DE | FR | Notes / confidence |
|---|---|---|---|
| sudoku (the game / a puzzle) | **das Sudoku**, pl. **die Sudokus** | **le sudoku**, pl. **les sudokus** | DE neuter, as used by HDK-DE ("Jedes Sudoku-Programm…", "ein Sudoku besteht aus Zellen").\[4\] FR: lower case in running text, capitalised only at sentence start or as a brand. Established. |
| puzzle (one instance) | **Sudoku** / **Rätsel** | **grille** | French players call a puzzle "une grille" ("grille difficile", "grille de sudoku"). Prefer *grille* over *puzzle* or *casse-tête* in UI. Established (FR-SITES, SDC-FR).\[5\] |
| grid / board | **Gitter** (expert text), **Spielfeld** (UI) | **grille** | HDK-DE: "Das ganze Sudoku wird manchmal als Gitter bezeichnet".\[4\] "Spielfeld" is proposed for UI. |
| cell | **Feld** | **case** | DE: WP-DE, Sudoku.com DE and most German sites use *Feld*; HDK-DE uses *Zelle*. Pick *Feld* and never mix the two. FR: *case* (WB-FR, MEGA, FR-SITES). WP-FR and Sudoku.com FR use *cellule*. Pick *case*. Both established. |
| row | **Zeile** | **ligne** | Established. Avoid DE *Reihe* (it is ambiguous with band). |
| column | **Spalte** | **colonne** | Established. Avoid Swiss/Austrian *Kolonne* in UI. |
| box / block (3×3) | **Block**, pl. **Blöcke** | **bloc** | DE: HDK-DE, WP-DE, Sudoku.com DE. FR: WP-FR, FR-SITES. Established.\[6\] See Section 7 for words to avoid. |
| house / unit (row, column or box) | **Einheit** (UI and explanations); *Haus* as glossary synonym | **unité** | WP-DE uses *Einheit*; HDK-DE uses *Haus* ("Zellen sind in Häusern angeordnet").\[6\] FR: *unité* (king-sudoku, yakazu, sudokufr). Alternatives *groupe*, *zone* (MEGA), *région* (WB-FR). Established. |
| band (3 boxes, horizontal) | **Band** (HDK-DE also: *Stock*) | **bande** | HDK-DE: "Drei Blöcke in einer Reihe sind ein Schacht oder ein Band … horizontal ein Stock, vertikal ein Turm".\[4\] FR proposed. |
| stack (3 boxes, vertical) | **Turm** | **pile** | DE single source (HDK-DE); FR proposed. |
| chute (band or stack) | **Schacht** | **bande ou pile** | DE single source (HDK-DE). FR proposed: there is no common noun, so rephrase. |
| peer / buddy; "cells see each other" | **Partner**; „sehen einander" | **voisin**; « les cases se voient » | HDK-DE: "sie sehen einander, oder sie sind Partner".\[4\] FR *voisin* is used on SVF; proposed for UI.\[7\] |
| given / clue | **Vorgabe**, pl. **Vorgaben** | **chiffre donné** (pl. *chiffres donnés*); short form *donnée* | DE: WP-DE ("Vorgaben"), DE-SITES. HDK-DE uses Austrian *Angabe*. FR: "40 chiffres donnés" (French sudoku plugin README).\[6\]\[8\] **Never "indice"** (Section 7). DE established; FR single source plus recommendation. |
| digit | **Ziffer** | **chiffre** | HDK-DE and WP-DE use *Ziffer*. Casual DE often says *Zahl*: avoid it in explanations. FR *chiffre*, never *numéro* or *nombre*. Established. |
| value (placed digit) | **Wert** / **Ziffer** | **valeur** / **chiffre** | HDK-DE "Werte". |
| candidate | **Kandidat**, pl. **Kandidaten** | **candidat** | Established in every source. |
| pencil marks (generic) | **Notizen** (UI); *Bleistiftmarkierungen* (expert text) | **notes** (UI); *notes au crayon* | HDK-DE "Bleistift-Markierungen (pencil marks)";\[4\] Sudoku.com DE "Notizen"; Sudoku.com FR "notes". Established.\[9\]\[10\] |
| corner marks | **Eckmarkierungen** | **notes en coin** | Proposed (sudokUI has a Snyder-style corner mode). |
| centre marks | **Mittelmarkierungen** | **notes au centre** | Proposed. |
| notes mode | **Notizmodus** | **mode notes** | Established (DE-SITES, Sudoku.com, FR-SITES).\[11\]\[12\] |
| auto-candidates | **Auto-Kandidaten** | **candidats automatiques** | Proposed. HDK-DE's menu item is "Alle Kandidaten anzeigen". |
| solution | **Lösung** | **solution** | Established. |
| unique solution | **eindeutige Lösung**; „eindeutig lösbar" | **solution unique** | Established. |
| elimination / eliminate | **Eliminierung**; **streichen** / *löschen* | **élimination**; **éliminer** / *supprimer* | HDK-DE "Eliminierungen", WP-DE "tilgen/streichen". FR established. |
| placement / place a digit | **setzen** / **eintragen** | **placer** / **placement** | HDK-DE "gesetzt". |
| valid / invalid puzzle | **gültiges / ungültiges Sudoku** | **grille valide / invalide** | Established. |
| minimal puzzle | **minimales Sudoku** | **grille minimale** | Proposed. |
| symmetric puzzle | **symmetrisches Sudoku** | **grille symétrique** | Proposed. |
| conflict (duplicate digit) | **Konflikt** | **conflit** | sudokufr.fr "conflits".\[13\] |
| mistake | **Fehler** | **erreur** | Established (Sudoku.com DE/FR). |
| strong link / weak link | **Strong Link / Weak Link** (gloss *starke/schwache Verbindung*) | **lien fort / lien faible** | DE: HDK-DE leaves "strong link" in English in running text, so single source.\[14\] FR established (WB-FR, MEGA).\[15\]\[16\] |
| conjugate pair | **Conjugate Pair** | **paire conjuguée** | DE single source (HDK-DE keeps English).\[17\] FR single source (sudojo).\[18\] |
| bivalue cell | **bivalentes Feld** / Feld mit zwei Kandidaten | **case bivaluée** | FR: WP-FR "cellules bivaluées". DE proposed.\[19\] |
| fin (fish) | **Flosse** | **aileron** | DE: HDK-DE "Fins (Flossen)".\[3\] FR: luma-play "X-Wing à aileron".\[20\] Both single source. |
| deadly pattern | **tödliches Muster** | **motif mortel** | FR: sudojo "motif mortel"/"paire mortelle"; WP-FR "rectangle interdit". DE proposed.\[19\] |
| almost locked set (ALS) | **ALS** (gloss *fast gesperrte Menge*) | **ALS** (gloss *ensemble presque verrouillé*) | DE gloss from HDK-DE. FR forum SVF writes "ALS/ESC (ensembles sur-complets)". Keep "ALS".\[7\] |
| cell notation r5c2 | **r5c2** (keep) | **L5C2** | HDK-DE: "die englischen Abkürzungen werden beibehalten".\[4\] MEGA writes French solutions as "L1C1 =4= L4C7".\[21\] Both single source. Implement as a locale format string. |

---

## 3. Techniques by HoDoKu category

Family headings (sudokUI's family labels): DE uses HoDoKu's German headings; FR is proposed unless noted.

| sudokUI family | DE | FR |
|---|---|---|
| Singles | Singles | Singletons |
| Intersections | Schnittmengen | Intersections |
| Subsets | Untermengen | Sous-ensembles (WP-FR "sous-ensembles cachés")\[19\] |
| Basic fish | Basis-Fische | Poissons (WP-FR "Fish ou Poissons")\[19\] |
| Finned fish | Fische mit Flossen | Poissons à aileron |
| Complex fish | Komplexe Fische | Poissons complexes |
| Single-digit patterns | Einzelziffer-Muster | Motifs à un chiffre |
| Wings | Wings (HoDoKu gloss "Flügel") | Wings |
| Uniqueness | Eindeutigkeit | Unicité |
| Colouring | Färben (HoDoKu: "Coloring (Färben)") | Coloriage (MEGA, WB-FR)\[22\]\[23\] |
| Chains & loops | Ketten und Schleifen | Chaînes et boucles |
| ALS | ALS | ALS |
| Miscellaneous | Sonstiges | Divers |
| Last resorts | Letzter Ausweg | Derniers recours |

**Legend.** *Loanword kept?* shows DE / FR. "EN" means the English name is the label. *Confidence* shows DE / FR.

### 3.1 Singles

| EN | DE | FR | Loanword kept? | Confidence | Source |
|---|---|---|---|---|---|
| Full House / Last Digit | **Full House** (gloss: *Volles Haus / Letzte Ziffer*) | **Dernière case libre** (alt.: keep *Full House*) | EN / no | established (HDK-DE) / proposed | HDK-DE |
| Naked Single | **Nackter Single** (alts: *Nackter Einer* WP-DE; *Nackte Einzelzahl* HDK-DE gloss) | **Singleton nu** (alt.: *candidat unique*) | no / no | established / established | NOS, PEPO, WP-DE; jeu-de-sudoku, ludiblog, PEPO, WP-FR\[6\]\[24\] |
| Hidden Single | **Versteckter Single** (alts: *Versteckter Einer* WP-DE; *Versteckte Einzelzahl* HDK-DE) | **Singleton caché** | no / no | established / established | TG, NOS, HEISE, PEPO;\[1\]\[25\]\[26\]\[27\] WP-FR, ludiblog, jeu-de-sudoku, PEPO |

Why "Single" and not "Einer" in German: "Single" is used by HoDoKu (as the English label), TG, NOS, HEISE and PEPO, and it aligns with the English names that follow (Nackter Single → Naked Single).\[24\] "Einer/Einser" is Wikipedia and casual usage.\[6\]\[28\] Mention it once in the glossary as a synonym.

### 3.2 Intersections

| EN | DE | FR | Loanword kept? | Confidence | Source |
|---|---|---|---|---|---|
| Locked Candidates (family) | **Locked Candidates** | **Candidats verrouillés** | EN / no | established / established | HDK-DE; jeu-de-sudoku, yakazu, sudokufr |
| Locked Candidates Type 1 (Pointing) | **Pointing** (gloss *Block-Zeilen-Interaktion*) | **Pointage** (alt.: *paire pointante*) | EN / no | established / single source | HDK-DE, PEPO (kept EN); luma-play, Baidu-FR |
| Locked Candidates Type 2 (Claiming) | **Claiming** (gloss *Zeilen-Block-Interaktion*) | **Réclamation** (alt.: *réduction bloc/ligne*) | EN / no | established / single source; sources disagree | HDK-DE, PEPO; Baidu-FR "réclamation", king-sudoku "réduction de boîte", ludiblog "intersection bloc / ligne" |
| Locked Pair | **Gesperrtes Paar** | **Paire verrouillée** | no / no | single source / proposed | HDK-DE |
| Locked Triple | **Gesperrter Dreier** (HDK-DE: *Gesperrte Dreiergruppe*) | **Triplet verrouillé** | no / no | single source / proposed | HDK-DE |

French Claiming: sources disagree. Use **Réclamation**, the direct counterpart of *Pointage*, so the pair reads naturally. Add "(réduction bloc/ligne)" once on the learn page.

### 3.3 Subsets

| EN | DE | FR | Loanword kept? | Confidence | Source |
|---|---|---|---|---|---|
| Naked Pair | **Nacktes Paar** | **Paire nue** | no / no | established / established | HDK-DE, maodi, sudoku-app.de, HEISE; king-sudoku, ludiblog, sudokufr, PEPO\[1\]\[29\]\[30\]\[31\]\[32\] |
| Naked Triple | **Nackter Dreier** (HDK-DE: *Nackte Dreiergruppe*) | **Triplet nu** | no / no | established / established | TG, HDK-DE; ludiblog, jeu-de-sudoku |
| Naked Quadruple | **Nackter Vierer** (HDK-DE: *Nackte Vierergruppe*) | **Quadruplet nu** | no / no | proposed (by analogy) / single source | HDK-DE; luma-play |
| Hidden Pair | **Verstecktes Paar** | **Paire cachée** | no / no | established / established | HDK-DE, HEISE; king-sudoku, WP-FR, ludiblog |
| Hidden Triple | **Versteckter Dreier** (HDK-DE: *Versteckte Dreiergruppe*) | **Triplet caché** | no / no | established / established | TG, HDK-DE; ludiblog, jeu-de-sudoku |
| Hidden Quadruple | **Versteckter Vierer** (HDK-DE: *Versteckte Vierergruppe*) | **Quadruplet caché** | no / no | proposed / proposed | HDK-DE |

German *Dreier/Vierer* vs HoDoKu's *Dreiergruppe/Vierergruppe*: both are valid. Choose the shorter TG form for buttons. Avoid "Tripel", "Triple" and "Zwillinge" (sudoku-app.de uses *Zwillinge* for pairs) as labels.\[32\]

### 3.4 Single-digit patterns

| EN | DE | FR | Loanword kept? | Confidence | Source |
|---|---|---|---|---|---|
| Skyscraper | **Skyscraper** (gloss *Wolkenkratzer*) | **Gratte-ciel** | EN / no | established / established | HDK-DE, TG; MEGA, ESF, sovagamestudio, sudokuclean, luma-play\[22\]\[33\]\[34\]\[35\] |
| 2-String Kite | **2-String Kite** (gloss *Papierdrache*; TG: *Drachen*) | **Cerf-volant** (long form *cerf-volant à deux fils*) | EN / no | established / established | HDK-DE, TG; MEGA, ESF, sovagamestudio, luma-play\[22\] |
| Turbot Fish | **Turbot Fish** (gloss *Steinbutt*) | **Turbot Fish** | EN / EN | established / established | HDK-DE, TG, PEPO; MEGA, sudokunew\[22\]\[36\]\[37\]\[38\] |
| Empty Rectangle | **Empty Rectangle** (gloss *Leeres Rechteck*) | **Rectangle vide** | EN / no | established / established | HDK-DE, TG; MEGA, ESF, sovagamestudio, luma-play |

German option: TG uses *Wolkenkratzer*, *Drachen*, *Steinbutt* and *Leeres Rechteck* as headings.\[38\]\[39\] These are defensible alternatives, but HoDoKu's UI and the German forum literature use the English names. Keep English for consistency with the rest of the advanced catalogue.

### 3.5 Wings

| EN | DE | FR | Loanword kept? | Confidence | Source |
|---|---|---|---|---|---|
| XY-Wing (a.k.a. Y-Wing) | **XY-Wing** | **XY-Wing** | EN / EN | established / established | HDK-DE, DE-SITES, PEPO; ESF, king-sudoku, sovagamestudio, PEPO\[40\]\[41\] |
| XYZ-Wing | **XYZ-Wing** | **XYZ-Wing** | EN / EN | established / established | HDK-DE, TG; ESF, king-sudoku |
| W-Wing | **W-Wing** | **W-Wing** | EN / EN | established / established | HDK-DE; ESF, sovagamestudio, luma-play |
| WXYZ-Wing | **WXYZ-Wing** | **WXYZ-Wing** | EN / EN | proposed / single source | ESF |
| ALS-XY-Wing | **ALS-XY-Wing** | **ALS-XY-Wing** | EN / EN | established (HDK-DE) / proposed | HDK-DE |

### 3.6 Fish

| EN | DE | FR | Loanword kept? | Confidence | Source |
|---|---|---|---|---|---|
| X-Wing | **X-Wing** (gloss *Kreuzflügler*) | **X-Wing** | EN / EN | established / established | HDK-DE, DE-SITES, PEPO; WP-FR, ESF, king-sudoku, PEPO\[19\]\[40\]\[42\] |
| Swordfish | **Swordfish** (gloss *Schwertfisch*) | **Swordfish** (gloss *espadon*) | EN / EN | established / established | HDK-DE, DE-SITES; WP-FR, ESF, yakazu, PEPO\[19\]\[28\]\[42\] |
| Jellyfish | **Jellyfish** (gloss *Qualle*) | **Jellyfish** (alt.: *Méduse*) | EN / EN | established / established | HDK-DE; WP-FR, ESF; sovagamestudio uses "Méduse"\[19\]\[34\] |
| Squirmbag / Whale / Leviathan | **Squirmbag / Whale / Leviathan** | same | EN / EN | proposed / proposed | HDK-DE ("Größere Basis-Fische") |
| Finned X-Wing / Swordfish / Jellyfish | **Finned X-Wing** etc. (gloss *mit Flossen*) | **X-Wing à aileron**, **Swordfish à aileron**, **Jellyfish à aileron** | EN / partly | established / single source | HDK-DE; luma-play |
| Sashimi X-Wing / Swordfish / Jellyfish | **Sashimi X-Wing** etc. | **X-Wing sashimi** etc. | EN / EN | established / proposed | HDK-DE |
| Franken Fish (X-Wing, Swordfish …) | **Franken X-Wing**, **Franken Swordfish** | same | EN / EN | established / proposed | HDK-DE |
| Mutant Fish | **Mutant Fish** | same | EN / EN | established / proposed | HDK-DE |
| Siamese Fish | **Siamese Fish** (gloss *Siamesische Fische*) | same | EN / EN | single source / proposed | HDK-DE |
| Kraken Fish | **Kraken Fish** | same | EN / EN | single source / proposed | HDK-DE |

French alternative for "finned": if "à aileron" feels inconsistent with "sashimi", use **Finned X-Wing** for both languages. Either way, decide once and apply it to all three fish sizes.

### 3.7 Uniqueness

| EN | DE | FR | Loanword kept? | Confidence | Source |
|---|---|---|---|---|---|
| Unique Rectangle Type 1–6 | **Unique Rectangle Typ 1–6** (gloss *Ausschluss-Rechteck*; TG: *Verbotenes Rechteck*) | **Rectangle unique type 1–6** | EN / no | established / established | HDK-DE, TG, PEPO; MEGA, ESF, sudojo, sovagamestudio, luma-play\[22\] |
| Hidden Rectangle | **Hidden Rectangle** (gloss *Verstecktes Rechteck*) | **Rectangle caché** | EN / no | single source / proposed | HDK-DE |
| Avoidable Rectangle Type 1–2 | **Avoidable Rectangle Typ 1–2** (gloss *Vermeidbares Rechteck*) | **Rectangle évitable type 1–2** | EN / no | single source / proposed | HDK-DE |
| Extended Rectangle | **Extended Rectangle** | **Rectangle étendu** | EN / no | proposed / proposed | SUI |
| BUG+1 | **BUG+1** (gloss *Zweiwertiges Zifferngrab + 1*) | **BUG+1** | EN / EN | established / established | HDK-DE, PEPO; ESF ("Le BUG"), PEPO |

German has a split: HoDoKu glosses *Ausschluss-Rechteck*, TG uses *Verbotenes Rechteck*, and WP-FR's French equivalent is *rectangle interdit*.\[19\] That split is a further reason to keep the English label in German.

### 3.8 Colouring

| EN | DE | FR | Loanword kept? | Confidence | Source |
|---|---|---|---|---|---|
| Simple Colours (Color Trap / Color Wrap) | **Simple Colors** (gloss *Einfaches Färben*); *Color Trap / Color Wrap* kept | **Coloriage simple** (*Color Trap / Color Wrap* kept) | EN / no | established (HDK-DE) / single source | HDK-DE; luma-play; MEGA ("techniques de coloriage")\[22\] |
| Multi Colours | **Multi Colors** (gloss *Mehrfaches Färben*) | **Coloriage multiple** | EN / no | single source / proposed | HDK-DE; MEGA ("Coloriage virtuel multiple")\[22\]\[23\] |
| 3D Medusa | **3D-Medusa** | **Medusa 3D** | EN / EN | proposed / proposed | SUI |

Spelling: sudokUI's English uses British "Colours". In German, HoDoKu spells it "Colors" (US). Follow HoDoKu.

### 3.9 Chains and loops

| EN | DE | FR | Loanword kept? | Confidence | Source |
|---|---|---|---|---|---|
| Remote Pair | **Remote Pair** (gloss *Entfernte Paare*) | **Paire distante** | EN / no | single source / single source | HDK-DE; SVF ("paires distantes")\[7\] |
| Chute Remote Pair | **Chute Remote Pair** | **Paire distante de bande** | EN / no | proposed / proposed | SUI |
| X-Chain | **X-Chain** (gloss *Einerkette*; TG: *X-Kette*) | **Chaîne X** | EN / no | established / established | HDK-DE, TG; MEGA (X-Chain), WP-FR style\[22\] |
| X-Cycles | **X-Cycle** | **X-Cycle** | EN / EN | proposed / single source | MEGA ("Piste du tigre: X-Cycles")\[43\] |
| XY-Chain | **XY-Chain** (gloss *Zweierkette*; TG: *XY-Kette*) | **Chaîne XY** | EN / no | established / established | HDK-DE, TG; WP-FR "chaînes xy", SVF "chaînes XY"\[7\]\[19\] |
| Nice Loop (Continuous / Discontinuous) | **Nice Loop** (*kontinuierlich / diskontinuierlich*) | **Nice Loop** (*continue / discontinue*) | EN / EN | established / single source | HDK-DE; MEGA ("AIC-Discontinuous Nice Loop")\[21\] |
| Alternating Inference Chain (AIC) | **AIC** | **AIC** (« chaîne AIC ») | EN / EN | established / established | HDK-DE; MEGA, sudokunew\[23\] |
| Grouped Nice Loop / Grouped AIC | **Grouped Nice Loop / Grouped AIC** | **Nice Loop groupé / AIC groupée** | EN / partly | single source / proposed | HDK-DE; MEGA ("Grouped AIC") |

### 3.10 ALS

| EN | DE | FR | Loanword kept? | Confidence | Source |
|---|---|---|---|---|---|
| ALS-XZ | **ALS-XZ** | **ALS-XZ** | EN / EN | established / proposed | HDK-DE |
| ALS-XY-Wing | **ALS-XY-Wing** | **ALS-XY-Wing** | EN / EN | established / proposed | HDK-DE |
| ALS Chain (ALS-XY-Chain) | **ALS-Kette** (HDK-DE: "ALS Chain (ALS Kette)") | **Chaîne d'ALS** | partly / partly | single source / single source | HDK-DE; WP-FR "chaînes d'ALS"\[19\] |
| Death Blossom | **Death Blossom** (gloss *Todesblüte*) | **Death Blossom** | EN / EN | single source / proposed | HDK-DE |
| Sue de Coq | **Sue de Coq** | **Sue de Coq** | EN / EN | established / established | HDK-DE; ESF-era sites, sudokunew, Sudoku Custom FR\[44\] |

### 3.11 Miscellaneous and last resorts

| EN | DE | FR | Loanword kept? | Confidence | Source |
|---|---|---|---|---|---|
| Aligned Pair Exclusion | **Aligned Pair Exclusion** | same | EN / EN | proposed / proposed | PEPO (kept EN) |
| Fireworks, Tridagon, Exocet (Double Exocet) | keep English | keep English | EN / EN | proposed / proposed | SUI |
| Template Set / Template Delete, Pattern Overlay | **Template Set / Template Delete** (gloss *Schablonen*); **Pattern Overlay** | same, gloss *gabarits* | EN / EN | single source / proposed | HDK-DE ("Templates (Schablonen)") |
| Forcing Chain (Cell / Region-Unit / Digit / Contradiction / Verity) | **Forcing Chain** (gloss *Zwangskette*) | **Chaîne forcée** | EN / no | single source / single source | HDK-DE; MEGA ("Les chaînes forcées")\[3\]\[23\]\[45\] |
| Forcing Net | **Forcing Net** (gloss *Zwangsnetz*) | **Réseau forcé** | EN / no | single source / proposed | HDK-DE |
| Nishio Forcing Chain | **Nishio** | **Nishio** | EN / EN | proposed / proposed | SUI |
| Brute Force / Trial and error / Bowman's Bingo | **Brute Force** (UI explanation: *Ausprobieren*; never *Rohe Gewalt*) | **Force brute** (explanation: *essai-erreur*; algorithm: *retour sur trace*) | EN / no | single source / single source | HDK-DE; WP-FR ("retour sur trace (backtracking)")\[13\] |
| Twinned XY-Chains, SK Loops | keep English | keep English | EN / EN | proposed / proposed | SUI |

---

## 4. Difficulty levels

sudokUI has **eight bands** using the HoDoKu thresholds (SUI): Beginner ≤400, Easy ≤800, Medium ≤1000, Tricky ≤1150, Hard ≤1600, Unfair ≤1800, Extreme ≤3000, Nightmare above that.\[2\] Five of these are HoDoKu levels. HoDoKu's German names are verbatim from its manual. Chapter 4 (docs_cre.php) refers to „einer der fünf Schwierigkeitsgrade in HoDoKu … (Leicht, Mittel, Schwer, Unfair, Extrem)", and Chapter 7 (docs_ref.php) lists the /sl codes "0: Leicht · 1: Mittel · 2: Schwer · 3: Unfair · 4: Extrem".

| EN (sudokUI band) | DE | FR | HoDoKu level? | Confidence |
|---|---|---|---|---|
| Beginner | **Anfänger** | **Débutant** | no (sudokUI split) | proposed / proposed |
| Easy | **Leicht** | **Facile** | yes | established (HDK-DE) / established |
| Medium | **Mittel** | **Moyen** | yes | established (HDK-DE) / established |
| Tricky | **Knifflig** | **Corsé** | no (sudokUI split) | proposed / proposed |
| Hard | **Schwer** | **Difficile** | yes | established (HDK-DE) / established |
| Unfair | **Unfair** | **Diabolique** | yes | established (HDK-DE) / proposed |
| Extreme | **Extrem** | **Extrême** | yes | established (HDK-DE) / proposed |
| Nightmare | **Albtraum** | **Cauchemar** | no (sudokUI split) | proposed / proposed |

Why French "Diabolique" for Unfair: no French HoDoKu exists, and "Injuste" reads as a complaint, not a level. French puzzle sites already use *Diabolique* as a top difficulty name. sudokuonline.fr's "8 niveaux de difficulté" run from "Pour débutants" through "Très difficile" to "Diabolique", and king-sudoku.fr says « Le niveau diabolique est le plus difficile de King Sudoku. » If you prefer HoDoKu fidelity over naturalness, keep "Unfair" in French and add a tooltip. PEPO kept HoDoKu level names in English.\[1\]

Adjective agreement: German levels are used as standalone labels, capitalised: "Schwierigkeit: Schwer". In running text they inflect: „ein schweres Sudoku". French labels are invariable when standalone ("Niveau : Difficile"). In prose they agree: « une grille difficile ».

---

## 5. UI strings

DE uses **du** and FR uses **vous** (see Section 6). Buttons are verbs in the infinitive (FR) or short nouns/verbs (DE), which sidesteps the formal-address question.

| EN | DE | FR | Notes |
|---|---|---|---|
| New game | **Neues Spiel** | **Nouvelle partie** | HDK-DE uses "Neues Sudoku"; either works. FR *partie*, not *jeu*. |
| Difficulty | **Schwierigkeit** / *Schwierigkeitsgrad* | **Difficulté** / *Niveau* | HDK-DE "Schwierigkeitsgrad"; Sudoku.com DE "Schwierigkeitsgrad".\[46\] |
| Pause / Resume | **Pause / Fortsetzen** | **Pause / Reprendre** | |
| Undo / Redo | **Rückgängig / Wiederholen** | **Annuler / Rétablir** | HDK-DE "Rückgängig machen/Wiederherstellen".\[47\] FR "Annuler" is universal (FR-SITES).\[48\]\[49\]\[50\] |
| Eraser / Erase | **Löschen** (icon tooltip *Radiergummi*) | **Effacer** (tooltip *Gomme*) | Sudoku.com DE "Radiergummi";\[51\] FR-SITES "Effacer".\[49\]\[52\] |
| Hint | **Hinweis** | **Indice** | Sudoku.com DE "Hinweise"; HDK-DE "Hinweise und Hilfen". FR "Indice" (jeuxdepuzzle.be, jeu-de-sudoku).\[12\]\[46\]\[53\] |
| Check | **Prüfen** | **Vérifier** | jeuxdepuzzle.be "Vérifier".\[53\] |
| Mistakes (counter) | **Fehler: 2** | **Erreurs : 2** | Mind the French space before the colon. |
| Timer | **Zeit** / *Timer* | **Chrono** / *Chronomètre* | FR-SITES "chrono".\[12\] |
| Notes (toggle) | **Notizen** | **Notes** | Established. |
| Auto candidates | **Auto-Kandidaten** | **Candidats auto** | sudokUI button "Auto candidates". |
| Fill candidates | **Kandidaten eintragen** | **Remplir les candidats** | jeuxdepuzzle.be "Remplir toutes les notes".\[53\] |
| Highlight same digits | **Gleiche Ziffern hervorheben** | **Surligner les chiffres identiques** | Sudoku.com DE "gleiche Zahlen hervorgehoben"; Sudoku.com FR "surlignage".\[52\]\[54\] Use *Ziffern* in DE. |
| Highlight row / column / box | **Zeile, Spalte und Block hervorheben** | **Surligner ligne, colonne et bloc** | |
| Share puzzle | **Sudoku teilen** | **Partager la grille** | |
| Copy link | **Link kopieren** | **Copier le lien** | |
| Import from photo / camera | **Foto scannen** / *Aus Foto importieren* | **Scanner une grille** / *Importer depuis une photo* | |
| Show next step / solve step | **Nächster Schritt** | **Étape suivante** | |
| Apply (a hint) | **Anwenden** | **Appliquer** | |
| Walk through it | **Schritt für Schritt** | **Pas à pas** | |
| Build a chain | **Kette bauen** | **Construire une chaîne** | |
| Practice | **Üben** | **Entraînement** | HDK-DE mode "Üben".\[47\] |
| Learn / Guide / Glossary | **Lernen / Leitfaden / Glossar** | **Apprendre / Guide / Glossaire** | |
| Settings | **Einstellungen** | **Paramètres** | |
| Dark mode | **Dunkler Modus** | **Mode sombre** | Sudoku.com FR "mode sombre".\[55\]\[56\] |
| Statistics | **Statistik** | **Statistiques** | |
| Daily streak | **Serie** | **Série** | |
| Restart | **Neu starten** | **Recommencer** | HDK-DE "Neu starten".\[47\] |
| Congratulations / solved | **Geschafft!** / *Glückwunsch, gelöst!* | **Bravo !** / *Félicitations, grille résolue !* | Non-breaking space before "!" in French. |
| Unassisted solve | **Ohne Hilfe gelöst** | **Résolu sans aide** | sudokUI term "unassisted".\[57\] |
| Invalid puzzle | **Ungültiges Sudoku** | **Grille invalide** | |
| Multiple solutions | **Mehrere Lösungen** | **Plusieurs solutions** | |
| No solution | **Keine Lösung** | **Aucune solution** | |
| Rating / score | **Bewertung** | **Note de difficulté** | HDK-DE "Bewertung". |
| Surprise me | **Überrasch mich** | **Surprenez-moi** | |
| Cancel / OK | **Abbrechen / OK** | **Annuler / OK** | HDK-DE "Abbrechen". In FR, "Annuler" doubles as undo: in dialogs, prefer **Fermer** or a specific verb where ambiguity is possible. |

---

## 6. Style guide

### German

- **Register: du.** Sudoku.com's German listing addresses players with du ("Lege Notizen an, damit du weißt…", "Wähle einen beliebigen Schwierigkeitsgrad"), as do most German game and puzzle apps.\[9\]\[46\] Some solver/strategy sites (sudokuprofi.de) use Sie.\[40\] A friendly PWA should use du, lower-case (not "Du"). Use imperatives: „Tippe auf ein Feld".
- **Capitalisation:** nouns are capitalised. Translated technique names behave as fixed terms, so the adjective is capitalised too: *Nackter Single*, *Verstecktes Paar*. Inflect them in sentences: „einen Versteckten Single", „zwei Nackte Paare", „im Nackten Dreier". English names keep their English spelling exactly: *X-Wing*, *2-String Kite*, *Sue de Coq*.
- **Gender and plural of loanwords** (derive gender from the German head noun):
  - *der* X-Wing / Swordfish / Jellyfish / Turbot Fish / Skyscraper / Kite / Single; plural *X-Wings*, *Swordfishes* (HDK-DE writes "Swordfishes", "Jellyfishes"), *Singles*.
  - *das* Unique Rectangle (HDK-DE: "Ein Unique Rectangle (UR) besteht…"),\[58\] *das* Empty Rectangle, *das* Full House, *das* BUG+1.
  - *die* X-Chain / XY-Chain / AIC / Nice Loop / Forcing Chain (Kette/Schleife), *die* Death Blossom.
  - Note that HDK-DE once writes "das Naked Single". TG writes "ein so genannter Versteckter Single" (masculine).\[27\] Use masculine.
- **Hyphenation (Durchkopplung):** build compounds with English names using hyphens: *X-Wing-Muster*, *Unique-Rectangle-Typ*. It is usually better to rephrase: „Muster des X-Wings". Never split or translate inside a technique name.
- **Quotation marks:** „…" (U+201E … U+201C); nested ‚…'.
- **Numbers and formats:** decimal comma (1,5); thousands separator dot or narrow space (1.600 or 1 600), but none in a rating or points (1600). Score labels such as "≤1600" can stay as-is. Times: 12:05, durations „3 Min. 20 Sek." or timer "03:20". Dates: 16.12.2026.
- **Regional notes:** Swiss German has no ß ("Grossmeister", as in Swiss coverage of Microsoft Sudoku).\[59\] Austrian German uses *Angabe* for givens (HoDoKu). Ship standard German (de-DE) with ß and *Vorgabe*.

### French

- **Register: vous.** Sudoku.com's French listing uses vous ("Prenez des notes pour suivre les numéros possibles", "Choisissez le niveau que vous voulez"), and so does the Belgian jeuxdepuzzle.be.\[10\]\[53\]\[54\] Some newer French sites use tu (jeu-de-sudoku.fr, luma-play).\[12\]\[60\] Vous is the safe mainstream default for an adult puzzle audience. Keep buttons in the infinitive ("Vérifier", "Annuler").
- **Capitalisation:** sentence case everywhere ("Nouvelle partie", "Mode sombre"). As a standalone label a technique name takes a capital on its first word only ("Singleton caché", "Rectangle unique type 2"). In running text it is lower-case ("un singleton caché", "une paire nue"). English loanwords keep their capitals: *le X-Wing*, *le Swordfish*. Keep accents on capitals: *À*, *É*.
- **Gender of loanwords:** *le* X-Wing / Swordfish / Jellyfish / XY-Wing / W-Wing / Turbot Fish / BUG / Sue de Coq ("Le X-Wing", "Le BUG" are attested on French sites and ESF). Do not elide: write "le X-Wing", never "l'X-Wing". Use *la* chaîne X / chaîne XY / chaîne AIC / Nice Loop (boucle), and *un* ALS. For the plural, leave English technique names invariable ("deux X-Wing").
- **Typography (France and Belgium):**
  - narrow no-break space (U+202F) before ; ! ? and inside « » (« Indice »)
  - no-break space (U+00A0) before : (e.g. "Erreurs : 2")
  - also use U+00A0 between a number and its unit or noun ("81 cases", "3 min")
  - never let any of these break across lines in the UI
- **Swiss and Québec variants:** Québec (OQLF) and much Swiss usage put no space before ; ! ? but keep the space before : and inside guillemets. Ship fr-FR typography as the default.
- **Numbers and formats:** decimal comma; thousands separator narrow no-break space (1 600), but none in a rating or points (1600). Times: 12 h 05 in prose, "03:20" for the timer. Dates: 16/12/2026 or "16 décembre 2026".

---

## 7. Pitfalls and do-not-use list

| Don't | Do | Why |
|---|---|---|
| FR **"indice"** for a given | **chiffre donné** | "Indice" is the hint button. One French site writes "Facile (~51 indices)" to mean givens, which is exactly the collision to avoid.\[61\] |
| FR **"cellule"** mixed with "case" | **case** only | Pick one. *Case* dominates French solving guides. |
| FR **"boîte"** for box | **bloc** | Calque of English *box* (e.g. "réduction de boîte"). WP-FR and the sites use *bloc*. |
| FR **"région"** for house or box | **bloc** (box) / **unité** (house) | *Région* also means irregular regions in jigsaw variants. |
| FR **"numéro" / "nombre"** | **chiffre** | Sudoku.com FR writes "numéros", which is a translation slip.\[10\] |
| FR Megastar trade names: *L'Empreinte du tigre* (X-Chain), *La Griffe du tigre* (XY-Chain), *L'Approche du tigre* (AIC), *La Danse des espions* (BUG+1), *L'Espion évitable*, *L'Arme et la soie* (Sue de Coq), *L'aigle et sa proie* (XY-Wing), *Les Tigres jumeaux* (Remote Pairs) | names in Section 3 | Publisher-specific branding from Éditions Megastar magazines, not community terms.\[22\]\[23\]\[37\] |
| DE HoDoKu glosses as labels: *Nette Schleife*, *Rohe Gewalt*, *Todesblüte*, *Zweiwertiges Zifferngrab*, *Kreuzflügler*, *Einerkette*, *Zweierkette* | English labels | HoDoKu adds these only "in Klammern" to explain. It labels everything in English. |
| DE **"Box", "Kasten", "Kästchen", "Quadrat", "Quadrant", "Sektor", "Region"** | **Block** | Sources use *Block*. "Kästchen" (Sudoku.com DE) and "Sektor" (sudokuhit) appear in casual copy but are inconsistent.\[52\] |
| DE **"Zahl"** in explanations | **Ziffer** | Sudoku is a digit-placement puzzle. "Zahl" is acceptable only in marketing copy. |
| DE **"Zelle" mixed with "Feld"** | **Feld** | Pick one. |
| DE **"Hinweis"** for a given | **Vorgabe** | *Hinweis* is the hint button. |
| DE **"Tipp"** for the hint button | **Hinweis** | Reserve *Tipps* for "Tipps & Tricks" articles. Some apps use "Tipp", which collides. |
| DE **"Notiz"** for the logical concept | **Kandidat** (logic) vs **Notiz** (what the player wrote) | A note can be wrong; a candidate cannot. Hint texts talk about candidates. |
| DE *"offensichtlicher Single"* | **Nackter Single** | Calque of Sudoku.com's "Obvious Single" (seen on heise).\[25\] |
| FR *"Injuste"* for Unfair | **Diabolique** (or keep *Unfair*) | Reads as an evaluation, not a level. |
| Translating *X-Wing* as *X-Flügel* (DE) or *aile X* (FR) | **X-Wing** | Both communities keep the loanword. |

---

## 8. SEO keywords

I found no search-volume data. These are phrases observed in titles and meta descriptions of ranking German and French sudoku pages; treat them as candidates and validate them in a keyword tool before committing.

**German:** Sudoku online spielen · Sudoku kostenlos · Sudoku online kostenlos spielen ohne Anmeldung · Sudoku Löser · Sudoku lösen · Sudoku Lösungsstrategien · Sudoku Strategien · Sudoku Tipps · Sudoku schwer · Sudoku leicht · Sudoku Experte · X-Wing Sudoku · Sudoku Hilfe · Sudoku Lösungsweg Schritt für Schritt · Sudoku scannen (Foto) · Sudoku offline · Sudoku ohne Werbung · Sudoku Schwierigkeit bewerten.
- Suggested title: „sudokUI – Sudoku kostenlos spielen, lösen und lernen (ohne Werbung)".
- Suggested description: „Kostenloses Sudoku ohne Werbung: Hinweise mit Lösungsstrategien von Nackter Single bis X-Wing, Notizen, Foto-Import und Schwierigkeitsbewertung nach HoDoKu. Funktioniert offline."

**French:** sudoku gratuit · sudoku en ligne · jouer au sudoku · solveur sudoku · solveur de sudoku étape par étape · résoudre sudoku · comment résoudre un sudoku · techniques sudoku · sudoku difficile · sudoku expert · sudoku diabolique · X-Wing sudoku · sudoku sans pub · scanner une grille de sudoku.
- Use "solveur" rather than "résolveur": both appear, but "Solveur Sudoku gratuit en ligne" and "Solveur de sudoku — étape par étape" are the patterns on French sites.\[13\]\[62\]\[63\]\[64\]
- Suggested title: « sudokUI – Sudoku gratuit en ligne, solveur pas à pas et techniques ».
- Suggested description: « Sudoku gratuit et sans pub : indices qui expliquent chaque technique (singleton caché, paire nue, X-Wing…), notes, import par photo et note de difficulté HoDoKu. Fonctionne hors ligne. »

---

## 9. Caveats

- **Repo locale files not verified.** I could not access sudokUI's locale files. The public README (as indexed) shows no `locales/` or `i18n/` directory and lists "translated UI and hint text" under the roadmap.\[2\] It also says "80 techniques catalogued, 77 implemented, 73 enabled in the default solve order"; Twinned XY-Chains, SK Loops and the generic linear Forcing Chain are "Not implemented, by editorial decision". The README describes eight bands, which differs from the brief's 65 techniques and 5 HoDoKu levels. Extract the real string inventory from `src/engine/ratings.ts` and `src/content/`, and from wherever the existing nb/en/es strings live, before applying this glossary.
- **HoDoKu's German `.properties` files were not read directly.** The bundles exist as `intl/*_de.properties` (e.g. `SolutionType_de.properties`, `MainFrame_de.properties`).\[65\] This glossary relies on Hobiger's German web guide and manual, which quote the UI labels and level names verbatim. Some community forks added German strings via machine translation, so prefer hodoku.sourceforge.net/de over fork content.\[66\]
- **No French HoDoKu exists.** The original ships English and German only; forks add Chinese and Spanish, and no `_fr` bundle was found.\[67\]\[68\]\[69\] The French technique names therefore rest on French Wikipedia, two French forums and a set of French sudoku sites, several of them small or recent. Where only one source exists, the tag says so.
- **"Proposed" terms** (e.g. *Knifflig*, *Corsé*, *Albtraum*, *Cauchemar*, *Rectangle caché*) are reasoned recommendations, not attested community usage. A native-speaking enthusiast from forum.enjoysudoku.com or a French solver forum should review them before release.

## Sources

1. [feat: support English, French and German by iamPepouze · Pull Request #117 · iamPepouze/pepogrid · GitHub](https://github.com/iamPepouze/pepogrid/pull/117)
2. [GitHub - AImenes/sudokUI: The ultimate free sudoku app for the community · GitHub](https://github.com/AImenes/sudokUI)
3. [HoDoKu: Lösungstechniken für Sudokus](https://hodoku.sourceforge.net/de/techniques.php)
4. [HoDoKu: Lösungsstrategien - Einleitung](https://hodoku.sourceforge.net/de/tech_intro.php)
5. [Sudoku.com - Casse-tête](https://apps.apple.com/us/app/%EC%8A%A4%EB%8F%84%EC%BF%A0-%ED%81%B4%EB%9E%98%EC%8B%9D-%EB%A1%9C%EC%A7%81-%ED%8D%BC%EC%A6%90-%EA%B2%8C%EC%9E%84/id1193508329?l=fr-FR)
6. [Sudoku](https://de.wikipedia.org/wiki/S%C5%ABdoku)
7. [Technique : Chaînes de jumeaux/voisins](https://sudokuvariante.forumactif.com/t493-technique-chaines-de-jumeaux-voisins)
8. [GitHub - NDesumeur/neodex-plugin-sudoku-phone: Des grilles générées à la volée et toujours à solution unique, en cinq niveaux, de Facile (40 chiffres donnés) à Diabolique (21). Notes au crayon qui se nettoient toutes seules, surlignage des cases liées, annulation, indices, erreurs à montrer ou non, jeu complet au clavier ; meilleur temps par niveau et partie en cours gardée. Nouveau s · GitHub](https://github.com/NDesumeur/neodex-plugin-sudoku-phone)
9. [Sudoku.com - Zahlenspiel 4+](https://apps.apple.com/de/app/sudoku-com-puzzle-spiele/id1193508329)
10. [App Sudoku.com - Casse-tête - App Store](https://apps.apple.com/la/app/sudoku-com-casse-t%C3%AAte/id1193508329?l=fr-FR)
11. [Sudoku online kostenlos spielen — Leicht bis Experte](https://sudokuknacker.org/de/play.html)
12. [Comment jouer au Sudoku ? Règles simples pour débutants — Sudoku en ligne](https://jeu-de-sudoku.fr/guides/comment-jouer-sudoku-regles)
13. [Solveur Sudoku gratuit en ligne](https://sudokufr.fr/solveur-sudoku/)
14. [HoDoKu: Lsungsstrategien - Single Digit Patterns (Einzelziffer-Muster)](http://hodoku.sourceforge.net/de/tech_sdp.php)
15. [Résolution de casse-têtes/Résolution du sudoku — Wikilivres](https://fr.wikibooks.org/wiki/R%C3%A9solution_de_casse-t%C3%AAtes/R%C3%A9solution_du_sudoku)
16. [Sudoku : L'Approche du tigre (AIC) » Sudoku Megastar](https://sudoku.megastar.fr/lapproche-du-tigre-aic/)
17. [HoDoKu: Lsungsstrategien - Coloring (Frben) - Simple Colors, Multi Colors, Color Wrap, Color Trap](http://hodoku.sourceforge.net/de/tech_col.php)
18. [Rectangle unique type 4 - Sudoku Technique Coach](https://sudojo.com/fr/techniques/unique-rectangle-type-4)
19. [Sudoku](https://fr-academic.com/dic.nsf/frwiki/1580108)
20. [Techniques du Sudoku : 20 stratégies à apprendre dans l’ordre](https://luma-play.com/fr/marble-sudoku/techniques/)
21. [Magazine sudoku grandmaitre n° 17](https://sudoku.megastar.fr/data_sdk/grandmaitre/KB017/Solutions.html)
22. [Techniques de sudoku pour devenir un vrai pro ! » Sudoku Megastar](https://sudoku.megastar.fr/accueil/techniques-de-sudoku/)
23. [L'essentiel des techniques du sudoku](https://sudoku.megastar.fr/data_sdk/techniques/index_tech/index_tech.html)
24. [Lerne Sudoku](https://www.nosco.ch/sudoku/de/learn.php)
25. [Wie man mit einem Python-Programm die Schwierigkeit von Sudokus bewertet, Teil 2](https://www.heise.de/hintergrund/Wie-man-mit-einem-Python-Programm-die-Schwierigkeit-von-Sudokus-bewertet-Teil-2-10317542.html)
26. [Sudoku Hilfe](https://www.nosco.ch/sudoku/de/help.php)
27. [Verbotenes Rechteck Typ 1 - Rätselagentur Simon](https://www.thinkgym.de/r%C3%A4tselarten/sudoku/l%C3%B6sungsstrategien-2/verbotenes-rechteck-typ-1/)
28. [Sudoku-Anleitung Seite 1 von 13 Sudoku-Anleitung Inhalt:](http://www.joerg-buchwitz.de/sudoku/sudoku-anleitung.pdf)
29. [Techniques de Sudoku : du candidat unique au X-Wing](https://www.king-sudoku.fr/article/techniques-resolution-sudoku)
30. [Sudoku difficile : les techniques pour le résoudre](https://ludiblog.com/blog/article/astuces-pour-resoudre-des-sudokus-difficiles/114)
31. [Sudoku online spielen](https://maodi.de/brettspiele/sudoku)
32. [Sudoku Regeln: Der einfachste Einstieg für Anfänger (2026)](https://blog.sudoku-app.de/sudoku-regeln/)
33. [Sudoku bloqué - Forum E-sudoku.fr •](http://forum.e-sudoku.fr/viewtopic.php?f=11&t=9)
34. [Techniques de sudoku expliquées avec de vrais exemples](https://sovagamestudio.com/sudoku/fr/techniques/)
35. [Gratte-ciel](https://sudokuclean.com/fr/tips/skyscraper/)
36. [Sudoku : Turbot Fish » Sudoku Megastar](https://sudoku.megastar.fr/turbot-fish/)
37. [Le meilleur au monde du sudoku : ALS, AIC Chain, Fish, Sue de coq, XY Chain et bien d'autres](http://sudokunew.com/)
38. [Schwertfisch - Rätselagentur Simon](https://www.thinkgym.de/r%C3%A4tselarten/sudoku/l%C3%B6sungsstrategien-3/schwertfisch/)
39. [Sudoku, Logikrätsel und besondere Rätsel - Rätselagentur Simon](https://www.thinkgym.de/)
40. [Sudoku Lösungsstrategien](https://sudokuprofi.de/sudoku-loesungsstrategien)
41. [Sudoku-Anleitung](https://blechtrottel.net/sudoku.html)
42. [Schwere Sudokus lösen](https://sudokuprofi.de/blog/schwere-sudokus-loesen-fortgeschrittene-strategien)
43. [www.sudokumegastar.com • Consulter le sujet - Techniques du Sudoku : TIGRE (CHAINS)](http://forum.sudokumegastar.fr/sensation/forum/viewtopic.php?f=37&t=96)
44. [Sudoku Custom](https://apps.apple.com/ml/app/sudoku-custom-solve-learn/id6740772715?l=fr-FR)
45. [Plan du site » Sudoku Megastar](https://sudoku.megastar.fr/accueil/plan-du-site/)
46. [Sudoku.com - Zahlenspiel‑App](https://apps.apple.com/at/app/sudoku-com-zahlenspiel/id1193508329)
47. [HoDoKu: Benutzerhandbuch (Kapitel 2: Sudokus lösen)](https://hodoku.sourceforge.net/de/docs_play.php)
48. [GitHub - Bartras/sudoku-defi · GitHub](https://github.com/Bartras/sudoku-defi)
49. [Sudoku papier ou en ligne : quelles différences et que choisir ? — Sudoku en ligne](https://jeu-de-sudoku.fr/guides/sudoku-papier-vs-en-ligne)
50. [GitHub - hichamatlas75-del/sudokuonline · GitHub](https://github.com/hichamatlas75-del/sudokuonline)
51. [Sudoku - Rätselspiel-Klassiker](https://play.google.com/pc-store/games/details?id=sudoku.classic.brain.number.puzzle.games&hl=de)
52. [Sudoku](https://play.google.com/store/apps/details?id=com.brainatee.sudoku.classic.puzzle.free&hl=de_CH)
53. [Sudoku gratuit en ligne](https://jeuxdepuzzle.be/sudoku/)
54. [App Sudoku.com - Casse-tête - App Store](https://apps.apple.com/fr/app/sudoku-com-casse-t%C3%AAte/id1193508329)
55. [Sudoku - Sudoku classique](https://apps.apple.com/FR/app/id1442749804)
56. [App Indices Sudoku - App Store](https://apps.apple.com/ch/app/indices-sudoku/id6758233715?l=fr-FR)
57. [One assist group, "unassisted" instead of "clean", optional digit tints by AImenes · Pull Request #43 · AImenes/sudokUI · GitHub](https://github.com/AImenes/sudokUI/pull/43)
58. [HoDoKu: Lsungsstrategien - Uniqueness (Eindeutigkeit)](http://hodoku.sourceforge.net/de/tech_ur.php)
59. [Zahlenspiele mit Microsoft](https://blog.clickomania.ch/2021/05/26/microsoft-sudoku/)
60. [Sudoku Gratuit en Ligne 🧠 - Jeux de Puzzle](https://jeuxen-ligne.fr/jeu/sudoku-gratuit/)
61. [🔢 Sudoku 🔢](https://browserfun.com/fr/tools/game-math-sudoku)
62. [Résolveur de Sudoku](https://rapidtoolset.com/fr/tool/sudoku-solver)
63. [Résolveur de Sudoku](https://sudokuonline.fr/resolveur-sudoku/)
64. [Solveur de Sudoku](https://sudokus.fr/solveur/)
65. [Free Automated Malware Analysis Service - powered by Falcon Sandbox - Viewing online file analysis results for 'hodoku.exe'](https://hybrid-analysis.com/sample/f08f616e4d9b72e90ec3eed33fb31f0ceedfb3de4a4619586dc37309f8b3fad5/66348d2646e7ab9a98010ec9)
66. [GitHub - PseudoFish/Hodoku: Hodoku is a solver/generator/trainer/analyzer for standard sudoku. · GitHub](https://github.com/PseudoFish/Hodoku)
67. [GitHub - wyzelli/HoDoKu: An updated version of HoDoKu in a new repo · GitHub](https://github.com/wyzelli/HoDoKu)
68. [GitHub - zh3305/HoDoKu: HoDoKu 汉化版本 Using for · GitHub](https://github.com/zh3305/HoDoKu)
69. [GitHub - mikeynap/Hodoku: Hodoku with Chaining/Autofill Singles/Auto Toggle Candidates and more! Fork of PseudoFish's Fork.](https://github.com/mikeynap/Hodoku)
