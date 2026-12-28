// German text of the Learn section: the glossary, the technique guide, the
// Intuition guide, How to solve, the rating, the landing pages and the
// interface strings. Keyed exactly like EN in ../learnLocale.ts; the
// terminology follows docs/translations.md (German and French) and
// docs/glossary_de_fr.md. tests/learnLocale.test.ts checks that every piece
// is here, in house style, with its placeholders and numbers.
import type { LearnLocale } from '../learnLocale';
import { COUNTS } from '../landing';
import { techNames, levels, categoryLabels } from './names.de';

const de: LearnLocale = {
  "techNames": techNames,
  "techDocs": {
    "FULL_HOUSE": {
      "what": "In einer Zeile, Spalte oder einem Block sind acht der neun Felder gefüllt, sodass genau ein leeres Feld übrig bleibt.",
      "why": "Eine Einheit muss jede Ziffer von 1 bis 9 genau einmal enthalten, also kommt die eine Ziffer, die in den acht gefüllten Feldern fehlt, in das leere Feld.",
      "spot": "Suche eine Zeile, Spalte oder einen Block mit acht eingetragenen Ziffern und finde heraus, welche Ziffer von 1 bis 9 fehlt."
    },
    "NAKED_SINGLE": {
      "what": "Ein leeres Feld hat nur noch genau einen Kandidaten, denn jede andere Ziffer ist für dieses Feld ausgeschlossen.",
      "why": "Jedes Feld muss eine Ziffer enthalten, und hier sind acht der neun ausgeschlossen, also wird der eine verbleibende Kandidat in das Feld gesetzt.",
      "spot": "Suche leere Felder, deren Zeile, Spalte und Block zusammen schon viele verschiedene Ziffern zeigen, und prüfe, ob nur noch eine Ziffer übrig ist."
    },
    "HIDDEN_SINGLE": {
      "what": "In einer Zeile, Spalte oder einem Block ist eine Ziffer X in genau einem Feld Kandidat, egal welche anderen Kandidaten dieses Feld hat.",
      "why": "Jede Einheit muss X einmal enthalten, und in dieser Einheit kann nur noch ein Feld X aufnehmen, also wird X in dieses Feld gesetzt.",
      "spot": "Nimm eine Ziffer nach der anderen, schließe jedes Feld aus, das diese Ziffer schon gesetzt sieht, und suche eine Einheit mit nur einem verbleibenden Platz."
    },
    "LOCKED_PAIR": {
      "what": "Zwei Felder im selben Block und in derselben Zeile oder Spalte sind beide bivalente Felder mit denselben zwei Kandidaten X und Y.",
      "why": "Diese zwei Felder müssen X und Y in irgendeiner Reihenfolge aufnehmen, also kann kein anderes Feld, das beide sieht, eine der beiden Ziffern enthalten. X und Y werden aus allen anderen Feldern des Blocks und der gemeinsamen Zeile oder Spalte gestrichen.",
      "spot": "Wenn zwei bivalente Felder in einem Block dieselben Kandidaten haben und eine Zeile oder Spalte teilen, suche diese Ziffern im Rest beider Einheiten."
    },
    "LOCKED_TRIPLE": {
      "what": "Drei leere Felder in einem Block, die auch eine Zeile oder Spalte teilen, enthalten zusammen nur die Kandidaten X, Y und Z, auch wenn kein Feld alle drei braucht.",
      "why": "Drei Felder, die einander alle sehen, brauchen drei verschiedene Ziffern, und nur X, Y und Z sind verfügbar, also werden alle drei dort verbraucht. X, Y und Z werden aus allen anderen Feldern des Blocks und dieser Zeile oder Spalte gestrichen.",
      "spot": "Prüfe die drei Felder, in denen ein Block eine Zeile oder Spalte kreuzt: Alle müssen leer sein und zusammen nur drei verschiedene Ziffern als Kandidaten haben."
    },
    "LOCKED_CANDIDATES_1": {
      "what": "Innerhalb eines Blocks liegen alle Kandidaten einer Ziffer X in derselben Zeile oder derselben Spalte, in zwei oder drei Feldern.",
      "why": "Der Block muss X enthalten, und jeder Platz dafür liegt in einer Zeile oder Spalte, also muss das X dieser Zeile oder Spalte im Block liegen. X wird aus den Feldern dieser Zeile oder Spalte außerhalb des Blocks gestrichen.",
      "spot": "Geh einen Block Ziffer für Ziffer durch: Wenn alle Kandidaten einer Ziffer in einer Zeile oder Spalte liegen, verfolge diese Zeile oder Spalte über den Block hinaus."
    },
    "LOCKED_CANDIDATES_2": {
      "what": "Innerhalb einer Zeile oder Spalte liegen alle Kandidaten einer Ziffer X im selben Block, in zwei oder drei Feldern.",
      "why": "Die Zeile oder Spalte muss X enthalten, und jeder Platz dafür liegt in einem Block, also muss das X dieses Blocks in dieser Zeile oder Spalte liegen. X wird aus den Feldern des Blocks außerhalb dieser Zeile oder Spalte gestrichen.",
      "spot": "Geh eine Zeile oder Spalte Ziffer für Ziffer durch: Wenn alle Kandidaten einer Ziffer in einen Block fallen, prüfe den Rest dieses Blocks."
    },
    "NAKED_PAIR": {
      "what": "Zwei Felder derselben Einheit, die jeweils genau dieselben zwei Kandidaten X und Y haben und sonst keine.",
      "why": "Ein Feld muss X und das andere Y aufnehmen, in beliebiger Reihenfolge, also kann keine der beiden Ziffern sonst irgendwo in einer Einheit stehen, die beide Felder enthält. Streiche X und Y aus allen anderen Feldern jeder solchen Einheit.",
      "spot": "Finde zwei bivalente Felder, die einander sehen und dieselben zwei Ziffern zeigen, und suche diese Ziffern im Rest jeder Einheit, die sie teilen."
    },
    "NAKED_TRIPLE": {
      "what": "Drei leere Felder derselben Einheit, deren Kandidaten zusammengenommen genau drei Ziffern X, Y und Z sind, auch wenn kein einzelnes Feld alle drei haben muss.",
      "why": "Drei Felder einer Einheit brauchen drei verschiedene Ziffern, und nur X, Y und Z sind verfügbar, also verbrauchen diese Felder alle drei. Streiche X, Y und Z aus allen anderen Feldern jeder Einheit, die alle drei Felder enthält.",
      "spot": "Sammle in einer Einheit die Felder mit nur zwei oder drei Kandidaten und prüfe, ob drei davon zusammen nur drei Ziffern haben."
    },
    "HIDDEN_PAIR": {
      "what": "Zwei Ziffern X und Y, die in einer Einheit beide noch fehlen und deren einzige Plätze in dieser Einheit dieselben zwei Felder sind.",
      "why": "Die Einheit braucht sowohl X als auch Y, und nur diese zwei Felder können sie aufnehmen, also muss ein Feld X und das andere Y sein. Streiche in beiden Feldern alle Kandidaten außer X und Y.",
      "spot": "Geh eine Einheit Ziffer für Ziffer durch, merke dir, wo jede stehen kann, und achte auf zwei Ziffern, die auf dieselben zwei Felder beschränkt sind."
    },
    "HIDDEN_TRIPLE": {
      "what": "Drei Ziffern, die in einer Einheit alle noch fehlen und deren Plätze in dieser Einheit in dieselben drei Felder fallen, auch wenn eine Ziffer nicht in allen dreien vorkommen muss.",
      "why": "Die Einheit braucht alle drei Ziffern in drei verschiedenen Feldern, und nur diese drei Felder können sie aufnehmen, also füllen die Ziffern alle drei Felder. Streiche in den drei Feldern alle Kandidaten außer diesen drei Ziffern.",
      "spot": "Liste für jede fehlende Ziffer einer Einheit ihre möglichen Felder auf und suche drei Ziffern, deren Listen zusammen nur drei Felder nennen."
    },
    "NAKED_QUADRUPLE": {
      "what": "Vier leere Felder derselben Einheit, deren Kandidaten zusammengenommen genau vier Ziffern sind, auch wenn kein einzelnes Feld alle vier haben muss.",
      "why": "Vier Felder einer Einheit brauchen vier verschiedene Ziffern, und nur diese vier sind verfügbar, also verbrauchen die Felder alle davon. Streiche die vier Ziffern aus allen anderen Feldern dieser Einheit.",
      "spot": "Suche in einer Einheit mit vielen leeren Feldern vier Felder, deren Kandidaten nie über dieselben vier Ziffern hinausgehen."
    },
    "HIDDEN_QUADRUPLE": {
      "what": "Vier Ziffern, die in einer Einheit alle noch fehlen und deren Plätze in dieser Einheit in dieselben vier Felder fallen, auch wenn eine Ziffer nicht in allen vieren vorkommen muss.",
      "why": "Die Einheit braucht alle vier Ziffern in vier verschiedenen Feldern, und nur diese vier Felder können sie aufnehmen, also füllen die Ziffern alle vier Felder. Streiche in den vier Feldern alle Kandidaten außer diesen vier Ziffern.",
      "spot": "Finde in einer Einheit mit vielen leeren Feldern Ziffern mit höchstens vier Plätzen und prüfe, ob vier davon in dieselben vier Felder passen."
    },
    "X_WING": {
      "what": "Die Ziffer X hat in jeder von zwei Zeilen genau zwei Kandidaten, und alle vier liegen in denselben zwei Spalten, oder ebenso mit Zeilen und Spalten vertauscht.",
      "why": "Jede Zeile setzt X in eine der beiden Spalten, und die zwei Zeilen können keine Spalte teilen, also bekommt jede Spalte ihr X aus diesen vier Feldern. Streiche X aus allen anderen Feldern dieser Spalten, bei der vertauschten Form aus denen dieser Zeilen.",
      "spot": "Filtere nach einer Ziffer und suche zwei Zeilen oder zwei Spalten, deren einzige zwei Kandidaten die Ecken eines Rechtecks bilden."
    },
    "SWORDFISH": {
      "what": "Die Ziffer X hat in jeder von drei Zeilen zwei oder drei Kandidaten, die alle in denselben drei Spalten liegen, oder ebenso mit Zeilen und Spalten vertauscht.",
      "why": "Jede der drei Zeilen setzt X in eine andere der drei Spalten, also bekommen alle drei Spalten ihr X aus diesen Zeilen. Streiche X aus allen anderen Feldern dieser Spalten, bei der vertauschten Form aus denen dieser Zeilen.",
      "spot": "Filtere nach einer Ziffer und finde drei Zeilen, deren Kandidaten zusammen nur drei Spalten abdecken: Eine Zeile darf nur zwei davon nutzen."
    },
    "JELLYFISH": {
      "what": "Die Ziffer X hat in jeder von vier Zeilen zwei bis vier Kandidaten, die alle in denselben vier Spalten liegen, oder ebenso mit Zeilen und Spalten vertauscht.",
      "why": "Jede der vier Zeilen setzt X in eine andere der vier Spalten, also bekommen alle vier Spalten ihr X aus diesen Zeilen. Streiche X aus allen anderen Feldern dieser Spalten, bei der vertauschten Form aus denen dieser Zeilen.",
      "spot": "Filtere nach einer Ziffer und finde vier Zeilen, deren Kandidaten zusammen nur vier Spalten abdecken: Eine Zeile darf nur zwei davon nutzen."
    },
    "SQUIRMBAG": {
      "what": "Die Ziffer X hat in jeder von fünf Zeilen zwei bis fünf Kandidaten, die alle in denselben fünf Spalten liegen, oder ebenso mit Zeilen und Spalten vertauscht.",
      "why": "Jede der fünf Zeilen setzt X in eine andere der fünf Spalten, also bekommen alle fünf Spalten ihr X aus diesen Zeilen. Streiche X aus allen anderen Feldern dieser Spalten, bei der vertauschten Form aus denen dieser Zeilen.",
      "spot": "Sieh dir die Spalten außerhalb des Musters an: Höchstens vier brauchen noch X, und sie bilden kleinere Fische oder Singles mit denselben Eliminierungen."
    },
    "WHALE": {
      "what": "Die Ziffer X hat in jeder von sechs Zeilen zwei bis sechs Kandidaten, die alle in denselben sechs Spalten liegen, oder ebenso mit Zeilen und Spalten vertauscht.",
      "why": "Jede der sechs Zeilen setzt X in eine andere der sechs Spalten, also bekommen alle sechs Spalten ihr X aus diesen Zeilen. Streiche X aus allen anderen Feldern dieser Spalten, bei der vertauschten Form aus denen dieser Zeilen.",
      "spot": "Sieh dir die Spalten außerhalb des Musters an: Höchstens drei brauchen noch X, und sie bilden kleinere Fische oder Singles mit denselben Eliminierungen."
    },
    "LEVIATHAN": {
      "what": "Die Ziffer X hat in jeder von sieben Zeilen zwei bis sieben Kandidaten, die alle in denselben sieben Spalten liegen, oder ebenso mit Zeilen und Spalten vertauscht.",
      "why": "Jede der sieben Zeilen setzt X in eine andere der sieben Spalten, also bekommen alle sieben Spalten ihr X aus diesen Zeilen. Streiche X aus allen anderen Feldern dieser Spalten, bei der vertauschten Form aus denen dieser Zeilen.",
      "spot": "Sieh dir die Spalten außerhalb des Musters an: Höchstens zwei brauchen noch X, und sie bilden einen X-Wing oder Singles mit denselben Eliminierungen."
    },
    "REMOTE_PAIR": {
      "what": "Eine Kette aus mindestens vier bivalenten Feldern, die alle dieselben zwei Kandidaten X und Y haben, wobei jedes Feld das nächste sieht.",
      "why": "Benachbarte Kettenfelder müssen sich unterscheiden, also wechselt die Kette zwischen X und Y ab. Ein Feld außerhalb der Kette, das zwei Kettenfelder sieht, die eine ungerade Anzahl von Schritten auseinanderliegen, sieht ein X und ein Y, also werden X und Y dort beide gestrichen.",
      "spot": "Finde vier oder mehr bivalente Felder mit denselben zwei Kandidaten, verbinde die, die einander sehen, und färbe die Kette abwechselnd."
    },
    "CHUTE_REMOTE_PAIR": {
      "what": "Zwei bivalente Felder, beide mit X und Y, in einem Schacht (drei Blöcke neben- oder untereinander), die einander nicht sehen, wobei die drei Schachtfelder, die keines davon sehen, kein X enthalten, weder gesetzt noch als Kandidat.",
      "why": "Der Block mit diesen drei Feldern muss sein X in der Zeile oder Spalte eines der Paarfelder haben, und dieses Feld wird dadurch Y. Y wird aus jedem Feld gestrichen, das beide Paarfelder sieht, und ebenso X, wenn die drei Felder auch kein Y enthalten.",
      "spot": "Durchsuche jeden Schacht nach zwei gleichen bivalenten Feldern ohne gemeinsame Einheit und prüfe dann die drei Schachtfelder, die keines davon sehen, nacheinander auf X und Y."
    },
    "BUG_PLUS_1": {
      "what": "Alle ungelösten Felder sind bivalent, bis auf eines mit drei Kandidaten, und jeder Kandidat kommt in einer Einheit genau zweimal vor, außer X, das in jeder Einheit dieses Felds dreimal vorkommt.",
      "why": "Ohne X in diesem Feld bestünde das Gitter nur aus bivalenten Feldern mit jedem Kandidaten zweimal pro Einheit, also hätte jede Lösung einen Zwilling, der in jedem Feld den anderen Kandidaten nimmt. Unter der Annahme, dass das Sudoku genau eine Lösung hat, wird X in dieses Feld gesetzt.",
      "spot": "Streiche X dort probeweise und prüfe, ob jedes ungelöste Feld zwei Kandidaten und jede fehlende Ziffer in jeder Zeile, jeder Spalte und jedem Block zwei Plätze hat."
    },
    "SKYSCRAPER": {
      "what": "Zwei Zeilen (oder Spalten) enthalten je ein Conjugate Pair für die Ziffer X; je ein Ende der beiden liegt in derselben Spalte (oder Zeile), und die anderen Enden sehen einander nicht.",
      "why": "Die zwei Enden in derselben Spalte (oder Zeile) können nicht beide X sein, also muss mindestens eines der beiden anderen Enden X sein. X wird aus jedem Feld außerhalb des Musters gestrichen, das diese beiden Enden sieht.",
      "spot": "Wähle eine Ziffer, finde zwei Zeilen, in denen sie genau zwei Plätze hat, und prüfe, ob zwei dieser Plätze in derselben Spalte liegen."
    },
    "TWO_STRING_KITE": {
      "what": "Eine Zeile und eine Spalte enthalten je ein Conjugate Pair für X, auf vier verschiedenen Feldern; je ein Ende der beiden liegt in einem gemeinsamen Block, und die anderen sehen einander nicht.",
      "why": "Die zwei Enden im gemeinsamen Block können nicht beide X sein, also muss mindestens eines der beiden anderen Enden X sein. X wird aus jedem Feld außerhalb des Musters gestrichen, das diese beiden Enden sieht.",
      "spot": "Finde einen Block, in dem ein Conjugate Pair einer Zeile und eines einer Spalte je ein Ende haben, und prüfe das Feld, das beide fernen Enden sieht."
    },
    "TURBOT_FISH": {
      "what": "Die Ziffer X bildet zwei Conjugate Pairs auf vier verschiedenen Feldern; ein Ende des einen Paars sieht ein Ende des anderen, und die übrigen Enden sehen einander nicht.",
      "why": "Die zwei Enden, die einander sehen, können nicht beide X sein, also muss mindestens eines der übrigen Enden X sein. X wird aus jedem Feld außerhalb des Musters gestrichen, das beide übrigen Enden sieht.",
      "spot": "Skyscraper und 2-String Kite sind Sonderfälle; suche sonst nach Formen, bei denen mindestens eines der Conjugate Pairs in einem Block liegt."
    },
    "EMPTY_RECTANGLE": {
      "what": "Alle Kandidaten X in einem Block liegen in Zeile R oder Spalte C, und eine Spalte außerhalb enthält ein Conjugate Pair für X mit einem Ende in R.",
      "why": "Setzt das Paar X in R, muss X im Block in C stehen. Andernfalls steht X am anderen Ende des Paars, also streichst du X in beiden Fällen dort, wo die Zeile dieses anderen Endes außerhalb des Blocks auf C trifft.",
      "spot": "Suche X auf beiden Armen des Kreuzes und vertausche bei einem Conjugate Pair in einer Zeile durchgehend Zeilen und Spalten."
    },
    "W_WING": {
      "what": "Zwei bivalente Felder, beide mit den Kandidaten X und Z, sehen einander nicht; ein Conjugate Pair für X hat ein Ende, das das erste sieht, und eines, das das zweite sieht.",
      "why": "Ein Ende des Conjugate Pairs muss X sein, also verliert das bivalente Feld, das es sieht, X und wird Z. Mindestens ein bivalentes Feld ist also Z, darum wird Z aus jedem Feld außerhalb des Musters gestrichen, das beide bivalenten Felder sieht.",
      "spot": "Finde zwei gleiche bivalente Felder, die einander nicht sehen, und suche dann ein Conjugate Pair auf einer ihrer Ziffern, das sie verbindet."
    },
    "XY_WING": {
      "what": "Ein bivalentes Pivotfeld mit den Kandidaten X und Y sieht zwei bivalente Zangenfelder, eines mit den Kandidaten X und Z, das andere mit den Kandidaten Y und Z.",
      "why": "Ist das Pivotfeld X, wird das Zangenfeld mit X zu Z; ist das Pivotfeld Y, wird das Zangenfeld mit Y zu Z. Mindestens ein Zangenfeld ist also Z, darum wird Z aus jedem anderen Feld gestrichen, das beide Zangenfelder sieht.",
      "spot": "Durchsuche von einem bivalenten Feld aus die bivalenten Felder, die es sieht, nach zwei, die seine Ziffern unter sich aufteilen und eine neue Ziffer gemeinsam haben."
    },
    "XYZ_WING": {
      "what": "Ein Pivotfeld mit genau drei Kandidaten X, Y und Z sieht zwei bivalente Zangenfelder, eines mit den Kandidaten X und Z, das andere mit den Kandidaten Y und Z.",
      "why": "Ist das Pivotfeld X oder Y, wird das Zangenfeld mit dieser Ziffer zu Z; andernfalls ist das Pivotfeld selbst Z. Mindestens eines der drei Felder ist also Z, darum wird Z aus jedem anderen Feld gestrichen, das alle drei sieht.",
      "spot": "Finde ein Feld mit drei Kandidaten und suche in seinem Block und entlang seiner Zeile oder Spalte zwei bivalente Felder mit verschiedenen Paaren seiner Kandidaten."
    },
    "WXYZ_WING": {
      "what": "Drei Felder einer Einheit haben zusammen genau die Kandidaten W, X, Y und Z; ein viertes, bivalentes Feld mit X und Z sieht jedes von ihnen, das X enthält.",
      "why": "Ist das bivalente Feld X, verlieren die drei Felder X und müssen sich W, Y und Z teilen, also ist eines von ihnen Z; andernfalls ist das bivalente Feld Z. Z wird aus jedem anderen Feld gestrichen, das alle Musterfelder mit dem Kandidaten Z sieht.",
      "spot": "Suche drei Felder einer Einheit mit zusammen vier verschiedenen Ziffern als Kandidaten und dann ein viertes, bivalentes Feld in der Nähe aus zwei dieser Ziffern."
    },
    "UNIQUENESS_1": {
      "what": "Vier Felder, die ein Rechteck in genau zwei Blöcken bilden; drei davon haben nur X und Y, das vierte hat X, Y und mindestens einen weiteren Kandidaten.",
      "why": "Wäre das vierte Feld X oder Y, hätten die vier Felder nur X und Y, und durch Vertauschen ergäbe sich eine zweite Lösung. Unter der Annahme, dass das Sudoku genau eine Lösung hat, werden X und Y aus dem vierten Feld gestrichen.",
      "spot": "Suche drei bivalente Felder mit denselben zwei Kandidaten auf drei Ecken eines Rechtecks, das in genau zwei Blöcken liegt."
    },
    "UNIQUENESS_2": {
      "what": "Ein Rechteck in genau zwei Blöcken, bei dem zwei Ecken nur X und Y haben und die anderen zwei jeweils genau X, Y und Z.",
      "why": "Wäre keine der beiden Ecken Z, hätte das Rechteck nur X und Y, und durch Vertauschen ergäbe sich eine zweite Lösung. Unter der Annahme, dass das Sudoku genau eine Lösung hat, ist mindestens eine davon Z, also wird Z aus jedem anderen Feld gestrichen, das beide sieht.",
      "spot": "Suche genau zwei Ecken mit demselben einzigen Zusatzkandidaten, auch wenn sie sich diagonal gegenüberliegen, was HoDoKu als Typ 5 bezeichnet."
    },
    "UNIQUENESS_3": {
      "what": "Ein Rechteck in genau zwei Blöcken: Zwei Ecken haben nur X und Y, die anderen teilen eine Einheit, und ihre Zusatzkandidaten ergeben mit den Kandidaten von K anderen Feldern dort zusammen K+1 Ziffern.",
      "why": "Unter der Annahme, dass das Sudoku genau eine Lösung hat, nimmt eine Ecke einen Zusatzkandidaten an, sonst ergäbe das Vertauschen von X und Y eine zweite Lösung. Diese Ecke und die K Felder verbrauchen die K+1 Ziffern, die aus den übrigen Feldern dieser Einheit außerhalb des Rechtecks gestrichen werden.",
      "spot": "Wenn die zwei Ecken mit Zusatzkandidaten eine Einheit teilen, suche dort Felder, deren Kandidaten alle unter diesen Zusatzkandidaten sind."
    },
    "UNIQUENESS_4": {
      "what": "Ein Rechteck in genau zwei Blöcken: Zwei Ecken haben nur X und Y, die anderen zwei haben auch Zusatzkandidaten und sind in einer gemeinsamen Einheit die einzigen Plätze für X.",
      "why": "Eine dieser zwei Ecken muss X sein. Wäre die andere Y, hätte das Rechteck nur X und Y, und durch Vertauschen ergäbe sich eine zweite Lösung; unter der Annahme, dass das Sudoku genau eine Lösung hat, wird Y also aus beiden Ecken gestrichen.",
      "spot": "Hast du zwei bivalente Ecken gefunden, prüfe, ob X oder Y in einer Einheit, die die anderen zwei Ecken teilen, genau zwei Plätze hat."
    },
    "UNIQUENESS_5": {
      "what": "Ein Rechteck in genau zwei Blöcken, bei dem eine Ecke nur X und Y hat und die anderen drei jeweils genau X, Y und Z.",
      "why": "Wäre keine der drei Z, hätte das Rechteck nur X und Y, und durch Vertauschen ergäbe sich eine zweite Lösung. Unter der Annahme, dass das Sudoku genau eine Lösung hat, ist mindestens eine davon Z, also wird Z aus anderen Feldern gestrichen, die alle drei sehen.",
      "spot": "Suche drei Ecken mit demselben einzigen Zusatzkandidaten. Den Fall mit zwei diagonal gegenüberliegenden Ecken mit diesem Zusatzkandidaten nennt sudokUI Typ 2."
    },
    "UNIQUENESS_6": {
      "what": "Ein Rechteck in genau zwei Blöcken: Zwei gegenüberliegende Ecken haben nur X und Y, die anderen auch Zusatzkandidaten, und seine zwei Zeilen oder zwei Spalten haben kein weiteres X.",
      "why": "Wäre eine Ecke mit Zusatzkandidaten X, würde der Rest des Rechtecks auf X und Y beschränkt, und durch Vertauschen ergäbe sich eine zweite Lösung. Unter der Annahme, dass das Sudoku genau eine Lösung hat, wird X aus beiden Ecken mit Zusatzkandidaten gestrichen.",
      "spot": "Liegen die bivalenten Ecken auf einer Diagonale, prüfe, ob X oder Y in beiden Zeilen oder beiden Spalten ein Conjugate Pair innerhalb des Rechtecks bildet."
    },
    "HIDDEN_RECTANGLE": {
      "what": "Ein Rechteck in genau zwei Blöcken mit X und Y in jeder Ecke, wobei eine Ecke nichts anderes hat und X in Zeile und Spalte der gegenüberliegenden Ecke auf Ecken des Rechtecks beschränkt ist.",
      "why": "Wäre die gegenüberliegende Ecke Y, müsste X in die zwei benachbarten Ecken und Y in das bivalente Feld, und X und Y ließen sich zu einer zweiten Lösung vertauschen. Unter der Annahme, dass das Sudoku genau eine Lösung hat, wird Y aus der gegenüberliegenden Ecke gestrichen.",
      "spot": "Beginne an einer bivalenten Ecke und suche zwei Conjugate Pairs für dieselbe Ziffer, die an der diagonal gegenüberliegenden Ecke zusammentreffen."
    },
    "AVOIDABLE_RECTANGLE_1": {
      "what": "Ein Rechteck in genau zwei Blöcken mit drei gelösten Ecken, von denen keine eine Vorgabe ist: Die zwei, die die ungelöste Ecke sehen, sind beide Y, und die ihr gegenüberliegende ist X.",
      "why": "Wäre die ungelöste Ecke X, hätten die vier Felder nur X und Y, und durch Vertauschen ergäbe sich eine zweite Lösung, ohne eine Vorgabe zu ändern. Unter der Annahme, dass das Sudoku genau eine Lösung hat, wird X aus dieser Ecke gestrichen.",
      "spot": "Halte Vorgaben und deine eigenen Einträge optisch auseinander und suche dann drei deiner Einträge auf einem Rechteck, das nur zwei Ziffern nutzt."
    },
    "AVOIDABLE_RECTANGLE_2": {
      "what": "Ein Rechteck in genau zwei Blöcken: Zwei Ecken in einer Zeile oder Spalte sind gelöst, aber keine Vorgaben, und jede ungelöste Ecke hat nur Z und die Ziffer, die ihr diagonal gegenüberliegt.",
      "why": "Wäre keine ungelöste Ecke Z, hätte das Rechteck zwei Ziffern, die sich ohne Änderung einer Vorgabe vertauschen ließen, was eine zweite Lösung ergäbe. Unter der Annahme, dass das Sudoku genau eine Lösung hat, ist eine davon Z, also wird Z aus jedem anderen Feld gestrichen, das beide sieht.",
      "spot": "Suche zwei deiner eigenen Einträge in einer Zeile oder Spalte eines Rechtecks, dessen übrige Ecken bivalente Felder mit einem gemeinsamen Kandidaten sind."
    },
    "EXTENDED_RECTANGLE": {
      "what": "Sechs ungelöste Felder, wo zwei Zeilen drei Spalten kreuzen oder zwei Spalten drei Zeilen, in genau drei Blöcken, mit drei Ziffern plus entweder Zusatzkandidaten in einem Feld oder einer weiteren Ziffer.",
      "why": "Ohne Zusatzkandidaten ergäbe das gleichzeitige Vertauschen aller drei Paare eine zweite Lösung, da jede Einheit ihre Ziffern behält. Bei eindeutiger Lösung streichst du das Trio aus dem einzigen Feld mit Zusatzkandidaten oder die gemeinsame Zusatzziffer aus allen äußeren Feldern, die sämtliche möglichen Stellen für diese Ziffer im Muster sehen.",
      "spot": "Prüfe bei der Variante mit zwei Zeilen, ob beim Tausch die drei Ziffern jeder Zeile und die Paare der gewählten Spalten und Blöcke erhalten bleiben."
    },
    "FINNED_X_WING": {
      "what": "Zwei Zeilen (oder Spalten) haben den Kandidaten X an allen vier Ecken eines Rechtecks, und ihre einzigen anderen Kandidaten für X, die Flossen, liegen alle im Block einer Ecke.",
      "why": "Ist keine Flosse wahr, streicht ein einfacher X-Wing X sonst überall in seinen Spalten; ist eine wahr, hat ihr Block kein weiteres X. Felder dieser Spalten im Block der Flosse, außerhalb der zwei Zeilen, verlieren X, oder ebenso mit Zeilen und Spalten vertauscht.",
      "spot": "Suche zwei Zeilen oder Spalten, die einen X-Wing bilden würden, wären da nicht zusätzliche Kandidaten, alle im Block einer Ecke."
    },
    "SASHIMI_X_WING": {
      "what": "Zwei Zeilen (oder Spalten) haben den Kandidaten X an drei Ecken eines Rechtecks, und ihre einzigen anderen Kandidaten für X, die Flossen, liegen alle im Block der fehlenden Ecke.",
      "why": "Ist keine Flosse wahr, bekommen beide Spalten ihr X aus den zwei Zeilen; ist eine wahr, hat ihr Block kein weiteres X. Felder dieser Spalten im Block der Flosse, außerhalb der zwei Zeilen, verlieren X, oder ebenso mit Zeilen und Spalten vertauscht.",
      "spot": "Suche einen X-Wing mit einer fehlenden Ecke, bei dem die Zeile oder Spalte der Lücke ihre anderen Kandidaten für X im Block der Lücke hat."
    },
    "FINNED_SWORDFISH": {
      "what": "Drei Zeilen (oder Spalten) haben den Kandidaten X nur in drei gemeinsamen Spalten (oder Zeilen) plus Flossen, also zusätzlichen Feldern alle in einem Block, und jede Zeile hat mindestens zwei Kandidaten, die keine Flossen sind.",
      "why": "Ist keine Flosse wahr, streicht ein einfacher Swordfish X sonst überall in seinen Spalten; ist eine wahr, hat ihr Block kein weiteres X. Felder dieser Spalten im Block der Flosse, außerhalb der drei Zeilen, verlieren X, oder ebenso mit Zeilen und Spalten vertauscht.",
      "spot": "Wenn drei Zeilen fast einen Swordfish bilden, prüfe, ob jeder zusätzliche Kandidat für X in einem Block liegt, den eine seiner drei Spalten kreuzt."
    },
    "SASHIMI_SWORDFISH": {
      "what": "Drei Zeilen (oder Spalten) haben den Kandidaten X nur in drei gemeinsamen Spalten (oder Zeilen) plus Flossen, also zusätzlichen Feldern in einem Block, und eine Zeile mit Flosse hat nur einen Kandidaten, der keine Flosse ist.",
      "why": "Ist keine Flosse wahr, bekommen alle drei Spalten ihr X aus den drei Zeilen; ist eine wahr, hat ihr Block kein weiteres X. Felder dieser Spalten im Block der Flosse, außerhalb der drei Zeilen, verlieren X, oder ebenso mit Zeilen und Spalten vertauscht.",
      "spot": "Suche einen Swordfish, bei dem eine Zeile nur einen Kandidaten hat, der keine Flosse ist, dazu weitere Kandidaten für X in einem Block, den eine andere Swordfish-Spalte kreuzt."
    },
    "FINNED_JELLYFISH": {
      "what": "Vier Zeilen (oder Spalten) haben den Kandidaten X nur in vier gemeinsamen Spalten (oder Zeilen) plus Flossen, also zusätzlichen Feldern alle in einem Block, und jede Zeile hat mindestens zwei Kandidaten, die keine Flossen sind.",
      "why": "Ist keine Flosse wahr, streicht ein einfacher Jellyfish X sonst überall in seinen Spalten; ist eine wahr, hat ihr Block kein weiteres X. Felder dieser Spalten im Block der Flosse, außerhalb der vier Zeilen, verlieren X, oder ebenso mit Zeilen und Spalten vertauscht.",
      "spot": "Finde vier Zeilen, deren Kandidaten für X in vier Spalten passen, bis auf ein paar zusätzliche, alle in einem Block, den eine dieser Spalten kreuzt."
    },
    "SASHIMI_JELLYFISH": {
      "what": "Vier Zeilen (oder Spalten) haben den Kandidaten X nur in vier gemeinsamen Spalten (oder Zeilen) plus Flossen, also zusätzlichen Feldern in einem Block, und eine Zeile mit Flosse hat nur einen Kandidaten, der keine Flosse ist.",
      "why": "Ist keine Flosse wahr, bekommen alle vier Spalten ihr X aus den vier Zeilen; ist eine wahr, hat ihr Block kein weiteres X. Felder dieser Spalten im Block der Flosse, außerhalb der vier Zeilen, verlieren X, oder ebenso mit Zeilen und Spalten vertauscht.",
      "spot": "Finde vier Zeilen, die in vier Spalten passen, wobei eine Zeile nur einen Kandidaten hat, der keine Flosse ist, und ihre zusätzlichen in einem Block liegen, den eine andere Spalte kreuzt."
    },
    "SUE_DE_COQ": {
      "what": "Zwei oder drei Felder im Schnitt von Block und Linie haben zusammen zwei verschiedene Kandidatenziffern mehr als Felder, darunter zwei disjunkte Paare in zwei bivalenten Feldern außerhalb, je eines pro Einheit.",
      "why": "Die Felder im Schnitt sehen einander und beide äußeren Felder, deren Paare keine Ziffer gemeinsam haben, sodass jede Ziffer genau einmal vorkommt. Streiche jedes Paar aus dem Rest seiner Einheit und eine etwaige fünfte Ziffer aus dem Rest beider Einheiten.",
      "spot": "Suche Felder mit vielen Kandidaten, wo ein Block eine Zeile oder Spalte trifft; bivalente Felder oder größere Gruppen an anderer Stelle in jeder Einheit können die Zählung vervollständigen."
    },
    "SIMPLE_COLORS": {
      "what": "Für eine Ziffer X bilden Felder, die durch Conjugate Pairs verbunden sind, einen Cluster, der so in zwei Farben gefärbt wird, dass die zwei Felder jedes Conjugate Pairs entgegengesetzte Farben bekommen.",
      "why": "Eine Farbe hat X in all ihren Feldern, die andere in keinem. Sehen zwei Felder einer Farbe einander, ist diese Farbe falsch und X wird aus all ihren Feldern gestrichen; jedes ungefärbte Feld, das Felder beider Farben sieht, verliert ebenfalls X.",
      "spot": "Wähle eine Ziffer, markiere jede Einheit, in der sie genau zwei Plätze hat, und folge Paaren, die ein Feld teilen, um den Cluster aufzubauen."
    },
    "MULTI_COLORS": {
      "what": "Für eine Ziffer X werden zwei getrennte Cluster aus Conjugate Pairs jeweils abwechselnd in ihren eigenen zwei Farben gefärbt, und ein Feld des einen sieht ein Feld des anderen.",
      "why": "Zwei Farben, die einander sehen, können nicht beide wahr sein, also wird X aus jedem Feld außerhalb beider Cluster gestrichen, das Felder der beiden übrigen Farben sieht. Eine Farbe, die beide Farben des anderen Clusters sieht, ist falsch: Streiche X aus all ihren Feldern.",
      "spot": "Färbe zwei getrennte Cluster derselben Ziffer in vier Farben und suche dann eine Einheit mit einem gefärbten Feld aus jedem Cluster."
    },
    "MEDUSA_3D": {
      "what": "Kandidaten mehrerer Ziffern, verbunden durch Conjugate Pairs oder durch ein gemeinsames bivalentes Feld, bilden einen Cluster, der abwechselnd in zwei Farben gefärbt wird, sodass verbundene Kandidaten entgegengesetzte Farben bekommen.",
      "why": "Genau eine Farbe ist vollständig wahr. Eine ganze Farbe wird gestrichen, wenn sie zwei Ziffern in ein Feld setzt, eine Ziffer zweimal in eine Einheit oder ein Feld ohne Kandidaten lässt; ein ungefärbter Kandidat wird gestrichen, wenn er falsch ist, egal welche Farbe wahr ist.",
      "spot": "Beginne bei einem bivalenten Feld, breite dich über Conjugate Pairs und weitere bivalente Felder nach außen aus und färbe die Kandidaten dabei abwechselnd."
    },
    "X_CHAIN": {
      "what": "Vier oder mehr Felder mit dem Kandidaten X bilden eine Kette, deren Links abwechselnd Conjugate Pairs (stark) und einander sehende Felder (schwach) sind, mit einem Strong Link am Anfang und am Ende.",
      "why": "Ist ein Ende nicht X, erzwingen die Strong Links X und verbieten die Weak Links es im Wechsel, sodass das andere Ende X wird. Mindestens ein Ende ist also X, darum wird X aus jedem Feld außerhalb der Kette gestrichen, das beide Enden sieht.",
      "spot": "Filtere das Gitter auf eine Ziffer, markiere ihre Conjugate Pairs und verbinde Paare Ende an Ende, wo immer zwei ihrer Felder einander sehen."
    },
    "X_CYCLES": {
      "what": "Eine geschlossene Schleife aus Feldern mit dem Kandidaten X, deren Links durchgehend zwischen stark und schwach abwechseln, oder überall außer an einem Feld, wo zwei Strong Links oder zwei Weak Links aufeinandertreffen.",
      "why": "In einer durchgehend abwechselnden Schleife hat jeder Weak Link an einem Ende X, also wird X aus Feldern außerhalb gestrichen, die beide Enden eines Weak Links sehen. Treffen zwei Strong Links aufeinander, wird X in dieses Feld gesetzt; treffen zwei Weak Links aufeinander, wird X daraus gestrichen.",
      "spot": "Zeichne die Conjugate Pairs einer Ziffer ein, verbinde sie, wo Felder einander sehen, und prüfe, ob die Kette zu ihrem Startfeld zurückkehrt."
    },
    "GROUPED_X_CYCLES": {
      "what": "Eine X-Cycle-Schleife, in der eine Gruppe aus zwei oder drei Kandidaten X in einem Block und einer Zeile oder Spalte wie ein Feld wirkt, wahr, wenn irgendein Mitglied X ist.",
      "why": "Bei durchgehendem Wechsel streichst du X aus allen Feldern außerhalb, die sämtliche Felder an beiden Enden eines Weak Links sehen. Wo zwei Strong Links zusammentreffen, steht X in einem der Felder des Knotens. Wo zwei Weak Links zusammentreffen, streichst du X aus allen Feldern des Knotens.",
      "spot": "Suche eine Einheit, deren Kandidaten X alle in einer Gruppe plus einem weiteren Feld oder einer weiteren Gruppe liegen: Diese zwei Enden sind durch einen Strong Link verbunden."
    },
    "XY_CHAIN": {
      "what": "Eine Kette bivalenter Felder, von denen jedes das nächste sieht und mit ihm durch einen gemeinsamen Kandidaten verbunden ist, der an jedem Feld wechselt, sodass an beiden Enden ein unbenutzter Kandidat Z bleibt.",
      "why": "Ist ein Ende nicht Z, nimmt es seinen verbindenden Kandidaten an und zwingt jedes folgende Feld auf seinen anderen Kandidaten, bis das ferne Ende Z wird. Mindestens ein Ende ist Z, also wird Z aus jedem Feld außerhalb der Kette gestrichen, das beide Enden sieht.",
      "spot": "Beginne bei einem bivalenten Feld, nimm an, es sei nicht Z, folge den erzwungenen Ziffern durch bivalente Felder und hör auf, wenn eines Z wird."
    },
    "TWINNED_XY_CHAIN": {
      "what": "Sechs bivalente Felder am Schnitt von zwei Zeilen mit drei Spalten oder umgekehrt haben zusammen sechs verschiedene Kandidatenziffern, und für jede Ziffer sehen alle Musterfelder mit dieser Ziffer einander.",
      "why": "Jede Ziffer kann höchstens ein Musterfeld füllen, doch sechs Felder brauchen sechs Ziffern, also wird jede Ziffer genau einmal verwendet. Jede der sechs Ziffern, X, wird aus jedem Feld außerhalb des Musters gestrichen, das alle Musterfelder mit X sieht.",
      "spot": "Finde drei bivalente Felder in einer Zeile oder Spalte, die eine Ziffer teilen, und prüfe dann eine parallele Zeile oder Spalte auf die anderen drei Felder."
    },
    "NICE_LOOP": {
      "what": "Eine Schleife aus Kandidaten, deren Links zwischen stark und schwach abwechseln, entweder lückenlos rundherum oder überall außer an einem Kandidaten, wo zwei Strong Links oder zwei Weak Links aufeinandertreffen.",
      "why": "Bei durchgehendem Wechsel ist genau ein Ende jedes Weak Links wahr, sodass alle Kandidaten entfallen, die mit beiden Enden unvereinbar sind. Setze den Kandidaten, an dem zwei Strong Links zusammentreffen. Streiche den Kandidaten, an dem zwei Weak Links zusammentreffen.",
      "spot": "Folge abwechselnden Links von einem bivalenten Feld oder Conjugate Pair aus und achte darauf, ob die Kette zurückkehrt und sich mit ihrem Startkandidaten verbindet."
    },
    "GROUPED_NICE_LOOP": {
      "what": "Eine Nice Loop mit mindestens einem Gruppenknoten: zwei oder drei Felder mit dem Kandidaten X in einem Block und einer Zeile oder Spalte, wahr, wenn eines davon X wird.",
      "why": "Bei durchgehendem Wechsel streichst du Kandidaten, die mit beiden Enden eines Weak Links unvereinbar sind. Wo zwei Strong Links zusammentreffen, ist der Knoten wahr, auch wenn das genaue Feld in der Gruppe offenbleibt. Wo zwei Weak Links zusammentreffen, streichst du den Kandidaten aus jedem Feld des Knotens.",
      "spot": "Wo die einzigen Plätze für X in einer Einheit eine Gruppe plus ein weiteres Feld oder eine weitere Gruppe sind, nutze diesen Strong Link, um eine Schleife zu verlängern."
    },
    "ALS_XZ": {
      "what": "Zwei ALS (fast gesperrte Mengen), jedes innerhalb einer Einheit und ohne gemeinsames Feld, enthalten beide zwei Ziffern X und Z, und jedes X im einen sieht jedes X im anderen.",
      "why": "X kann nicht in beiden Mengen gesetzt werden, also bleibt mindestens eine Menge mit gleich vielen verschiedenen Ziffern wie Feldern übrig und muss Z enthalten. Darum wird Z aus jedem Feld außerhalb beider Mengen gestrichen, das jedes Z in beiden Mengen sieht.",
      "spot": "Beginne mit kleinen Mengen wie bivalenten Feldern, finde zwei, die zwei Ziffern teilen, und prüfe dann, ob die Felder einer Ziffer einander alle sehen."
    },
    "ALS_XY_WING": {
      "what": "Drei ALS (fast gesperrte Mengen) ohne Überschneidung: Jedes X im Scharnier sieht jedes X im einen Flügel, jedes Y im Scharnier jedes Y im anderen, und beide Flügel enthalten eine weitere Ziffer Z.",
      "why": "Dem Scharnier kann nur eine Ziffer fehlen, also enthält es X oder Y und streicht diese Ziffer aus dem passenden Flügel, der so zu einer gesperrten Menge mit Z wird. Darum wird Z aus jedem Feld außerhalb aller drei Mengen gestrichen, das jedes Z in beiden Flügeln sieht.",
      "spot": "Stell dir einen XY-Wing vor, dessen Felder zu Mengen gewachsen sind: Finde ein Scharnier, das über verschiedene Ziffern mit zwei Flügeln verbunden ist, und suche dann ein gemeinsames Z."
    },
    "ALS_XY_CHAIN": {
      "what": "Vier ALS (fast gesperrte Mengen) bilden eine Kette: Nachbarn teilen eine verbindende Ziffer, deren Felder einander alle sehen, die zwei Verbindungen jeder mittleren Menge unterscheiden sich, und beide Enden enthalten eine weitere Ziffer Z.",
      "why": "Fehlt einem Ende Z, wird es gesperrt und setzt seine verbindende Ziffer, die aus der nächsten Menge gestrichen wird, und so weiter, bis das ferne Ende Z setzen muss. Darum wird Z aus jedem Feld außerhalb der Kette gestrichen, das jedes Z in beiden Enden sieht.",
      "spot": "Baue die Kette Link für Link aus kleinen Mengen wie bivalenten Feldern auf und prüfe nach drei Links, ob beide Enden einen Kandidaten teilen."
    },
    "AIC": {
      "what": "Eine Kette aus Kandidaten, auch verschiedener Ziffern, deren Links stark, schwach, stark und so weiter abwechseln und die mit einem Strong Link beginnt und endet.",
      "why": "Ist ein Ende falsch, erzwingen die Links, dass das andere wahr ist, also ist mindestens ein Ende wahr. Jeder Kandidat, der mit beiden Enden durch einen Weak Link verbunden ist, wird gestrichen, ob über ein gemeinsames Feld oder über dieselbe Ziffer in Feldern, die einander sehen.",
      "spot": "Conjugate Pairs und bivalente Felder liefern die Strong Links: Verbinde sie, wo zwei Kandidaten ein Feld teilen oder eine Ziffer und eine Einheit."
    },
    "AIC_GROUPED": {
      "what": "Eine Alternating Inference Chain mit mindestens einem Gruppenknoten: zwei oder drei Felder mit dem Kandidaten X in einem Block und einer Zeile oder Spalte, wahr, wenn eines davon X wird.",
      "why": "Eine Gruppe und ein anderer Knoten für X sind durch einen Strong Link verbunden, wenn sie zusammen die einzigen Plätze für X in einer Einheit sind, durch einen Weak Link, wenn alle ihre Felder einander sehen. Mindestens ein Kettenende ist wahr, also wird jeder Kandidat gestrichen, der mit beiden Enden durch einen Weak Link verbunden ist.",
      "spot": "Bleibt eine Kette an einer Einheit mit drei Plätzen für X stecken, prüfe, ob zwei davon eine Gruppe bilden, die wieder einen Strong Link ergibt."
    },
    "AIC_ALS": {
      "what": "Eine Alternating Inference Chain kann einen Strong Link zwischen zwei Ziffern eines ALS nutzen, weil Y vorkommen muss, wenn X fehlt.",
      "why": "Ohne X hat das ALS N verschiedene Ziffern für N Felder, also werden alle gesetzt, Y eingeschlossen. Mindestens ein Ende ist wahr, was Kandidaten streicht, die mit beiden durch einen Weak Link verbunden sind: Eine Ziffer des ALS hat einen Weak Link zu derselben Ziffer in Feldern außerhalb, die jedes ALS-Feld mit dieser Ziffer sehen.",
      "spot": "Betrachte zwei Felder derselben Einheit mit den Kandidaten {1,2} und {2,3}, in denen mindestens eine der Ziffern 1 und 3 vorkommen muss und beide zugleich möglich sind."
    },
    "DEATH_BLOSSOM": {
      "what": "Jeder Kandidat eines Stielfelds hat ein eigenes Blütenblatt, ein ALS (fast gesperrte Menge), das diesen Kandidaten nur in Feldern hat, die den Stiel sehen; jedes Blütenblatt enthält Z, das dem Stiel fehlt.",
      "why": "Welche Ziffer der Stiel auch annimmt, sie wird aus ihrem Blütenblatt gestrichen, das so zu einer gesperrten Menge wird und Z enthalten muss. Darum wird Z aus jedem Feld außerhalb von Stiel und Blütenblättern gestrichen, das jedes Z in jedem Blütenblatt sieht.",
      "spot": "Geh von einem Feld mit zwei oder drei Kandidaten aus und suche in der Nähe je eine kleine Menge pro Kandidat, wobei alle Mengen eine weitere Ziffer teilen."
    },
    "FRANKEN_X_WING": {
      "what": "Zwei Basiseinheiten (Zeilen oder Blöcke) teilen keinen Kandidaten für X, und alle ihre Kandidaten X liegen in zwei Deckeinheiten (Spalten oder Blöcke), die keinen teilen, oder mit Zeilen und Spalten vertauscht.",
      "why": "Jede Basiseinheit setzt X einmal, in getrennten Feldern, und jede Deckeinheit hat Platz für ein X, also bekommen beide Deckeinheiten ihres aus der Basis. Streiche X aus jedem Feld der Deckeinheiten, das außerhalb der Basiseinheiten liegt.",
      "spot": "Filtere nach X und teste zwei Zeilen oder Blöcke gegen zwei Spalten oder Blöcke: Mindestens eine der vier Einheiten muss ein Block sein."
    },
    "FRANKEN_SWORDFISH": {
      "what": "Drei Basiseinheiten (Zeilen oder Blöcke) teilen keinen Kandidaten für X, und alle ihre Kandidaten X liegen in drei Deckeinheiten (Spalten oder Blöcke), die keinen teilen, oder mit Zeilen und Spalten vertauscht.",
      "why": "Jede Basiseinheit setzt X einmal, in getrennten Feldern, und jede Deckeinheit hat Platz für ein X, also bekommen alle drei Deckeinheiten ihres aus der Basis. Streiche X aus jedem Feld der Deckeinheiten, das außerhalb der Basiseinheiten liegt.",
      "spot": "Filtere nach X und teste drei Zeilen oder Blöcke gegen drei Spalten oder Blöcke: Mindestens eine der sechs Einheiten muss ein Block sein."
    },
    "FINNED_FRANKEN_X_WING": {
      "what": "Ein Franken X-Wing, zwei Zeilen oder Blöcke gegen zwei Spalten oder Blöcke, dessen Basis auch Flossen hat: Kandidaten außerhalb der Deckeinheiten oder in zwei Basiseinheiten.",
      "why": "Ist keine Flosse X, setzt die Basis X in die zwei Deckeinheiten, je eines, also verlieren deren andere Felder X. Ist eine Flosse X, verlieren die Felder, die sie sehen, X. Also wird X aus Feldern der Deckeinheiten außerhalb der Basis gestrichen, die jede Flosse sehen.",
      "spot": "Wenn ein Franken X-Wing fast passt, notiere die überzähligen Kandidaten als Flossen und suche Felder der Deckeinheiten, die alle sehen."
    },
    "FINNED_FRANKEN_SWORDFISH": {
      "what": "Ein Franken Swordfish, drei Zeilen oder Blöcke gegen drei Spalten oder Blöcke, dessen Basis auch Flossen hat: Kandidaten außerhalb der Deckeinheiten oder in zwei Basiseinheiten.",
      "why": "Ist keine Flosse X, setzt die Basis X in die drei Deckeinheiten, je eines, also verlieren deren andere Felder X. Ist eine Flosse X, verlieren die Felder, die sie sehen, X. Also wird X aus Feldern der Deckeinheiten außerhalb der Basis gestrichen, die jede Flosse sehen.",
      "spot": "Wenn ein Franken Swordfish fast passt, notiere die überzähligen Kandidaten als Flossen und suche Felder der Deckeinheiten, die alle sehen."
    },
    "FIREWORKS": {
      "what": "Drei Ziffern, die in einer Zeile und einer Spalte fehlen und deren Kandidaten in diesen zwei Einheiten außerhalb des Blocks, in dem sie sich kreuzen, alle in je einem Flügelfeld liegen.",
      "why": "Jede Ziffer steht in einem Flügel oder sonst für Zeile und Spalte zugleich im Block, und das kann nur das Feld sein, in dem sie sich kreuzen. Drei Ziffern füllen also diese drei Felder, die alle Kandidaten außer diesen drei Ziffern verlieren.",
      "spot": "Durchsuche eine Zeile und eine Spalte, die sich in einem Block kreuzen, nach Ziffern, deren Kandidaten außerhalb dieses Blocks in je einem einzigen Feld liegen."
    },
    "TRIDAGON": {
      "what": "Vier Blöcke, die ein Rechteck bilden, haben je drei Felder auf einer Diagonale, die in einem Block andersherum geneigt ist als in den anderen drei; nur ein Feld, der Wächter, hat Kandidaten außer X, Y, Z.",
      "why": "Zwölf solche Felder lassen sich nie alle mit X, Y und Z füllen, ohne eine Ziffer in irgendeiner Zeile, Spalte oder einem Block zu wiederholen. Also muss der Wächter einen seiner anderen Kandidaten annehmen, und X, Y und Z werden aus ihm gestrichen.",
      "spot": "Suche vier Blöcke voller derselben drei Kandidaten; Diagonalen dürfen über den Blockrand umlaufen und rücken nach unten hin nach rechts oder links."
    },
    "SK_LOOP": {
      "what": "Vier gelöste Felder bilden ein Rechteck in vier Blöcken; ihre Zeilen und Spalten innerhalb dieser Blöcke ergeben acht Feldpaare mit je vier Kandidaten, von denen zwei mit jedem Nachbarpaar geteilt werden.",
      "why": "Benachbarte Paare teilen einen Block, eine Zeile oder Spalte, also passt jede geteilte Ziffer nur einmal in ihre vier Felder. Acht solche Links füllen höchstens sechzehn Felder, genau die Größe der Schleife, also wird jede geteilte Ziffer verwendet und aus dem Rest dieser Einheit gestrichen.",
      "spot": "Suche vier gelöste Felder, die ein Rechteck über vier Blöcke bilden, jedes mit Zeile und Spalte innerhalb seines Blocks sonst ungelöst."
    },
    "ALIGNED_PAIR_EXCLUSION": {
      "what": "Zwei Felder, die einander sehen, zusammen mit einem oder mehreren ALS (fast gesperrte Mengen), bivalente Felder eingeschlossen, in denen jedes Feld beide der zwei Felder sieht.",
      "why": "Die zwei Felder können weder dieselbe Ziffer enthalten noch zwei Ziffern, die beide Kandidaten eines solchen ALS sind, denn dann fehlte ihm eine Ziffer. Ein Kandidat eines der beiden Felder wird gestrichen, wenn alle seine Paarungen mit den Kandidaten des anderen Felds ausgeschlossen sind.",
      "spot": "Wähle zwei Felder derselben Einheit mit wenigen Kandidaten und suche dann bivalente Felder oder kleine ALS, die von beiden gesehen werden."
    },
    "EXOCET": {
      "what": "Zwei Felder im selben Block und auf derselben Linie bilden eine mögliche Exocet-Basis, wenn sie zusammen drei oder vier verschiedene Kandidaten haben.",
      "why": "Prüfe für jede Basisziffer, ob jedes Template, das sie in eines der Basisfelder setzt, sie auch in ein Zielfeld setzt. Dann enthalten die Zielfelder dieselben zwei Ziffern wie die Basis, also streiche dort alle anderen Kandidaten und aus der Basis jede Ziffer, die in beiden Zielfeldern fehlt.",
      "spot": "Wähle in jedem der beiden anderen Blöcke desselben Schachts ein Zielfeld, je eines auf jeder der beiden übrigen Linien."
    },
    "DOUBLE_EXOCET": {
      "what": "Zwei gültige Exocets, deren Basispaare in verschiedenen Blöcken derselben Zeile oder Spalte liegen, wobei jedes Paar in seinen zwei Feldern zusammen dieselben vier Kandidaten hat.",
      "why": "Die vier Basisfelder teilen eine Zeile oder Spalte und haben nur diese vier Kandidaten, also nehmen sie zusammen alle vier Ziffern an. Diese Ziffern werden daher aus jedem anderen Feld dieser Zeile oder Spalte gestrichen, zusätzlich zu den eigenen Eliminierungen jedes Exocets.",
      "spot": "Hast du einen Exocet gefunden, prüfe dieselbe Zeile oder Spalte in einem anderen Block auf ein zweites Basispaar mit denselben vier Kandidaten."
    },
    "PATTERN_OVERLAY": {
      "what": "Jedes vollständige Muster für eine Ziffer X wird aufgelistet: neun Felder, eines in jeder Zeile, Spalte und jedem Block, die jedes gesetzte X enthalten und sonst nur Felder mit dem Kandidaten X.",
      "why": "In der Lösung bilden die neun Felder mit X genau eines dieser Muster. Ein Kandidat X, der in keinem Muster liegt, wird gestrichen, und ein leeres Feld, das in jedem Muster liegt, muss X sein.",
      "spot": "Wähle eine Ziffer, von der schon mehrere gesetzt und nur wenige Kandidaten übrig sind, sodass nur eine Handvoll vollständiger Muster aufzuschreiben bleibt."
    },
    "FORCING_CHAIN": {
      "what": "Eine Annahme, oder jede von mehreren Annahmen, die zusammen alle Fälle abdecken, etwa alle Kandidaten eines Felds, wird durch die Schritte verfolgt, die sie erzwingt.",
      "why": "Von mehreren Annahmen, die alle Fälle abdecken, muss eine wahr sein, also ist jedes Setzen und jede Eliminierung, die jede von ihnen erzwingt, sicher. Eine Annahme, die zu einem Widerspruch führt, ist falsch: Ein als wahr angenommener Kandidat wird gestrichen, ein als falsch angenommener gesetzt.",
      "spot": "Beginne dort, wo die Auswahl am kleinsten ist, bei einem bivalenten Feld oder einem Conjugate Pair, und notiere jeden Durchlauf in einer eigenen Farbe, um sie zu vergleichen."
    },
    "DIGIT_FORCING_CHAIN": {
      "what": "Ein Kandidat wird in beide Richtungen verfolgt, einmal als wahr und einmal als falsch angenommen, wobei jedes Mal die folgenden Nackten und Versteckten Singles gesetzt werden, und die zwei Ergebnisse werden verglichen.",
      "why": "Der Kandidat ist entweder wahr oder falsch, also ist sicher, worin beide Durchläufe übereinstimmen: Eine Ziffer, die beide in dasselbe Feld setzen, wird gesetzt, ein Kandidat, den beide streichen, wird gestrichen. Endet der Durchlauf mit der Annahme falsch in einem Widerspruch, wird der Kandidat selbst gesetzt.",
      "spot": "Beginne mit einem Kandidaten in einem bivalenten Feld oder einem Conjugate Pair, denn dort setzt auch der Durchlauf mit der Annahme falsch sofort eine Ziffer."
    },
    "NISHIO_FORCING_CHAIN": {
      "what": "Ein Kandidat wird als wahr angenommen, und die Singles, die er erzwingt, enden in einem Widerspruch: einem leeren Feld ohne Kandidaten oder einer Einheit ohne Platz für eine Ziffer, die ihr fehlt.",
      "why": "Jeder Nackte oder Versteckte Single im Durchlauf ist eine sichere Folge der Annahme, also beweist der Widerspruch, dass die Annahme falsch ist. Der angenommene Kandidat wird gestrichen, und sonst wird nichts aus dem Durchlauf behalten.",
      "spot": "Teste einen Kandidaten X, dessen Feld mehrere bivalente Felder mit X sieht, denn nimmst du ihn als wahr an, wird jedes davon zu einem Nackten Single."
    },
    "CELL_FORCING_CHAIN": {
      "what": "Jeder Kandidat eines Felds wird nacheinander als wahr angenommen, wobei jedes Mal die folgenden Nackten und Versteckten Singles gesetzt werden, und die Ergebnisse werden verglichen.",
      "why": "Das Feld muss einen seiner Kandidaten enthalten, also folgt einer der Durchläufe dem wahren Fall. Eine Ziffer, die jeder Durchlauf in dasselbe Feld setzt, wird gesetzt, und ein Kandidat, den jeder Durchlauf streicht, wird gestrichen.",
      "spot": "Wähle ein Feld mit zwei oder drei Kandidaten, das bivalente Felder mit diesen Kandidaten sieht, sodass jede Annahme eine Folge von Singles auslöst."
    },
    "UNIT_FORCING_CHAIN": {
      "what": "Jeder Platz für eine Ziffer X in einer Einheit wird nacheinander als wahr angenommen, wobei jedes Mal die folgenden Nackten und Versteckten Singles gesetzt werden, und die Ergebnisse werden verglichen.",
      "why": "X muss irgendwo in die Einheit, also folgt einer der Durchläufe dem wahren Fall. Eine Ziffer, die jeder Durchlauf in dasselbe Feld setzt, wird gesetzt, und ein Kandidat, den jeder Durchlauf streicht, wird gestrichen.",
      "spot": "Beginne mit einem Conjugate Pair, das nur zwei Durchläufe braucht, und versuche dann Ziffern mit drei verbleibenden Plätzen in einer Einheit."
    },
    "FORCING_NET": {
      "what": "Ein Kandidat wird als wahr angenommen und über Locked Candidates sowie Nackte und Versteckte Singles verfolgt, wobei jeder Schritt auf mehrere frühere zurückgreifen kann, bis ein Widerspruch auftritt.",
      "why": "Jeder Schritt ist eine sichere Folge der Annahme, also beweist ein Widerspruch, ein leeres Feld ohne Kandidaten oder eine Einheit ohne Platz für eine Ziffer, dass die Annahme falsch ist. Nur der angenommene Kandidat wird gestrichen.",
      "spot": "Wenn die Singles ohne Widerspruch stocken, suche eine Ziffer, die in einer Einheit auf die Felder beschränkt ist, in denen ein Block eine Zeile oder Spalte kreuzt."
    },
    "BRUTE_FORCE": {
      "what": "Kein Muster: Ziffern werden in den leeren Feldern eine nach der anderen ausprobiert, mit einem Schritt zurück an jeder Sackgasse, bis das ganze Gitter gefüllt ist.",
      "why": "Ein Gitter, das ohne Regelverstoß gefüllt ist, ist eine Lösung, und ein gültiges Sudoku hat genau eine. Eine Ziffer aus dieser Lösung wird in ein leeres Feld gesetzt, ohne eine Begründung, der ein Spieler folgen könnte.",
      "spot": "Hier gibt es nichts zu entdecken: Wenn du von Hand raten musst, wähle ein bivalentes Feld und notiere, wo das Raten begann."
    }
  },
  "techAka": {
    "FULL_HOUSE": [
      "Volles Haus",
      "Letzte Ziffer"
    ],
    "NAKED_SINGLE": [
      "Nackte Einzelzahl",
      "Nackter Einer"
    ],
    "HIDDEN_SINGLE": [
      "Versteckte Einzelzahl",
      "Versteckter Einer"
    ],
    "LOCKED_TRIPLE": [
      "Gesperrte Dreiergruppe"
    ],
    "LOCKED_CANDIDATES_1": [
      "Block-Zeilen-Interaktion"
    ],
    "LOCKED_CANDIDATES_2": [
      "Zeilen-Block-Interaktion"
    ],
    "NAKED_PAIR": [],
    "NAKED_TRIPLE": [
      "Nackte Dreiergruppe"
    ],
    "HIDDEN_PAIR": [],
    "HIDDEN_TRIPLE": [
      "Versteckte Dreiergruppe"
    ],
    "NAKED_QUADRUPLE": [
      "Nackte Vierergruppe"
    ],
    "HIDDEN_QUADRUPLE": [
      "Versteckte Vierergruppe"
    ],
    "X_WING": [
      "Kreuzflügler"
    ],
    "SWORDFISH": [
      "Schwertfisch"
    ],
    "JELLYFISH": [
      "Qualle"
    ],
    "REMOTE_PAIR": [
      "Entfernte Paare"
    ],
    "BUG_PLUS_1": [
      "Zweiwertiges Zifferngrab + 1"
    ],
    "SKYSCRAPER": [
      "Wolkenkratzer"
    ],
    "TWO_STRING_KITE": [
      "Papierdrache",
      "Drachen"
    ],
    "TURBOT_FISH": [
      "Steinbutt"
    ],
    "EMPTY_RECTANGLE": [
      "Leeres Rechteck"
    ],
    "UNIQUENESS_1": [
      "Ausschluss-Rechteck Typ 1",
      "Verbotenes Rechteck Typ 1"
    ],
    "UNIQUENESS_2": [
      "Ausschluss-Rechteck Typ 2",
      "Verbotenes Rechteck Typ 2"
    ],
    "UNIQUENESS_3": [
      "Ausschluss-Rechteck Typ 3",
      "Verbotenes Rechteck Typ 3"
    ],
    "UNIQUENESS_4": [
      "Ausschluss-Rechteck Typ 4",
      "Verbotenes Rechteck Typ 4"
    ],
    "UNIQUENESS_5": [
      "Ausschluss-Rechteck Typ 5",
      "Verbotenes Rechteck Typ 5"
    ],
    "UNIQUENESS_6": [
      "Ausschluss-Rechteck Typ 6",
      "Verbotenes Rechteck Typ 6"
    ],
    "HIDDEN_RECTANGLE": [
      "Verstecktes Rechteck"
    ],
    "AVOIDABLE_RECTANGLE_1": [
      "Vermeidbares Rechteck Typ 1"
    ],
    "AVOIDABLE_RECTANGLE_2": [
      "Vermeidbares Rechteck Typ 2"
    ],
    "FINNED_X_WING": [
      "X-Wing mit Flossen"
    ],
    "SASHIMI_X_WING": [],
    "FINNED_SWORDFISH": [
      "Swordfish mit Flossen"
    ],
    "SASHIMI_SWORDFISH": [],
    "FINNED_JELLYFISH": [
      "Jellyfish mit Flossen"
    ],
    "SASHIMI_JELLYFISH": [],
    "SIMPLE_COLORS": [
      "Einfaches Färben",
      "Färben"
    ],
    "MULTI_COLORS": [
      "Mehrfaches Färben"
    ],
    "MEDUSA_3D": [],
    "X_CHAIN": [
      "Einerkette",
      "X-Kette"
    ],
    "X_CYCLES": [],
    "XY_CHAIN": [
      "Zweierkette",
      "XY-Kette"
    ],
    "NICE_LOOP": [
      "Nette Schleife",
      "Kontinuierliche Nice Loop",
      "Diskontinuierliche Nice Loop"
    ],
    "ALS_XY_CHAIN": [
      "ALS-Kette"
    ],
    "AIC": [],
    "DEATH_BLOSSOM": [
      "Todesblüte"
    ],
    "PATTERN_OVERLAY": [
      "Schablonen"
    ],
    "FORCING_CHAIN": [
      "Zwangskette"
    ],
    "FORCING_NET": [
      "Zwangsnetz"
    ],
    "BRUTE_FORCE": [
      "Ausprobieren"
    ]
  },
  "kin": {
    "FULL_HOUSE": [
      "Nackter und Versteckter Single zugleich"
    ],
    "NAKED_SINGLE": [
      "nackte Untermenge der Größe eins"
    ],
    "HIDDEN_SINGLE": [
      "1-Fisch",
      "versteckte Untermenge der Größe eins"
    ],
    "LOCKED_PAIR": [
      "Nacktes Paar, das zwei Einheiten bereinigt"
    ],
    "LOCKED_TRIPLE": [
      "Nackter Dreier, der zwei Einheiten bereinigt"
    ],
    "LOCKED_CANDIDATES_1": [
      "1-Fisch: Block auf Linie"
    ],
    "LOCKED_CANDIDATES_2": [
      "Zeilen-Block-Interaktion",
      "1-Fisch: Linie auf Block"
    ],
    "NAKED_PAIR": [
      "Kehrseite einer versteckten Untermenge",
      "in einer Linie: X-Wing, seitlich gesehen"
    ],
    "NAKED_TRIPLE": [
      "Kehrseite einer versteckten Untermenge",
      "in einer Linie: Swordfish, seitlich gesehen"
    ],
    "NAKED_QUADRUPLE": [
      "Kehrseite einer versteckten Untermenge",
      "in einer Linie: Jellyfish, seitlich gesehen"
    ],
    "HIDDEN_PAIR": [
      "Kehrseite einer nackten Untermenge",
      "in einer Linie: X-Wing, seitlich gesehen"
    ],
    "HIDDEN_TRIPLE": [
      "Kehrseite einer nackten Untermenge",
      "in einer Linie: Swordfish, seitlich gesehen"
    ],
    "HIDDEN_QUADRUPLE": [
      "Kehrseite einer nackten Untermenge",
      "in einer Linie: Jellyfish, seitlich gesehen"
    ],
    "X_WING": [
      "2-Fisch",
      "Nacktes Paar, seitlich gesehen",
      "X-Cycle mit 4 Kandidaten"
    ],
    "SWORDFISH": [
      "3-Fisch",
      "Nackter Dreier, seitlich gesehen"
    ],
    "JELLYFISH": [
      "4-Fisch",
      "Nackter Vierer, seitlich gesehen"
    ],
    "SQUIRMBAG": [
      "5-Fisch",
      "Kehrseite eines kleineren Fischs"
    ],
    "WHALE": [
      "6-Fisch",
      "Kehrseite eines kleineren Fischs"
    ],
    "LEVIATHAN": [
      "7-Fisch",
      "Kehrseite eines kleineren Fischs"
    ],
    "SKYSCRAPER": [
      "in Form eines Turbot Fish",
      "X-Chain mit 4 Kandidaten",
      "zwei Sashimi X-Wings"
    ],
    "TWO_STRING_KITE": [
      "in Form eines Turbot Fish",
      "X-Chain mit 4 Kandidaten"
    ],
    "TURBOT_FISH": [
      "X-Chain mit 4 Kandidaten"
    ],
    "EMPTY_RECTANGLE": [
      "Grouped Nice Loop"
    ],
    "W_WING": [
      "eine kurze AIC, nicht gebogen"
    ],
    "XY_WING": [
      "Y-Wing",
      "gebogener Dreier",
      "XY-Chain aus 3 Feldern"
    ],
    "XYZ_WING": [
      "gebogener Dreier",
      "ALS-XZ"
    ],
    "WXYZ_WING": [
      "gebogener Vierer",
      "ALS-XZ"
    ],
    "SIMPLE_COLORS": [
      "alle X-Chains in einem Cluster"
    ],
    "MULTI_COLORS": [
      "X-Chains und Schleifen über zwei Cluster"
    ],
    "MEDUSA_3D": [
      "Färben über alle Ziffern hinweg"
    ],
    "REMOTE_PAIR": [
      "XY-Chain aus einem einzigen Paar"
    ],
    "X_CHAIN": [
      "AIC mit einer einzigen Ziffer"
    ],
    "X_CYCLES": [
      "Nice Loop mit einer einzigen Ziffer"
    ],
    "GROUPED_X_CYCLES": [
      "Grouped Nice Loop mit einer einzigen Ziffer"
    ],
    "XY_CHAIN": [
      "XY-Wing ist der Fall mit 3 Feldern"
    ],
    "NICE_LOOP": [
      "eine AIC, als Schleife geschrieben"
    ],
    "AIC": [
      "Oberbegriff für X- und XY-Chains"
    ],
    "ALS_XZ": [
      "ALS-Kette aus zwei Mengen",
      "VWXYZ-Wing ist ein Sonderfall"
    ],
    "ALS_XY_WING": [
      "XY-Wing aus Mengen"
    ],
    "ALS_XY_CHAIN": [
      "XY-Chain aus Mengen"
    ],
    "DEATH_BLOSSOM": [
      "Cell Forcing Chain über Mengen"
    ],
    "SUE_DE_COQ": [
      "Two-Sector Disjoint Subsets"
    ],
    "AVOIDABLE_RECTANGLE_1": [
      "Unique Rectangle aus selbst gelösten Feldern"
    ],
    "AVOIDABLE_RECTANGLE_2": [
      "Unique Rectangle aus selbst gelösten Feldern"
    ],
    "ALIGNED_PAIR_EXCLUSION": [
      "XYZ-Wing ist ein Sonderfall"
    ],
    "PATTERN_OVERLAY": [
      "alle Muster einer Ziffer zugleich"
    ]
  },
  "categories": {
    "Singles": {
      "label": categoryLabels["Singles"],
      "note": "Die Grundlage jeder Lösung: ein Feld mit nur einer möglichen Ziffer oder eine Ziffer mit nur einem möglichen Feld."
    },
    "Intersections": {
      "label": categoryLabels["Intersections"],
      "note": "Wo ein Block eine Zeile oder Spalte kreuzt: Liegen die Kandidaten einer Ziffer nur in der Schnittmenge, fällt die Ziffer im Rest der anderen Einheit weg."
    },
    "Subsets": {
      "label": categoryLabels["Subsets"],
      "note": "N Felder, die zusammen nur N Ziffern enthalten, sperren diese Ziffern ein, ob offen sichtbar oder versteckt."
    },
    "Basic Fish": {
      "label": categoryLabels["Basic Fish"],
      "note": "Eine Ziffer, deren Plätze in N Zeilen in dieselben N Spalten fallen (oder umgekehrt), wodurch sie im Rest dieser Linien wegfällt."
    },
    "Finned Fish": {
      "label": categoryLabels["Finned Fish"],
      "note": "Ein Fisch mit zusätzlichen Kandidaten, der Flosse. Er funktioniert trotzdem, aber nur für Felder, die auch die Flosse sehen."
    },
    "Complex Fish": {
      "label": categoryLabels["Complex Fish"],
      "note": "Fische, die neben Zeilen und Spalten auch Blöcke nutzen."
    },
    "Single Digit Patterns": {
      "label": categoryLabels["Single Digit Patterns"],
      "note": "Kurze Ketten auf einer einzigen Ziffer, gebaut aus zwei Strong Links, die ein Weak Link verbindet."
    },
    "Wings": {
      "label": categoryLabels["Wings"],
      "note": "Einige wenige Felder, deren Kandidaten garantieren, dass eines von ihnen eine bestimmte Ziffer enthält, sodass jedes Feld, das sie alle sieht, diese Ziffer verliert."
    },
    "Uniqueness": {
      "label": categoryLabels["Uniqueness"],
      "note": "Nutze diese Techniken nur, wenn du weißt oder annimmst, dass das Sudoku genau eine Lösung hat. Sie schließen Muster aus, die mindestens zwei Lösungen zuließen. Für Hinweise kannst du sie in den Einstellungen abschalten."
    },
    "Chains and Loops": {
      "label": categoryLabels["Chains and Loops"],
      "note": "Inferenzen, die über Strong Links und Weak Links weitergereicht werden, bis die beiden Enden etwas entscheiden."
    },
    "Coloring": {
      "label": categoryLabels["Coloring"],
      "note": "Kandidaten, die durch Strong Links verbunden sind, bekommen zwei Farben: Eine Farbe ist ganz wahr, die andere ganz falsch."
    },
    "Almost Locked Sets": {
      "label": categoryLabels["Almost Locked Sets"],
      "note": "Gruppen von Feldern, die einen Kandidaten zu viel haben, um gesperrt zu sein, gegeneinander ausgespielt."
    },
    "Miscellaneous": {
      "label": categoryLabels["Miscellaneous"],
      "note": "Seltene Muster, die in keine andere Familie passen."
    },
    "Last Resort": {
      "label": categoryLabels["Last Resort"],
      "note": "Dazu gehören seltene Muster, das Prüfen möglicher Platzierungen und die abschließende Suche nach einer Lösung."
    }
  },
  "levels": levels,
  "bandLeads": {
    "Beginner": "Ein sanfter Einstieg",
    "Easy": "Entspannt",
    "Medium": "Notizen helfen",
    "Hard": "Ein Trick oder mehrere",
    "Unfair": "Für Experten",
    "Extreme": "Für Profis",
    "Nightmare": "Das Schwerste, was es gibt"
  },
  "bandNotes": {
    "Beginner": "Full Houses und einfache Singles",
    "Easy": "nur Singles",
    "Medium": "Locked Candidates und Untermengen",
    "Hard": "Fische, Wings, Kites und Unique Rectangles",
    "Unfair": "Ketten, ALS und Fische mit Flossen",
    "Extreme": "Forcing Chains, Forcing Nets oder über 1800 Punkte",
    "Nightmare": "keine bestimmte Technik erforderlich"
  },
  "rating": {
    "summary": "Die HoDoKu-Bewertung addiert die Punkte für jeden Schritt der HoDoKu-Lösung. Die Punktzahl und die schwierigste Technik bestimmen die Stufe. Deine Hinweise können einem anderen Lösungsweg folgen.",
    "points": [
      {
        "title": "Die Suchreihenfolge von HoDoKu",
        "text": "Für die Bewertung prüft sudokUI die Techniken in der festen Reihenfolge von HoDoKu und wendet die erste passende an. Ein anderer Schritt könnte weniger Punkte kosten. Greift keine logische Technik, kommt Brute Force zum Einsatz."
      },
      {
        "title": "HoDoKus eigene Zahl",
        "text": "sudokUI bewertet mit dem Löser von HoDoKu 2.2. Ein Nackter Single kostet 4 Punkte, ein X-Wing 140 und ein Forcing Net 700. Bei allen 12.472 von sudokUI für den Test erzeugten Sudokus stimmten Stufe, genaue Punktzahl und jeder Lösungsschritt mit HoDoKu überein."
      },
      {
        "title": "Wie Hinweis und Schritte einen Zug auswählen",
        "text": "Standardmäßig prüfen Hinweis und Schritte zuerst die Techniken von HoDoKu. Passt keine davon, prüfen sie die weiteren Techniken von sudokUI. Sie können dasselbe Muster an einer anderen Stelle finden. Deshalb kann dein Lösungsweg von dem der Bewertung abweichen. In den Einstellungen kannst du die vollständige Suchreihenfolge von sudokUI wählen, die Übung und Analyse bereits verwenden. Schaltest du die Eindeutigkeit aus, überspringen Hinweis und Schritte alle Techniken, die sie voraussetzen. Die Bewertung bleibt gleich."
      },
      {
        "title": "Die eigene Bewertung von sudokUI, eine Vorabversion",
        "text": "Die sudokUI-Bewertung schätzt den Aufwand für ein Sudoku. Sie berücksichtigt das Finden von Ziffern und das Ausschließen von Kandidaten. Reichen die einfachen Schritte zum ersten Mal nicht aus, kommt der Aufwand hinzu, herauszufinden, wie es weitergeht. Deine Zeit und deine Hinweise ändern die Bewertung nie. Sie wurde anhand von Lösungszeiten zweier anderer Websites abgestimmt und bleibt eine Vorabversion, bis sie mit neuen Spielern getestet ist. Tippe auf die Zahl über dem Spielfeld, um die drei Bewertungen zu vergleichen und HoDoKu oder sudokUI zu wählen. Du kannst auch in den Einstellungen unter „Bewertung des Sudokus“ wechseln. HoDoKu bleibt der Standard und bestimmt die Stufe."
      },
      {
        "title": "Die fünf Stufen von HoDoKu",
        "text": "Die Stufe wird so bestimmt wie in HoDoKu. Sie beginnt bei der Stufe der schwersten Technik auf dem Lösungsweg und steigt dann um je eine Stufe, solange die Summe über der Grenze der Stufe liegt: 800 für Leicht, 1000 für Mittel, 1600 für Schwer und 1800 für Unfair. Extrem hat keine Grenze. Ein Lösungsweg mit einem X-Wing macht ein Sudoku mindestens Schwer, und eine Summe über 1800 macht es Extrem."
      },
      {
        "title": "Anfänger und Albtraum",
        "text": "Unter Neues Spiel gibt es außerdem zwei engere Untergruppen: Anfänger, die Sudokus der Stufe Leicht mit einer Bewertung von 400 oder weniger, und Albtraum, die Sudokus der Stufe Extrem mit einer Bewertung über 3000. Sie bestimmen, welche Sudokus du bekommst; die Stufe, die ein Sudoku anzeigt, ist trotzdem eine der fünf."
      },
      {
        "title": "Jedes Sudoku bewerten",
        "text": "Importiere ein Sudoku aus 81 Zeichen oder tippe eines von Hand ein. sudokUI prüft zuerst, ob es genau eine Lösung hat, und bewertet es dann, bevor du spielst."
      }
    ]
  },
  "method": {
    "name": "Schneller lösen",
    "title": "Sudoku schneller lösen | sudokUI",
    "description": "Übe, Sudoku schneller zu lösen. Suche nach Singles, probiere die Snyder-Notation aus und lerne, wann sich Kandidatennotizen lohnen. Auf Papier oder in sudokUI.",
    "h1": "So löst du Sudoku schneller",
    "lead": "Verschaffe dir einen Überblick, bevor du alle Kandidaten einträgst. Mach dir Notizen, wenn sie dir helfen. Diesen Ablauf kannst du auf Papier oder in sudokUI üben.",
    "sections": [
      {
        "heading": "Suche das Spielfeld ab",
        "paragraphs": [
          "Wähle eine Ziffer und einen Block, in dem sie fehlt. Prüfe jede Zeile und Spalte, die durch den Block verläuft. Steht die Ziffer dort schon, kannst du alle Felder des Blocks in dieser Zeile oder Spalte ausschließen.",
          "Bleibt im Block nur ein mögliches Feld, trage die Ziffer dort ein. Damit hast du durch Absuchen über Kreuz einen Versteckten Single gefunden. Suche in den anderen Blöcken weiter, bevor du zur nächsten Ziffer wechselst.",
          "Wenn du die Blöcke nach den Ziffern 1 bis 9 abgesucht hast, suche in jeder Zeile und Spalte nach versteckten Singles. Hat eine fehlende Ziffer nur einen möglichen Platz? Prüfe dann jedes leere Feld auf einen nackten Single. Passt dort nur eine Ziffer? Prüfe nach jedem Eintrag die Zeile, die Spalte und den Block noch einmal. Wiederhole dann die Suche."
        ]
      },
      {
        "heading": "Die Snyder-Notation",
        "paragraphs": [
          "Bei der nach Thomas Snyder benannten Snyder-Notation notierst du eine Ziffer in einem Block nur dann, wenn sie dort genau zwei mögliche Plätze hat. Markiere beide Felder im Modus Ecke. Können zwei Ziffern jeweils nur in denselben beiden Feldern stehen, bilden sie ein verstecktes Paar.",
          "Angenommen, im mittleren Block links kommt die 6 nur in r4c1 und r5c1 infrage. Beide Felder liegen in Spalte 1. Du kannst die 6 also im Rest der Spalte streichen. Das ist Pointing."
        ]
      },
      {
        "heading": "Eine mögliche Reihenfolge zum Üben",
        "paragraphs": [
          "Wenn du keine Singles mehr findest, kommen Pointing und Claiming an die Reihe. Prüfe für Claiming die gesamte Zeile oder Spalte. Liegen alle möglichen Plätze einer fehlenden Ziffer in einem Block, kannst du die Ziffer im Rest des Blocks streichen. Suche danach nach nackten und versteckten Paaren und Dreiern. Ergänze bei Bedarf die Kandidatenlisten.",
          "Probiere X-Wing, Skyscraper und 2-String Kite für eine einzelne Ziffer, dann XY-Wing und W-Wing für bivalente Felder und schließlich Ketten. Der Leitfaden gruppiert die Techniken nach Familien. Für die Bewertung nutzt sudokUI die feste Reihenfolge von HoDoKu und bei Bedarf Brute Force. Hinweis und Schritte nehmen den ersten Zug, den sie mit deinen Einstellungen finden.",
          "Suche nach jeder Streichung erneut nach Singles. Wenn du einen Kandidaten streichst, bleibt für eine Ziffer vielleicht nur ein Feld übrig oder für ein Feld nur eine Ziffer."
        ]
      },
      {
        "heading": "Sudokus für Experten: erst Kandidaten, dann Links",
        "paragraphs": [
          "Wenn du keine Singles mehr findest, suche eine Ziffer mit nur zwei möglichen Plätzen in einer Einheit oder ein Feld mit nur zwei Kandidaten. In beiden Fällen trifft genau eine der beiden Möglichkeiten zu. Verfolge, was sich aus jeder Wahl ergibt. Schließen beide Wege denselben Kandidaten aus, kannst du ihn streichen. Das Färben hilft dir, beide Möglichkeiten im Blick zu behalten.",
          "Ziehe Schlüsse aus der Eindeutigkeit nur, wenn du weißt oder annimmst, dass das Sudoku genau eine Lösung hat. Stünden in allen vier Ecken eines Unique Rectangles dieselben zwei Ziffern, könntest du sie vertauschen und hättest eine weitere Lösung. In mindestens einer Ecke muss daher eine andere Ziffer stehen."
        ]
      },
      {
        "heading": "Übe ein Muster nach dem anderen",
        "paragraphs": [
          "Wähle unter Lernen eine Technik aus. Standardmäßig öffnet sich die Übung an einer Stelle, an der du diese Technik anwenden kannst. Möchtest du von vorn beginnen, schalte in den Einstellungen unter „Üben“ die Option „Zur Technik springen“ aus.",
          "Für Übungsideen wähle im Leitfaden „Lohnendste zuerst“. Die Rangfolge beruht auf einer Stichprobe aus Rätseln, die sudokUI erzeugt hat. Der sudokUI-Punktwert jeder Technik wird mit dem Anteil der Rätsel multipliziert, in denen der vollständige Löser sie mindestens einmal genutzt hat."
        ]
      },
      {
        "heading": "Wie Hinweis und Analyse deine Notizen lesen",
        "paragraphs": [
          "Neue Spiele beginnen mit ausgeschalteten Auto-Kandidaten. Springst du beim Üben direkt zur Technik, sind sie eingeschaltet.",
          "Snyder-Notizen sind unvollständig. Wähle auf Nachfrage „Das sind unvollständige Notizen“. Hinweis und Analyse berücksichtigen die eingetragenen Ziffern und die Kandidaten, die die App bereits gestrichen hat. Auch eine Ziffer, die du nicht notiert hast, kann noch passen.",
          "Wähle „Das sind meine verbleibenden Kandidaten“ nur dann, wenn du in jedem Feld mit Notizen alle verbleibenden Kandidaten eingetragen hast. Hinweis und Analyse lesen dann die Eck- und Mittelnotizen jedes Felds als eine gemeinsame Liste. Beide Werkzeuge zählen als Hilfe."
        ]
      }
    ]
  },
  "landings": {
    "/daily-sudoku/": {
      "name": "Sudoku des Tages",
      "title": "Sudoku des Tages: kostenlos und für alle gleich | sudokUI",
      "description": "Jeden Tag ein neues Sudoku, gleich für alle Spieler weltweit. Kostenlos, ohne Konto, ohne Werbung. Löse das Sudoku des Tages und vergleiche Zeiten mit Freunden.",
      "h1": "Sudoku des Tages",
      "lead": "Jeden Tag ein neues Sudoku, gleich für alle Spieler der Welt. Löse es und vergleiche dann deine Zeit mit Freunden, die genau dasselbe Spielfeld gespielt haben.",
      "sections": [
        {
          "heading": "So funktioniert es",
          "paragraphs": [
            "Um Mitternacht deiner Ortszeit öffnet sich ein neues Sudoku. Löst du es ohne Hilfe, kannst du deine Zeit am Tag der Veröffentlichung oder bis zu 7 Tage später senden. Die Ergebnisse zeigen, wie viele Lösungen ohne Hilfe eingegangen sind. Ab 10 Einsendungen erscheint eine gerundete typische Zeit. Sie wird nach jeweils 10 weiteren Einsendungen aktualisiert."
          ]
        },
        {
          "heading": "Wie schwer ist es?",
          "paragraphs": [
            "Das tägliche Sudoku hat meist die Stufe Mittel oder Schwer. Die obere Leiste zeigt standardmäßig die Stufe und die HoDoKu-Bewertung. Um beides bis zum Ende auszublenden, aktiviere in den Einstellungen „Schwierigkeit beim Spielen verbergen“."
          ]
        },
        {
          "heading": "Ein faires Rennen",
          "paragraphs": [
            "Das Sudoku des Tages beginnt für alle mit ausgeschalteten Auto-Kandidaten. Löst du es ohne etwas aus dem Bereich Hilfen, etwa Hinweise, Prüfen oder Auto-Kandidaten, zählt das Ergebnis als ohne Hilfe gelöst.",
            "Wenn deine Zeit zählt, teilst du sie über „Freunde herausfordern“ zusammen mit einem Link zum Sudoku. Hat dein Gerät kein Teilen-Menü, kopiert die App die Nachricht. Wenn die Zeit nicht zählt, teilst du über „Sudoku teilen“ das Sudoku ohne Zeitangabe."
          ]
        }
      ],
      "cta": "Sudoku des Tages spielen",
      "related": [
        "So funktioniert die HoDoKu-Bewertung",
        "Alle Techniken erklärt"
      ]
    },
    "/sudoku-solver/": {
      "name": "Sudoku-Löser",
      "title": "Sudoku-Löser, der jeden Schritt erklärt | sudokUI",
      "description": "Gib ein Sudoku mit genau einer Lösung ein. Verfolge einen Lösungsweg Schritt für Schritt mit Erklärungen auf dem Spielfeld und bei Bedarf mit Brute Force.",
      "h1": "Ein Sudoku-Löser, der jeden Schritt erklärt",
      "lead": "Gib ein gültiges Sudoku mit genau einer Lösung ein. sudokUI erklärt jeden Zug auf dem Spielfeld. Ist mit deinen Einstellungen kein logischer Schritt zu finden, kann die Funktion „Schritte“ per Brute Force eine Ziffer setzen und fortfahren.",
      "sections": [
        {
          "heading": "Gib dein Sudoku ein",
          "paragraphs": [
            "Wähle Importieren und füge das Sudoku als 81 Zeichen ein (Ziffern, mit Punkten oder Nullen für leere Felder), oder wähle Neu, dann Eintippen, und tippe die Vorgaben auf das Spielfeld. sudokUI prüft, ob das Sudoku genau eine Lösung hat, bevor es beginnt."
          ]
        },
        {
          "heading": "Sieh den ganzen Lösungsweg",
          "paragraphs": [
            "„Schritte“ zeigt einen vollständigen Lösungsweg. In jeder Stellung wird der erste Zug gewählt, den der Löser mit deinen Einstellungen findet. Der Schritt mit den meisten sudokUI-Punkten gilt als Knackpunkt, außer wenn der Weg nur aus Singles besteht. Wähle einen Schritt aus, um das Spielfeld direkt davor zu sehen."
          ]
        },
        {
          "heading": "Oder geh Schritt für Schritt vor",
          "paragraphs": [
            "Hinweis nennt die Technik und kann dir den Zug zeigen, bevor du ihn anwendest. Die Analyse zeigt für jede aktivierte Technik, die sie in dieser Stellung findet, ein Beispiel. Prüfen markiert falsche Zahlen."
          ]
        },
        {
          "heading": `Entdecke ${COUNTS.catalogued} Techniken`,
          "paragraphs": [
            `Der Leitfaden erklärt ${COUNTS.catalogued} Techniken. Du kannst ${COUNTS.practice} davon an echten Rätseln üben. Vor jedem Hinweis gleicht sudokUI alle vorgeschlagenen Einträge und Streichungen mit der Lösung ab.`
          ]
        },
        {
          "heading": "Auf deinem Gerät lösen",
          "paragraphs": [
            "Der Löser läuft auf deinem Gerät ohne Konto oder Werbung. Einmal geladen, funktioniert er auch offline. Wenn du online spielst, meldet die App standardmäßig den Beginn und den Abschluss einer Partie ohne Spieler-ID. Du kannst die Zählung in den Einstellungen ausschalten."
          ]
        }
      ],
      "cta": "Löser öffnen",
      "puzzleBox": "Dieses Sudoku lösen",
      "related": [
        "Alle Techniken erklärt",
        "So funktioniert die HoDoKu-Bewertung"
      ]
    },
    "/hodoku/": {
      "name": "HoDoKu",
      "title": "HoDoKu-kompatible Sudoku-Bewertung im Browser | sudokUI",
      "description": "Prüfe die Schwierigkeit eines Sudokus im Browser nach den Bewertungsregeln von HoDoKu. Nutze sudokUI auf Handy, Tablet, Mac oder PC, auch offline.",
      "h1": "HoDoKu-kompatible Bewertungen, in deinem Browser",
      "lead": "sudokUI bewertet Sudokus im Browser nach den Regeln von HoDoKu. Spiele auf dem Handy, Tablet oder Computer ohne Installation. Nach dem Laden funktioniert die App auch offline.",
      "sections": [
        {
          "heading": "Was HoDoKu ist",
          "paragraphs": [
            "HoDoKu ist ein kostenloses Programm von Bernhard Hobiger zum Erzeugen, Lösen, Üben und Analysieren von Sudokus, geschrieben in Java und veröffentlicht unter der GPLv3. Sein Technikkatalog und seine Punkte wurden zu einer verbreiteten Referenz, um die Schwierigkeit von Sudokus zu bewerten. Bernhard Hobiger veröffentlichte Version 2.2 im Jahr 2012."
          ]
        },
        {
          "heading": "Was sudokUI mit HoDoKu gemeinsam hat",
          "paragraphs": [
            "sudokUI verwendet die Reihenfolge der Techniken und die Punktregeln von HoDoKu 2.2. Bei allen 12.472 von sudokUI für den Test erzeugten Sudokus stimmten Stufe, genaue Punktzahl und jeder Lösungsschritt mit HoDoKu überein.",
            "Auch die fünf Schwierigkeitsstufen sind die von HoDoKu, mit den Grenzen von HoDoKu: Leicht (800), Mittel (1000), Schwer (1600), Unfair (1800) und Extrem ohne Grenze. Die Stufe eines Sudokus ist die höchste Stufe aller Techniken auf seinem Lösungsweg, angehoben, solange seine Bewertung über der Grenze liegt, wie in HoDoKu."
          ]
        },
        {
          "heading": "Wo sie sich unterscheiden",
          "paragraphs": [
            "sudokUI ist ein unabhängiges Projekt und steht in keiner Verbindung zu HoDoKu.",
            "Für Hinweise, Schritte und Üben nutzt sudokUI einen eigenen Löser. Er ergänzt Techniken, die HoDoKu nicht hat, etwa WXYZ-Wing, Chute Remote Pair, 3D Medusa, Fireworks, Tridagon und Exocet, und lässt einige Techniken von HoDoKu weg, etwa Mutant- und Kraken-Fische. Der Weg seiner Hinweise kann deshalb von dem von HoDoKu abweichen, und die Punkte seiner Schritte ergeben nicht immer die Bewertung.",
            "sudokUI hat auch eine eigene Bewertung, eine Vorabversion, die du in den Einstellungen einschalten kannst. Sie schätzt, wie viel Arbeit ein Sudoku für einen Menschen ist, und wurde anhand von Lösungszeiten zweier anderer Websites abgestimmt. Voreingestellt bleibt die HoDoKu-Bewertung: Sie ist der Maßstab, den jeder in HoDoKu selbst prüfen kann.",
            "Unter Neues Spiel gibt es außerdem zwei engere Untergruppen, die HoDoKu nicht hat: Anfänger, die Sudokus der Stufe Leicht mit einer Bewertung von 400 oder weniger, und Albtraum, die Sudokus der Stufe Extrem mit einer Bewertung über 3000. Die Stufe eines Sudokus ist immer eine der fünf von HoDoKu."
          ]
        },
        {
          "heading": "Dasselbe Sudoku in beiden",
          "paragraphs": [
            "Zum Vergleich der Bewertungen füge dieselben 81 Zeichen in beide Programme ein. HoDoKu sucht Feld für Feld. Drehst du das Gitter oder vertauschst du Ziffern, kann sich die Bewertung ändern. Füge das Sudoku in sudokUI unter „Importieren“ ein und wähle „Bewertung zeigen“. Lade das Sudoku, um unter „Schritte“ den Lösungsweg oder unter „Analyse“ die aktuell möglichen Techniken zu sehen."
          ]
        }
      ],
      "cta": "sudokUI öffnen",
      "related": [
        "So funktioniert die HoDoKu-Bewertung",
        "Punkte jeder Technik",
        "Warum eine sudokUI-Bewertung?",
        "Die Website von HoDoKu"
      ]
    },
    "/sudokui-rating/": {
      "name": "Die sudokUI-Bewertung",
      "title": "sudokUI-Bewertung: eine Zahl für den Aufwand | sudokUI",
      "description": "Was die sudokUI-Bewertung misst, wie sie im Vergleich mit echten Lösungszeiten abschneidet, wo sie noch falschliegt und wo du den offenen Code findest.",
      "h1": "Warum eine sudokUI-Bewertung?",
      "lead": "Eine Zahl für den Aufwand, den ein Sudoku für einen Menschen bedeutet. Hier steht, wie sie funktioniert, was unsere Tests ergeben haben und wo sie noch falschliegt.",
      "sections": [
        {
          "heading": "Name und Zahl sind zweierlei",
          "paragraphs": [
            "„Schwer“ ist ein Name. Er sagt dir, was für ein Sudoku dich erwartet. „1730“ ist eine Zahl. Damit lassen sich zwei Sudokus der Stufe Schwer in eine Reihenfolge bringen.",
            "sudokUI hält beides auseinander. Die Namen, von Leicht bis Extrem, stammen von HoDoKu, einem kostenlosen Sudokuprogramm, und nach ihnen richten sich deine Rekorde und Zeiten. Die sudokUI-Bewertung ist nur eine Zahl. Wenn du sie wählst, bekommt kein Sudoku, das du schon gespielt hast, einen anderen Namen.",
            "Die beiden sind sich meistens einig, aber nicht immer. Ein Sudoku der Stufe Mittel kann eine höhere Zahl bekommen als eines der Stufe Schwer."
          ]
        },
        {
          "heading": "Was HoDoKu und SE gut können",
          "paragraphs": [
            "HoDoKu zählt die Punkte aller Schritte auf seinem Lösungsweg zusammen. Bei SE zählt der schwierigste Schritt auf dem eigenen Lösungsweg. Vielleicht findest du einen anderen Weg durch dasselbe Sudoku.",
            "Sieht die HoDoKu-Bewertung das wirklich? Wir haben sie an den Lösungszeiten von Menschen auf einer britischen Sudoku-Website überprüft. Nimm zwei Sudokus, die dort in kurzem Abstand erschienen und gleich eingestuft waren und deren schwerster Schritt dieselbe SE-Bewertung hat. Bei 62 % dieser Paare sagt die HoDoKu-Bewertung trotzdem richtig, welches der beiden länger dauert. Ein Münzwurf käme auf 50 %. Sie zählt alle Schritte zusammen, auch die, die eine Bewertung des schwersten Schritts nicht sehen kann.",
            "Keine der beiden wurde je an Lösungszeiten von Menschen angepasst. Tippe auf die Zahl über dem Spielfeld, um alle drei Bewertungen zu vergleichen. Unter „Auf dem Spielfeld anzeigen“ wählst du HoDoKu oder sudokUI. SE dient nur zum Vergleich. Unter „Neu“ kannst du mit dem Zeiger auf der gewählten Skala ein Sudoku suchen."
          ]
        },
        {
          "heading": "Was unsere Zahl misst",
          "paragraphs": [
            "Wir geben nicht jeder Technik ihren eigenen Preis. Wir fragen, wie lange ein Mensch sucht, bis er das Nächste findet. Vor allem drei Dinge entscheiden darüber:"
          ],
          "points": [
            "Wie viel es zu finden gibt. Lassen sich gerade neun Ziffern eintragen, siehst du bald eine davon. Ist es nur eine einzige, suchst du das ganze Gitter ab.",
            "Wie dicht das Gitter mit Kandidaten gefüllt ist, wenn du feststeckst. Unter 150 Kandidaten ist ein Muster schwerer zu finden als unter 60.",
            "Das erste Mal, dass deine gewohnten Methoden nicht reichen. Du musst das Gitter mit anderen Augen ansehen. Das kostet einmal viel und danach deutlich weniger. Die Suche nach langen Ketten zählt doppelt, die nach den allerschwersten Schritten um ein Vielfaches mehr."
          ]
        },
        {
          "heading": "Vom Aufwand zur Zahl",
          "paragraphs": [
            "Das Programm mittelt den Suchaufwand von 101 gedachten Personen, jede mit etwas anderem Glück, beim Einsetzen der Ziffern. Dazu kommen die Arbeit beim Streichen von Kandidaten und der Mehraufwand beim ersten schwierigen Übergang. Im üblichen Bereich bedeuten 500 Punkte mehr etwa den zwei- bis zweieinhalbfachen Aufwand.",
            "Doppelter Aufwand heißt nicht doppelte Zeit. Auf der britischen Website bedeuteten 1000 Punkte mehr von einem leichten zu einem schweren Sudoku etwa doppelt so viel Zeit und zwischen zwei schweren etwa anderthalbmal so viel. Bei den Spielern einer chinesischen App wächst die Zeit stärker.",
            "Ein Abstand unter 100 Punkten sagt wenig. Liegen zwei schwere Sudokus so nah beieinander, stimmt die Reihenfolge nur etwas öfter als bei einem Münzwurf."
          ]
        },
        {
          "heading": "Die Ergebnisse",
          "paragraphs": [
            "Die britische Website veröffentlichte tägliche Sudokus zusammen mit der Durchschnittszeit, die ihre Leser gemeldet hatten. Wir haben Paare von Sudokus genommen, die dort gleich eingestuft waren und am selben Wochentag in kurzem Abstand erschienen sind. Dann haben wir jede Bewertung gefragt, für welches der beiden die Leser länger gebraucht haben."
          ],
          "table": {
            "caption": "Paare in der richtigen Reihenfolge",
            "columns": [
              "Alle Sudokus",
              "Beide ab Stufe Schwer"
            ],
            "coin": "Die Linie steht bei 50 %. So viel schafft ein Münzwurf. Schwer ist die Stufe von HoDoKu.",
            "after": [
              "Es waren 6403 Paare, davon 1440 mit beiden Rätseln ab Stufe Schwer. Zwischen den Rätseln eines Paars lagen höchstens 91 Tage. Gleiche Zeit oder Bewertung zählte halb. Ein Prozentpunkt zwischen SE und HoDoKu insgesamt ist zu wenig für ein Urteil. Bei den schweren Paaren lag HoDoKu in den gerundeten Werten elf Prozentpunkte vorn.",
              "Unsere Zeile ist die vorsichtige. Die Bewertung ist zum Teil mit Sudokus genau dieser Website entstanden, und das könnte ihr einen Heimvorteil geben. Drei Preise darin haben wir nach den Lösungszeiten von Menschen festgelegt, und die meisten dieser Zeiten kamen von dieser Website. Für diese Tabelle haben wir die drei neu festgelegt, allein nach den Zeiten der chinesischen App. Die Version in sudokUI kommt auf 81 % und 80 %.",
              "Ganz ausgeglichen ist der Vergleich nicht. Die HoDoKu- und die SE-Bewertung wurden nie an die Zeiten von Menschen angepasst, unsere Bewertung schon. Eine andere offene Bewertung, die an Zeiten angepasst wurde, kam im selben Test auf 78 % und 71 %, ausgezählt von einer der beiden KIs, die unsere entworfen haben. Und ein Forschungsmodell, das wir aus allem gebaut haben, was HoDoKu und SE wissen, und das an die britischen Zeiten angepasst ist, schneidet bei den schweren Paaren so gut ab wie unsere.",
              "Alle Tests, auch was misslungen ist und was wir verworfen haben, stehen in {tests}."
            ]
          }
        },
        {
          "heading": "Wo sie noch falschliegt",
          "paragraphs": [
            "Die Bewertung ist eine Vorabversion, und sudokUI zeigt die von HoDoKu, bis du unsere wählst. Das sind die Gründe:"
          ],
          "points": [
            "Sie sagt etwas über Menschen, die fertig geworden sind. Darüber, wie viele aufgeben, sagt sie wenig.",
            "Ab 2700 stehen kaum noch Zeiten von Menschen dahinter. sudokUI schreibt die Zahl dann als ~2720 und die höchsten als 3000+. Auch einige niedrigere Zahlen bekommen ein ~, wenn die kurze Liste von Methoden, mit der die Bewertung rechnet, nicht gereicht hat.",
            "Was sie zählen soll, haben wir mit Sudokus der britischen Website und der chinesischen App vor Augen festgelegt. An einer Website, die sie noch nie gesehen hat, ist sie noch nicht getestet.",
            "Sie kann zu hoch sein, wenn der schwerste Schritt eines Sudokus ein einziger leichter Dreier ist.",
            "Noch kein Sudoku-Experte hat sie geprüft. Zwei KIs aus zwei Firmen haben sie entworfen, und die zweite hat die meisten Tests mit eigenem Code wiederholt."
          ]
        },
        {
          "heading": "Deine eigene Wertung",
          "paragraphs": [
            "Wie beim Schach und beim Klettern kannst du deinen Fortschritt an einer eigenen Zahl ablesen. Schalte unter Einstellungen › Bewertungen die Option „Persönliche Wertung“ ein. Sie beruht immer auf der sudokUI-Skala, auch wenn du auf dem Spielfeld die HoDoKu-Bewertung siehst.",
            "Deine Wertung zeigt, was du erreicht hast. Sie erscheint nach zehn gewerteten Lösungen. Bis zur zwanzigsten zählt dein fünfthöchstes Ergebnis. Ohne Hilfe zählt die sudokUI-Bewertung des Rätsels, höchstens 3000 Punkte. Hilfe kann Punkte kosten. Nach der zwanzigsten steigt deine Wertung bei einem höheren Ergebnis um ein Zehntel des Abstands, höchstens 50 Punkte. Ein leichteres Rätsel ändert nur etwas, wenn es knapp unter deiner Wertung liegt und du dir einen Schritt zeigen lässt. Dann kann die Wertung um bis zu 20 Punkte sinken.",
            "Sobald du eine Wertung hast, kannst du unter Neu › Fordere mich heraus ein Sudoku knapp über deiner Wertung suchen. Die Schaltfläche erscheint, wenn deine Wertung sichtbar ist und unter 3000 liegt.",
            "Ein einziges gelöstes 2200er macht dich nicht zum 2200er-Spieler. Für schnelleres Lösen gibt es keine Extrapunkte. Ein abgebrochenes Rätsel kostet dich nichts. Es gibt neun Titel vom Neuling bis zum Großmeister. Den ersten bekommst du mit deiner Wertung. Die Schwellen für die weiteren Titel reichen von 1000 bis 2500. Einmal verdiente Titel behältst du.",
            "Für jeden Titel betrachten wir die letzten 20 gewerteten Lösungen. Rätsel mit mehr als 400 Punkten unter dem Zielwert überspringen wir. Für den Titel Experte zählen Rätsel ab 1600. Fünf davon müssen nach Abzug der Hilfen je mindestens 2000 Punkte bringen. Ein neues Rätsel kann ein älteres aus den 20 verdrängen. Bis du den Titel erreichst, kann dein Fortschritt daher schwanken.",
            "Dein Verlauf bleibt auf diesem Gerät. Du kannst die Wertung ausblenden und weiter Lösungen speichern oder den Verlauf separat löschen. Es gibt kein Konto und keine Rangliste. Bisher haben wir die Regel nur mit simulierten Spielern getestet."
          ]
        },
        {
          "heading": "Nutze sie in deinem Projekt",
          "paragraphs": [
            "Der Code ist freie Software unter der GPL, Version 3, und so geschrieben, dass andere ihn übernehmen können. Die Engine braucht sonst nichts von sudokUI. Wenn sie dir gefällt, nutze sie. Gibst du ein Programm weiter, in dem dieser Code steckt, muss auch das Programm unter der GPL stehen, mit seinem Quelltext. Bitte gib dazu an, aus welcher Version deine Zahlen stammen. Diese hier ist 1.0."
          ],
          "points": [
            "Die Engine in TypeScript: {engine}",
            "Dieselbe Engine in Python, mit denselben Zahlen: {python}",
            "Das Rezept Schritt für Schritt, mit Sudokus zum Testen, zum Nachbauen in jeder Programmiersprache: {recipe}",
            "Die persönliche Wertung: {personal}",
            "Die simulierten Spieler, an denen wir sie ausprobiert haben: {simulation}",
            "Am meisten hilft uns ein Sudoku, bei dem die Zahl eindeutig falsch ist. Melde es uns auf {issues}."
          ]
        }
      ],
      "cta": "Bewerte dein eigenes Sudoku",
      "related": [
        "So funktioniert die HoDoKu-Bewertung",
        "Über HoDoKu",
        "Alle Techniken erklärt"
      ]
    }
  },
  "glossaryGroups": {
    "The board": "Das Spielfeld",
    "Notation": "Notation",
    "Basic logic": "Grundlegende Logik",
    "Links and chains": "Links und Ketten",
    "Fish": "Fische",
    "Wings and other patterns": "Wings und andere Muster",
    "Uniqueness": "Eindeutigkeit",
    "Solving and rating": "Lösen und Bewerten"
  },
  "glossary": {
    "cell": {
      "term": "Feld",
      "aka": [
        "Zelle"
      ],
      "definition": "Eines der 81 Felder des Gitters. Es enthält eine Vorgabe, eine von dir gesetzte Ziffer oder, solange es ungelöst ist, Notizen."
    },
    "row": {
      "term": "Zeile",
      "aka": [],
      "definition": "Eine waagerechte Linie aus neun Feldern. Jede Ziffer von 1 bis 9 kommt in jeder Zeile genau einmal vor."
    },
    "column": {
      "term": "Spalte",
      "aka": [],
      "definition": "Eine senkrechte Linie aus neun Feldern. Jede Ziffer von 1 bis 9 kommt in jeder Spalte genau einmal vor."
    },
    "box": {
      "term": "Block",
      "aka": [
        "Box",
        "Kasten",
        "Region"
      ],
      "definition": "Eines der neun Quadrate aus drei mal drei Feldern, die von dicken Linien begrenzt sind. Jede Ziffer von 1 bis 9 kommt in jedem Block genau einmal vor. Die Blöcke sind von links oben beginnend Zeile für Zeile von 1 bis 9 nummeriert."
    },
    "unit": {
      "term": "Einheit",
      "aka": [
        "Haus"
      ],
      "definition": "Eine Zeile, eine Spalte oder ein Block: jede Gruppe aus neun Feldern, die jede Ziffer von 1 bis 9 genau einmal enthalten muss. Das Gitter hat 27 Einheiten."
    },
    "line": {
      "term": "Linie",
      "aka": [],
      "definition": "Eine Zeile oder eine Spalte. Das Wort wird verwendet, wenn eine Regel in beiden Richtungen gleich funktioniert."
    },
    "band": {
      "term": "Band",
      "aka": [
        "Stock"
      ],
      "definition": "Drei Blöcke nebeneinander, die drei benachbarte Zeilen abdecken. Das Gitter hat drei Bänder: das obere, das mittlere und das untere. Nicht zu verwechseln mit einer Schwierigkeitsstufe."
    },
    "stack": {
      "term": "Turm",
      "aka": [
        "Stapel"
      ],
      "definition": "Drei Blöcke übereinander, die drei benachbarte Spalten abdecken. Das Gitter hat drei Türme: den linken, den mittleren und den rechten."
    },
    "chute": {
      "term": "Schacht",
      "aka": [
        "Chute"
      ],
      "definition": "Ein Band oder ein Turm: drei Blöcke in einer Linie, zusammen mit den drei Zeilen oder Spalten, die durch sie verlaufen."
    },
    "intersection": {
      "term": "Schnittmenge",
      "aka": [
        "Intersection",
        "Minilinie",
        "Minizeile",
        "Minispalte"
      ],
      "definition": "Die drei Felder, die ein Block mit einer ihn kreuzenden Zeile oder Spalte gemeinsam hat. Locked Candidates wirken in Schnittmengen, und ein Gruppenknoten liegt innerhalb einer Schnittmenge."
    },
    "peer": {
      "term": "Partner",
      "aka": [
        "Nachbar"
      ],
      "definition": "Ein Feld, das mit einem anderen Feld eine Zeile, eine Spalte oder einen Block teilt. Jedes Feld hat 20 Partner, und kein Partner kann dieselbe Ziffer enthalten wie das Feld selbst."
    },
    "sees": {
      "term": "sieht",
      "aka": [
        "sehen einander"
      ],
      "definition": "Zwei Felder sehen einander, wenn sie eine Zeile, eine Spalte oder einen Block teilen; sie können also nicht dieselbe Ziffer enthalten. Zwei Kandidaten derselben Ziffer sehen einander, wenn ihre Felder einander sehen."
    },
    "digit": {
      "term": "Ziffer",
      "aka": [
        "Zahl",
        "Wert"
      ],
      "definition": "Eines der neun Zeichen 1 bis 9. Ziffern sind Bezeichnungen, keine Mengenangaben, gerechnet wird also nicht."
    },
    "given": {
      "term": "Vorgabe",
      "aka": [
        "Angabe",
        "vorgegebene Ziffer"
      ],
      "definition": "Eine Ziffer, die von Anfang an im Sudoku steht. Vorgaben sind immer richtig und können nicht geändert werden."
    },
    "solution": {
      "term": "Lösung",
      "aka": [],
      "definition": "Ein vollständig ausgefülltes Gitter, das jede Vorgabe beibehält und die Regel in allen 27 Einheiten erfüllt."
    },
    "proper-puzzle": {
      "term": "gültiges Sudoku",
      "aka": [
        "eindeutig lösbares Sudoku"
      ],
      "definition": "Ein Sudoku mit genau einer Lösung. Eindeutigkeitstechniken gelten nur für gültige Sudokus."
    },
    "pencil-mark": {
      "term": "Notiz",
      "aka": [
        "Bleistiftmarkierung",
        "Bleistiftnotiz"
      ],
      "definition": "Eine kleine Ziffer, die in ein Feld geschrieben wird, meist um einen Kandidaten festzuhalten. sudokUI hat zwei Positionen für Notizen: Ecke und Mitte."
    },
    "pencil-mark-grid": {
      "term": "Kandidatengitter",
      "aka": [
        "PM",
        "Notizgitter"
      ],
      "definition": "Das Gitter, in dem jeder Kandidat jedes ungelösten Feldes eingetragen ist. Die meisten Techniken jenseits der Singles liest man daraus ab."
    },
    "corner-mark": {
      "term": "Ecknotiz",
      "aka": [
        "Ecke",
        "Eckmarkierung"
      ],
      "definition": "Eine Notiz an der festen Stelle ihrer Ziffer in einem Raster aus drei mal drei; sind auch Mittelnotizen im Feld, laufen die Ecknotizen in Ziffernfolge um seinen Rand. Steht „Ecknotizen“ in den Einstellungen auf Ecken zuerst oder Zwei Reihen, stehen sie in jedem Feld zuerst in den Ecken oder in zwei Reihen. Ecke ist eine Position, keine Bedeutung, auch wenn die Snyder-Notation meist dort steht."
    },
    "centre-mark": {
      "term": "Mittelnotiz",
      "aka": [
        "Mitte",
        "Mittelmarkierung"
      ],
      "definition": "Eine Notiz in der Mitte des Feldes, der übliche Platz für eine vollständige Liste der Kandidaten. Die Schaltfläche Prüfen liest Mittelnotizen als die verbleibenden Kandidaten des Feldes; Hinweise und die Analyse lesen Eck- und Mittelnotizen gleich, sobald du angegeben hast, dass deine Notizen deine verbleibenden Kandidaten sind."
    },
    "snyder-notation": {
      "term": "Snyder-Notation",
      "aka": [
        "Snyder-Markierung"
      ],
      "definition": "Bei dieser nach Thomas Snyder benannten Methode notierst du eine Ziffer in einem Block nur bei genau zwei möglichen Plätzen, manche Spieler auch bei drei. Eine Ziffer kann noch passen, auch wenn du sie nicht notiert hast. Wähle „Das sind unvollständige Notizen“, wenn sudokUI nach deinen Notizen fragt."
    },
    "cell-name": {
      "term": "Feldname",
      "aka": [
        "r1c1-Notation"
      ],
      "definition": "Die Adresse eines Feldes, geschrieben als seine Zeilen- und Spaltennummer, von links oben gezählt: r3c5 ist das Feld in Zeile 3, Spalte 5. Manche Spieler fassen Felder zusammen, sodass r57c2 für r5c2 und r7c2 steht; die Hinweise von sudokUI nennen jedes Feld einzeln."
    },
    "auto-candidates": {
      "term": "Auto-Kandidaten",
      "aka": [
        "Auto"
      ],
      "definition": "Ein Werkzeug von sudokUI, das du mit der Schaltfläche Auto-Kandidaten einschaltest: Es ermittelt die Kandidaten jedes ungelösten Feldes und hält sie aktuell. Neue Spiele beginnen mit ausgeschalteten Auto-Kandidaten; eine Übung, die direkt zu ihrer Technik springt, mit eingeschalteten."
    },
    "check": {
      "term": "Prüfen",
      "aka": [
        "Überprüfen"
      ],
      "definition": "Eine Schaltfläche von sudokUI, die deine gesetzten Ziffern mit der Lösung vergleicht und prüft, ob jedes Feld mit Notizen seine richtige Ziffer noch enthält: in den Auto-Kandidaten, wenn sie eingeschaltet sind, sonst in deinen Mittelnotizen und, sobald du angegeben hast, dass deine Notizen deine verbleibenden Kandidaten sind, auch in deinen Ecknotizen. Fehler werden rot markiert."
    },
    "steps": {
      "term": "Schritte",
      "aka": [],
      "definition": "Die Liste von sudokUI mit dem ganzen Lösungsweg vom Anfang des Sudokus an, mit markiertem Knackpunkt. Ein Klick auf einen Schritt stellt das Spielfeld auf die Position direkt davor."
    },
    "candidate": {
      "term": "Kandidat",
      "aka": [
        "Möglichkeit"
      ],
      "definition": "Eine Ziffer, die in einem ungelösten Feld noch möglich ist: Kein Partner des Feldes enthält sie, und keine Logik hat sie ausgeschlossen. Beim Lösen werden Kandidaten entfernt, bis in jedem Feld nur noch einer übrig ist."
    },
    "placement": {
      "term": "Platzierung",
      "aka": [
        "Setzen",
        "Eintragen"
      ],
      "definition": "Das endgültige Eintragen einer Ziffer in ein Feld. Ein Hinweis, der mit einer Platzierung endet, hat bewiesen, dass die Ziffer dort stehen muss."
    },
    "elimination": {
      "term": "Eliminierung",
      "aka": [
        "Ausschluss",
        "Streichung"
      ],
      "definition": "Das Entfernen eines Kandidaten aus einem Feld, weil die Logik beweist, dass die Ziffer dort nicht stehen kann. Die meisten fortgeschrittenen Techniken enden mit Eliminierungen, nicht mit Platzierungen."
    },
    "contradiction": {
      "term": "Widerspruch",
      "aka": [
        "Konflikt"
      ],
      "definition": "Ein Zustand, der gegen die Regeln verstößt: ein Feld ohne Kandidaten, eine Ziffer ohne Platz in einer Einheit oder dieselbe Ziffer zweimal in einer Einheit. Eine Annahme, die zu einem Widerspruch führt, ist falsch."
    },
    "single": {
      "term": "Single",
      "aka": [
        "Einer",
        "Einzelzahl"
      ],
      "definition": "Eine Platzierung, die erzwungen ist, weil nur noch eine Möglichkeit bleibt: ein Feld mit einem Kandidaten (Nackter Single) oder eine Ziffer mit einem möglichen Feld in einer Einheit (Versteckter Single)."
    },
    "full-house": {
      "term": "Full House",
      "aka": [
        "Last Digit",
        "Letzte Ziffer",
        "Volles Haus"
      ],
      "definition": "Eine Einheit mit nur noch einem leeren Feld, das die eine Ziffer aufnehmen muss, die der Einheit fehlt. Das ist die einfachste Art von Single; streng genommen bezeichnet Last Digit das letzte leere Feld des ganzen Gitters."
    },
    "naked": {
      "term": "nackt",
      "aka": [],
      "definition": "Beschreibt ein Muster in den Feldern: N Felder einer Einheit enthalten zusammen nur N verschiedene Ziffern als Kandidaten. Ein Nackter Single ist ein Feld mit einem Kandidaten; ein Nacktes Paar streicht seine beiden Ziffern aus den anderen Feldern der Einheit."
    },
    "hidden": {
      "term": "versteckt",
      "aka": [],
      "definition": "Beschreibt ein Muster in den Ziffern: N verschiedene Ziffern einer Einheit haben nur N Felder, in die sie passen. Ein Versteckter Single ist eine Ziffer mit einem möglichen Feld; ein Verstecktes Paar streicht alle anderen Kandidaten aus seinen beiden Feldern."
    },
    "subset": {
      "term": "Untermenge",
      "aka": [
        "Teilmenge",
        "Paar",
        "Dreier",
        "Vierer"
      ],
      "definition": "N Felder einer Einheit, die zusammen N verschiedene Ziffern enthalten müssen, gefunden als nacktes oder verstecktes Muster. Die Größen zwei, drei und vier heißen Paar, Dreier und Vierer."
    },
    "locked-set": {
      "term": "gesperrte Menge",
      "aka": [
        "nackte Untermenge"
      ],
      "definition": "N ungelöste Felder in einer Einheit, die zusammen genau N verschiedene Ziffern als Kandidaten enthalten. Diese Ziffern müssen diese Felder füllen und werden deshalb aus jedem anderen Feld der Einheit gestrichen. Gesperrtes Paar und Gesperrter Dreier aus HoDoKu sind der Sonderfall, der zugleich in einer Schnittmenge liegt."
    },
    "locked-candidates": {
      "term": "Locked Candidates",
      "aka": [
        "gesperrte Kandidaten",
        "Intersection Removal"
      ],
      "definition": "Eine Ziffer, deren mögliche Felder in einer Einheit alle in der Schnittmenge dieser Einheit mit einer zweiten Einheit liegen. Die Ziffer muss in die Schnittmenge, also wird sie aus dem Rest der zweiten Einheit gestrichen."
    },
    "pointing": {
      "term": "Pointing",
      "aka": [
        "Locked Candidates Typ 1",
        "Pointing Pair",
        "Pointing Triple",
        "Block-Zeilen-Interaktion"
      ],
      "definition": "Locked Candidates, ausgehend von einem Block: Alle Plätze einer Ziffer im Block liegen in einer Zeile oder Spalte, also wird die Ziffer aus dem Rest dieser Zeile oder Spalte gestrichen."
    },
    "claiming": {
      "term": "Claiming",
      "aka": [
        "Locked Candidates Typ 2",
        "Box-Line Reduction",
        "Zeilen-Block-Interaktion"
      ],
      "definition": "Locked Candidates, ausgehend von einer Linie: Alle Plätze einer Ziffer in einer Zeile oder Spalte liegen in einem Block, also wird die Ziffer aus dem Rest dieses Blocks gestrichen."
    },
    "bivalue-cell": {
      "term": "bivalentes Feld",
      "aka": [
        "bivalente Felder",
        "Feld mit zwei Kandidaten"
      ],
      "definition": "Ein ungelöstes Feld mit genau zwei Kandidaten. Genau einer davon ist wahr, also sind die beiden zugleich durch einen Strong Link und einen Weak Link verbunden."
    },
    "conjugate-pair": {
      "term": "Conjugate Pair",
      "aka": [
        "konjugiertes Paar"
      ],
      "definition": "Die einzigen zwei Kandidaten einer Ziffer in einer Einheit. Genau einer ist wahr: Ist einer falsch, ist der andere wahr (Strong Link), und ist einer wahr, ist der andere falsch (Weak Link)."
    },
    "bilocation": {
      "term": "Bilokation",
      "aka": [],
      "definition": "Eine Ziffer, die in einer Einheit nur noch genau zwei mögliche Felder hat. Diese beiden Kandidaten bilden ein Conjugate Pair."
    },
    "link": {
      "term": "Link",
      "aka": [
        "Verbindung"
      ],
      "definition": "Ein Strong Link bedeutet, dass mindestens eine von zwei Aussagen wahr ist, ein Weak Link, dass höchstens eine wahr ist. Sowohl ein Conjugate Pair als auch die beiden Kandidaten eines bivalenten Feldes liefern beide Arten von Links. Prüfe bei anderen Knoten jede Bedingung für sich."
    },
    "strong-link": {
      "term": "Strong Link",
      "aka": [
        "starke Verbindung",
        "starke Inferenz"
      ],
      "definition": "Ein Link zwischen den Kandidaten A und B mit der Bedeutung: Ist A falsch, dann ist B wahr; mindestens einer von beiden ist also wahr. Conjugate Pairs und bivalente Felder liefern Strong Links."
    },
    "weak-link": {
      "term": "Weak Link",
      "aka": [
        "schwache Verbindung",
        "schwache Inferenz"
      ],
      "definition": "Ein Link zwischen den Kandidaten A und B mit der Bedeutung: Ist A wahr, dann ist B falsch; höchstens einer von beiden ist also wahr. Zwei Kandidaten in einem Feld oder für dieselbe Ziffer in einer Einheit sind durch einen Weak Link verbunden."
    },
    "inference": {
      "term": "Inferenz",
      "aka": [
        "Folgerung",
        "Schlussfolgerung"
      ],
      "definition": "Ein einzelner Denkschritt von einem Kandidaten zum nächsten. Eine starke Inferenz sagt: Ist dies falsch, ist jenes wahr; eine schwache Inferenz sagt: Ist dies wahr, ist jenes falsch."
    },
    "chain": {
      "term": "Kette",
      "aka": [],
      "definition": "Eine Folge von Knoten, die durch Links verbunden sind, wobei jede Inferenz die nächste speist, sodass ein Zustand des ersten Knotens einen Zustand des letzten erzwingt."
    },
    "node": {
      "term": "Knoten",
      "aka": [],
      "definition": "Ein Element einer Kette. Meist ist es ein einzelner Kandidat, also eine Ziffer in einem Feld, es kann aber auch ein Gruppenknoten oder ein ALS sein."
    },
    "aic": {
      "term": "AIC",
      "aka": [
        "Alternating Inference Chain",
        "alternierende Inferenzkette"
      ],
      "definition": "Eine Kette, deren Links abwechselnd stark und schwach sind und die mit einem Strong Link beginnt und endet. Mindestens einer ihrer beiden Endknoten ist wahr, also wird jeder Kandidat eliminiert, der mit beiden Enden durch einen Weak Link verbunden ist."
    },
    "grouped-node": {
      "term": "Gruppenknoten",
      "aka": [
        "gruppierter Knoten"
      ],
      "definition": "Ein Knoten aus den zwei oder drei Kandidaten einer Ziffer innerhalb einer Schnittmenge. Er gilt als wahr, wenn eines seiner Felder die Ziffer enthält."
    },
    "nice-loop": {
      "term": "Nice Loop",
      "aka": [
        "Schleife"
      ],
      "definition": "Eine Kette aus abwechselnd starken und schwachen Links, die sich zur Schleife schließt, indem sie zu ihrem Ausgangspunkt zurückkehrt. Sie ist kontinuierlich, wenn der Wechsel ringsum hält, und diskontinuierlich, wenn er an einem Knoten bricht."
    },
    "continuous-loop": {
      "term": "kontinuierliche Schleife",
      "aka": [
        "Continuous Nice Loop",
        "kontinuierliche Nice Loop",
        "AIC-Schleife"
      ],
      "definition": "Eine Nice Loop, deren Links ohne Bruch abwechseln. Jeder ihrer Links, stark oder schwach, hat dann genau ein wahres Ende, also wird jeder andere Kandidat eliminiert, der mit beiden Enden eines ihrer Links durch einen Weak Link verbunden ist."
    },
    "discontinuous-loop": {
      "term": "diskontinuierliche Schleife",
      "aka": [
        "Discontinuous Nice Loop",
        "diskontinuierliche Nice Loop"
      ],
      "definition": "Eine Nice Loop, deren Wechsel an einem Knoten bricht. Treffen dort zwei Strong Links zusammen, ist dieser Kandidat bewiesen wahr, und treffen dort zwei Weak Links zusammen, ist er bewiesen falsch. Treffen in einem Feld ein Strong Link auf einer Ziffer und ein Weak Link auf einer anderen zusammen, ist dort die Ziffer des Weak Links falsch."
    },
    "x-cycle": {
      "term": "X-Cycle",
      "aka": [
        "Fishy Cycle"
      ],
      "definition": "Eine Nice Loop auf einer einzigen Ziffer: eine geschlossene Kette aus starken und schwachen Links zwischen den möglichen Feldern einer Ziffer."
    },
    "x-chain": {
      "term": "X-Chain",
      "aka": [
        "X-Kette",
        "Einerkette"
      ],
      "definition": "Eine AIC auf einer einzigen Ziffer. Mindestens ein Ende ist wahr, also wird die Ziffer aus jedem Feld gestrichen, das beide Enden sieht."
    },
    "xy-chain": {
      "term": "XY-Chain",
      "aka": [
        "XY-Kette",
        "Zweierkette"
      ],
      "definition": "Eine AIC aus bivalenten Feldern, die über gemeinsame Ziffern verbunden sind. Betritt jedes Zwischenfeld über die eine Ziffer und verlasse es über die andere, sodass an beiden Enden derselbe Kandidat Z ungenutzt bleibt. Dann muss mindestens ein Ende Z sein, also streiche Z aus jedem Feld außerhalb der Kette, das beide Enden sieht."
    },
    "remote-pair": {
      "term": "Remote Pair",
      "aka": [
        "entfernte Paare"
      ],
      "definition": "Eine XY-Chain aus einer geraden Anzahl von Feldern, die alle dieselben zwei Ziffern enthalten. Beide Ziffern werden aus jedem Feld gestrichen, das beide Enden sieht."
    },
    "colouring": {
      "term": "Färben",
      "aka": [
        "Simple Colors",
        "einfaches Färben",
        "Coloring"
      ],
      "definition": "Das Einfärben der Kandidaten eines Clusters in zwei Farben, sodass die beiden Enden jedes Conjugate Pairs verschiedene Farben haben. Genau eine Farbe ist überall wahr: Zwei Kandidaten einer Farbe, die einander sehen, machen diese Farbe falsch (Color Wrap), und ein Kandidat außerhalb, der beide Farben sieht, wird eliminiert (Color Trap)."
    },
    "multi-colouring": {
      "term": "mehrfaches Färben",
      "aka": [
        "Multi Colors",
        "Multi-Coloring"
      ],
      "definition": "Das Färben von zwei getrennten Clustern derselben Ziffer. Sieht eine Farbe des einen Clusters beide Farben des anderen, ist sie falsch; sehen eine Farbe des einen und eine Farbe des anderen Clusters einander, wird jeder Kandidat eliminiert, der die beiden übrigen Farben sieht."
    },
    "cluster": {
      "term": "Cluster",
      "aka": [
        "Verbund"
      ],
      "definition": "Eine Menge von Kandidaten, die durch Conjugate Pairs (und bei 3D Medusa auch durch bivalente Felder) miteinander verbunden sind. Steht einer von ihnen fest, stehen alle fest; deshalb lässt sich ein Cluster mit zwei Farben färben."
    },
    "3d-medusa": {
      "term": "3D Medusa",
      "aka": [],
      "definition": "Färben über mehrere Ziffern hinweg, das Kandidaten sowohl über Conjugate Pairs als auch über bivalente Felder verbindet. Seine Regeln erweitern Color Wrap und Color Trap auf Kandidaten im selben Feld."
    },
    "forcing-chain": {
      "term": "Forcing Chain",
      "aka": [
        "Zwangskette"
      ],
      "definition": "Eine Technik, die jeden Fall einer Ausgangslage, etwa jeden Kandidaten eines Feldes, bis zu seinen Folgen verfolgt. Was in jedem Fall gilt, ist wahr, und ein einzelner Fall, der in einem Widerspruch endet, ist falsch."
    },
    "forcing-net": {
      "term": "Forcing Net",
      "aka": [
        "Zwangsnetz"
      ],
      "definition": "Eine Forcing Chain, deren Schlussfolgerungen sich verzweigen und wieder zusammenlaufen dürfen, sodass ein Ergebnis von mehreren früheren zugleich abhängen kann. Das Forcing Net ist die letzte logische Technik, die sudokUI vor Brute Force versucht."
    },
    "nishio": {
      "term": "Nishio",
      "aka": [
        "Nishio Forcing Chain"
      ],
      "definition": "Ein Test eines Kandidaten: Nimm an, er sei wahr, und verfolge die Folgen. Führen sie zu einem Widerspruch, ist der Kandidat falsch und wird eliminiert. Im strengen Sinn wird nur diese eine Ziffer verfolgt; sudokUI verfolgt die Singles aller Ziffern."
    },
    "fish": {
      "term": "Fisch",
      "aka": [
        "Squirmbag",
        "Whale",
        "Leviathan"
      ],
      "definition": "Ein Muster für eine Ziffer. Bei einem Fisch ohne Flossen haben N Basismengen keine gemeinsamen Kandidaten dieser Ziffer, und N Deckmengen enthalten alle diese Kandidaten, sodass die Ziffer in den Deckmengen außerhalb der Basismengen gestrichen wird. Die Größen 2 bis 7 heißen X-Wing, Swordfish, Jellyfish, Squirmbag, Whale und Leviathan."
    },
    "x-wing": {
      "term": "X-Wing",
      "aka": [
        "Kreuzflügler"
      ],
      "definition": "Der kleinste Basisfisch in diesem Katalog. Eine Ziffer hat in zwei Zeilen jeweils genau zwei mögliche Plätze in denselben beiden Spalten, also streiche sie aus dem Rest dieser Spalten. Zeilen und Spalten können die Rollen tauschen."
    },
    "swordfish": {
      "term": "Swordfish",
      "aka": [
        "Schwertfisch"
      ],
      "definition": "Ein Fisch der Größe drei: In drei Linien hat eine Ziffer nur Plätze in denselben drei kreuzenden Linien, also wird sie aus dem Rest dieser Linien gestrichen."
    },
    "jellyfish": {
      "term": "Jellyfish",
      "aka": [
        "Qualle"
      ],
      "definition": "Ein Fisch der Größe vier: In vier Linien hat eine Ziffer nur Plätze in denselben vier kreuzenden Linien, also wird sie aus dem Rest dieser Linien gestrichen."
    },
    "base-set": {
      "term": "Basismenge",
      "aka": [
        "Basiseinheit"
      ],
      "definition": "Eine von N Einheiten eines Fisches, in denen die Ziffer je einmal vorkommen muss. Die Einheiten dürfen sich überschneiden, aber wenn man die Flossen beiseitelässt, darf kein verbleibender Kandidat der Ziffer zu mehreren Basismengen gehören. Sind alle Flossen falsch, muss die Ziffer in den Basismengen also N verschiedene Felder belegen."
    },
    "cover-set": {
      "term": "Deckmenge",
      "aka": [
        "Deckeinheit",
        "Überdeckungsmenge"
      ],
      "definition": "Eine der N Einheiten, die zusammen alle Basiskandidaten eines Fisches bis auf mögliche Flossen abdecken. Ist keine Flosse wahr, belegen die Basismengen N verschiedene Felder, eines pro Deckmenge, sodass für die Ziffer im Rest der Deckmengen kein Platz bleibt."
    },
    "fin": {
      "term": "Flosse",
      "aka": [],
      "definition": "Ein Basiskandidat, den man beim Prüfen eines Fisches beiseitelässt. Eine Exo-Flosse liegt außerhalb aller Deckmengen und eine Endo-Flosse gehört zu mehreren Basismengen. Entweder ist eine Flosse wahr oder der einfache Fisch gilt, also bleibt eine direkte Streichung des einfachen Fisches gültig, wenn das betreffende Feld jede Flosse sieht."
    },
    "finned-fish": {
      "term": "Fisch mit Flossen",
      "aka": [
        "Finned Fish",
        "Finned X-Wing",
        "Finned Swordfish"
      ],
      "definition": "Ein Fisch mit einer oder mehreren Flossen. Seine Eliminierungen sind die Eliminierungen des Fisches ohne Flossen, die zusätzlich jede Flosse sehen."
    },
    "endo-fin": {
      "term": "Endo-Flosse",
      "aka": [],
      "definition": "Ein Kandidat, der bei einem Franken- oder Mutant-Fisch zu mehreren Basismengen gehört. Ist er wahr, liefert er die Ziffer gleichzeitig für mehrere Basismengen, sodass diese weniger als N verschiedene Felder benötigen."
    },
    "cannibalism": {
      "term": "Kannibalismus",
      "aka": [
        "kannibalistischer Fisch"
      ],
      "definition": "Ein Basiskandidat, der in zwei Deckmengen liegt, wird von seinem eigenen Fisch eliminiert, denn wäre er wahr, enthielte eine Deckmenge die Ziffer zweimal. Bei einem Fisch mit Flossen muss er zusätzlich jede Flosse sehen."
    },
    "sashimi": {
      "term": "Sashimi",
      "aka": [
        "Sashimi-Fisch"
      ],
      "definition": "Ein Fisch mit Flossen, der ohne seine Flossen kein richtiger Fisch seiner Größe wäre, zum Beispiel weil einer Basismenge nur ein Kandidat bliebe. Die Eliminierungen folgen derselben Regel wie bei jedem Fisch mit Flossen."
    },
    "franken-fish": {
      "term": "Franken-Fisch",
      "aka": [],
      "definition": "Ein Fisch, bei dem Blöcke unter den Basismengen oder den Deckmengen erlaubt sind. Abgesehen von den Blöcken verwendet eine Seite nur Zeilen und die andere nur Spalten."
    },
    "mutant-fish": {
      "term": "Mutant-Fisch",
      "aka": [],
      "definition": "Ein Fisch, dessen Basismengen oder Deckmengen Zeilen, Spalten und Blöcke beliebig mischen."
    },
    "kraken-fish": {
      "term": "Kraken-Fisch",
      "aka": [],
      "definition": "Ein Fisch mit Flossen, kombiniert mit Ketten: Ein Kandidat wird eliminiert, wenn er sowohl dann falsch ist, wenn der Fisch ohne Flossen gilt, als auch dann, wenn irgendeine einzelne Flosse wahr ist."
    },
    "turbot-fish": {
      "term": "Turbot Fish",
      "aka": [
        "Steinbutt"
      ],
      "definition": "Eine Kette auf einer Ziffer aus zwei Conjugate Pairs, die durch einen Weak Link verbunden sind. Die Ziffer wird aus jedem Feld gestrichen, das beide freien Enden sieht. Skyscraper und Two-String Kite sind Sonderfälle."
    },
    "skyscraper": {
      "term": "Skyscraper",
      "aka": [
        "Wolkenkratzer"
      ],
      "definition": "Zwei parallele Conjugate Pairs einer Ziffer, in zwei Zeilen oder zwei Spalten, von denen je ein Ende in derselben kreuzenden Linie liegt. Die Ziffer wird aus den Feldern gestrichen, die beide anderen Enden sehen."
    },
    "two-string-kite": {
      "term": "2-String Kite",
      "aka": [
        "Two-String Kite",
        "Drachen"
      ],
      "definition": "Ein Conjugate Pair in einer Zeile und eines in einer Spalte für dieselbe Ziffer, von denen je ein Ende im selben Block liegt. Die Ziffer wird aus dem Feld gestrichen, das beide anderen Enden sieht."
    },
    "empty-rectangle": {
      "term": "Empty Rectangle",
      "aka": [
        "ER",
        "leeres Rechteck"
      ],
      "definition": "Ein Block, in dem alle Kandidaten einer Ziffer auf einem Kreuz aus einer Zeile und einer Spalte liegen. Hat eine Spalte außerhalb ein Conjugate Pair mit einem Ende in dieser Zeile, streiche die Ziffer dort, wo die Zeile des anderen Endes außerhalb des Blocks auf die Spalte des Kreuzes trifft. Zeilen und Spalten können die Rollen tauschen."
    },
    "wing": {
      "term": "Wing",
      "aka": [
        "Flügel"
      ],
      "definition": "Ein kleines Muster wie der XY-Wing, XYZ-Wing, WXYZ-Wing oder W-Wing, das beweist, dass eine Ziffer Z in einem von wenigen Feldern stehen muss. Z wird aus jedem Feld gestrichen, das alle diese Felder sieht. Der X-Wing ist ein Fisch, kein Wing."
    },
    "pivot": {
      "term": "Pivotfeld",
      "aka": [
        "Angelpunkt"
      ],
      "definition": "Das mittlere Feld eines XY-Wings oder XYZ-Wings, das beide Zangen sieht. Beim XY-Wing enthält das Pivotfeld nur X und Y, beim XYZ-Wing zusätzlich Z. Beim XYZ-Wing muss jedes Feld, aus dem du Z streichst, auch das Pivotfeld sehen."
    },
    "pincer": {
      "term": "Zange",
      "aka": [
        "Zangenfeld"
      ],
      "definition": "Eines der beiden äußeren Felder eines XY-Wings oder XYZ-Wings, von denen jedes das Pivotfeld sieht. Die Zangen enthalten XZ und YZ."
    },
    "xy-wing": {
      "term": "XY-Wing",
      "aka": [
        "Y-Wing"
      ],
      "definition": "Ein bivalentes Pivotfeld mit X und Y, das zwei bivalente Zangen mit X und Z sowie Y und Z sieht. Was auch immer im Pivotfeld steht, eine der Zangen ist Z, also wird Z aus jedem Feld gestrichen, das beide Zangen sieht."
    },
    "xyz-wing": {
      "term": "XYZ-Wing",
      "aka": [],
      "definition": "Ein XY-Wing, dessen Pivotfeld zusätzlich Z enthält. Eines der drei Felder ist Z, also wird Z nur aus Feldern gestrichen, die das Pivotfeld und beide Zangen sehen."
    },
    "wxyz-wing": {
      "term": "WXYZ-Wing",
      "aka": [
        "Bent Quad"
      ],
      "definition": "Vier Felder mit zusammen vier Ziffern, in denen jede Ziffer außer Z eingeschränkt ist, das heißt, alle ihre Plätze sehen einander. Dann muss eines der vier Felder Z sein, also wird Z aus jedem Feld gestrichen, das alle Z unter ihnen sieht. sudokUI findet ihn als bivalentes Feld plus eine Menge aus drei Feldern."
    },
    "w-wing": {
      "term": "W-Wing",
      "aka": [],
      "definition": "Zwei bivalente Felder mit denselben Ziffern XZ, verbunden durch einen Strong Link auf X, von dessen Enden jedes eines der beiden Felder sieht. Eines der beiden Felder ist Z, also wird Z aus jedem Feld gestrichen, das beide sieht."
    },
    "almost-locked-set": {
      "term": "ALS",
      "aka": [
        "Almost Locked Set",
        "fast gesperrte Menge"
      ],
      "definition": "N ungelöste Felder einer Einheit mit zusammen genau N+1 verschiedenen Ziffern als Kandidaten. Zwei Felder mit {1,2} und {2,3} haben vier Notizen, aber nur drei verschiedene Ziffern. Fällt eine Ziffer in der ganzen Menge weg, bilden die N übrigen Ziffern eine gesperrte Menge."
    },
    "restricted-common-candidate": {
      "term": "eingeschränkter gemeinsamer Kandidat",
      "aka": [
        "RCC",
        "Restricted Common"
      ],
      "definition": "Eine Ziffer, die zwei ALS gemeinsam haben, wobei alle ihre Felder im einen ALS alle ihre Felder im anderen sehen und keines davon in einem Feld liegt, das beide ALS teilen. Sie kann in höchstens einem der beiden wahr sein, und ein ALS, das sie verliert, wird zur gesperrten Menge."
    },
    "als-xz": {
      "term": "ALS-XZ",
      "aka": [],
      "definition": "Zwei ALS, verbunden durch einen RCC X, die eine weitere Ziffer Z gemeinsam haben. Eines der beiden wird zur gesperrten Menge, also wird Z aus jedem Feld gestrichen, das alle Z in beiden sieht. Mit zwei RCCs (doppelt verbunden) werden beide zu gesperrten Mengen."
    },
    "als-xy-wing": {
      "term": "ALS-XY-Wing",
      "aka": [],
      "definition": "Drei ALS A, B und C, wobei A und C mit B jeweils einen anderen RCC teilen und A und C eine Ziffer Z gemeinsam haben. Z wird aus jedem Feld gestrichen, das alle Z in A und C sieht."
    },
    "death-blossom": {
      "term": "Death Blossom",
      "aka": [
        "Todesblüte"
      ],
      "definition": "Ein Stammfeld, bei dem jeder Kandidat ein RCC mit je einem eigenen ALS ist; diese ALS sind die Blütenblätter. Welchen Kandidaten das Stammfeld auch annimmt, ein Blütenblatt wird zur gesperrten Menge, also wird eine Ziffer Z, die alle Blütenblätter gemeinsam haben, aus Feldern gestrichen, die alle ihre Z sehen."
    },
    "sue-de-coq": {
      "term": "Sue de Coq",
      "aka": [],
      "definition": "In der Grundform haben zwei oder drei Felder im Schnitt von Block und Linie zwei verschiedene Kandidatenziffern mehr als Felder. In jeder Einheit hat ein weiteres bivalentes Feld ein Paar dieser Ziffern, wobei die Paare keine Ziffer gemeinsam haben. Jedes Paar ist in seiner Einheit gesperrt, eine etwaige fünfte Ziffer in beiden."
    },
    "template": {
      "term": "Template",
      "aka": [
        "Schablone",
        "Pattern Overlay",
        "POM"
      ],
      "definition": "Eine vollständige Möglichkeit, eine Ziffer in alle neun Zeilen, Spalten und Blöcke zu setzen, die zum aktuellen Gitter passt. Ein Kandidat, der in keinem Template vorkommt, wird eliminiert, und ein Feld, das in jedem Template vorkommt, erhält die Ziffer."
    },
    "exocet": {
      "term": "Exocet",
      "aka": [
        "Junior Exocet",
        "JE"
      ],
      "definition": "Zwei Basisfelder im selben Block und auf derselben Linie haben zusammen drei oder vier verschiedene Kandidaten. Wähle in jedem der beiden anderen Blöcke desselben Schachts ein Zielfeld, je eines auf jeder der beiden übrigen Linien. Bevor du andere Kandidaten aus den Zielfeldern streichst, musst du für jede Basisziffer beweisen, dass sie in einem der beiden Zielfelder stehen muss, wenn sie in einem der Basisfelder steht."
    },
    "uniqueness": {
      "term": "Eindeutigkeit",
      "aka": [
        "Eindeutigkeitstechnik"
      ],
      "definition": "Ziehe Schlüsse aus der Eindeutigkeit nur, wenn du weißt oder annimmst, dass das Sudoku genau eine Lösung hat. Dann kannst du jeden Kandidaten ausschließen, der ein tödliches Muster erzwingen würde."
    },
    "unique-solution": {
      "term": "eindeutige Lösung",
      "aka": [],
      "definition": "Die einzige Möglichkeit, ein gültiges Sudoku aus seinen Vorgaben zu vervollständigen. sudokUI prüft, ob jedes Sudoku, das es erzeugt, und jedes, das du importierst oder eintippst, genau eine Lösung hat."
    },
    "deadly-pattern": {
      "term": "tödliches Muster",
      "aka": [],
      "definition": "Eine Gruppe von Feldern ohne Vorgaben, deren Ziffern sich im ausgefüllten Gitter vertauschen ließen, ohne eine Regel zu verletzen. Das ergäbe mindestens zwei Lösungen und ist daher bei einem eindeutig lösbaren Sudoku ausgeschlossen."
    },
    "unique-rectangle": {
      "term": "Unique Rectangle",
      "aka": [
        "UR",
        "Eindeutigkeitstest",
        "Ausschluss-Rechteck"
      ],
      "definition": "Vier Felder ohne Vorgaben bilden ein Rechteck in zwei Zeilen, zwei Spalten und zwei Blöcken. In der Standardform enthalten alle Ecken dasselbe Kandidatenpaar, doch ein früherer Schritt kann einen Kandidaten gestrichen haben, den die gesetzten Ziffern noch zulassen. Bei eindeutiger Lösung muss mindestens eine Ecke eine andere Ziffer enthalten, da sich sonst die beiden Ziffern des Paars zu einer weiteren Lösung vertauschen ließen."
    },
    "corner": {
      "term": "Ecke",
      "aka": [
        "Ecken"
      ],
      "definition": "Eines der vier Felder, an denen sich die beiden Zeilen und die beiden Spalten eines Rechtecks kreuzen. Bei einer häufigen Form des Unique Rectangle enthalten zwei Ecken nur das Paar und zwei weitere auch Zusatzkandidaten. Bei anderen Typen ist die Verteilung anders."
    },
    "floor": {
      "term": "Boden",
      "aka": [
        "Bodenfelder"
      ],
      "definition": "Die Ecken eines Unique Rectangles, die nur das Paar enthalten. Oft besteht der Boden aus zwei Feldern, bei Typ 1 aus drei und bei Typ 5 in sudokUI nur aus einem."
    },
    "roof": {
      "term": "Dach",
      "aka": [
        "Dachfelder"
      ],
      "definition": "Die Ecken eines Unique Rectangles, die neben dem Paar weitere Kandidaten enthalten. Bei Typ 1 besteht das Dach aus einem Feld, bei Typ 2 aus zwei und bei Typ 5 in sudokUI aus drei."
    },
    "extra-candidate": {
      "term": "Zusatzkandidat",
      "aka": [
        "Extrakandidat",
        "Extras"
      ],
      "definition": "Ein Kandidat außerhalb des Paars an einer beliebigen Ecke eines Unique Rectangles. Bei eindeutiger Lösung muss mindestens eine Ecke einen Zusatzkandidaten annehmen, damit kein tödliches Muster entsteht."
    },
    "hidden-rectangle": {
      "term": "Hidden Rectangle",
      "aka": [
        "HR",
        "verstecktes Rechteck"
      ],
      "definition": "Beginne in einem Rechteck über genau zwei Blöcke mit X und Y in jeder Ecke an einer Ecke, die nur X und Y enthält. Prüfe an der diagonal gegenüberliegenden Ecke, ob X sowohl in ihrer Zeile als auch in ihrer Spalte auf das Rechteck beschränkt ist. Hat das Sudoku genau eine Lösung, streiche Y dort, wo die beiden Conjugate Pairs für X zusammentreffen."
    },
    "avoidable-rectangle": {
      "term": "Avoidable Rectangle",
      "aka": [
        "AR",
        "vermeidbares Rechteck"
      ],
      "definition": "Ein Rechteck, in dem einige Ecken selbst gesetzte Ziffern enthalten und die übrigen ein tödliches Muster vervollständigen könnten. Bei eindeutiger Lösung kannst du einen Kandidaten ausschließen, der es vervollständigen würde."
    },
    "bug": {
      "term": "BUG",
      "aka": [
        "Bivalue Universal Grave"
      ],
      "definition": "Ein Zustand, in dem jedes ungelöste Feld genau zwei Kandidaten hat und jeder Kandidat in jeder seiner Einheiten genau zweimal vorkommt. Ein solcher Zustand hat keine oder mehr als eine Lösung, also kann ein gültiges Sudoku ihn nie erreichen."
    },
    "bug-plus-one": {
      "term": "BUG+1",
      "aka": [],
      "definition": "Ein BUG mit einem Zusatzkandidaten in einem Feld. Bei eindeutiger Lösung muss dieser Kandidat, der in jeder seiner Einheiten dreimal vorkommt, wahr sein."
    },
    "technique": {
      "term": "Technik",
      "aka": [
        "Strategie",
        "Lösungsstrategie"
      ],
      "definition": "Ein benanntes logisches Muster, das ein Eintragen oder Streichen begründet, etwa ein Versteckter Single oder ein X-Wing. Zur veröffentlichten Punktzahl tragen nur die Techniken bei, die HoDoKu für die Bewertung verwendet."
    },
    "technique-score": {
      "term": "Technikpunkte",
      "aka": [
        "Schrittpunkte",
        "Punkte einer Technik"
      ],
      "definition": "Der Punktwert einer einzelnen Anwendung einer Technik. HoDoKu addiert die Punkte der Schritte auf dem Lösungsweg für die Bewertung, von 4 für einen Nackten Single bis 10000 für Brute Force. Der Leitfaden zeigt auch die eigenen Werte von sudokUI. Der Löser von sudokUI kann einen anderen Weg gehen."
    },
    "solve-path": {
      "term": "Lösungsweg",
      "aka": [
        "Lösungspfad"
      ],
      "definition": "Die geordnete Liste der Schritte, die ein Sudoku lösen. sudokUI erstellt sie, indem es Techniken in fester Reihenfolge versucht, grob die leichteste zuerst, und bei jedem Schritt die erste nimmt, die greift; zu sehen ist sie unter Schritte."
    },
    "crux": {
      "term": "Knackpunkt",
      "aka": [
        "schwerster Schritt",
        "Schlüsselschritt"
      ],
      "definition": "Der teuerste Schritt des Lösungswegs: der, dessen Technik die meisten Punkte hat, bei Gleichstand der erste davon. sudokUI markiert ihn in der Liste Schritte."
    },
    "rating": {
      "term": "Bewertung",
      "aka": [
        "HoDoKu-Bewertung",
        "Schwierigkeitsbewertung"
      ],
      "definition": "Die Schwierigkeit eines Sudokus als Zahl, HoDoKu-Bewertung genannt: die Summe der Technikpunkte aller Schritte auf dem Lösungsweg von HoDoKu selbst, berechnet mit einer getreuen Kopie des Lösers von HoDoKu, also dieselbe Zahl, die HoDoKu angibt. Die Schritte in sudokUI folgen dem eigenen Löser von sudokUI, der einen anderen Weg nehmen kann, deshalb ergeben ihre Punkte nicht immer die Bewertung. Die eigene Bewertung von sudokUI gibt es als Vorabversion in den Einstellungen."
    },
    "sudokui-rating": {
      "term": "sudokUI-Bewertung",
      "aka": [
        "eigene Bewertung von sudokUI"
      ],
      "definition": "Die eigene Schätzung von sudokUI, wie viel Aufwand ein Sudoku kostet, um Ziffern zu setzen und um Kandidaten auszuschließen. Je höher die Zahl, desto größer der Aufwand, und weder deine Zeit noch deine Hinweise ändern sie. Sie ist eine Vorabversion, die du in den Einstellungen wählen kannst, und die Stufe kommt weiterhin von HoDoKu."
    },
    "se-rating": {
      "term": "SE-Bewertung",
      "aka": [
        "SE"
      ],
      "definition": "Wie schwer ein Sudoku auf der SE-Skala ist, von 1,0 bis etwa 12. Der schwerste Schritt auf dem Lösungsweg von SE bestimmt die Zahl, deshalb kann ein einziger kniffliger Schritt sie in die Höhe treiben, auch wenn der Rest leicht ist. sudokUI zeigt sie zum Vergleich neben den beiden anderen."
    },
    "personal-rating": {
      "term": "persönliche Wertung",
      "aka": [
        "deine Wertung"
      ],
      "definition": "Eine Zahl für dich, nicht für das Sudoku. Sie zeigt auf der sudokUI-Skala, was du erreicht hast, je nach den gelösten Sudokus und der genutzten Hilfe. Du bekommst sie nach zehn gewerteten Lösungen zusammen mit deinem ersten Titel, einem von neun, von Neuling bis Großmeister, und behältst jeden Titel, auch wenn deine Wertung sinkt."
    },
    "difficulty-band": {
      "term": "Schwierigkeitsstufe",
      "aka": [
        "Stufe",
        "Schwierigkeitsgrad"
      ],
      "definition": "Eine der fünf Schwierigkeitsstufen von HoDoKu: Leicht, Mittel, Schwer, Unfair und Extrem. Die Stufe eines Sudokus ist die höchste Stufe einer Technik auf seinem Lösungsweg und wird Stufe um Stufe angehoben, solange seine Gesamtpunktzahl über der Grenze der Stufe liegt: 800, 1000, 1600 und 1800, wie in HoDoKu. Unter Neues Spiel gibt es außerdem Anfänger, die Sudokus der Stufe Leicht mit 400 Punkten oder weniger, und Albtraum, die Sudokus der Stufe Extrem mit über 3000 Punkten."
    },
    "brute-force": {
      "term": "Brute Force",
      "aka": [
        "Ausprobieren",
        "Backtracking",
        "Versuch und Irrtum",
        "Raten"
      ],
      "definition": "Lösen durch Ausprobieren: eine Ziffer versuchen, weitermachen und zurückgehen, wenn ein Widerspruch auftaucht. In sudokUI prüft sie, ob ein Sudoku eine eindeutige Lösung hat, und sie ist der letzte Ausweg des Lösers, mit 10000 Punkten."
    },
    "hodoku": {
      "term": "HoDoKu",
      "aka": [],
      "definition": "Ein kostenloses Open-Source-Sudokuprogramm (GPLv3) in Java von Bernhard Hobiger, bekannt für seinen Löser, seinen Technikleitfaden und seine Schwierigkeitspunkte. sudokUI bewertet jedes Sudoku mit einer getreuen Kopie des Lösers von HoDoKu 2.2, deshalb sind seine HoDoKu-Bewertung und seine Stufe die von HoDoKu selbst. Hinweise und Schritte nutzen den eigenen Löser von sudokUI, der auch Techniken kennt, die HoDoKu fehlen."
    }
  },
  "intuition": {
    "lead": `Der Katalog von sudokUI nennt ${COUNTS.catalogued} Techniken. Darunter liegen drei Ideen und ein Versprechen, das das Sudoku selbst gibt. Lerne die Ideen, und jeder Name wird zu einer neuen Form von etwas, das du schon kennst. Jede Idee wird hier zweimal erklärt: einmal gründlich und einmal so, wie du sie einem 12-Jährigen erklären würdest.`,
    "parts": {
      "rule": {
        "nav": "Die Regel",
        "heading": "Die eine Regel",
        "intro": "Jede Zeile, jede Spalte und jeder Block enthält jede Ziffer genau einmal. Alles andere folgt aus diesem Satz."
      },
      "locked": {
        "nav": "Gesperrte Mengen",
        "heading": "Gesperrte Mengen: was hineinpassen muss",
        "intro": "Der erste Motor. Wenn einige Dinge in genau so viele Plätze passen müssen, wie es Dinge sind, füllen sie diese Plätze ganz aus, und nichts anderes kann dorthin."
      },
      "almost": {
        "nav": "Fast gesperrt",
        "heading": "Fast gesperrt: eins zu viel",
        "intro": "Der zweite Motor. Eine Gruppe, die nur eine Ziffer davon entfernt ist, gesperrt zu sein, ist fast so nützlich wie eine gesperrte, denn was sie verdirbt, muss an einer Stelle passieren, auf die du zeigen kannst."
      },
      "chains": {
        "nav": "Ketten",
        "heading": "Ketten: wenn nicht dies, dann das",
        "intro": "Der dritte Motor und der Schirm über den meisten anderen. Eine Kette reicht eine Inferenz von Kandidat zu Kandidat weiter, bis sich ihre beiden Enden in etwas einig sind."
      },
      "unique": {
        "nav": "Eine Lösung",
        "heading": "Das Versprechen: eine Lösung",
        "intro": "Ziehe Schlüsse aus der Eindeutigkeit nur, wenn du weißt oder annimmst, dass das Sudoku genau eine Lösung hat."
      },
      "sets": {
        "nav": "Darunter",
        "heading": "Was unter allem liegt",
        "intro": "Die drei Motoren erweisen sich als eine einzige Zählidee, in unterschiedlicher Stärke betrachtet."
      },
      "names": {
        "nav": "Namen und Geschichte",
        "heading": "Woher die Namen kommen",
        "intro": "Schon 2005 diskutierten Spieler in Foren über Namen für Techniken. Die folgenden Daten beziehen sich auf belegte Diskussionen. Ein Muster kann schon lange bekannt gewesen sein, bevor jemand darüber schrieb."
      },
      "fast": {
        "nav": "Schneller werden",
        "heading": "Schneller werden",
        "intro": "Zu wissen, zu welcher Idee ein Muster gehört, macht aus Dutzenden Namen eine Handvoll Gewohnheiten."
      }
    },
    "sections": {
      "two-facts": {
        "heading": "Zwei Tatsachen in einer Regel",
        "paragraphs": [
          "Genau einmal sind zwei Versprechen. Mindestens einmal: Hat eine Ziffer in einer Einheit nur noch zwei Plätze, steht sie auf einem davon. Höchstens einmal: Zwei Kandidaten derselben Ziffer in Feldern, die einander sehen, weil sie eine Zeile, eine Spalte oder einen Block teilen, können nicht beide wahr sein. Ein Feld gibt dieselben zwei Versprechen: Es enthält mindestens eine Ziffer und höchstens eine.",
          "Ein Strong Link bedeutet, dass mindestens eine von zwei Aussagen wahr ist. Bei einem Weak Link ist höchstens eine wahr. Beides gilt für die letzten zwei Plätze einer Ziffer in einer Einheit und für die letzten zwei Kandidaten in einem Feld. Fast jede Technik auf dieser Seite, vom Versteckten Single bis zum Forcing Net, kombiniert diese beiden Tatsachen, bis ein Kandidat ausgeschlossen oder eine Ziffer erzwungen ist. Nur die Eindeutigkeitstechniken fügen eine eigene Tatsache hinzu, weiter unten.",
          "Es gibt zwei Arten, die Frage zu stellen. Frag ein Feld, welche Ziffern es noch enthalten kann, oder frag eine Ziffer, wohin sie in einer Einheit noch kann. Die erste Art findet die nackten Muster, die zweite die versteckten, und gute Spieler wechseln ohne Nachdenken zwischen beiden."
        ],
        "eli12": "Stell dir eine Zeile als Mannschaft aus neun Spielern mit den Trikots 1 bis 9 vor, und keine zwei Spieler haben dasselbe Trikot. Wenn nur zwei Spieler überhaupt das Trikot 7 tragen können, trägt es einer von ihnen. Und wenn ein Spieler das Trikot 7 trägt, kann es niemand sonst in der Mannschaft tragen. Das ist das ganze Spiel. Fast jeder schlaue Trick besteht aus diesen beiden Gedanken, aneinandergereiht."
      },
      "singles": {
        "heading": "Singles: ein Ding, ein Platz",
        "paragraphs": [
          "Ein Nackter Single ist ein Feld mit nur noch einem Kandidaten: ein Platz, eine Ziffer. Ein Versteckter Single ist eine Ziffer mit nur noch einem Platz in einer Einheit. Sie sind die kleinsten gesperrten Mengen, die es gibt, aus den zwei Richtungen gesehen: Frag das Feld, oder frag die Ziffer. Ein Full House, das letzte leere Feld einer Einheit, ist beides zugleich."
        ],
        "eli12": "Jeder Stuhl muss besetzt werden, und alle müssen sitzen, eine Person pro Stuhl. Wenn für einen Stuhl nur eine Person in Frage kommt, setzt sich diese Person dorthin. Wenn für eine Person nur ein Stuhl in Frage kommt, nimmt sie ihn. Es ist dieselbe Idee, von entgegengesetzten Enden aus gesehen."
      },
      "subsets": {
        "heading": "Untermengen: zwei, drei oder vier auf einmal",
        "paragraphs": [
          "Vergrößere den Single. Wenn zwei Felder einer Einheit nur dieselben zwei Ziffern enthalten können, sind diese Ziffern dort verbraucht, also kann kein anderes Feld der Einheit sie haben: ein Nacktes Paar. Wenn zwei Ziffern in einer Einheit nur in dieselben zwei Felder können, sind diese Felder belegt, also können sie nichts anderes enthalten: ein Verstecktes Paar. Dreier und Vierer funktionieren genauso.",
          "Nackt und versteckt sind zwei Beschreibungen einer einzigen Tatsache. In einer Einheit mit sieben leeren Feldern lässt ein Nackter Dreier die anderen vier Felder für die anderen vier Ziffern übrig, und diese vier Felder sind ein Versteckter Vierer. Deshalb braucht auch niemand einen nackten oder versteckten Fünfer: Seine Kehrseite ist immer vier oder kleiner."
        ],
        "eli12": "Eine Stuhlreihe hat sieben leere Stühle, und sieben Leute brauchen noch einen Platz, eine Person pro Stuhl. Drei der Stühle sind so klein, dass nur dieselben drei Leute darauf passen. Auf diesen Stühlen werden am Ende genau diese drei Leute sitzen, also können die drei nirgendwo anders sitzen. Dreh es um: Den anderen vier Leuten bleiben jetzt nur die anderen vier Stühle, also sind diese Stühle schon vergeben. Eine Tatsache, von beiden Enden erzählt.",
        "caption": "Eine Zeile, eine Tatsache. Die drei blauen Felder können nur 1, 2 und 3 enthalten: ein Nackter Dreier. Damit bleiben für 4, 5, 6 und 7 nur die vier goldenen Felder: ein Versteckter Vierer. Beide Beschreibungen entfernen dieselben roten Kandidaten."
      },
      "intersections": {
        "heading": "Wo ein Block eine Linie kreuzt",
        "paragraphs": [
          "Ein Block und eine Zeile teilen sich drei Felder. Liegen alle Kandidaten einer Ziffer im Block in dieser Schnittmenge, setzt der Block die Ziffer dorthin, also kann der Rest der Zeile sie nicht haben: Pointing. Tausch die Rollen, und es ist Claiming: Eine Zeile, deren Kandidaten für eine Ziffer alle in einem Block liegen, streicht diese Ziffer im Rest des Blocks. Spalten funktionieren genauso.",
          "Es ist die kleinste gesperrte Menge zwischen zwei Einheiten: Eine Einheit muss ihre Ziffer innerhalb einer anderen setzen. Ein Gesperrtes Paar ist ein Nacktes Paar in der Schnittmenge und räumt deshalb beide Einheiten auf einmal."
        ],
        "eli12": "Ein Block braucht eine 4, und die einzigen Stellen dafür liegen an seinem oberen Rand. Dieser Rand gehört zu einer langen Zeile quer über das Spielfeld, die nur eine 4 haben kann, also ist die 4 des Blocks auch die 4 dieser Zeile. Der Rest der langen Zeile kann keine 4 sein. Umgekehrt geht es auch: Wenn die einzigen Stellen für eine 4 in einer Zeile in einem Block liegen, kann der Rest dieses Blocks keine 4 sein."
      },
      "fish": {
        "heading": "Fische: eine Ziffer, viele Zeilen",
        "paragraphs": [
          "Verfolge jetzt eine Ziffer über das ganze Spielfeld. Kann die Ziffer in zwei Zeilen nur in dieselben zwei Spalten, teilen sich die beiden Zeilen diese zwei Spalten, je eine, also kann sonst nichts in diesen Spalten diese Ziffer sein: ein X-Wing. Drei Zeilen in drei Spalten sind ein Swordfish, vier in vier ein Jellyfish. In einem Swordfish darf eine Zeile zwei Stellen haben oder drei; entscheidend ist, dass alle in dieselben drei Spalten fallen.",
          "Verkleinere einen X-Wing auf eine Zeile und eine Spalte, und du erhältst einen Versteckten Single. In diesem weiteren Sinn ist ein Versteckter Single ein Fisch der Größe 1, ein X-Wing einer der Größe 2 und ein Swordfish einer der Größe 3. Auch Pointing und Claiming sind Fische der Größe 1, mit einem Block auf einer Seite. Bei einfachen Fischen ohne Flossen, die nur Zeilen und Spalten nutzen, reicht Größe vier. Nutzen fünf Zeilen nur fünf Spalten, muss die Ziffer in den übrigen vier Spalten in den übrigen vier Zeilen stehen. Das ergibt dieselben Streichungen."
        ],
        "eli12": "Zwei Zeilen brauchen je eine 5. In beiden Zeilen kann die 5 nur in die zweite oder die achte Spalte. Wie es auch ausgeht, eine Zeile nimmt die zweite Spalte und die andere die achte, denn eine Spalte kann nicht zweimal die 5 haben. Also bekommen beide Spalten ihre 5 aus diesen zwei Zeilen, und jedes andere Feld darin kann die 5 vergessen."
      },
      "sideways": {
        "heading": "Derselbe Trick, von der Seite gesehen",
        "paragraphs": [
          "Stell dir das Sudoku als Würfel vor, dessen drei Richtungen Zeilen, Spalten und Ziffern sind. Das übliche Gitter zeigt Zeilen gegen Spalten. Dreh den Würfel, und du siehst stattdessen Zeilen gegen Ziffern. Schreib für eine Ziffer zu jeder Zeile die Spalten auf, in die sie noch kann. Jede Zeile wird zu einem kleinen Feld, dessen Kandidaten Spaltennummern sind, und die neun Zeilen verhalten sich wie eine Einheit: Jede Spaltennummer gehört zu genau einer von ihnen.",
          "Jetzt ist ein X-Wing zwei solche Felder mit denselben zwei Spaltennummern: ein Nacktes Paar. Ein Swordfish ist ein Nackter Dreier und ein Jellyfish ein Nackter Vierer. Anders gedreht zeigt der Würfel ein Nacktes Paar als Verstecktes Paar. Jeder Fisch aus Zeilen und Spalten ohne Flosse ist eine verkleidete Untermenge, und umgekehrt ist jede Untermenge in einer Zeile oder Spalte ein verkleideter Fisch; eine Untermenge innerhalb eines Blocks oder ein Fisch, der einen Block nutzt, hat keinen solchen Zwilling, denn ein Block ist keine der Richtungen des Würfels."
        ],
        "eli12": "Schreib für jede Zeile die möglichen Stellen für eine 5 auf eine Karte. Auf zwei Karten stehen nur die dritte und die achte Spalte. Jede dieser Zeilen braucht eine 5, und keine Spalte kann zwei aufnehmen, also belegen die beiden zusammen beide Spalten, und keine andere Karte kann eine davon nutzen. Zwei Karten mit denselben zwei Möglichkeiten sind einfach ein Paar, wie zwei Felder, die nur eine 3 oder eine 8 sein können. Der X-Wing ist ein Paar, von der Seite gesehen.",
        "caption": "Links: wo die 5 in einem Gitter mit einem X-Wing in den Zeilen 2 und 7 stehen kann. Rechts: dieselben Stellen für die 5, nach Zeilen aufgelistet, als Felder, die Spaltennummern enthalten. Die Zeilen 2 und 7 enthalten nur 3 und 8, ein Nacktes Paar, also kann keine andere Zeile ihre 5 in Spalte 3 oder 8 setzen."
      },
      "fins": {
        "heading": "Flossen, und Fische mit Blöcken",
        "paragraphs": [
          "Beginne mit einem einfachen Fisch aus Zeilen und Spalten. Stell dir vor, in seinen Zeilen kommen außerhalb seiner Spalten weitere Kandidaten für die Ziffer hinzu. Das sind die Flossen. Entweder ist keine davon wahr und der einfache Fisch gilt, oder eine der Flossen enthält die Ziffer. Ein Feld in einer Deckspalte außerhalb der Basiszeilen verliert die Ziffer also weiterhin, wenn es jede Flosse sieht. Bei einem Sashimi-Fisch bleibt in einer Zeile ohne die Flossen nur ein Platz übrig. Bei Franken-Fischen können Blöcke für Zeilen oder Spalten einspringen.",
          "Entweder dies oder das: So denken Ketten, und Ketten kommen später. Ein Fisch mit Flossen ist die erste Stelle auf dieser Seite, an der sich eine gesperrte Menge und eine Kette treffen."
        ],
        "eli12": "Stell dir einen X-Wing mit Flossen vor. In einer seiner Zeilen hat die 5 einen oder zwei zusätzliche Plätze im selben Block wie eine Ecke. Entweder gilt der normale X-Wing oder die 5 steht auf einem dieser zusätzlichen Plätze. Du kannst eine 5 streichen, wenn sie in beiden Fällen wegfällt. Ihr Feld muss in einer Spalte des X-Wings außerhalb der beiden Zeilen liegen und jeden zusätzlichen Platz sehen."
      },
      "als": {
        "heading": "Fast gesperrte Mengen",
        "paragraphs": [
          "Eine fast gesperrte Menge (ALS) sind N Felder in einer Einheit, die zusammen N+1 verschiedene Ziffern als Kandidaten enthalten. Nimm irgendeine dieser Ziffern weg, und die Felder sperren sich auf die übrigen fest. Die kleinste ist ein einzelnes bivalentes Feld: ein Feld, zwei Kandidaten.",
          "Das macht jede fast gesperrte Menge zu einem Schalter. Stellt sich eine ihrer Ziffern als unmöglich heraus, wird die Menge gesperrt und setzt alle anderen."
        ],
        "eli12": "Vier Freunde sitzen zusammen, und jeder sucht sich einen anderen Snack von einer Liste mit fünf aus. Wenn einer der fünf ausgeht, müssen die vier Freunde die anderen vier nehmen, jeder einen, also wird jeder dieser vier Snacks genommen."
      },
      "bent": {
        "heading": "Gebogene Untermengen: die Wings",
        "paragraphs": [
          "Setz einen Nackten Dreier in eine Zeile, und er ist gesperrt. Bieg ihn um eine Ecke, sodass die drei Felder in zwei Einheiten liegen, und er funktioniert fast immer noch. Das ist ein XY-Wing oder ein XYZ-Wing: drei Felder, drei Ziffern, gebogen. Vier Felder und vier Ziffern ergeben einen WXYZ-Wing, einen gebogenen Vierer, und fünf einen VWXYZ-Wing, einen gebogenen Fünfer.",
          "Warum es funktioniert: In einer gebogenen Untermenge hat jede Ziffer bis auf eine ihre Kandidaten in Feldern, die einander alle sehen, also kann sie höchstens einmal vorkommen. Nur eine Ziffer, Z, könnte sich wiederholen, weil ihre Felder einander nicht alle sehen. Ohne Z bräuchten die Felder so viele verschiedene Ziffern, wie es Felder gibt, aus einer Ziffer weniger. Das ist unmöglich, also steckt Z im Muster, und jedes Feld, das jedes Z darin sieht, verliert Z.",
          "XY-Wing und XYZ-Wing unterscheiden sich nur darin, ob das mittlere Feld, das Pivotfeld, auch Z enthält. Wenn ja, müssen die Felder, aus denen gestrichen wird, auch das Pivotfeld sehen."
        ],
        "eli12": "Vier Freunde nehmen sich je einen Snack, und niemand darf denselben Snack haben wie jemand, den er sehen kann. Es gibt nur vier Sorten. Drei Sorten können jeweils höchstens an einen Freund gehen, weil alle, die sie nehmen könnten, einander sehen. Nur Kekse könnten an zwei Freunde gehen, die getrennt sitzen. Ohne Keks bräuchten vier Freunde vier verschiedene Snacks aus drei Sorten. Also hat jemand einen Keks, und wer jeden sehen kann, der einen Keks nehmen könnte, kann keinen haben.",
        "caption": "Oben: ein Nackter Dreier in einer Zeile. Unten: dieselben drei Ziffern um eine Ecke gebogen, ein XY-Wing. Das blaue Pivotfeld enthält 1 und 2 und sieht beide goldenen Zangenfelder. Was das Pivotfeld auch ist, ein Zangenfeld muss 3 sein, also können die beiden Felder mit einer roten 3, die beide Zangenfelder sehen, nicht 3 sein."
      },
      "als-xz": {
        "heading": "ALS-XZ: die Mutter aller gebogenen Wings",
        "paragraphs": [
          "Nimm zwei fast gesperrte Mengen ohne gemeinsames Feld, die beide die Ziffern X und Z enthalten. Wenn jedes X der ersten Menge jedes X der zweiten sieht, kann höchstens eine Menge X haben, also bleibt mindestens eine Menge ohne X. Eine Menge ohne X sperrt sich auf ihre anderen Ziffern fest, darunter Z. Also setzt mindestens eine der beiden Mengen Z, und Z kann aus jedem Feld gestrichen werden, das alle Z in beiden Mengen sieht.",
          "Jeder gebogene Wing im Katalog ist diese Regel, wobei eine der Mengen aus einem einzigen bivalenten Feld besteht: Ein XY-Wing ist ein bivalentes Feld plus eine Menge aus zwei Feldern, ein WXYZ-Wing ein bivalentes Feld plus eine Menge aus drei Feldern. Deshalb nennen manche Leitfäden die größeren Wings inzwischen einfach ALS-XZ, und deshalb findet sudokUI einen Wing aus fünf Feldern mit dieser Form als ALS-XZ.",
          "Von da aus wächst die Idee weiter. Der ALS-XY-Wing ist ein XY-Wing, dessen drei Felder zu Mengen gewachsen sind, die Death Blossom gibt jedem Kandidaten eines Feldes eine eigene Menge, und Sue de Coq teilt die vollen Felder dort, wo ein Block eine Linie kreuzt, zwischen einer Menge im Rest der Linie und einer im Rest des Blocks auf."
        ],
        "eli12": "Niemand darf denselben Snack haben wie jemand, den er sehen kann, und Freunde an einem Tisch sehen einander. Zwei Tische haben jeweils einen Snack mehr auf ihrer Liste, als Freunde daran sitzen, also nimmt ein Tisch, der einen Snack verliert, alle übrigen. Auf beiden Listen stehen Chips und Schokolade. Jeder, der am einen Tisch Chips essen könnte, sieht alle, die es am anderen Tisch könnten, also bekommt höchstens ein Tisch Chips. Ein Tisch ohne Chips nimmt alles andere, Schokolade eingeschlossen. Also kann niemand, der jeden möglichen Schokoladenesser sieht, Schokolade haben."
      },
      "w-wing": {
        "heading": "Nicht jeder Wing ist gebogen",
        "paragraphs": [
          "Der W-Wing teilt den Namen, aber nicht die Idee. Er besteht aus zwei gleichen bivalenten Feldern, die durch einen Strong Link auf einer ihrer Ziffern verbunden sind; das macht ihn zu einer kurzen Kette statt zu einem größeren XYZ-Wing. Das W bedeutet nicht einen Buchstaben mehr."
        ],
        "eli12": "Zwei Felder können jeweils nur eine 1 oder eine 2 sein. Woanders hat eine Zeile, eine Spalte oder ein Block nur noch zwei Stellen für die 2, und jedes der beiden Felder sieht eine andere davon. Ist das erste Feld eine 2, ist die Stelle, die es sieht, keine, also ist die andere Stelle die 2, und das zweite Feld, das sie sieht, muss eine 1 sein. Also ist eines der beiden Felder immer eine 1, und ein Feld, das beide sieht, ist keine."
      },
      "links": {
        "heading": "Strong Links und Weak Links",
        "paragraphs": [
          "Ein Strong Link verbindet zwei Kandidaten, von denen mindestens einer wahr ist: eine Ziffer mit nur noch zwei Stellen in einer Einheit oder ein Feld mit zwei Kandidaten. Ein Weak Link verbindet zwei, von denen höchstens einer wahr ist: zwei Kandidaten derselben Ziffer, die einander sehen, oder zwei Kandidaten in einem Feld. Eine Kette wechselt sie ab und beginnt und endet mit einem Strong Link. Ist dieses Ende falsch, ist das nächste wahr, also ist das danach falsch, und so weiter.",
          "Beginnt und endet eine Kette mit derselben Ziffer, ist eines ihrer beiden Enden wahr, also verliert jedes Feld, das beide Enden sieht, diese Ziffer. Schließt sich eine Kette zu einer Schleife, deren Links ringsum abwechseln, kann jeder Weak Link darin selbst Kandidaten streichen."
        ],
        "eli12": "Jede mögliche Ziffer in einem Feld ist ein Lichtschalter, der an ist, wenn sie die Lösung ist. Ein Strong Link sind zwei Schalter, von denen mindestens einer an ist, ein Weak Link zwei, von denen höchstens einer an ist. Reih sie auf, stark, schwach, stark: Ist der erste aus, ist der zweite an, der dritte aus, der vierte an. Also ist der erste oder der letzte an, und wenn beide eine 6 sind, ist ein Feld, das beide Enden sieht, keine 6."
      },
      "one-digit": {
        "heading": "Ketten auf einer Ziffer: Kites, Skyscraper und Turbots",
        "paragraphs": [
          "Eine Kette, die einer einzigen Ziffer folgt, ist eine X-Chain. Ihre kürzeste nützliche Form sind zwei Strong Links, verbunden durch einen Weak Link, insgesamt vier Kandidaten, und ihre Formen haben eigene Namen: ein Skyscraper, wenn die beiden Strong Links parallel verlaufen, ein 2-String Kite, wenn einer entlang einer Zeile und der andere entlang einer Spalte läuft und sie sich in einem Block treffen, und ein Turbot Fish für die übrigen Formen.",
          "Ein X-Wing ist diese Kette, zu einer Schleife geschlossen, und ein Empty Rectangle teilt die Kandidaten in einem Block in eine Zeilengruppe und eine Spaltengruppe, von denen mindestens eine die Ziffer enthält. Längere Ketten auf einer Ziffer sind ebenfalls X-Chains, und die Schleifen sind X-Cycles."
        ],
        "eli12": "Eine Zeile und eine Spalte haben jeweils nur zwei Stellen für die 4. Je eine dieser Stellen liegt im selben Block, und es sind zwei verschiedene Felder; die beiden anderen nennen wir die Enden. Gibt es eine Welt, in der keines der Enden die 4 ist? Dann würden die Zeile und die Spalte ihre 4 beide in diesen Block setzen, in zwei verschiedene Felder, und ein Block kann nicht zweimal die 4 haben. Diese Welt gibt es nicht. Also ist mindestens ein Ende die 4, und ein Feld, das beide Enden sieht, ist es nicht.",
        "caption": "Ein 2-String Kite auf der 4. Zeile 2 hat nur zwei Stellen für die 4, und Spalte 3 ebenso; die goldene Stelle von beiden liegt jeweils in Block 1. Wäre keines der blauen Enden 4, wären es beide goldenen Felder, und ein Block kann nicht zweimal die 4 enthalten. Also ist ein Ende 4, und das rote Feld, das beide Enden sieht, ist es nicht."
      },
      "colouring": {
        "heading": "Färben: zwei Welten",
        "paragraphs": [
          "Beginne bei einem Kandidaten einer Ziffer und folge seinen Strong Links nach außen, abwechselnd in zwei Farben gefärbt. Alles, was du erreichst, ist ein Cluster, und darin ist eine Farbe ganz wahr und die andere ganz falsch; du weißt nur noch nicht, welche. Würde eine Farbe die Ziffer zweimal in eine Einheit setzen, ist diese Farbe falsch. Sieht ein Feld beide Farben, verliert es die Ziffer, egal welche Farbe gewinnt. Ein getrennter Cluster braucht eigene Farben.",
          "Simple Colors zeigt einen ganzen Cluster aus Strong Links auf einmal und findet so jede X-Chain, die nur aus den Links dieses Clusters besteht. Multi Colors verbindet zwei Cluster, und 3D Medusa färbt über alle Ziffern zugleich."
        ],
        "eli12": "Such dir eine Stelle aus, an der eine 7 stehen könnte, und mal sie dunkellila an. Immer wenn eine Zeile, eine Spalte oder ein Block nur zwei Stellen für die 7 hat und eine davon bemalt ist, mal die andere im anderen Farbton an, sodass sich Dunkellila und Helllila abwechseln. Mach weiter, bis sich nichts mehr bemalen lässt. Jetzt ist entweder jede dunkellila Stelle eine 7 und keine helllila, oder umgekehrt. Jede andere Stelle, die beide Farbtöne sieht, ist auf keinen Fall eine 7."
      },
      "pairs": {
        "heading": "Ketten aus Paaren",
        "paragraphs": [
          "Verbinde für eine XY-Chain bivalente Felder, die einander sehen, über eine gemeinsame Ziffer. Betritt jedes Zwischenfeld über die eine Ziffer und verlasse es über die andere. Prüfe, ob an beiden Enden derselbe Kandidat ungenutzt bleibt. Nimmt das erste Feld die Ziffer an, die es mit dem nächsten verbindet, erzwingt die Kette im letzten Feld den ungenutzten Kandidaten. In beiden Fällen kannst du diesen Kandidaten aus jedem Feld außerhalb der Kette streichen, das beide Enden sieht.",
          "Die Version mit drei Feldern ist wieder der XY-Wing, und so kann ein Muster zugleich ein Wing, eine gebogene Untermenge, ein Paar fast gesperrter Mengen und eine Kette sein. Ein Remote Pair ist eine XY-Chain aus einer geraden Anzahl von Feldern, die alle dieselben zwei Ziffern enthalten."
        ],
        "eli12": "Stell dir eine Reihe Dominosteine vor: Jeder hat zwei Ziffern und zeigt nur eine. Jeder teilt eine Ziffer mit dem Stein davor und seine andere mit dem Stein danach, und Nachbarn liegen in derselben Zeile, Spalte oder demselben Block, also können sie nicht beide die Ziffer zeigen, die sie teilen. Versteckt der erste seine äußere Ziffer, zeigt er die gemeinsame, also zeigt der zweite seine andere Ziffer, und so weiter die ganze Reihe entlang. Also ist eine der äußeren Ziffern zu sehen, und wenn beide gleich sind, ist ein Feld, das beide Enden sieht, nicht diese Ziffer."
      },
      "aic": {
        "heading": "Eine Kette, sie alle zu binden",
        "paragraphs": [
          "Eine Alternating Inference Chain (AIC) erlaubt jede Art von Link zugleich: eine Ziffer entlang einer Einheit, zwei Ziffern in einem Feld, eine Gruppe von Kandidaten in einem Block, sogar eine ganze fast gesperrte Menge. Die meisten benannten Muster sind kurze AICs oder Schleifen, darunter der X-Wing, der Skyscraper, der XY-Wing, der W-Wing und ALS-XZ. Eine Nice Loop ist dasselbe, als Schleife geschrieben.",
          "Forcing Chains sind der letzte Schritt vor dem Raten. Nimm einen Kandidaten an und verfolge jede Folgerung, dann tu dasselbe für die Alternativen. Stimmen alle Zweige in etwas überein, ist es wahr, und endet ein Zweig in einem Widerspruch, war seine Ausgangsannahme falsch. Sie sind mächtig, haben aber keine Form, die man erkennen könnte; deshalb hebt sudokUI sie für die schwersten Sudokus auf."
        ],
        "eli12": "Detektivarbeit. Ein Feld kann nur eine 3 oder eine 5 sein. Nimm an, es ist eine 3, und verfolge alles, was danach passieren muss. Dann nimm an, es ist eine 5, und verfolge auch das. Wenn in beiden Geschichten am Ende dasselbe andere Feld eine 9 ist, dann ist dieses Feld eine 9, egal was das erste Feld am Ende ist. Das funktioniert nur, wenn die Geschichten jede Ziffer abdecken, die das erste Feld sein könnte."
      },
      "deadly": {
        "heading": "Tödliche Muster",
        "paragraphs": [
          "Stell dir ein Rechteck aus vier leeren Feldern in zwei Zeilen, zwei Spalten und genau zwei Blöcken vor. Stünden in allen vier Ecken dieselben zwei Ziffern, könntest du sie vertauschen, ohne eine Regel zu verletzen. Das ergäbe mindestens zwei Lösungen. Nimm an, die Lösung ist eindeutig. Wenn drei Ecken nur 1 und 2 enthalten und die vierte 1, 2 und 5, muss in der vierten Ecke die 5 stehen. Das ist ein Unique Rectangle.",
          "BUG+1 nutzt dieselbe Annahme für das ganze Spielfeld. Bei Avoidable Rectangles stehen in manchen Ecken Ziffern, die du selbst gesetzt hast. sudokUI prüft importierte Sudokus auf eine eindeutige Lösung, aber deine eigenen Einträge und Streichungen müssen ebenfalls stimmen."
        ],
        "eli12": "Nimm an, das Sudoku hat nur eine Lösung. Vier leere Felder bilden ein Rechteck in zwei Zeilen, zwei Spalten und nur zwei Blöcken. In drei Ecken kann nur eine 1 oder eine 2 stehen. Wäre die vierte auch eine 1 oder eine 2, könntest du die 1 und die 2 in den vier Ecken vertauschen und hättest eine weitere Lösung. Die vierte Ecke braucht also eine andere Ziffer.",
        "caption": "Drei blaue Ecken enthalten nur 1 und 2. Wäre die vierte Ecke ebenfalls 1 oder 2, ließen sich die 1 und die 2 vertauschen, was mindestens zwei Lösungen ergäbe. Bei eindeutiger Lösung kannst du dort 1 und 2 streichen, sodass nur 5 bleibt."
      },
      "truths": {
        "heading": "Wahrheiten und Links",
        "paragraphs": [
          "Die Mengenlogik von Allan Barker beschreibt fast alles davon auf einmal. Eine Wahrheit ist eine Gruppe von Kandidaten, von denen genau einer wahr ist: die Kandidaten eines Feldes oder die Plätze einer Ziffer in einer Einheit. Ein Link ist hier ein Weak Link, gedehnt auf eine ganze Gruppe: Von all ihren Kandidaten ist höchstens einer wahr. Werden N Wahrheiten, die keinen Kandidaten teilen, von N Links abgedeckt, verbrauchen die Wahrheiten jeden Link, also ist jeder andere Kandidat in diesen Links falsch. Diese eine Regel ist jede gesperrte Menge und jeder Fisch ohne Flosse.",
          "Erlaube einen Link mehr, als es Wahrheiten gibt, und du bekommst Ketten, Fische mit Flossen und Wings, bei denen ein Kandidat nur fällt, wenn er in zwei der Links zugleich liegt. Die meisten Technik-Namen sind kurze Arten zu sagen, wo die Wahrheiten und die Links liegen."
        ],
        "eli12": "Drei Aufgaben brauchen jeweils genau einen Helfer, und nur drei Helfer können überhaupt eine davon erledigen. Kein Helfer kann zwei Aufgaben übernehmen. Also sind am Ende alle drei Helfer mit diesen Aufgaben beschäftigt, und keiner von ihnen ist für irgendetwas anderes auf seiner Liste frei."
      },
      "x-wing-first": {
        "heading": "Warum der X-Wing ein Fisch ist",
        "paragraphs": [
          "Im Juni 2005 nannte ein Forenmitglied namens scrose X-Wing und Swordfish als Namen, die viele Spieler bereits kannten. In derselben Diskussion tauchten auch Jellyfish und Squirmbag auf. Gemeinsam ist ihnen die Art, Zeilen und Spalten zu zählen. Mit zwei Zeilen und zwei Spalten ist der X-Wing der kleinste dieser Fische.",
          "Ende 2005 schlugen einige Spieler Starfish anstelle von Squirmbag vor. Um dir das X in X-Wing zu merken, zeichne die beiden möglichen Diagonalen zwischen den vier Ecken ein."
        ]
      },
      "letters": {
        "heading": "Buchstaben, die Ziffern zählen",
        "paragraphs": [
          "XYZ-Wing, WXYZ-Wing und VWXYZ-Wing verwenden drei, vier und fünf Ziffern. Ein XY-Wing verwendet ebenfalls drei, aber seine Buchstaben stehen für die beiden Kandidaten im Pivotfeld. Y-Wing ist ein anderer Name für dasselbe Muster. Größere Wings dieser Form findest du in sudokUI unter ALS-XZ.",
          "Der W-Wing fällt aus der Reihe: Er ist eine Kette, und sein W zählt gar nichts."
        ]
      },
      "shape-names": {
        "heading": "Namen, die lehren",
        "paragraphs": [
          "Am 26. Dezember 2005 beschrieb ein Forenmitglied namens Havard den Skyscraper und den 2-String Kite als zwei Formen des Turbot Fish. Warum eigene Namen? Mit einem Bild lässt sich das Muster leichter merken.",
          "Sue de Coq ist auch unter dem beschreibenden Namen Two-Sector Disjoint Subsets bekannt. Bob Hanson verwendete den Namen 3D Medusa für eine Färbetechnik, die Kandidaten verschiedener Ziffern miteinander verbindet."
        ]
      },
      "history": {
        "heading": "Eine kurze Geschichte der Lösungstechniken",
        "paragraphs": [
          "Diese Diskussionen zeigen, wie Spieler ähnliche Muster verglichen und Regeln suchten, die mehrere davon zugleich erklären konnten."
        ],
        "points": [
          {
            "when": "Mitte 2005",
            "what": "Eine Forumsdiskussion nennt X-Wing, Swordfish, Jellyfish und Squirmbag als Namen für Fische zunehmender Größe."
          },
          {
            "when": "Herbst 2005",
            "what": "Die Namen stehen noch nicht fest: Ein Spieler nennt jeden Fisch mit drei oder mehr Zeilen Swordfish, ein anderer sagt, er habe den X-Wing selbst gefunden und ihn Rechteck genannt. Sue de Coq wird als Two-Sector Disjoint Subsets veröffentlicht."
          },
          {
            "when": "November 2005",
            "what": "Das BUG-Prinzip: Hat jedes ungelöste Feld zwei Kandidaten und kommt jeder Kandidat in jeder Einheit zweimal vor, kann das Gitter nicht genau eine Lösung haben."
          },
          {
            "when": "Dezember 2005",
            "what": "Havard beschreibt den Skyscraper und den 2-String Kite. Die Spieler diskutieren auch über 3D Medusa, eine Färbetechnik für mehrere Ziffern."
          },
          {
            "when": "Muster als Ketten",
            "what": "Spieler erkannten im XY-Wing eine kurze Forcing Chain, im X-Wing eine Schleife mit abwechselnd starken und schwachen Links und im Turbot Fish eine kurze, offene X-Chain."
          },
          {
            "when": "Um 2006 und 2007",
            "what": "Ein Leitfaden zu Fischen in einem Forum behandelt Blöcke (Franken- und Mutant-Fische) und Kraken-Fische, und das Empty Rectangle ist in Gebrauch."
          },
          {
            "when": "Seitdem",
            "what": "Spieler erklären mehrere Wings mithilfe fast gesperrter Mengen. Die Mengenlogik verbindet Fische, Teilmengen und Ketten über das Zählen."
          }
        ]
      },
      "see": {
        "heading": "Wie schwierig ist es, ein Muster zu erkennen?",
        "paragraphs": [
          "Auf der klassischen SE-Skala erhält das Nackte Paar 3,0, der X-Wing 3,2, das Versteckte Paar 3,4 und der Turbot Fish 6,6. Diese Dezimalwerte gelten für einzelne Techniken auf dieser Skala. Die HoDoKu-Bewertung in sudokUI summiert die ganzzahligen Punkte der Schritte auf dem Lösungsweg von HoDoKu. Deine eigene Erfahrung kann von beiden Skalen abweichen.",
          "Such also nach Ideen, nicht nach Namen. Zuerst zählen: Singles. Dann such nach Sperren: Paare und Dreier in einer Einheit, eine Ziffer, die auf die Schnittmenge von Block und Linie beschränkt ist, eine Ziffer, die sich über mehrere Zeilen in denselben Spalten aufreiht. Dann such nach Fast-Sperren: Bivalente Felder sind die kleinste fast gesperrte Menge und der Anfang jedes Wings und jeder XY-Chain. Dann folge den Links: Eine Ziffer mit zwei Stellen in einer Einheit ist ein Strong Link, der darauf wartet, verkettet zu werden.",
          "Der Tab Anleitung schlägt eine Reihenfolge zum Üben vor. Wähle jeweils eine Technik aus. Standardmäßig öffnet sich das Sudoku an einer Stelle, an der du sie anwenden kannst."
        ],
        "eli12": "Du lernst nicht Dutzende Tricks. Du lernst drei Ideen und ein Versprechen: Dinge, die hineinpassen müssen, Dinge, die fast hineinpassen, „wenn nicht dies, dann das“ und das Versprechen, dass es nur eine Antwort gibt. Alles andere sind diese Ideen in anderen Kleidern."
      }
    }
  },
  "strings": {
    "Search {n} techniques": "{n} Techniken durchsuchen",
    "Search techniques": "Techniken durchsuchen",
    "Order of the list": "Reihenfolge der Liste",
    "Technique families": "Technikfamilien",
    "No technique matches “{q}”.": "Keine Technik passt zu „{q}“.",
    "By family": "Nach Familie",
    "Catalogue order": "Katalogreihenfolge",
    "Most often used": "Am häufigsten verwendet",
    "Most often used first": "Häufigste zuerst",
    "Most worth learning": "Am lohnendsten",
    "Most worth learning first": "Lohnendste zuerst",
    "The catalogue follows sudokUI’s full search order and also lists techniques outside that order.": "Der Katalog folgt der vollständigen Suchreihenfolge von sudokUI und führt auch Techniken auf, die darin fehlen.",
    "In a sample of {sample} generated puzzles, we counted each technique once per puzzle where sudokUI’s full solver used it. Other solutions may use different techniques.": "Bei jedem der {sample} erzeugten Sudokus zählten wir jede Technik einmal, die sudokUI auf seinem vollständigen Lösungsweg einsetzte. Andere Lösungswege können andere Techniken verwenden.",
    "For each technique, we measured the share of {sample} generated puzzles in which sudokUI’s full solver used it at least once. The ranking multiplies this share by the technique’s sudokUI point value.": "Für jede Technik haben wir ermittelt, bei welchem Anteil von {sample} erzeugten Sudokus sie im vollständigen Lösungsweg von sudokUI mindestens einmal vorkam. Für die Rangfolge multiplizieren wir diesen Anteil mit dem Punktwert der Technik in sudokUI.",
    "Learn next": "Als Nächstes lernen",
    "Learn next first": "Nächste Lernziele zuerst",
    "The techniques most worth learning that you have used least on your own. Every move you make is credited with the easiest technique that justifies it, and a technique you have played unaided moves down the list. Your play stays on this device.": "Die lohnendsten Techniken, die du am wenigsten selbst angewendet hast. Jeder deiner Züge wird der leichtesten Technik gutgeschrieben, die ihn begründet, und eine Technik, die du ohne Hilfe gespielt hast, rückt in der Liste nach unten. Dein Spiel bleibt auf diesem Gerät.",
    "Your play: {n} unaided, {h} from hints": "Dein Spiel: {n} ohne Hilfe, {h} durch Hinweise",
    "Why it works": "Warum es funktioniert",
    "How to spot it": "So erkennst du es",
    "With its full technique order, sudokUI used this technique in {count} of {sample} generated puzzles (about {freq}).": "Mit der vollständigen Suchreihenfolge verwendete sudokUI diese Technik in {count} von {sample} erzeugten Sudokus (etwa {freq}).",
    "With its full technique order, sudokUI used this technique in {count} of {sample} generated puzzles.": "Mit der vollständigen Suchreihenfolge verwendete sudokUI diese Technik in {count} von {sample} erzeugten Sudokus.",
    "With its full technique order, sudokUI used this technique in all {sample} puzzles in the sample.": "Mit der vollständigen Suchreihenfolge verwendete sudokUI diese Technik in allen {sample} Sudokus der Stichprobe.",
    "Also called {list}.": "Auch bekannt als {list}.",
    "Practise this technique": "Diese Technik üben",
    "Scan the running game for this technique (counts as assistance)": "Das laufende Spiel nach dieser Technik durchsuchen (zählt als Hilfe)",
    "Is it on my board?": "Ist sie auf meinem Spielfeld?",
    "Open as a page ↗": "Als Seite öffnen ↗",
    "Worked example": "Gelöstes Beispiel",
    "Find the {name}. Which candidates can you remove?": "Finde das Muster „{name}“. Welche Kandidaten kannst du streichen?",
    "Step {n}": "Schritt {n}",
    "Show solution": "Lösung zeigen",
    "Hide solution": "Lösung ausblenden",
    "Candidates {digits}": "Kandidaten {digits}",
    "{name} example on a sudoku board": "Beispiel für {name} auf einem Sudoku-Spielfeld",
    "Puzzle: {credit}.": "Sudoku: {credit}.",
    "a published example": "ein veröffentlichtes Beispiel",
    "Puzzle source": "Quelle des Sudokus (Englisch)",
    "Timeline sources": "Quellen zur Zeitleiste (Englisch)",
    "Rating reference": "Quelle der Bewertungen (Englisch)",
    "In this puzzle the position comes after harder steps.": "In diesem Sudoku kommt die Position nach schwereren Schritten.",
    "Earlier steps already removed {list}.": "Schon durch frühere Schritte gestrichen: {list}.",
    "{d} from {cells}": "{d} aus {cells}",
    "{digits} from {cells}": "{digits} aus {cells}",
    "{list} and {last}": "{list} und {last}",
    "and {n} more": "und {n} weitere",
    "How to follow this path": "So folgst du diesem Lösungsweg",
    "In {settings} → {engine}, select “{all}” and turn on “{unique}”. Open the puzzle below and choose {steps}. Expand grouped singles if needed. Viewing the solution excludes this time from your records.": "Wähle unter {settings} → {engine} „{all}“ und aktiviere „{unique}“. Öffne das Rätsel unten und wähle {steps}. Klappe bei Bedarf die Gruppen von Singles auf. Wenn du die Lösung ansiehst, zählt die Zeit nicht für deine Rekorde.",
    "Open this position on the board": "Diese Position auf dem Spielfeld öffnen",
    "The solver can find this technique. We haven’t found suitable practice puzzles yet.": "Der Löser erkennt diese Technik. Bisher haben wir keine geeigneten Übungsaufgaben gefunden.",
    "This technique is disabled by default in sudokUI and has no dedicated practice puzzles.": "Diese Technik ist in sudokUI standardmäßig deaktiviert. Für sie gibt es keine eigenen Übungsaufgaben.",
    "The guide covers this technique. The solver has no separate search for it, and there are no practice puzzles for it.": "Der Leitfaden erklärt diese Technik. Der Löser sucht nicht gesondert danach und es gibt keine eigenen Übungsaufgaben dafür.",
    "The solver distinguishes four variants (Digit, Nishio, Cell and Unit). They have no dedicated practice puzzles.": "Der Löser unterscheidet vier Varianten (Digit, Nishio, Cell und Unit). Für sie gibt es keine eigenen Übungsaufgaben.",
    "This pattern appears too rarely in generated puzzles for regular practice. Try the worked example in the guide.": "Dieses Muster kommt in erzeugten Sudokus zu selten für regelmäßiges Üben vor. Probiere das Beispiel im Leitfaden aus.",
    "The solver compares complete placements of one digit. This technique has no dedicated practice puzzles.": "Der Löser vergleicht alle Möglichkeiten, eine Ziffer im gesamten Gitter zu verteilen. Für diese Technik gibt es keine eigenen Übungsaufgaben.",
    "The solver tests assumptions and follows their consequences. This technique has no dedicated practice puzzles.": "Der Löser prüft Annahmen und verfolgt ihre Folgen. Für diese Technik gibt es keine eigenen Übungsaufgaben.",
    "The solver uses this as a last resort when it finds no other step. It is unavailable in Scan and Practice.": "Der Löser greift auf diese Methode zurück, wenn er keinen anderen Schritt findet. Sie ist weder in der Analyse noch unter „Übung“ verfügbar.",
    "Glossary: {term}": "Glossar: {term}",
    "The words sudoku solvers use, and that the hints in sudokUI use, each defined once.": "Die Wörter, die Sudoku-Spieler und die Hinweise in sudokUI verwenden, jedes einmal definiert.",
    "See": "Siehe",
    "In English: {term}": "Auf Englisch: {term}",
    "Ideas on this page": "Ideen auf dieser Seite",
    "Explain it like I'm 12": "Erklär es mir, als wäre ich 12",
    "In the catalogue": "Im Katalog",
    "above {n}": "über {n}",
    "up to {n}": "bis {n}",
    "no limit": "ohne Grenze",
    "Not measured": "Nicht gemessen",
    "{count} of {sample} puzzles": "{count} von {sample} Sudokus",
    "all puzzles in this sample": "alle Sudokus dieser Stichprobe",
    "{p}% of puzzles": "{p} % der Sudokus",
    "1 in {n} puzzles": "1 von {n} Sudokus",
    "Where 5 can go": "Wo die 5 stehen kann",
    "The same, by row": "Dasselbe, nach Zeilen",
    "row {n}": "Zeile {n}",
    "row": "Zeile",
    "columns": "Spalten",
    "Naked triple: three cells in one row": "Nackter Dreier: drei Felder in einer Zeile",
    "Bent triple: an XY-Wing": "Gebogener Dreier: ein XY-Wing",
    "An X-Wing on 5, and the same 5s listed by row as a naked pair": "Ein X-Wing auf der 5, und dieselben Stellen für die 5, nach Zeilen aufgelistet, als Nacktes Paar",
    "A naked triple and a hidden quad in the same row": "Ein Nackter Dreier und ein Versteckter Vierer in derselben Zeile",
    "A naked triple in one row, and the same three digits bent round a corner as an XY-Wing": "Ein Nackter Dreier in einer Zeile, und dieselben drei Ziffern um eine Ecke gebogen als XY-Wing",
    "A 2-String Kite on 4": "Ein 2-String Kite auf der 4",
    "A Unique Rectangle in rows 1 and 2, columns 1 and 4": "Ein Unique Rectangle in den Zeilen 1 und 2, Spalten 1 und 4",
    "Techniques": "Techniken",
    "Intuition": "Intuition",
    "Glossary": "Glossar",
    "Check difficulty": "Schwierigkeit prüfen",
    "Play": "Spielen",
    "Learn": "Lernen",
    "Language": "Sprache",
    "sudokUI is a free, open-source sudoku app: no ads, no account, works offline.": "sudokUI ist eine kostenlose Open-Source-App für Sudoku: ohne Werbung, ohne Konto, funktioniert offline.",
    "Play at sudokui.app": "Spiele auf sudokui.app",
    "Source on GitHub": "Quellcode auf GitHub",
    "Sudoku techniques": "Sudoku-Techniken",
    "{name}: sudoku technique explained": "{name}: Sudoku-Technik erklärt",
    "{what} Why it works, how to spot it, and a puzzle to practise on.": "{what} Warum es funktioniert, wie du es erkennst, und ein Sudoku zum Üben.",
    "Learn the {name} technique in sudoku. See how to spot the pattern and why it works.": "Lerne die Sudoku-Technik „{name}“ kennen. Erfahre, wie du das Muster erkennst und warum es funktioniert.",
    "{name} in sudoku": "{name} im Sudoku",
    "sudokUI catalogue value {score}": "Katalogwert in sudokUI {score}",
    "HoDoKu score {score}": "HoDoKu-Punkte {score}",
    "also called {list}": "auch bekannt als {list}",
    "how it fits": "wie es zusammenhängt",
    "Step {n} on sudokUI’s full path with uniqueness enabled. Your Steps list may differ. In the diagram, r2c3 means row 2, column 3.": "Schritt {n} mit allen Techniken von sudokUI und aktivierter Eindeutigkeit. Deine Schrittfolge kann abweichen. Im Diagramm bedeutet r2c3 Zeile 2, Spalte 3.",
    "In this puzzle the position comes after steps harder than the technique itself.": "In diesem Sudoku kommt die Position nach Schritten, die schwerer sind als die Technik selbst.",
    "Play this puzzle from the start": "Dieses Sudoku von Anfang an spielen",
    "Open the guide in sudokUI": "Den Leitfaden in sudokUI öffnen",
    "Practise it on a real puzzle.": "Übe sie an einem echten Sudoku.",
    "sudokUI opens a puzzle where you can use this technique. By default you start at that move. To play from the beginning, turn off “Jump to the technique” in Settings → Practice. Hints show the pattern and explain the step.": "sudokUI öffnet ein Sudoku, in dem du diese Technik anwenden kannst. Standardmäßig beginnst du bei diesem Zug. Wenn du von vorn spielen möchtest, schalte unter Einstellungen → Üben die Option „Zur Technik springen“ aus. Hinweise zeigen das Muster und erklären den Schritt.",
    "Practise {name}": "„{name}“ üben",
    "Open in the app's guide": "Im Leitfaden der App öffnen",
    "On HoDoKu’s rating path": "Auf dem Bewertungsweg von HoDoKu",
    "HoDoKu awards {score} points each time it uses {name} on its rating path.": "Für die Technik „{name}“ vergibt HoDoKu jedes Mal {score} Punkte, wenn sie im Lösungsweg für die Bewertung vorkommt.",
    "How the HoDoKu rating works": "So funktioniert die HoDoKu-Bewertung",
    "More {family}": "Mehr aus der Familie {family}",
    "Sudoku solving techniques: all {n} explained": "Sudoku-Lösungsstrategien: alle {n} erklärt",
    "All {n} sudoku solving techniques explained in plain words, from Naked Single to Exocet, grouped by family. Practise {p} of them free in the app.": "Alle {n} Lösungsstrategien für Sudoku einfach erklärt, vom Nackten Single bis zum Exocet, nach Familien geordnet. {p} davon kannst du kostenlos in der App üben.",
    "Sudoku solving techniques": "Sudoku-Lösungsstrategien",
    "All {n} solving techniques in sudokUI's catalogue, grouped by the idea behind them. Each one says what the pattern is, why it works and how to spot it.": "Alle {n} Lösungstechniken im Katalog von sudokUI, geordnet nach der Idee dahinter. Zu jeder steht, was das Muster ist, warum es funktioniert und wie du es erkennst.",
    "Play sudokUI": "sudokUI spielen",
    "How they fit together": "Wie sie zusammenhängen",
    "Worth learning first": "Was sich zuerst zu lernen lohnt",
    "{level} · {freq}": "{level} · {freq}",
    "Sudoku glossary: every solving term explained": "Sudoku-Glossar: alle Fachbegriffe erklärt",
    "Plain-English definitions of sudoku solving terms: candidates, strong and weak links, conjugate pairs, almost locked sets, fins, deadly patterns and more.": "Verständliche Definitionen der Sudoku-Fachbegriffe: Kandidaten, Strong Links und Weak Links, Conjugate Pairs, ALS, Flossen, tödliche Muster und mehr.",
    "Sudoku glossary": "Sudoku-Glossar",
    "The words sudoku solvers use, and that sudokUI's hints use, each defined once and precisely.": "Die Wörter, die Sudoku-Spieler und die Hinweise von sudokUI verwenden, jedes einmal und genau definiert.",
    "also {list}": "auch {list}",
    "See the terms at work: {techniques}, or {play} and ask for a hint.": "Sieh die Begriffe in Aktion: {techniques}, oder {play} und bitte um einen Hinweis.",
    "every technique explained": "alle Techniken erklärt",
    "play sudokUI": "spiele sudokUI",
    "How sudoku techniques fit together": "Wie Sudoku-Techniken zusammenhängen",
    "Every sudoku technique comes down to three ideas: locked sets, almost locked sets and chains. Each one explained simply, plus where the names came from.": "Jede Sudoku-Technik geht auf drei Ideen zurück: gesperrte Mengen, fast gesperrte Mengen und Ketten. Jede einfach erklärt, dazu die Herkunft der Namen.",
    "In the catalogue:": "Im Katalog:",
    "Open in the app": "In der App öffnen",
    "All techniques": "Alle Techniken",
    "Sudoku difficulty rating checker: how hard is your puzzle?": "Sudoku-Schwierigkeit prüfen: Wie schwer ist dein Sudoku?",
    "Free sudoku difficulty checker: paste any puzzle to see its sudokUI, SE and HoDoKu ratings and its level, and save each rating as a picture.": "Prüfe kostenlos, wie schwer ein Sudoku ist: Füge es ein, sieh seine Stufe und die Bewertungen von sudokUI, SE und HoDoKu und speichere jede als Bild.",
    "Sudoku difficulty rating": "Sudoku-Schwierigkeit",
    "Sudoku difficulty checker": "Sudoku-Schwierigkeit prüfen",
    "See three ratings of one puzzle: sudokUI’s own, SE and HoDoKu’s, which also gives the level. Save each as a picture, copy them as text or play the puzzle.": "Sieh dir drei Bewertungen für ein Sudoku an: die eigene von sudokUI, SE und die von HoDoKu, die auch die Stufe angibt. Speichere jede als Bild, kopiere sie als Text oder spiele das Sudoku.",
    "Paste a puzzle or link": "Sudoku oder Link einfügen",
    "Input formats": "Formate",
    "Rate your own sudoku": "Bewerte dein eigenes Sudoku",
    "Rate this puzzle": "Dieses Sudoku bewerten",
    "Paste a puzzle: 81 characters, with 0 or . for empty cells": "Füge ein Sudoku ein: 81 Zeichen, mit 0 oder . für leere Felder",
    "Paste a puzzle: 81 characters (0 or . for empty cells) on one line or nine, a pencil-mark grid, a sudokUI link, or a puzzle's link from the other sites sudokUI can import from": "Füge ein Sudoku ein: 81 Zeichen (0 oder . für leere Felder) in einer Zeile oder in neun, ein Gitter mit Notizen, einen sudokUI-Link oder den Link eines Sudokus von den anderen Seiten, aus denen sudokUI importieren kann",
    "This box needs JavaScript. You can also {open} and choose Import.": "Dieses Eingabefeld braucht JavaScript. Du kannst auch {open} und Importieren wählen.",
    "open sudokUI": "sudokUI öffnen",
    "A puzzle needs exactly 81 cells. This one has {n}.": "Ein Sudoku braucht genau 81 Felder. Dieses hat {n}.",
    "Your puzzle stays on this device. We count ratings shown and pictures saved or shared. See our {privacy}.": "Dein Sudoku bleibt auf deinem Gerät. Wir zählen angezeigte Bewertungen sowie gespeicherte oder geteilte Bilder. Mehr dazu auf der {privacy}.",
    "{open} and choose {new} → {type} to enter digits by hand.": "{open} und wähle {new} → {type}, um die Ziffern von Hand einzugeben.",
    "privacy page": "Datenschutzseite",
    "Open sudokUI": "Öffne sudokUI",
    "Test method and replay instructions": "Testverfahren und Anleitung zum Nachprüfen",
    "About HoDoKu": "Über HoDoKu",
    "The five levels and two picks": "Die fünf Stufen und zwei Untergruppen",
    "Level": "Stufe",
    "Total score": "Bewertung",
    "Typical techniques": "Typische Techniken",
    "Score of every technique": "Punkte jeder Technik",
    "Only steps on HoDoKu’s rating path add to the published score. A dash marks a technique outside its default rating.": "Nur die Schritte auf dem Lösungsweg, den HoDoKu für die Bewertung verwendet, zählen zur veröffentlichten Punktzahl. Ein Strich kennzeichnet Techniken außerhalb der Standardbewertung.",
    "Technique": "Technik",
    "Class": "Stufe",
    "Score": "Punkte",
    "Used in sample": "In der Stichprobe verwendet",
    "Every technique explained": "Alle Techniken erklärt",
    "In sudokUI’s catalogue": "Im Katalog von sudokUI",
    "HoDoKu groups this technique under “{kind}” and awards {score} points each time it occurs on its rating path.": "HoDoKu ordnet diese Technik der Kategorie „{kind}“ zu und vergibt für jede Anwendung auf seinem Bewertungsweg {score} Punkte.",
    "The same step is worth {score} points in sudokUI’s solver.": "Im Löser von sudokUI ist derselbe Schritt {score} Punkte wert.",
    "The sudokUI catalogue value is {score} points. This technique is outside HoDoKu’s default rating.": "Der Katalogwert in sudokUI beträgt {score} Punkte. Diese Technik gehört nicht zur Standardbewertung von HoDoKu.",
    "HoDoKu also supports this technique as an option.": "In HoDoKu kannst du diese Technik zusätzlich aktivieren.",
  }
};

export default de;
