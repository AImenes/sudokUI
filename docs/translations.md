# Translations

sudokUI speaks English, Norwegian (bokmål), Spanish, German and French: the
interface, the hints and every other sentence the engine writes, the Learn
section and the static pages. English is the source everywhere; a missing translation shows
the English, never a blank.

## The interface

- `src/state/settings.ts` holds `lang`. The default is the device
  language when it is one we have (`deviceLang()`), English otherwise. The
  player changes it in Settings, the first row, where each option is
  written in its own language.
- `/nb/`, `/es/`, `/de/` and `/fr/` are the app itself in Norwegian,
  Spanish, German and French: arriving there chooses the language
  (`src/main.tsx`), and while the player is on
  one of them the address follows a change of language, and so does the
  tab's title until the app has named the tab ("sudokUI | 870").
  `/` keeps whatever was chosen. Share and challenge links open in the
  sender's language (`langRoot(t.lang)`: `/`, `/nb/`, `/es/`, `/de/` or `/fr/`).
- A player whose device prefers German or French but who plays in
  another language (everyone on such a device before 1.1.0 kept the
  English it then fell back to) is told once, in that language, that the
  app now speaks it, with a button that switches (`src/ui/LangNews.tsx`,
  `src/content/langNews.ts`, the setting `langNewsSeen`).
- `src/content/i18n.ts` is the translator. Keys are the English text:

  ```ts
  const t = useT();                    // in a component
  const t = translator();              // anywhere else: a store action, a helper
  t('New game')
  t('{n} moves', { n })                // placeholders are {name}
  t(n === 1 ? '{n} cell' : '{n} cells', { n })   // plurals are two keys
  t.tech(tech); t.level(level); t.family(category)   // names, as the guide gives them
  rich(t('Press {key} to pause'), { key: <kbd>P</kbd> })   // elements inside a sentence
  msg('Takes back your last action.')  // declared away from where it is shown;
                                       // translate it there: t(b.text)
  t('Clear||the colour')               // the same English with another meaning
  ```

  Never build a key at run time (`t(\`Use ${x}?\`)`): write the whole
  sentence with a placeholder, so each language can order it its own way.
  Never glue translated pieces into a sentence either; a sentence is one
  key. Two texts that stand with a colon between them are joined by
  `t('{lead}: {note}', { lead, note })`: French sets a no-break space
  before the colon.
- `src/content/locales/ui.<lang>.ts` are the tables, `names.<lang>.ts` the
  technique, band and family names, `engine.<lang>.ts` the engine's
  sentences; `app.<lang>.ts` bundles the three. It is fetched the first
  time its language is used, before the app first renders in it, so
  English players never download it and nothing flickers.
- `<html lang>` follows the setting, for screen readers and hyphenation.

## The engine's sentences

Hints, legends, the walk through a chain, the chain trainer, Check's "why
not": every sentence the engine writes is an English template tagged `tr`
(`src/engine/text.ts`):

```ts
description: tr`Full House: ${cellName(empty)} is the last empty cell in ${unitName(u)}, so it must be ${digit}.`
```

Untranslated, `tr` is exactly the template literal. The table maps the
template with numbered holes, `Full House: {0} is the last empty cell in
{1}, so it must be {2}.`, to the sentence in the other language, holes in
whatever order it needs. Words that change with a value (a plural, rows or
columns) are separate templates chosen in the code, never fragments glued
in, so every language can agree its words. `unitName(u)` names a house
(row 3, rad 3, fila 3, Zeile 3, with no article: the sentence supplies
one; French alone writes la ligne 3, le bloc 5, its three not of one
gender, and `contract` joins de or à to it: du bloc 5), and
`joinAnd` and `listAnd` join lists with the language's "and". Cell names (r1c1) and digits are the same
in every language.

The engine never imports a translation; the app registers the chosen
language's table, and the worker, whose sentences nobody reads, stays
English.

## The Learn section

Everything in the Learn dialog, and the static pages built from it: the
technique guide, the Intuition guide, How to solve, the glossary, the
rating, the kin lines, the landing pages and the Learn interface strings.

- `src/content/learnLocale.ts` defines `LearnLocale`, the whole section in
  one language, and assembles English (`EN`) from the content modules,
  which stay the source of truth. `learnText(lang, locale)` gives one
  accessor for all of it, falling back to English.
- `src/content/locales/nb.ts` and `es.ts` are the translations, keyed like
  `EN`: techniques by key, glossary entries and Intuition sections by id,
  short strings by their English text (`src/content/learnStrings.ts` lists
  every such string; `{name}` marks a placeholder).
- In the app, `useLearnText()` (`src/ui/useLearnText.ts`) loads a locale the
  first time its language is used.
- Glossary links in running text work per language (`glossaryLinks.ts`),
  including Norwegian and Spanish word endings.

## The static pages

Every page exists in all five languages: `/learn/x-wing/`,
`/nb/learn/x-wing/`, `/es/learn/x-wing/`, `/de/learn/x-wing/`,
`/fr/learn/x-wing/`, likewise the index, the Intuition guide, the
glossary, the landing pages and the home page (`/`, `/nb/`, `/es/`,
`/de/`, `/fr/`). Every version names the others with `hreflang` links (English is
`x-default`), carries `<html lang>` and `og:locale`, and has a language line
in its footer; the sitemap lists the alternates too. See `docs/search.md`.

## Tests and tools

- `tests/i18n.test.ts` reads the source with the TypeScript compiler
  (`scripts/i18n-source.ts`): every `t()` / `msg()` key and every `tr`
  template must be in both tables, with the same placeholders, holes,
  numbers, symbols and cell names, and nothing stale; no English that
  people read may be left unwrapped in the interface or the engine.
- `tests/learnLocale.test.ts` does the same for the Learn section.
- `npx vite-node scripts/i18n.ts report --all` lists what is still
  unwrapped, by file and line.
- `npx vite-node scripts/engine-text-corpus.ts` writes every sentence the
  engine produces over a fixed corpus of positions, in any language: it
  proves a change leaves the English untouched, and lists templates a
  translation is missing.

When the English changes, change both languages with it; the tests point
at whatever is missing.

## Style and terminology

The terminology comes from the research brief, `docs/glossary_input.md`
(section 4), and is fixed in the published glossary
(`src/content/locales/nb.ts`, `es.ts`, the `glossary` part): a word the
glossary defines is used exactly as the glossary gives it, everywhere.

**Technique names** stay English, as Norwegian and Spanish solvers write
them (X-Wing, Swordfish, XY-Wing, Skyscraper, Sue de Coq, AIC, Exocet...),
except the ones with an established native name in `names.<lang>.ts`
(Skjult singel, Único oculto, Låste kandidater (pekende), Rectángulo único
tipo 1...). Always use those exact names; in code, `t.tech(tech)`. Never
translate an English technique name word by word.

**Keep as they are**: sudokUI, HoDoKu, Nutella, r1c1 cell names, digits,
keyboard keys and shortcuts (Ctrl+Z, Backspace, the mode keys Z X C V),
emoji and button symbols.

| English | Norsk (bokmål) | Español |
| --- | --- | --- |
| cell | rute | casilla |
| row, column, box | rad, kolonne, boks | fila, columna, caja |
| unit (house) | enhet | unidad |
| digit | tall (the input mode: Siffer) | número (the input mode: Cifra) |
| given | gitt tall | número dado |
| candidate | kandidat | candidato |
| pencil mark | notat | anotación (nota) |
| corner mark / centre mark | hjørnenotat / midtnotat | nota de esquina / nota central |
| auto candidates | autokandidater | candidatos automáticos (button: Autocandidatos) |
| puzzle | oppgave (sudoku where it reads better) | sudoku |
| game (one play) | spill | partida |
| board, grid | brett | tablero (the 9×9 grid as a pattern: cuadrícula) |
| position | stilling | posición |
| step | steg | paso |
| hint | hint (et hint, hintet, hintene) | pista |
| solution | løsning | solución |
| solve (verb) | løse | resolver |
| solver (the engine) | løseren | el resolvedor |
| technique | teknikk | técnica |
| rating (a puzzle's HoDoKu figure, such as 1348) | HoDoKu-vanskelighetsgrad, vanskelighetsgraden (never poengsum, which is a score: the owner, 9 December 2026) | dificultad HoDoKu, la dificultad (never puntuación or puntuar) |
| a level and its rating in a shared line or a title: "Hard (HoDoKu 1148)", since sudokUI has a rating of its own too (24 December 2026) | Vanskelig (HoDoKu 1148) | Difícil (HoDoKu 1148) |
| sudokUI's own rating | sudokUIs egen vanskelighetsgrad | la dificultad propia de sudokUI |
| sudokUI rating (as a name, beside its number) | sudokUI-vanskelighetsgrad | dificultad sudokUI |
| SE rating | SE-vanskelighetsgrad | dificultad SE |
| the player's own rating (Your rating, Personal rating), never the word used for a puzzle's (25 December 2026) | rating, ratingen (Din rating, Personlig rating) | puntuación (Tu puntuación, Puntuación personal) |
| the three ratings side by side: a heading or a sentence may say numbers instead, and never the player's word | tallene | las cifras |
| dial (of New, *Aim for a rating*) | skiven | el dial |
| gauge (in the top bar, HoDoKu's alone), never the dial's word (28 December 2026) | måleren (Vis måler for vanskelighetsgrad) | el indicador (Mostrar el indicador de dificultad) |
| the nine titles, names of a rank and not of the player, so in the one form chess uses for its titles | Novise, Lærling, Speider, Ridder, Taktiker, Strateg, Ekspert, Mester, Stormester | Principiante, Aprendiz, Explorador, Caballero, Táctico, Estratega, Experto, Maestro, Gran maestro |
| You, the page with the player's own progress; its name stands in every sentence that names it, and it is never the word for the player (25 December 2026) | Min side (til du lukker Min side) | Mi espacio, in «» in a sentence (hasta que cierres «Mi espacio») |
| progress (the player's own) | fremgang | progreso |
| copy (the file with the player's progress), and its page Back up and restore | kopi; Sikkerhetskopi | copia; Copia de seguridad |
| bring in (a copy) / take it out again | hente inn / ta ut igjen | importar / quitar |
| S collection / S puzzles | S-samlingen / S-oppgaver | Colección S / sudokus con forma de S |
| preview (of sudokUI's own rating) | forhåndsversjon | versión preliminar |
| path cost (the developer figure, never called a rating) | stikostnad | coste de la ruta |
| score (a technique's or a step's) | poeng | puntos, puntuación |
| difficulty band (the level) | nivå (vanskelighetsnivå where it stands alone); never vanskelighetsgrad beside the HoDoKu figure | nivel (nivel de dificultad where it stands alone); never dificultad beside the HoDoKu figure |
| assisted / unassisted | med hjelp / uten hjelp | con ayuda / sin ayuda |
| practice | øving (verb: øve) | práctica (verb: practicar) |
| strong / weak link | sterk / svak lenke | enlace fuerte / débil |
| chain, loop | kjede, sløyfe | cadena, bucle |
| conjugate pair | konjugert par | par conjugado |
| bivalue cell | toverdirute | casilla bivalor |
| deadly pattern | dødelig mønster | patrón mortal |
| fish, fin | fisk, finne | pez, aleta |
| colouring | fargelegging | coloreado |
| daily puzzle | dagens oppgave (several, or one of any day: dagsoppgaver, en dagsoppgave) | el sudoku del día (several: los sudokus del día) |
| streak | dager på rad | racha |
| settings | innstillinger | ajustes |
| tap / hold / drag / click / press | trykk på / hold inne / dra / klikk / trykk | toca / mantén pulsado / arrastra / haz clic / pulsa |

**Long words** are written whole in the tables, never with a soft hyphen
(U+00AD). "Vanskelighetsgrad" is wider than a 320 px phone's column at
200%, so the screen gives it soft hyphens at its syllables where a reader
sees it (`src/content/softHyphens.ts`: every static page's text, the
rating page's words its scripts show, its picture's link and why it
could not rate among them, the Import dialog's "Rating…", and the app's
narrow places), and
both stylesheets let them break the word only
below 360 px (a page's 32 px heading, and Learn's tab row of five tabs
side by side: below 480 px). A title, a description, structured data, a tooltip, a screen
reader's name for a control (a link or button whose shown words have
them is named by its plain words, in an aria-label), the words a dialog
is described by or the rating page's quiet line for a screen reader keep
the plain word, and a page's script holds none (the rating page's script
writes them as escapes). The rating page's alert line, why it could not
rate, is read out as it is shown. Other long words are given them where
a 160 px column has shown it cannot hold them (the list is in
`softHyphens.ts`).
`tests/softHyphens.test.ts` holds the tables and the pages to this.

**A heading's long words.** A big heading on that zoomed phone cut every
long word wherever its line ended. A page's headings therefore step down
in size under 360 px (20, 18 and 17 px at 160 px for the 32, 21 and 18 px
of a phone), a dialog's title is 14 px there, and a word still wider than
its line is listed in `softHyphens.ts` (`HEADING_WORDS`: "rect·an·gle",
"grunn·leg·gende", "sub·con·jun·tos"), as it is written in a heading, with
the places it may break. Such a word gets its soft hyphens in a heading
only (a page's h1 to h3; in the app through `src/ui/headingWords.tsx`: a
dialog's title, the help's parts and captions, the New game menu's Aim
heading), and there it stands in a box of its own (`.lw`), so it goes to
the next line whole where it fits one and breaks, at a syllable and with a
hyphen, only where it is wider than the line. A new heading with a long
word in any of the three languages: `tests/e2e/headings.spec.ts` reads
every page of the sitemap and every dialog at 160 px and fails with the
word to add to the list. What names a heading's control or part for a
screen reader keeps the plain words, as above.

Buttons are quoted as the app labels them, in that language: Hint, Sjekk,
Steg, Skann, Hjelp, Autokandidater, Fyll kandidater; Pista, Revisar, Pasos,
Explorar, Ayuda, Autocandidatos, Rellenar candidatos. (Spanish Explorar is
the Scan button, which lists every technique in a position; scanning a
photo is escanear.) The levels are Lett, Middels, Vanskelig, Urettferdig,
Ekstrem and Fácil, Medio, Difícil, Injusto, Extremo; the picks inside them
Nybegynner, Mareritt and Principiante, Pesadilla.

**Norwegian**: bokmål in its moderate, everyday forms, as `nb.ts` writes
it (boksen, ruten, tallet, kandidatene); address the player as "du";
sentence case in titles and buttons ("Nytt spill", not "Nytt Spill");
quotation marks «». Prefer plain verbs to nouns ("Sjekk brettet", not
"Utfør sjekking"). "Løsning" is the solution; for the act of solving
write "løse" or rephrase.

**Spanish**: neutral European Spanish, as `es.ts` writes it (casilla,
Revisar, ajustes); address the player as "tú" (Elige, Toca, Pulsa);
sentence case; opening ¿ and ¡; quotation marks «». Avoid regionalisms.
English technique names are masculine, as the glossary uses them (el
X-Wing, el Swordfish, un XY-Wing); native names keep their own gender (el
rectángulo único, los candidatos bloqueados).

**Both**: say what the English says, no more and no less: the hints teach,
and a learner who trusts a sentence must never be led to a wrong deduction.
Keep sentences as short as the English; labels on phone-sized buttons must
stay short (one or two words). No em or en dashes as punctuation (house
style), no exclamation marks in teaching text. A fragment the code glues
to other text keeps its leading or trailing space.

**Search**: the static pages and the home pages are what people find. Their
titles (about 60 characters) and descriptions (about 155) use the words
people actually search for in that language, naturally, once each:
Norwegian "sudoku", "gratis", "på nett", "spill sudoku", "løse sudoku",
"sudokuløser", "dagens sudoku", "vanskelighetsgrad", "teknikker"; Spanish
"sudoku", "gratis", "online", "jugar al sudoku", "resolver sudoku",
"sudoku diario", "nivel de dificultad", "técnicas". Never stuff keywords;
a title is a sentence a person would click.

## German and French

German (`de`) and French (`fr`) follow the same machinery as Norwegian and
Spanish: `ui.<lang>.ts`, `engine.<lang>.ts`, `names.<lang>.ts`,
`app.<lang>.ts` and the Learn section `<lang>.ts`, the app at `/de/` and
`/fr/`, and every static page under them. The research behind the words is
`docs/glossary_de_fr.md` (the German and French counterpart of
`docs/glossary_input.md`); what follows is what the tables settled on.
Where this section and the brief differ, this section is what ships.

**Technique names.** German keeps HoDoKu's English names for everything
from the Intersections on, as HoDoKu's German guide does ("Die originalen
englischen Bezeichnungen ... werden beibehalten"), and translates only the
Singles and the Subsets (Nackter Single, Versteckter Single, Nacktes Paar,
Versteckter Dreier ...), the Locked Pair and Triple (Gesperrtes Paar,
Gesperrter Dreier) and the type word of the rectangles (Unique Rectangle
Typ 1). HoDoKu's German glosses (Schwertfisch, Wolkenkratzer, Einerkette,
Zwangskette ...) may stand once in brackets on a technique's guide page,
never as the label. French translates more: Singleton nu, Singleton caché,
Candidats verrouillés (pointage / réclamation), Paire nue, Triplet caché,
Gratte-ciel, Cerf-volant, Rectangle vide, Rectangle unique type 1, Coloriage
simple, Chaîne X, Chaîne XY, Chaîne forcée, Force brute; fish, wings, BUG,
ALS and Sue de Coq stay English (X-Wing à aileron, Swordfish sashimi).
Chute Remote Pair stays English in French: the brief's "Paire distante de
bande" would name only the band, and a chute is a band or a stack. The
exact names are `names.de.ts` and `names.fr.ts`; in code, `t.tech(tech)`.

**The levels** are HoDoKu's German ones, Leicht, Mittel, Schwer, Unfair,
Extrem, with the picks Anfänger and Albtraum; in French Facile, Moyen,
Difficile, Diabolique, Extrême, with Débutant and Cauchemar ("Injuste"
reads as a complaint, not a level).

| English | Deutsch | Français |
| --- | --- | --- |
| cell | Feld (never Zelle) | case (never cellule) |
| row, column, box | Zeile, Spalte, Block (pl. Blöcke) | ligne, colonne, bloc (never boîte, région) |
| unit (house) | Einheit | unité |
| band, stack, chute | Band, Turm, Schacht | bande, pile, bande ou pile |
| digit | Ziffer (never Zahl in teaching text; the input mode: Ziffer) | chiffre (never numéro, nombre; the input mode: Chiffre) |
| given | Vorgabe (never Hinweis) | chiffre donné (never indice) |
| candidate | Kandidat | candidat |
| pencil mark | Notiz | note |
| corner mark / centre mark | Ecknotiz / Mittelnotiz | note en coin / note au centre |
| auto candidates | Auto-Kandidaten | candidats automatiques (button: Candidats auto) |
| puzzle | Sudoku (das Sudoku, die Sudokus) | grille |
| game (one play) | Spiel | partie |
| board, grid | Spielfeld (the 9×9 grid as a pattern: Gitter) | grille |
| position | Position | position |
| step | Schritt | étape |
| hint | Hinweis | indice |
| solution | Lösung | solution |
| solve (verb) | lösen | résoudre |
| solver (the engine) | der Löser | le solveur |
| technique | Technik | technique |
| rating (a puzzle's HoDoKu figure, such as 1348) | HoDoKu-Bewertung, die Bewertung (never Schwierigkeitsgrad or Stufe beside the figure) | difficulté HoDoKu, la difficulté (never note alone: a note is a pencil mark) |
| a level and its rating in a shared line or a title: "Hard (HoDoKu 1148)", since sudokUI has a rating of its own too (24 December 2026) | Schwer (HoDoKu 1148) | Difficile (HoDoKu 1148) |
| sudokUI's own rating | die eigene Bewertung von sudokUI | la difficulté propre à sudokUI |
| sudokUI rating (as a name, beside its number) | sudokUI-Bewertung | difficulté sudokUI |
| SE rating | SE-Bewertung | difficulté SE |
| the player's own rating (Your rating, Personal rating), never the word used for a puzzle's (25 December 2026) | Wertung (Deine Wertung, Persönliche Wertung) | cote (Votre cote, Cote personnelle) |
| the three ratings side by side: a heading or a sentence may say numbers instead, and never the player's word | die Bewertungen, die Zahlen (never Werte) | les nombres (never évaluations) |
| dial (of New, *Aim for a rating*) | die Skala | le cadran |
| gauge (in the top bar, HoDoKu's alone), never the dial's word (28 December 2026) | die Anzeige (Bewertungsanzeige einblenden) | la jauge (Afficher la jauge de difficulté) |
| the nine titles, names of a rank and not of the player, so in the one form chess uses for its titles | Neuling, Lehrling, Späher, Ritter, Taktiker, Stratege, Experte, Meister, Großmeister | Novice, Apprenti, Éclaireur, Chevalier, Tacticien, Stratège, Expert, Maître, Grand maître |
| You (the page with the player's own progress; a page is named as it speaks to the player, and stands in quotation marks inside a sentence) | Du (unter „Du“) | Vous (dans « Vous ») |
| progress (all that You shows, also where a line about a copy says history) | Fortschritt | progression |
| records (solves, times and counts together; a best time is still a record) | Statistik (a best time: Bestzeit, Rekord) | statistiques (a best time: meilleur temps, record) |
| copy (the file with the progress); back up and restore | Kopie; sichern und wiederherstellen (as a noun: Sicherung) | copie; sauvegarder et restaurer (as a noun: sauvegarde) |
| bring in / take out again (a copy) | einlesen / rückgängig machen (never importieren: that is a puzzle) | importer / annuler l’importation |
| S collection, S puzzles | S-Sammlung, S-Rätsel | Collection S, grilles en S |
| preview (of sudokUI's own rating) | Vorabversion | version préliminaire |
| path cost (the developer figure, never called a rating) | Wegkosten | coût du chemin |
| score (a technique's or a step's) | Punkte | points |
| difficulty band (the level) | Stufe (Schwierigkeitsstufe where it stands alone) | niveau (niveau de difficulté where it stands alone) |
| assisted / unassisted | mit Hilfe / ohne Hilfe | avec aide / sans aide |
| practice | Übung (verb: üben) | entraînement (verb: s’entraîner) |
| strong / weak link | Strong Link / Weak Link (der) | lien fort / lien faible |
| chain, loop | Kette, Schleife | chaîne, boucle |
| conjugate pair | Conjugate Pair (das) | paire conjuguée |
| bivalue cell | bivalentes Feld | case bivaluée |
| peer, cells see each other | Partner; sehen einander | voisin; les cases se voient |
| deadly pattern | tödliches Muster | motif mortel |
| fish, fin | Fisch, Flosse | poisson, aileron |
| almost locked set | ALS (fast gesperrte Menge, once as a gloss) | ALS (ensemble presque verrouillé, once as a gloss) |
| colouring | Färben | coloriage |
| daily puzzle | das Sudoku des Tages | la grille du jour |
| streak | Serie | série |
| settings | Einstellungen | paramètres |
| tap / hold / drag / click / press | tippe auf / halte gedrückt / ziehe / klicke / drücke | touchez / maintenez appuyé / faites glisser / cliquez sur / appuyez sur |

**Buttons**, quoted as the app labels them: New → Neu / Nouveau, Practice →
Üben / S’entraîner, Import → Importieren / Importer, Share → Teilen /
Partager, Restart → Neu starten / Recommencer, Digit / Corner / Centre /
Colour → Ziffer / Ecke / Mitte / Farbe and Chiffre / Coin / Centre /
Couleur, Undo / Redo → Rückgängig / Wiederholen and Annuler / Rétablir,
Erase → Löschen / Effacer, Swap → Tauschen / Échanger, Hint → Hinweis /
Indice, Check → Prüfen / Vérifier, Steps → Schritte / Étapes, Scan (every
technique in a position; a photo is scannen / scanner) → Analyse /
Analyser, Auto candidates → Auto-Kandidaten / Candidats auto, Fill
candidates → Kandidaten eintragen / Remplir les candidats, Assist (the box)
→ Hilfen / Aides, Chain → Kette / Chaîne, Walk through it → Schritt für
Schritt / Pas à pas, Build a chain → Kette bauen / Construire une chaîne,
Apply step → Schritt anwenden / Appliquer l’étape, Done → Fertig /
Terminé, Learn → Lernen / Apprendre, Theory → Theorie / Théorie,
Techniques → Techniken / Techniques, How to solve → Anleitung / Comment
résoudre, Glossary → Glossar / Glossaire, HoDoKu rating →
HoDoKu-Bewertung / Difficulté HoDoKu, Settings → Einstellungen /
Paramètres, New game → Neues Spiel / Nouvelle partie.

**German**: standard German (de-DE, with ß); address the player as "du",
lower case; imperatives ("Tippe auf ein Feld"); nouns capitalised, and a
translated technique name is a fixed term whose adjective is capitalised
and inflected ("einen Versteckten Single", "zwei Nackte Paare"); English
names keep their spelling exactly. Loanwords take the gender of their
German head noun: der X-Wing, der Swordfish, der Skyscraper, der Single;
das Unique Rectangle, das Empty Rectangle, das Full House, das BUG+1; die
X-Chain, die AIC, die Nice Loop, die Forcing Chain, die Death Blossom.
Compounds with an English name take hyphens (X-Wing-Muster), or rephrase
("das Muster des X-Wings"). Quotation marks „…“; decimal comma; thousands
with a dot (1.600), but not in a rating or points (below).

**French**: address the player as "vous"; buttons in the infinitive
("Vérifier"); sentence case; a technique name is lower case in running
text ("un singleton caché") and English names keep their capitals ("le
X-Wing", never "l’X-Wing"; English names are invariable in the plural).
Typography of France: a narrow no-break space (U+202F) before ; ! ? and
inside « », a no-break space (U+00A0) before : and between a number and
its noun where a break would hurt; the apostrophe is ’. Decimal comma;
thousands with a narrow no-break space (1 600), but not in a rating or
points.

**Ratings and points**: the digits alone, in every language, English too:
1730, 3000+, 10000 points. No comma, dot or space (the owner's decision of
24 December 2026; `src/content/points.ts`). Counts, such as 12,472 puzzles,
keep the language's own way.

**Search**: German "Sudoku", "kostenlos", "online spielen", "Sudoku
lösen", "Sudoku Löser", "Sudoku des Tages", "Schwierigkeit",
"Lösungsstrategien"; French "sudoku", "gratuit", "en ligne", "jouer au
sudoku", "résoudre un sudoku", "solveur", "grille du jour", "niveau de
difficulté", "techniques".
