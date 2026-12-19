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
      "spot": "Prüfe die drei Felder, in denen ein Block eine Zeile oder Spalte kreuzt: Alle müssen leer sein und zusammen nur drei verschiedene Kandidaten haben."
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
      "spot": "Wenn alle ungelösten Felder bis auf eines bivalent sind, finde das Feld mit drei Kandidaten: Der Kandidat, der in seiner Zeile dreimal vorkommt, ist X."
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
      "what": "Alle Kandidaten X eines Blocks liegen in einer Zeile und einer Spalte; eine Spalte (oder Zeile) außerhalb des Blocks hat nur zwei Plätze für X, einen davon in dieser Zeile (oder Spalte).",
      "why": "Einer der zwei Plätze ist X; ist es der in der Zeile des Blocks, liegt das X des Blocks in der Spalte des Blocks. So oder so sieht das Feld außerhalb des Blocks, wo diese Spalte die Zeile des anderen Platzes kreuzt, ein X und verliert es.",
      "spot": "Suche einen Block, in dem vier Felder, die ein Rechteck bilden, keinen Kandidaten X haben, sodass X nur entlang einer Zeile und einer Spalte übrig bleibt."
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
      "spot": "Suche drei Felder einer Einheit mit zusammen vier Kandidaten und dann ein viertes, bivalentes Feld in der Nähe aus zwei dieser Ziffern."
    },
    "UNIQUENESS_1": {
      "what": "Vier Felder, die ein Rechteck in genau zwei Blöcken bilden; drei davon haben nur X und Y, das vierte hat X, Y und mindestens einen weiteren Kandidaten.",
      "why": "Wäre das vierte Feld X oder Y, hätten die vier Felder nur X und Y, und durch Vertauschen ergäbe sich eine zweite Lösung. Unter der Annahme, dass das Sudoku genau eine Lösung hat, werden X und Y aus dem vierten Feld gestrichen.",
      "spot": "Suche drei bivalente Felder mit denselben zwei Kandidaten auf drei Ecken eines Rechtecks, das in genau zwei Blöcken liegt."
    },
    "UNIQUENESS_2": {
      "what": "Ein Rechteck in genau zwei Blöcken, bei dem zwei Ecken nur X und Y haben und die anderen zwei jeweils genau X, Y und Z.",
      "why": "Wäre keine der beiden Ecken Z, hätte das Rechteck nur X und Y, und durch Vertauschen ergäbe sich eine zweite Lösung. Unter der Annahme, dass das Sudoku genau eine Lösung hat, ist mindestens eine davon Z, also wird Z aus jedem anderen Feld gestrichen, das beide sieht.",
      "spot": "Finde zwei bivalente Felder mit demselben Paar auf einem Rechteck und prüfe, ob beide übrigen Ecken denselben einzelnen Zusatzkandidaten haben."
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
      "spot": "Geh von einem bivalenten Feld aus und suche ein Rechteck, dessen andere drei Ecken jeweils dasselbe Paar plus einen gemeinsamen Zusatzkandidaten zeigen."
    },
    "UNIQUENESS_6": {
      "what": "Ein Rechteck in genau zwei Blöcken: Zwei gegenüberliegende Ecken haben nur X und Y, die anderen auch Zusatzkandidaten, und seine zwei Zeilen oder zwei Spalten haben kein weiteres X.",
      "why": "Wäre eine Ecke mit Zusatzkandidaten X, würde der Rest des Rechtecks auf X und Y beschränkt, und durch Vertauschen ergäbe sich eine zweite Lösung. Unter der Annahme, dass das Sudoku genau eine Lösung hat, wird X aus beiden Ecken mit Zusatzkandidaten gestrichen.",
      "spot": "Liegen die bivalenten Ecken auf einer Diagonale, prüfe, ob X oder Y in beiden Zeilen oder beiden Spalten ein Conjugate Pair innerhalb des Rechtecks bildet."
    },
    "HIDDEN_RECTANGLE": {
      "what": "Ein Rechteck in genau zwei Blöcken mit X und Y in jeder Ecke, wobei eine Ecke nichts anderes hat und X in Zeile und Spalte der gegenüberliegenden Ecke auf Ecken des Rechtecks beschränkt ist.",
      "why": "Wäre die gegenüberliegende Ecke Y, müsste X in die zwei benachbarten Ecken und Y in das bivalente Feld, und X und Y ließen sich zu einer zweiten Lösung vertauschen. Unter der Annahme, dass das Sudoku genau eine Lösung hat, wird Y aus der gegenüberliegenden Ecke gestrichen.",
      "spot": "Prüfe von einem bivalenten Feld aus die gegenüberliegende Ecke: Eine der beiden Ziffern muss sowohl in der Zeile als auch in der Spalte dieser Ecke ein Conjugate Pair bilden."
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
      "why": "Ohne Zusatzkandidaten könnten die zwei Felder jedes Blocks ihre Werte tauschen, was eine zweite Lösung ergäbe. Unter der Annahme, dass das Sudoku genau eine Lösung hat, verliert das Feld mit Zusatzkandidaten die drei Ziffern, oder die zusätzliche Ziffer wird aus Feldern außerhalb gestrichen, die jedes Musterfeld mit dieser Ziffer sehen.",
      "spot": "Suche drei Ziffern, die in zwei Zeilen oder Spalten wiederkehren, die durch dieselben drei Blöcke laufen, mit einem Paar Felder pro Block."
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
      "what": "Zwei oder drei Felder eines Blocks in einer Zeile oder Spalte haben zwei Kandidaten mehr als Felder; zwei bivalente Felder, je eines an anderer Stelle in jeder der beiden Einheiten, teilen sich vier dieser Kandidaten.",
      "why": "Mit gleich vielen Feldern wie Kandidaten setzt das Muster jeden Kandidaten einmal. Die Kandidaten des bivalenten Felds im Block werden aus dem Rest des Blocks gestrichen, die des anderen bivalenten Felds aus dem Rest der Zeile oder Spalte und jeder übrige Kandidat aus beiden.",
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
      "why": "Eine Gruppe zu sehen heißt, jedes Mitglied zu sehen. Eine durchgehend abwechselnde Schleife streicht X aus Feldern außerhalb, die beide Enden eines Weak Links sehen; ein Ende zwischen zwei Strong Links ist wahr, sodass Felder, die es sehen, X verlieren, und eines zwischen zwei Weak Links verliert X.",
      "spot": "Suche eine Einheit, deren Kandidaten X alle in einer Gruppe plus einem weiteren Feld oder einer weiteren Gruppe liegen: Diese zwei Enden sind durch einen Strong Link verbunden."
    },
    "XY_CHAIN": {
      "what": "Eine Kette bivalenter Felder, von denen jedes das nächste sieht und mit ihm durch einen gemeinsamen Kandidaten verbunden ist, der an jedem Feld wechselt, sodass an beiden Enden ein unbenutzter Kandidat Z bleibt.",
      "why": "Ist ein Ende nicht Z, nimmt es seinen verbindenden Kandidaten an und zwingt jedes folgende Feld auf seinen anderen Kandidaten, bis das ferne Ende Z wird. Mindestens ein Ende ist Z, also wird Z aus jedem Feld außerhalb der Kette gestrichen, das beide Enden sieht.",
      "spot": "Beginne bei einem bivalenten Feld, nimm an, es sei nicht Z, folge den erzwungenen Ziffern durch bivalente Felder und hör auf, wenn eines Z wird."
    },
    "TWINNED_XY_CHAIN": {
      "what": "Sechs Felder, wo zwei Zeilen drei Spalten kreuzen oder umgekehrt, die zusammen genau sechs verschiedene Ziffern als Kandidaten haben, wobei die Musterfelder jeder Ziffer einander alle sehen.",
      "why": "Jede Ziffer kann höchstens ein Musterfeld füllen, doch sechs Felder brauchen sechs Ziffern, also wird jede Ziffer genau einmal verwendet. Jede der sechs Ziffern, X, wird aus jedem Feld außerhalb des Musters gestrichen, das alle Musterfelder mit X sieht.",
      "spot": "Finde drei bivalente Felder in einer Zeile oder Spalte, die eine Ziffer teilen, und prüfe dann eine parallele Zeile oder Spalte auf die anderen drei Felder."
    },
    "NICE_LOOP": {
      "what": "Eine Schleife aus Kandidaten, deren Links zwischen stark und schwach abwechseln, entweder lückenlos rundherum oder überall außer an einem Kandidaten, wo zwei Strong Links oder zwei Weak Links aufeinandertreffen.",
      "why": "Bei lückenlosem Wechsel ist ein Ende jedes Weak Links wahr: Teilen beide Enden ein Feld, fallen dessen andere Kandidaten weg, sonst verschwindet ihre Ziffer aus Feldern, die beide sehen. Ein Kandidat, an dem zwei Strong Links zusammentreffen, wird gesetzt, einer an zwei Weak Links gestrichen.",
      "spot": "Folge abwechselnden Links von einem bivalenten Feld oder Conjugate Pair aus und achte darauf, ob die Kette zurückkehrt und sich mit ihrem Startkandidaten verbindet."
    },
    "GROUPED_NICE_LOOP": {
      "what": "Eine Nice Loop mit mindestens einem Gruppenknoten: zwei oder drei Felder mit dem Kandidaten X in einem Block und einer Zeile oder Spalte, wahr, wenn eines davon X wird.",
      "why": "Bei lückenlosem Wechsel ist ein Ende jedes Weak Links wahr, was jeden Kandidaten streicht, der mit beiden Enden durch einen Weak Link verbunden ist. Ein Knoten, an dem zwei Strong Links zusammentreffen, ist wahr: Ein Kandidat wird gesetzt, eine Gruppe streicht X aus Feldern außerhalb, die alle ihre Felder sehen.",
      "spot": "Wo die einzigen Plätze für X in einer Einheit eine Gruppe plus ein weiteres Feld oder eine weitere Gruppe sind, nutze diesen Strong Link, um eine Schleife zu verlängern."
    },
    "ALS_XZ": {
      "what": "Zwei ALS (fast gesperrte Mengen), jedes innerhalb einer Einheit und ohne gemeinsames Feld, enthalten beide zwei Ziffern X und Z, und jedes X im einen sieht jedes X im anderen.",
      "why": "X kann nicht in beiden Mengen gesetzt werden, also bleibt mindestens eine Menge mit gleich vielen Kandidaten wie Feldern übrig und muss Z enthalten. Darum wird Z aus jedem Feld außerhalb beider Mengen gestrichen, das jedes Z in beiden Mengen sieht.",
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
      "what": "Eine Alternating Inference Chain, die ein ALS als Strong Link zwischen zwei seiner Ziffern nutzt: Ist X nirgends im ALS, muss Y irgendwo darin sein.",
      "why": "Ohne X hat das ALS N Kandidaten für N Felder, also werden alle gesetzt, Y eingeschlossen. Mindestens ein Ende ist wahr, was Kandidaten streicht, die mit beiden durch einen Weak Link verbunden sind: Eine Ziffer des ALS hat einen Weak Link zu derselben Ziffer in Feldern außerhalb, die jedes ALS-Feld mit dieser Ziffer sehen.",
      "spot": "Ein bivalentes Feld liefert schon einen Strong Link, also sieh dir als Nächstes zwei Felder einer Einheit an, die zusammen drei Kandidaten haben."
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
      "what": "Entlang einer Zeile oder Spalte haben zwei Basisfelder in einem Block zusammen drei oder vier Kandidaten; ihre anderen zwei Blöcke haben je ein Zielfeld, das weder die Basis noch das andere Zielfeld sieht.",
      "why": "Wenn jede Basisziffer, sobald sie in ein Basisfeld gesetzt ist, auch in ein Zielfeld gezwungen wird, enthalten die Zielfelder die zwei Ziffern der Basis. Zielfelder verlieren jeden Kandidaten, der keine Basisziffer ist, und Basisziffern, die in beiden Zielfeldern fehlen, verschwinden aus beiden Basisfeldern.",
      "spot": "Geh von zwei Feldern in einem Block und einer Zeile oder Spalte mit drei oder vier Kandidaten aus und verfolge dann jede Ziffer einzeln von der Basis zu den Zielfeldern."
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
      "note": "Muster, die dem Sudoku zwei Lösungen geben würden und deshalb in einem Sudoku mit genau einer Lösung nicht vorkommen können. Manche Spieler lassen sie beiseite, weil sie darauf bauen, dass das Sudoku nur eine Lösung hat; eine Einstellung nimmt sie aus den Hinweisen heraus."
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
      "note": "Methoden durch Ausprobieren, für Positionen, in denen kein Muster mehr zu finden ist."
    }
  },
  "levels": levels,
  "bandLeads": {
    "Beginner": "Ein sanfter Einstieg",
    "Easy": "Entspannt",
    "Medium": "Notizen helfen",
    "Hard": "Ein Trick oder mehrere",
    "Unfair": "Für Experten",
    "Extreme": "Für Experten, und lang",
    "Nightmare": "Das Schwerste, was es gibt"
  },
  "bandNotes": {
    "Beginner": "Full Houses und einfache Singles",
    "Easy": "nur Singles",
    "Medium": "Locked Candidates und Untermengen",
    "Hard": "Fische, Wings, Kites und Unique Rectangles",
    "Unfair": "Ketten, ALS und Fische mit Flossen",
    "Extreme": "lange Ketten, Färben und Netze",
    "Nightmare": "Forcing Nets und Exocets"
  },
  "rating": {
    "summary": "Die Bewertung ist die von HoDoKu, berechnet mit einer getreuen Kopie des Lösers von HoDoKu. Bei jedem Schritt nimmt der Löser die leichteste Technik, die weiterhilft, in der Reihenfolge von HoDoKu, und addiert deren Punkte. Die Summe ist die HoDoKu-Bewertung, dieselbe Zahl, die HoDoKu selbst angibt; deine Hinweise können einen anderen Weg gehen.",
    "points": [
      {
        "title": "Die leichteste Technik zuerst",
        "text": "Die Techniken werden in der festen Reihenfolge von HoDoKu probiert, von den Singles bis zu den Forcing Nets, und die erste, die funktioniert, wird angewendet. Die Bewertung misst daher einen Weg aus den leichtesten verfügbaren Schritten, nicht den raffiniertesten."
      },
      {
        "title": "HoDoKus eigene Zahl",
        "text": "Die Bewertung stammt aus einer Kopie des Lösers von HoDoKu 2.2, dem maßgeblichen Programm zur Sudoku-Analyse, Schritt für Schritt übertragen und unverändert gelassen: dieselben Techniken, dieselbe Reihenfolge und dieselben Punkte. Ein Nackter Single kostet 4, ein X-Wing 140, ein Forcing Net 700. An 12.472 Sudokus mit HoDoKu selbst verglichen, ergibt sie bei jedem dieselbe Stufe, dieselbe Punktzahl und denselben Lösungsweg, und keine Änderung am eigenen Löser von sudokUI verschiebt sie."
      },
      {
        "title": "Nicht der Weg deiner Hinweise",
        "text": "Standardmäßig nutzen Hinweise und Schritte zuerst die Techniken von HoDoKu und greifen nur dort, wo diese nichts finden, zu den Techniken, die der eigene Löser von sudokUI kennt und HoDoKu nicht hat, etwa WXYZ-Wing, Chute Remote Pair und 3D Medusa. In den Einstellungen können sie stattdessen alle Techniken von sudokUI nutzen, wie es Üben und Analyse immer tun. Wo eine Technik an mehreren Stellen greift, kann ein Hinweis auch eine andere Stelle wählen als HoDoKu, deshalb ergeben die Schritte, die du siehst, nicht immer die Bewertung. Mit ausgeschalteter Eindeutigkeit in den Einstellungen meiden deine Hinweise die Eindeutigkeitstechniken; die Bewertung bleibt die von HoDoKu, für alle gleich."
      },
      {
        "title": "Später eine eigene Bewertung",
        "text": "sudokUI bekommt eine eigene Bewertung, berechnet aus der Zeit, die Spieler für seine Sudokus brauchen, mit der Punktzahl von HoDoKu als einer ihrer Größen. Bis dahin ist die HoDoKu-Bewertung der Maßstab, einer, den du in HoDoKu selbst prüfen kannst."
      },
      {
        "title": "Die fünf Stufen von HoDoKu",
        "text": "Die Stufe wird so bestimmt wie in HoDoKu. Sie beginnt bei der Stufe der schwersten Technik auf dem Lösungsweg und steigt dann um je eine Stufe, solange die Summe über der Grenze der Stufe liegt: 800 für Leicht, 1.000 für Mittel, 1.600 für Schwer und 1.800 für Unfair. Extrem hat keine Grenze. Ein Lösungsweg mit einem X-Wing macht ein Sudoku mindestens Schwer, und eine Summe über 1.800 macht es Extrem."
      },
      {
        "title": "Anfänger und Albtraum",
        "text": "Unter Neues Spiel gibt es außerdem zwei engere Untergruppen: Anfänger, die Sudokus der Stufe Leicht mit einer Bewertung von 400 oder weniger, und Albtraum, die Sudokus der Stufe Extrem mit einer Bewertung über 3.000. Sie bestimmen, welche Sudokus du bekommst; die Stufe, die ein Sudoku anzeigt, ist trotzdem eine der fünf."
      },
      {
        "title": "Jedes Sudoku bewerten",
        "text": "Importiere ein Sudoku aus 81 Zeichen oder tippe eines von Hand ein. sudokUI prüft zuerst, ob es genau eine Lösung hat, und bewertet es dann, bevor du spielst."
      }
    ],
    "solveTimeNote": "Grobe Richtwerte aus den typischen Zeiten, die Spieler online angeben, so verteilt, wie Lösungszeiten sich verteilen: die meisten nahe der Mitte, dahinter ein langer Ausläufer. Die Marke für Weltklasse setzen Meisterschaftsspieler. Eigene Notizen zu schreiben dauert länger als mit Auto-Kandidaten, und auf Papier noch länger, deshalb hat jede Art zu lösen eine eigene Tabelle. Sudokus der Stufen Anfänger und Albtraum haben eigene Tabellenzeilen, die Zeilen für Leicht und Extrem gelten also für den Rest dieser Stufen. Ein Sudoku am oberen Ende seiner Stufe dauert länger als eines am unteren Ende.",
    "modes": {
      "auto": "mit Auto-Kandidaten",
      "marks": "mit eigenen Notizen",
      "paper": "auf Papier"
    }
  },
  "method": {
    "name": "So lösen die Besten",
    "title": "Sudoku lösen wie die Besten | sudokUI",
    "description": "Sudoku-Meister beginnen nie mit Kandidaten: Sie suchen Singles, notieren nur sichere Paare und nehmen schwerere Strategien der Reihe nach dazu. So übst du das.",
    "h1": "Wie die besten Sudoku-Spieler vorgehen",
    "lead": "Die schnellsten Spieler schreiben fast nichts auf. Sie suchen mit den Augen, notieren nur, was sicher ist, und greifen erst dann zu Notizen und schwereren Techniken, wenn das Sudoku sie dazu zwingt. Die Reihenfolge, in der sie arbeiten, ist die Reihenfolge, die sudokUI lehrt.",
    "sections": [
      {
        "heading": "Fang an, ohne etwas zu schreiben",
        "paragraphs": [
          "Ein Turnierspieler setzt die ersten zehn Ziffern, bevor ein Anfänger mit dem Eintragen der Kandidaten fertig ist. Er nimmt sich eine Ziffer nach der anderen vor und sucht das Spielfeld nach ihr ab: Wo immer die Zeilen und Spalten, in denen sie schon steht, in einem Block nur ein freies Feld übrig lassen, ist das ein Versteckter Single, und dort kommt sie hin. Dann die nächste Ziffer. Dieses Absuchen über Kreuz findet den Großteil eines leichten Sudokus ganz allein, und es funktioniert auf Papier, auf dem Handy, überall.",
          "Ein Spielfeld voller Kandidaten ist das Gegenteil davon. Es kostet Minuten, sie alle einzutragen, es versteckt die wenigen Notizen, die zählen, zwischen Dutzenden, die nicht zählen, und jede Platzierung bedeutet Radieren. Die besten Spieler fangen nie dort an.",
          "Eine Platzierung ist nicht das Ende einer Suche, sondern der Anfang einer kleineren. Jede gesetzte Ziffer verändert ihre Zeile, ihre Spalte und ihren Block, also schaut der schnelle Spieler zuerst dort: Ist diese Ziffer jetzt ein Single in einem Nachbarblock, und hat das gefüllte Feld irgendwo in seinen Linien einen Single hinterlassen? Erst dann geht die Suche mit der nächsten Ziffer weiter. Erst ein ganzer Durchgang von 1 bis 9, der nichts setzt, zeigt an, dass die Singles aufgebraucht sind."
        ]
      },
      {
        "heading": "Notiere nur Paare: die Snyder-Notation",
        "paragraphs": [
          "Hat eine Ziffer in einem Block genau zwei Plätze übrig, nicht mehr, schreiben die besten Spieler sie klein in die Ecke beider Felder. Sonst wird nichts notiert. Diese Eckpaare, benannt nach dem Meister Thomas Snyder, der die Gewohnheit bekannt gemacht hat, sind das Rohmaterial der nächsten Phase: Zwei Ecknotizen in derselben Zeile eines Blocks sind ein Pointing-Paar, zwei Ziffern, die sich dieselben zwei Felder teilen, sind ein Verstecktes Paar, und zwei Blöcke, deren Paare auf einer Linie liegen, sind der Anfang eines X-Wings.",
          "In sudokUI ist der Modus Ecke genau dafür gebaut: Jede Notiz steht am festen Platz ihrer Ziffer, das Paar bleibt sichtbar, wenn das Feld ausgewählt ist, und Hinweise argumentieren mit deinen Notizen statt mit einem Spielfeld voller Kandidaten, die du nie geschrieben hast."
        ]
      },
      {
        "heading": "Die Reihenfolge, die das Sudoku verlangt",
        "paragraphs": [
          "Zuerst Singles, bis keiner mehr übrig ist. Dann die Paare in den Blöcken: Pointing und Claiming, die nichts kosten, sobald die Ecknotizen stehen. Dann Nackte und Versteckte Paare und Dreier in den Linien. Erst wenn all das ausgeschöpft ist, tragen die besten Spieler die übrigen Kandidaten ein, und zwar für das ganze Spielfeld auf einmal, nie Feld für Feld.",
          "Mit den Kandidaten wird die Suche breiter: X-Wings, Skyscraper und Kites auf einer Ziffer, dann XY-Wings und W-Wings auf bivalenten Feldern, dann Ketten. Das ist dieselbe Reihenfolge, der der Löser von sudokUI folgt, wenn er ein Sudoku bewertet; deshalb ist der Technik-Leitfaden so sortiert, und deshalb nennt ein Hinweis die leichteste Technik, die funktioniert, nie eine schwerere.",
          "Die Reihenfolge ist eine Leiter, die man jedes Mal von unten hinaufsteigt, keine Abfolge, die man einmal abgeht. Nach jedem Erfolg auf einer höheren Sprosse, ob Pointing-Paar, Verstecktes Paar oder X-Wing, geh direkt zurück zu den Singles: Eine Eliminierung macht oft einen Single frei, und dieser Single macht drei weitere frei. Niemand sucht weiter nach X-Wings, solange ein Single zu haben ist. Der Löser arbeitet genauso und fängt nach jedem Schritt wieder bei der leichtesten Technik an."
        ]
      },
      {
        "heading": "Sudokus für Experten: erst Kandidaten, dann Links",
        "paragraphs": [
          "Bei den Sudokus, die Expertenseiten veröffentlichen, ist die Eröffnung dieselbe, aber kurz: Die Singles gehen früh aus. Ab da denken die stärksten Spieler in Links statt in benannten Mustern. Eine Ziffer mit zwei Plätzen in einer Einheit ist ein Strong Link; ein bivalentes Feld ist ein Strong Link zwischen zwei Ziffern. Ketten aus Strong Links und Weak Links beweisen Eliminierungen, und die benannten Techniken vom X-Wing bis zur Alternating Inference Chain sind alle Sonderfälle einer einzigen Kette. Färben ist dieselbe Idee, mit Farbe statt Pfeilen.",
          "Eindeutigkeitsmuster sind die andere Abkürzung der Experten: Ein veröffentlichtes Sudoku hat eine Lösung, also ist jede Anordnung verboten, die zwei zulassen würde, und die Familie der Unique Rectangles macht daraus in Sekunden Eliminierungen."
        ]
      },
      {
        "heading": "Tempo ist Wiedererkennen",
        "paragraphs": [
          "Der schnellste Spieler bei einer bestimmten Schwierigkeit ist nicht der, der am schnellsten schreibt, sondern der, der das Muster zuerst sieht. Meister berichten, dass sie einen X-Wing sehen wie ein Leser ein Wort, ohne ihn zu buchstabieren. Das kommt vom Wiederholen genau dieses Musters, und dafür ist der Übungsmodus da: Wähle eine Technik, und du bekommst ein Sudoku, das sie braucht, ohne dass etwas Schwereres im Weg steht; dort triffst du das Muster als allernächsten Zug, immer wieder.",
          "Zwei Gewohnheiten halten die Zeit niedrig. Mach gute Arbeit nicht zunichte, indem du die Kandidaten zu früh einträgst, und such nicht nach einer schweren Technik, solange noch eine leichte zu haben ist. Die Sortierung „Am lohnendsten“ im Leitfaden zeigt, welche Techniken sich am meisten zu üben lohnen: die, die oft gebraucht werden, gewichtet danach, wie viel sie kosten."
        ]
      },
      {
        "heading": "So übst du es hier",
        "paragraphs": [
          "Neue Spiele beginnen mit ausgeschalteten Auto-Kandidaten, so wie ein Meister anfangen würde; die Ausnahme ist ein Übungssudoku, das direkt zu seiner Technik springt. Nutze Ecknotizen für die Snyder-Paare und lass den Rest leer. Wenn du feststeckst, zeigt Analyse jede Technik, die genau in dieser Position mit deinen eigenen Notizen funktioniert; so lernst du, was du übersehen hast, und nicht, was ein Spielfeld voller Kandidaten gezeigt hätte. Analyse zählt als Hilfe, wie alles andere im Bereich Hilfen: Kommst du ohne all das ans Ziel, zählt das Ergebnis als ohne Hilfe gelöst."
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
            "Für jeden Tag erscheint ein Sudoku, dasselbe Spielfeld für alle, ganz ohne Konto. Um Mitternacht deiner Ortszeit wird ein neues freigeschaltet. Wenn du fertig bist, kannst du deine Zeit einreichen und sehen, wie du im Vergleich zu allen anderen abschneidest, die es gespielt haben: wie viele es gelöst haben, den Median und den Anteil der Spieler, die langsamer waren als du."
          ]
        },
        {
          "heading": "Wie schwer ist es?",
          "paragraphs": [
            "Das Sudoku des Tages ist meist Mittel oder Schwer. Seine Schwierigkeitsstufe und seine HoDoKu-Bewertung stehen in der oberen Leiste, wie bei jedem anderen Sudoku."
          ]
        },
        {
          "heading": "Ein faires Rennen",
          "paragraphs": [
            "Das Sudoku des Tages beginnt für alle mit ausgeschalteten Auto-Kandidaten. Löst du es ohne etwas aus dem Bereich Hilfen, etwa Hinweise, Prüfen oder Auto-Kandidaten, zählt das Ergebnis als ohne Hilfe gelöst.",
            "Wenn du fertig bist, öffnet die Schaltfläche „Freunde herausfordern“ das Teilen-Menü deines Handys oder Tablets mit einer Nachricht, die deine Zeit und einen Link zum Sudoku des Tages enthält; auf einem Computer, oder wo es kein Teilen-Menü gibt, wird die Nachricht kopiert, damit du sie einfügen kannst."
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
      "description": "Gib ein Sudoku ein und sieh, wie es Schritt für Schritt gelöst wird: jede Technik benannt, auf dem Spielfeld gezeigt und erklärt. Kostenlos, privat, offline.",
      "h1": "Ein Sudoku-Löser, der jeden Schritt erklärt",
      "lead": "Gib ein beliebiges Sudoku ein, und sudokUI löst es so, wie ein Mensch es tun würde: eine benannte Technik nach der anderen, auf dem Spielfeld gezeigt und in Worten erklärt.",
      "sections": [
        {
          "heading": "Gib dein Sudoku ein",
          "paragraphs": [
            "Wähle Importieren und füge das Sudoku als 81 Zeichen ein (Ziffern, mit Punkten oder Nullen für leere Felder), oder wähle Neu, dann Eigenes Sudoku, und tippe die Vorgaben auf das Spielfeld. sudokUI prüft, ob das Sudoku genau eine Lösung hat, bevor es beginnt."
          ]
        },
        {
          "heading": "Sieh den ganzen Lösungsweg",
          "paragraphs": [
            "Schritte listet jeden Schritt einer vollständigen Lösung auf, jeweils mit der leichtesten Technik zuerst, und markiert den teuersten Schritt als Knackpunkt. Klicke auf einen Schritt, um das Spielfeld auf die Position direkt davor zu setzen."
          ]
        },
        {
          "heading": "Oder geh Schritt für Schritt vor",
          "paragraphs": [
            "Hinweis nennt zuerst die nächste Technik, zeigt sie dann mit einer Erklärung auf dem Spielfeld und wendet sie zuletzt an, wenn du willst. Analyse listet jede Technik auf, die in der aktuellen Position funktioniert, nicht nur die leichteste, und Prüfen markiert falsche Ziffern."
          ]
        },
        {
          "heading": `${COUNTS.implemented} Techniken, maschinell geprüft`,
          "paragraphs": [
            `Der Löser kennt ${COUNTS.implemented} Techniken, vom Nackten Single bis zum Exocet und den Forcing Nets. Jeder Hinweis wird mit der echten Lösung des Sudokus abgeglichen, bevor er erscheint.`
          ]
        },
        {
          "heading": "Privat und offline",
          "paragraphs": [
            "Alles läuft auf deinem Gerät. Es gibt kein Konto, keine Werbung und keinen Upload, und die App funktioniert nach dem Laden auch ohne Verbindung weiter."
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
      "description": "sudokUI gibt jedem Sudoku die eigene Bewertung von HoDoKu, aus einer Kopie seines Lösers, in jedem Browser: Handy, Tablet, Mac oder PC. Ohne Installation.",
      "h1": "HoDoKu-kompatible Bewertungen, in deinem Browser",
      "lead": "sudokUI bewertet Sudokus genau so wie HoDoKu, ohne dass du etwas installieren musst. Es läuft in jedem Browser, auf Handy, Tablet oder Computer, und funktioniert auch offline weiter.",
      "sections": [
        {
          "heading": "Was HoDoKu ist",
          "paragraphs": [
            "HoDoKu ist ein kostenloses Programm von Bernhard Hobiger zum Erzeugen, Lösen, Üben und Analysieren von Sudokus, geschrieben in Java und veröffentlicht unter der GPLv3. Sein Technikkatalog und seine Punkte wurden zu einer verbreiteten Referenz, um die Schwierigkeit von Sudokus zu bewerten. Die neueste Version, 2.2, stammt aus dem Jahr 2012."
          ]
        },
        {
          "heading": "Was sudokUI mit HoDoKu gemeinsam hat",
          "paragraphs": [
            "sudokUI bewertet jedes Sudoku mit einer Kopie des Lösers von HoDoKu 2.2, Schritt für Schritt übertragen: die Techniken, die Suchreihenfolge und die Punkte von HoDoKu und seine Art zu bewerten, die das Sudoku bei jedem Schritt mit der ersten Technik löst, die funktioniert, und die Punkte zusammenzählt. An 12.472 Sudokus mit HoDoKu selbst verglichen, ergibt sie bei jedem dieselbe Bewertung, dieselbe Stufe und denselben Lösungsweg.",
            "Auch die fünf Schwierigkeitsstufen sind die von HoDoKu, mit den Grenzen von HoDoKu: Leicht (800), Mittel (1.000), Schwer (1.600), Unfair (1.800) und Extrem ohne Grenze. Die Stufe eines Sudokus ist die höchste Stufe aller Techniken auf seinem Lösungsweg, angehoben, solange seine Bewertung über der Grenze liegt, wie in HoDoKu."
          ]
        },
        {
          "heading": "Wo sie sich unterscheiden",
          "paragraphs": [
            "sudokUI ist ein unabhängiges Projekt und steht in keiner Verbindung zu HoDoKu.",
            "Für Hinweise, Schritte und Üben nutzt sudokUI einen eigenen Löser. Er ergänzt Techniken, die HoDoKu nicht hat, etwa WXYZ-Wing, Chute Remote Pair, 3D Medusa, Fireworks, Tridagon und Exocet, und lässt einige Techniken von HoDoKu weg, etwa Mutant- und Kraken-Fische. Der Weg seiner Hinweise kann deshalb von dem von HoDoKu abweichen, und die Punkte seiner Schritte ergeben nicht immer die Bewertung.",
            "sudokUI bekommt eine eigene Bewertung, berechnet aus der Zeit, die Spieler für seine Sudokus brauchen, mit der Punktzahl von HoDoKu als einer ihrer Größen. Die HoDoKu-Bewertung bleibt: Sie ist der Maßstab, den jeder in HoDoKu selbst prüfen kann.",
            "Unter Neues Spiel gibt es außerdem zwei engere Untergruppen, die HoDoKu nicht hat: Anfänger, die Sudokus der Stufe Leicht mit einer Bewertung von 400 oder weniger, und Albtraum, die Sudokus der Stufe Extrem mit einer Bewertung über 3.000. Die Stufe eines Sudokus ist immer eine der fünf von HoDoKu."
          ]
        },
        {
          "heading": "Dasselbe Sudoku in beiden",
          "paragraphs": [
            "Ein Sudoku, das als 81 Zeichen geschrieben ist, funktioniert in beiden Programmen und bekommt in beiden dieselbe Bewertung, solange es gleich herum geschrieben ist: HoDoKu sucht Feld für Feld, deshalb kann ein gedrehtes Sudoku oder eines mit vertauschten Ziffern anders bewertet werden, auch in HoDoKu. Füge es in sudokUI unter Importieren ein, um seine Bewertung, den Lösungsweg von sudokUI und jede Technik zu sehen, die in irgendeiner Position zur Verfügung steht."
          ]
        }
      ],
      "cta": "sudokUI öffnen",
      "related": [
        "So funktioniert die HoDoKu-Bewertung",
        "Punkte jeder Technik",
        "Die Website von HoDoKu"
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
      "definition": "Eine nach Thomas Snyder benannte Notizmethode: In jedem Block wird eine Ziffer nur notiert, wenn sie dort genau zwei mögliche Plätze hat, wobei manche Spieler auch bei drei Plätzen notieren. Die Notizen sind unvollständig, eine fehlende Notiz bedeutet also nicht, dass die Ziffer eliminiert ist."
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
      "definition": "Beschreibt ein Muster in den Feldern: N Felder einer Einheit enthalten zusammen nur N Kandidaten. Ein Nackter Single ist ein Feld mit einem Kandidaten; ein Nacktes Paar streicht seine beiden Ziffern aus den anderen Feldern der Einheit."
    },
    "hidden": {
      "term": "versteckt",
      "aka": [],
      "definition": "Beschreibt ein Muster in den Ziffern: N Ziffern einer Einheit haben nur N Felder, in die sie passen. Ein Versteckter Single ist eine Ziffer mit einem möglichen Feld; ein Verstecktes Paar streicht alle anderen Kandidaten aus seinen beiden Feldern."
    },
    "subset": {
      "term": "Untermenge",
      "aka": [
        "Teilmenge",
        "Paar",
        "Dreier",
        "Vierer"
      ],
      "definition": "N Felder einer Einheit, die zusammen N Ziffern enthalten müssen, gefunden als nacktes oder verstecktes Muster. Die Größen zwei, drei und vier heißen Paar, Dreier und Vierer."
    },
    "locked-set": {
      "term": "gesperrte Menge",
      "aka": [
        "nackte Untermenge"
      ],
      "definition": "N ungelöste Felder in einer Einheit, die zusammen genau N Kandidaten enthalten. Diese Ziffern müssen diese Felder füllen und werden deshalb aus jedem anderen Feld der Einheit gestrichen. Gesperrtes Paar und Gesperrter Dreier aus HoDoKu sind der Sonderfall, der zugleich in einer Schnittmenge liegt."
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
      "definition": "Eine logische Beziehung zwischen zwei Kandidaten oder zwischen Knoten, die eine Kette nutzen kann. Links sind stark oder schwach, und ein Strong Link lässt sich auch als Weak Link verwenden."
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
      "definition": "Eine AIC nur aus bivalenten Feldern, mit Weak Links zwischen den Feldern über eine gemeinsame Ziffer. Haben beide Enden die Ziffer Z, wird Z aus jedem Feld gestrichen, das beide Enden sieht."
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
      "definition": "Ein Muster auf einer Ziffer: N Basismengen, deren Kandidaten für die Ziffer alle in N Deckmengen liegen. Jeder Kandidat der Ziffer in den Deckmengen, der in keiner Basismenge liegt, wird eliminiert. Die Größen 2 bis 7 heißen X-Wing, Swordfish, Jellyfish, Squirmbag, Whale und Leviathan."
    },
    "x-wing": {
      "term": "X-Wing",
      "aka": [
        "Kreuzflügler"
      ],
      "definition": "Der kleinste Fisch: In zwei Zeilen (oder Spalten) hat eine Ziffer nur Plätze in denselben zwei Spalten (oder Zeilen), also wird sie aus dem Rest dieser Spalten (oder Zeilen) gestrichen. Trotz des Namens ist er ein Fisch, kein Wing."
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
      "definition": "Eine der N Einheiten, die einen Fisch festlegen. Kein Kandidat der Ziffer darf in zwei Basismengen liegen, auch wenn sich die Einheiten selbst überschneiden dürfen; ein Kandidat, der es doch tut, wird als Endo-Flosse behandelt. Jede Basismenge muss die Ziffer genau einmal enthalten, das ergibt insgesamt N wahre Felder."
    },
    "cover-set": {
      "term": "Deckmenge",
      "aka": [
        "Deckeinheit",
        "Überdeckungsmenge"
      ],
      "definition": "Eine der N Einheiten, die zusammen jeden Kandidaten der Basismengen eines Fisches enthalten. Die Basismengen brauchen N wahre Felder, und jede Deckmenge nimmt nur eines davon auf, also verlieren die Kandidaten der Deckmengen außerhalb der Basismengen die Ziffer."
    },
    "fin": {
      "term": "Flosse",
      "aka": [
        "Exo-Flosse"
      ],
      "definition": "Ein Basiskandidat eines Fisches, der außerhalb jeder Deckmenge liegt. Entweder ist eine der Flossen wahr, oder der Fisch ohne Flossen gilt; also eliminiert ein Fisch mit Flossen nur die Kandidaten der Deckmengen außerhalb der Basismengen, die zusätzlich jede Flosse sehen."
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
      "definition": "Ein Basiskandidat, der in zwei Basismengen liegt, möglich nur bei Franken- und Mutant-Fischen. Er wird als Flosse behandelt, denn wäre er wahr, enthielten die Basismengen weniger als N wahre Felder."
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
      "definition": "Ein Block, dessen Kandidaten für eine Ziffer alle in einer Zeile und einer Spalte des Blocks liegen, kombiniert mit einem Conjugate Pair außerhalb des Blocks. Zusammen wirken sie wie eine Kette, die die Ziffer aus einem Feld streicht."
    },
    "wing": {
      "term": "Wing",
      "aka": [
        "Flügel"
      ],
      "definition": "Ein kleines Muster wie der XY-Wing, XYZ-Wing, WXYZ-Wing oder W-Wing, das beweist, dass eine Ziffer Z in einem von wenigen Feldern stehen muss. Z wird aus jedem Feld gestrichen, das alle diese Felder sieht. Der X-Wing ist ein Fisch, kein Wing."
    },
    "pivot": {
      "term": "Pivot",
      "aka": [
        "Pivotfeld",
        "Angelpunkt"
      ],
      "definition": "Das mittlere Feld eines XY-Wings oder XYZ-Wings, das beide Zangen sieht. Im XY-Wing enthält es XY; im XYZ-Wing enthält es XYZ, deshalb müssen Eliminierungen es dort ebenfalls sehen."
    },
    "pincer": {
      "term": "Zange",
      "aka": [
        "Zangenfeld"
      ],
      "definition": "Eines der beiden äußeren Felder eines XY-Wings oder XYZ-Wings, von denen jedes den Pivot sieht. Die Zangen enthalten XZ und YZ."
    },
    "xy-wing": {
      "term": "XY-Wing",
      "aka": [
        "Y-Wing"
      ],
      "definition": "Ein bivalenter Pivot XY, der zwei bivalente Zangen XZ und YZ sieht. Was auch immer im Pivot steht, eine der Zangen ist Z, also wird Z aus jedem Feld gestrichen, das beide Zangen sieht."
    },
    "xyz-wing": {
      "term": "XYZ-Wing",
      "aka": [],
      "definition": "Ein XY-Wing, dessen Pivot zusätzlich Z enthält. Eines der drei Felder ist Z, also wird Z nur aus Feldern gestrichen, die den Pivot und beide Zangen sehen."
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
      "definition": "N ungelöste Felder in einer Einheit, die zusammen genau N+1 Kandidaten enthalten. Wird eine dieser Ziffern aus allen Feldern entfernt, werden sie zu einer gesperrten Menge aus den N verbleibenden Ziffern. Ein bivalentes Feld ist das kleinste ALS."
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
      "definition": "Zwei oder drei Felder einer Schnittmenge, deren Kandidaten sich auf eine Menge im Rest des Blocks und eine Menge im Rest der Linie aufteilen. Jeder Teil ist gesperrt, also werden seine Ziffern aus dem Rest seiner Einheit gestrichen."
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
      "definition": "Zwei Basisfelder in einer Schnittmenge mit zusammen drei oder vier Kandidaten und zwei Zielfelder in den beiden anderen Blöcken ihres Schachts, die sie nicht sehen. Ist jede Basisziffer im Rest des Schachts auf höchstens zwei Linien beschränkt, müssen die Zielfelder dieselben zwei Ziffern annehmen wie die Basis, also verlieren die Zielfelder jeden Kandidaten, der den Basisfeldern fehlt."
    },
    "uniqueness": {
      "term": "Eindeutigkeit",
      "aka": [
        "Eindeutigkeitstechnik"
      ],
      "definition": "Die Tatsache, dass ein gültiges Sudoku genau eine Lösung hat, als Argument beim Lösen. Jeder Kandidat, der ein tödliches Muster und damit zwei Lösungen hinterlassen würde, ist falsch."
    },
    "unique-solution": {
      "term": "eindeutige Lösung",
      "aka": [],
      "definition": "Die einzige Möglichkeit, ein gültiges Sudoku aus seinen Vorgaben zu vervollständigen. sudokUI prüft, ob jedes Sudoku, das es erzeugt, und jedes, das du importierst oder eintippst, genau eine Lösung hat."
    },
    "deadly-pattern": {
      "term": "tödliches Muster",
      "aka": [],
      "definition": "Eine Menge von Feldern, keines davon eine Vorgabe, deren Ziffern untereinander vertauscht werden könnten, ohne eine Regel zu verletzen. Das hieße zwei Lösungen, also enthält die Lösung eines gültigen Sudokus nie ein solches Muster."
    },
    "unique-rectangle": {
      "term": "Unique Rectangle",
      "aka": [
        "UR",
        "Eindeutigkeitstest",
        "Ausschluss-Rechteck"
      ],
      "definition": "Vier Felder, keines davon eine Vorgabe, in zwei Zeilen, zwei Spalten und zwei Blöcken, mit denselben zwei Kandidaten. Stünden in allen vieren nur diese zwei Ziffern, wäre es ein tödliches Muster, also ist mindestens ein Zusatzkandidat im Rechteck wahr. Eine Ecke, die eine der beiden Ziffern schon in einem früheren Schritt verloren hat, zählt trotzdem: Mit vertauschten Ziffern wäre das Spielfeld immer noch eine gültige Lösung."
    },
    "corner": {
      "term": "Ecke",
      "aka": [
        "Ecken"
      ],
      "definition": "Eines der vier Felder eines Rechteckmusters, dort, wo sich seine zwei Zeilen und zwei Spalten kreuzen. In einem Unique Rectangle enthalten zwei Ecken nur das Paar (der Boden) und zwei enthalten mehr (das Dach)."
    },
    "floor": {
      "term": "Boden",
      "aka": [
        "Bodenfelder"
      ],
      "definition": "Die beiden Ecken eines Unique Rectangles, die nur sein Paar enthalten. Was auch immer sonst geschieht, sie können immer nur diese zwei Ziffern sein, und das macht das Rechteck gefährlich; die beiden anderen Ecken sind das Dach."
    },
    "roof": {
      "term": "Dach",
      "aka": [
        "Dachfelder"
      ],
      "definition": "Die beiden Ecken eines Unique Rectangles, die neben seinem Paar einen weiteren Kandidaten enthalten. Mindestens einer dieser Zusatzkandidaten muss wahr sein, sonst wären die vier Ecken ein tödliches Muster, und jeder Eindeutigkeitstest ist eine Art, das zu nutzen."
    },
    "extra-candidate": {
      "term": "Zusatzkandidat",
      "aka": [
        "Extrakandidat",
        "Extras"
      ],
      "definition": "In einem Unique Rectangle ein Kandidat in einer Ecke, der über das eigene Paar des Rechtecks hinausgeht. Die Zusatzkandidaten liegen im Dach, und mindestens einer von ihnen ist wahr."
    },
    "hidden-rectangle": {
      "term": "Hidden Rectangle",
      "aka": [
        "HR",
        "verstecktes Rechteck"
      ],
      "definition": "Ein Unique Rectangle, das über Conjugate Pairs auf seinen beiden Ziffern gefunden wird statt über bivalente Felder. Es streicht eine der beiden Ziffern aus der Ecke gegenüber den Conjugate Pairs."
    },
    "avoidable-rectangle": {
      "term": "Avoidable Rectangle",
      "aka": [
        "AR",
        "vermeidbares Rechteck"
      ],
      "definition": "Ein Rechteck, in dem einige Felder bereits von dir gelöst sind, nicht vorgegeben, und der Rest ein tödliches Muster vervollständigen könnte. Der Kandidat, der es vervollständigen würde, ist falsch."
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
      "definition": "Ein BUG mit einem zusätzlichen Kandidaten in einem Feld. Dieser Kandidat, der in seinen Einheiten dreimal vorkommt, muss wahr sein."
    },
    "technique": {
      "term": "Technik",
      "aka": [
        "Strategie",
        "Lösungsstrategie"
      ],
      "definition": "Ein benanntes Logikmuster, das eine Platzierung oder eine Eliminierung begründet, etwa ein Versteckter Single oder ein X-Wing. Jede Technik hat Punkte, die in die Bewertung eingehen."
    },
    "technique-score": {
      "term": "Technikpunkte",
      "aka": [
        "Schrittpunkte",
        "Punkte einer Technik"
      ],
      "definition": "Die feste Zahl von Punkten, die eine Technik bei jeder Anwendung hinzufügt. sudokUI verwendet die Standardpunkte von HoDoKu, von 4 für einen Nackten Single bis 10.000 für Brute Force, und ordnet die Techniken, die HoDoKu fehlen, mit ihren Punkten neben ihren nächsten Verwandten ein."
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
      "definition": "Die Schwierigkeit eines Sudokus als Zahl, HoDoKu-Bewertung genannt: die Summe der Technikpunkte aller Schritte auf dem Lösungsweg von HoDoKu selbst, berechnet mit einer getreuen Kopie des Lösers von HoDoKu, also dieselbe Zahl, die HoDoKu angibt. Die Schritte in sudokUI folgen dem eigenen Löser von sudokUI, der einen anderen Weg nehmen kann, deshalb ergeben ihre Punkte nicht immer die Bewertung. Eine eigene Bewertung von sudokUI kommt später."
    },
    "difficulty-band": {
      "term": "Schwierigkeitsstufe",
      "aka": [
        "Stufe",
        "Schwierigkeitsgrad"
      ],
      "definition": "Eine der fünf Schwierigkeitsstufen von HoDoKu: Leicht, Mittel, Schwer, Unfair und Extrem. Die Stufe eines Sudokus ist die höchste Stufe einer Technik auf seinem Lösungsweg und wird Stufe um Stufe angehoben, solange seine Gesamtpunktzahl über der Grenze der Stufe liegt: 800, 1.000, 1.600 und 1.800, wie in HoDoKu. Unter Neues Spiel gibt es außerdem Anfänger, die Sudokus der Stufe Leicht mit 400 Punkten oder weniger, und Albtraum, die Sudokus der Stufe Extrem mit über 3.000 Punkten."
    },
    "brute-force": {
      "term": "Brute Force",
      "aka": [
        "Ausprobieren",
        "Backtracking",
        "Versuch und Irrtum",
        "Raten"
      ],
      "definition": "Lösen durch Ausprobieren: eine Ziffer versuchen, weitermachen und zurückgehen, wenn ein Widerspruch auftaucht. In sudokUI prüft sie, ob ein Sudoku eine eindeutige Lösung hat, und sie ist der letzte Ausweg des Lösers, mit 10.000 Punkten."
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
        "intro": "Ein Seitenzweig mit eigener Logik. Ein ordentliches Sudoku hat genau eine Lösung, und dieses Versprechen ist selbst ein Anhaltspunkt."
      },
      "sets": {
        "nav": "Darunter",
        "heading": "Was unter allem liegt",
        "intro": "Die drei Motoren erweisen sich als eine einzige Zählidee, in unterschiedlicher Stärke betrachtet."
      },
      "names": {
        "nav": "Namen und Geschichte",
        "heading": "Warum die Namen ein Durcheinander sind",
        "intro": "Viele dieser Namen stammen aus Internetforen um 2005, bevor jemand die Techniken zu einer Theorie verbunden hatte. Sie blieben, weil sie einprägsam und weit verbreitet waren, nicht weil sie systematisch waren."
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
          "Wenn genau zwei Möglichkeiten übrig sind, zwei Plätze für eine Ziffer in einer Einheit oder zwei Kandidaten in einem Feld, nennen Spieler die erste Art einen Strong Link; die zweite Art ist ein Weak Link. Fast jede Technik auf dieser Seite, vom Versteckten Single bis zum Forcing Net, kombiniert diese beiden Tatsachen, bis ein Kandidat ausgeschlossen oder eine Ziffer erzwungen ist. Nur die Eindeutigkeitstechniken fügen eine eigene Tatsache hinzu, weiter unten.",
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
          "Schrumpfe einen X-Wing auf eine Zeile und eine Spalte, und du bekommst einen Versteckten Single: eine Zeile, in der die Ziffer nur in eine Spalte passt. Ein Versteckter Single ist also eigentlich ein Fisch der Größe 1, ein X-Wing ein Fisch der Größe 2 und ein Swordfish ein Fisch der Größe 3, und Zeilen und Spalten können die Rollen tauschen. Auch Pointing und Claiming sind Fische der Größe 1, mit einem Block auf einer Seite. Ein Fisch größer als vier wird nie gebraucht, denn ein Fisch in fünf Zeilen kommt immer mit einem kleineren in den Spalten, so wie ein nackter Fünfer mit einer versteckten Untermenge von vier oder weniger kommt."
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
          "Ein Fisch mit Flossen ist ein Fisch mit ein paar Zusatzkandidaten, der Flosse, die in einem Block zusammengedrängt sind. Entweder ist der Fisch echt, oder die Flosse enthält die Ziffer, also verliert ein Feld in den Spalten des Fisches, außerhalb seiner Zeilen, das jedes Feld der Flosse sieht, die Ziffer in jedem Fall. Ein Sashimi-Fisch ist ein Fisch mit Flossen, dessen Zeile mit der Flosse ohne die Flosse nur noch eine Stelle hätte. Franken-Fische lassen Blöcke für Zeilen oder Spalten einspringen.",
          "Entweder dies oder das: So denken Ketten, und Ketten kommen später. Ein Fisch mit Flossen ist die erste Stelle auf dieser Seite, an der sich eine gesperrte Menge und eine Kette treffen."
        ],
        "eli12": "Ein Fisch mit Flossen ist ein X-Wing mit einer unordentlichen Ecke: Eine Zeile hat eine oder zwei zusätzliche Stellen für die 5, alle im selben Block wie eine ihrer Ecken. Entweder ist der ordentliche X-Wing echt, oder die 5 steht auf diesen zusätzlichen Stellen. Ein Feld verliert seine 5 nur dann sicher, wenn es sie in beiden Geschichten verliert: Es liegt in einer der Spalten des X-Wings, außerhalb seiner zwei Zeilen, und sieht jede zusätzliche Stelle."
      },
      "als": {
        "heading": "Fast gesperrte Mengen",
        "paragraphs": [
          "Eine fast gesperrte Menge (ALS) sind N Felder in einer Einheit, die zusammen N+1 Ziffern enthalten. Nimm irgendeine dieser Ziffern weg, und die Felder sperren sich auf die übrigen fest. Die kleinste ist ein einzelnes bivalentes Feld: ein Feld, zwei Kandidaten.",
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
          "Ein bivalentes Feld ist ein Strong Link innerhalb eines Feldes: Ist es nicht die eine Ziffer, ist es die andere. Spring von einem bivalenten Feld zu einem anderen bivalenten Feld, das es sieht, über eine Ziffer, die beide haben, und verlass jedes Feld über seine andere Ziffer: Das ist eine XY-Chain. Ihre Version mit drei Feldern ist wieder der XY-Wing, und so kann ein Muster zugleich ein Wing, eine gebogene Untermenge, ein Paar fast gesperrter Mengen und eine Kette sein. Ein Remote Pair ist eine XY-Chain, deren Felder alle dieselben zwei Ziffern enthalten."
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
          "Vier Felder in zwei Zeilen, zwei Spalten und zwei Blöcken, die nur dieselben zwei Ziffern enthalten könnten, wären eine Falle: Die beiden Ziffern könnten die Plätze tauschen, und beide Versionen würden passen. Das sind zwei Lösungen, also endet ein Sudoku mit einer Lösung nie so. Enthalten drei Ecken des Rechtecks nur 1 und 2 und die vierte 1, 2 und 5, muss die vierte 5 sein. Das ist ein Unique Rectangle. Das BUG+1 nutzt dasselbe Versprechen bei einer Falle, die das ganze Spielfeld umfasst, und die Avoidable Rectangles bei Rechtecken, deren Ecken Ziffern enthalten, die du selbst gesetzt hast.",
          "Diese Techniken gelten nur, wenn das Sudoku wirklich eine einzige Lösung hat. sudokUI nimmt nur solche Sudokus an, also sind sie hier immer sicher."
        ],
        "eli12": "Vier leere Felder liegen an den Ecken eines Rechtecks, in zwei Zeilen, zwei Spalten und nur zwei Blöcken. Drei davon können nur eine 1 oder eine 2 sein. Falls auch das vierte eine 1 oder eine 2 wäre, könntest du jede 1 und 2 an den vier Ecken tauschen, und das Sudoku würde immer noch aufgehen: zwei Antworten. Ein gutes Sudoku hat nur eine, also ist die vierte Ecke weder eine 1 noch eine 2.",
        "caption": "Ein Unique Rectangle. Drei blaue Ecken enthalten nur 1 und 2. Wäre auch die vierte Ecke 1 oder 2, könnten 1 und 2 die Plätze tauschen, und das Sudoku hätte zwei Lösungen. Also fallen ihre 1 und 2 weg, und sie ist 5."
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
        "heading": "Zuerst kam der X-Wing",
        "paragraphs": [
          "Schon im Juni 2005 zählte ein Stammgast eines Forums X-Wing und Swordfish zu den wenigen Namen, auf die sich die meisten Spieler einigen konnten, und niemand in diesem Thread wusste, wer sie geprägt hatte. Der Fisch aus zwei Zeilen war bekannt und benannt, bevor Spieler sahen, dass es auch mit drei oder vier Zeilen geht, also wurde die Familie um ihn herum benannt: Swordfish, Jellyfish, dann Squirmbag, Whale und Leviathan für Größen, die niemand braucht. Deshalb ist der X-Wing ein Fisch und kein Wing.",
          "Squirmbag war unbeliebt, und Ende 2005 schlugen Spieler stattdessen Starfish vor. Das X steht höchstwahrscheinlich für die diagonale Form der vier Ecken. Der Jäger aus Star Wars und der Doppeldecker Fairey Swordfish sind beliebte Geschichten ohne bekannte Quelle; betrachte sie also als Folklore."
        ]
      },
      "letters": {
        "heading": "Buchstaben, die Ziffern zählen",
        "paragraphs": [
          "Bei den Wings zählen die Buchstaben fast die Ziffern. XYZ-Wing, WXYZ-Wing und VWXYZ-Wing nutzen drei, vier und fünf Ziffern, als gebogene Untermengen sind sie also ein Dreier, ein Vierer und ein Fünfer. Auch der XY-Wing nutzt drei Ziffern, ein gebogener Dreier wie der XYZ-Wing, aber seine Buchstaben nennen nur die zwei in seinem Pivotfeld. Y-Wing ist keine andere und keine neuere Technik. Der Name entstand 2005 als Kürzel in den Foren für XY-Wing, und beide Namen sind noch in Gebrauch. Größere Wings, ab VWXYZ, haben ebenfalls Namen, werden aber als ALS-XZ gefunden, die Regel, aus der sie stammen, und manche Leitfäden verwenden nur noch diesen Namen.",
          "Der W-Wing fällt aus der Reihe: Er ist eine Kette, und sein W zählt gar nichts."
        ]
      },
      "shape-names": {
        "heading": "Namen, die lehren",
        "paragraphs": [
          "Am 26. Dezember 2005 veröffentlichte ein Forennutzer namens Havard den Skyscraper und den 2-String Kite und räumte dabei ein, dass beide Turbot Fish waren. Ein anderer Stammgast fragte, warum eine bestehende Technik neue Namen brauche, und zählte zehn Namen auf, die für dieselbe Familie schon in Gebrauch waren. Havard antwortete, die Namen hälfen, sich das Muster zu merken. Die Namen, die Formen beschreiben, setzten sich durch, weil sie besser lehren.",
          "Es heißt meist, Sue de Coq sei nach dem Forennamen des Spielers benannt, der die Technik zuerst veröffentlichte, als Two-Sector Disjoint Subsets. 3D Medusa hat Bob Hanson selbst benannt: Eine dreidimensionale Ansicht ließ ihn an Medusa und ihr Haar denken."
        ]
      },
      "history": {
        "heading": "Wie sich das Lösen verändert hat",
        "paragraphs": [
          "Die Techniken kamen als einzelne Tricks mit einzelnen Namen, und die Theorie, die sie verbindet, kam später. Diese Reihenfolge ist der Grund, warum der Katalog wie ein Zoo wirkt."
        ],
        "points": [
          {
            "when": "Mitte 2005",
            "what": "X-Wing und Swordfish sind schon übliche Namen, und in einem Programmiererforum haben Fische mit bis zu fünf Zeilen Namen."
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
            "what": "Der Skyscraper und der 2-String Kite bekommen ihre Namen. 3D Medusa, das Färben von Bob Hanson über alle Ziffern, ist schon einer der gebräuchlichen Namen."
          },
          {
            "when": "Januar 2006",
            "what": "Ein Stammgast eines Forums fasst zusammen, was Spieler schon bemerkt haben: Der XY-Wing ist nur eine kurze Forcing Chain, und der X-Wing und der Turbot Fish sind X-Cycles."
          },
          {
            "when": "Um 2006 und 2007",
            "what": "Ein Leitfaden zu Fischen in einem Forum behandelt Blöcke (Franken- und Mutant-Fische) und Kraken-Fische, und das Empty Rectangle ist in Gebrauch."
          },
          {
            "when": "Seitdem",
            "what": "Vereinheitlichende Ideen setzen sich durch: Fast gesperrte Mengen zeigen, dass die gebogenen Wings eine einzige Regel sind, die Mengenlogik zeigt, dass Fische, Untermengen und Ketten eine einzige Zählidee sind, und die Bewertungsskala eines Programms wird zum gemeinsamen Maßstab für Schwierigkeit."
          }
        ]
      },
      "see": {
        "heading": "Schwer zu sehen heißt nicht schwer zu verstehen",
        "paragraphs": [
          "Eine weit verbreitete Bewertungsskala setzt das Nackte Paar auf 3,0, den X-Wing auf 3,2 und das Versteckte Paar auf 3,4, obwohl alle drei in einer Zeile oder Spalte ein einziges Muster sind, von verschiedenen Seiten gesehen. Den Turbot Fish setzt sie auf 6,6, doch andere Leitfäden, darunter HoDoKu, lehren ihn früh. Bewertungen messen, wie schwer ein Muster zu erkennen ist, nicht wie tief es ist. Sobald du die Idee kennst, ist ein neues Muster nichts mehr zum Auswendiglernen, sondern etwas Vertrautes an einem neuen Ort.",
          "Such also nach Ideen, nicht nach Namen. Zuerst zählen: Singles. Dann such nach Sperren: Paare und Dreier in einer Einheit, eine Ziffer, die auf die Schnittmenge von Block und Linie beschränkt ist, eine Ziffer, die sich über mehrere Zeilen in denselben Spalten aufreiht. Dann such nach Fast-Sperren: Bivalente Felder sind die kleinste fast gesperrte Menge und der Anfang jedes Wings und jeder XY-Chain. Dann folge den Links: Eine Ziffer mit zwei Stellen in einer Einheit ist ein Strong Link, der darauf wartet, verkettet zu werden.",
          "Der Tab Anleitung zeigt, in welcher Reihenfolge die besten Spieler das in der Praxis angehen, und der Übungsmodus legt dir die meisten Techniken einzeln vor, jeweils als allernächsten Zug."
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
    "Easiest first": "Leichteste zuerst",
    "Most often needed": "Am häufigsten nötig",
    "Most often needed first": "Häufigste zuerst",
    "Most worth learning": "Am lohnendsten",
    "Most worth learning first": "Lohnendste zuerst",
    "In the order the solver tries them: a technique is only needed once everything above it has run dry.": "In der Reihenfolge, in der der Löser sie probiert: Eine Technik wird erst gebraucht, wenn alles darüber ausgeschöpft ist.",
    "The techniques that turn up in the most puzzles sudokUI generates, whatever their difficulty.": "Die Techniken, die in den meisten Sudokus vorkommen, die sudokUI erzeugt, egal wie schwer sie sind.",
    "How often a technique is needed, weighted by its rating cost. Difficulty and frequency are different things: a hard technique that turns up often repays the effort of learning it, and those come first.": "Wie oft eine Technik gebraucht wird, gewichtet nach ihren Technikpunkten. Schwierigkeit und Häufigkeit sind zweierlei: Eine schwere Technik, die oft vorkommt, lohnt die Mühe, sie zu lernen, und solche stehen vorn.",
    "Learn next": "Als Nächstes lernen",
    "Learn next first": "Nächste Lernziele zuerst",
    "The techniques most worth learning that you have used least on your own. Every move you make is credited with the easiest technique that justifies it, and a technique you have played unaided moves down the list. Your play stays on this device.": "Die lohnendsten Techniken, die du am wenigsten selbst angewendet hast. Jeder deiner Züge wird der leichtesten Technik gutgeschrieben, die ihn begründet, und eine Technik, die du ohne Hilfe gespielt hast, rückt in der Liste nach unten. Dein Spiel bleibt auf diesem Gerät.",
    "Your play: {n} unaided, {h} from hints": "Dein Spiel: {n} ohne Hilfe, {h} durch Hinweise",
    "Added to a puzzle's HoDoKu rating each time the solver needs this technique": "Kommt jedes Mal zur HoDoKu-Bewertung eines Sudokus hinzu, wenn der Löser diese Technik braucht",
    "Needed in {freq}": "Nötig in {freq}",
    "Never needed": "Nie nötig",
    "Why it works": "Warum es funktioniert",
    "How to spot it": "So erkennst du es",
    "Needed in {freq} that sudokUI generates.": "Nötig in {freq}, die sudokUI erzeugt.",
    "Also called {list}.": "Auch bekannt als {list}.",
    "Practice this technique": "Diese Technik üben",
    "Scan the running game for this technique (counts as assistance)": "Das laufende Spiel nach dieser Technik durchsuchen (zählt als Hilfe)",
    "Is it on my board?": "Ist sie auf meinem Spielfeld?",
    "Open as a page ↗": "Als Seite öffnen ↗",
    "Worked example": "Gelöstes Beispiel",
    "{name} example on a sudoku board": "Beispiel für {name} auf einem Sudoku-Spielfeld",
    "Puzzle: {credit}.": "Sudoku: {credit}.",
    "a published example": "ein veröffentlichtes Beispiel",
    "In this puzzle the position comes after harder steps.": "In diesem Sudoku kommt die Position nach schwereren Schritten.",
    "Earlier steps already removed {list}.": "Schon durch frühere Schritte gestrichen: {list}.",
    "{d} from {cells}": "{d} aus {cells}",
    "{digits} from {cells}": "{digits} aus {cells}",
    "{list} and {last}": "{list} und {last}",
    "and {n} more": "und {n} weitere",
    "Open this position on the board": "Diese Position auf dem Spielfeld öffnen",
    "The solver uses this on the hardest puzzles. It has no pattern to spot, so it is not offered in practice.": "Der Löser nutzt diese Technik bei den schwersten Sudokus. Sie hat kein Muster, das man erkennen könnte, deshalb gibt es sie nicht zum Üben.",
    "The solver uses this on the hardest puzzles. So few puzzles need it that it is not offered in practice.": "Der Löser nutzt diese Technik bei den schwersten Sudokus. So wenige Sudokus brauchen sie, dass es sie nicht zum Üben gibt.",
    "Implemented, but never needed: an easier technique always reaches the same result first.": "Eingebaut, aber nie nötig: Eine leichtere Technik kommt immer zuerst zum selben Ergebnis.",
    "Only ever needed in puzzles made by hand for it: none can be generated, so it is not offered in practice.": "Nur in Sudokus nötig, die eigens dafür von Hand gebaut wurden: Keines lässt sich erzeugen, deshalb gibt es sie nicht zum Üben.",
    "Not implemented in sudokUI: the chain engines already find everything it can.": "In sudokUI nicht eingebaut: Die Kettensuche findet schon alles, was diese Technik finden kann.",
    "Glossary: {term}": "Glossar: {term}",
    "The words sudoku solvers use, and that the hints in sudokUI use, each defined once.": "Die Wörter, die Sudoku-Spieler und die Hinweise in sudokUI verwenden, jedes einmal definiert.",
    "See": "Siehe",
    "In English: {term}": "Auf Englisch: {term}",
    "Ideas on this page": "Ideen auf dieser Seite",
    "Explain it like I'm 12": "Erklär es mir, als wäre ich 12",
    "In the catalogue": "Im Katalog",
    "How fast is fast?": "Wie schnell ist schnell?",
    "Slow": "Langsam",
    "Typical": "Typisch",
    "Fast": "Schnell",
    "Expert": "Experte",
    "World class": "Weltklasse",
    "above {n}": "über {n}",
    "up to {n}": "bis {n}",
    "no limit": "ohne Grenze",
    "Slow is where the slowest fifth begins. Typical is the median solver. Fast is faster than four solvers in five, Expert faster than 99 in 100, World class faster than 999 in 1,000.": "Langsam ist, wo das langsamste Fünftel beginnt. Typisch ist der Median aller Spieler. Schnell ist schneller als vier von fünf Spielern, Experte schneller als 99 von 100, Weltklasse schneller als 999 von 1.000.",
    "The app says where each of your solves lands.": "Die App sagt dir, wo jede deiner Lösungszeiten liegt.",
    "fewer than 1 in {n} puzzles": "weniger als 1 von {n} Sudokus",
    "every puzzle": "allen Sudokus",
    "{p}% of puzzles": "{p}\u00a0% der Sudokus",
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
    "Difficulty rating": "Schwierigkeit",
    "Play": "Spielen",
    "Learn": "Lernen",
    "Language": "Sprache",
    "sudokUI is a free, open-source sudoku app: no ads, no account, works offline.": "sudokUI ist eine kostenlose Open-Source-App für Sudoku: ohne Werbung, ohne Konto, funktioniert offline.",
    "Play at sudokui.app": "Spiele auf sudokui.app",
    "Source on GitHub": "Quellcode auf GitHub",
    "Sudoku techniques": "Sudoku-Techniken",
    "{name}: sudoku technique explained": "{name}: Sudoku-Technik erklärt",
    "{what} Why it works, how to spot it, and a puzzle to practise on.": "{what} Warum es funktioniert, wie du es erkennst, und ein Sudoku zum Üben.",
    "How the {name} works in sudoku: the pattern, why it is valid and how to spot it. {level} technique, rating score {score}.": "So funktioniert {name} im Sudoku: das Muster, warum es gilt und wie du es erkennst. Technik der Stufe {level}, {score} Technikpunkte.",
    "{name} in sudoku": "{name} im Sudoku",
    "rating cost {score}": "{score} Technikpunkte",
    "also called {list}": "auch bekannt als {list}",
    "how it fits": "wie es zusammenhängt",
    "Step {n} of this puzzle's solution, found and verified by the sudokUI engine. Cells are named by row and column: r2c3 is row 2, column 3.": "Schritt {n} der Lösung dieses Sudokus, gefunden und geprüft vom Löser von sudokUI. Felder werden nach Zeile und Spalte benannt (englisch row und column): r2c3 ist Zeile 2, Spalte 3.",
    "In this puzzle the position comes after steps harder than the technique itself.": "In diesem Sudoku kommt die Position nach Schritten, die schwerer sind als die Technik selbst.",
    "Play this puzzle from the start": "Dieses Sudoku von Anfang an spielen",
    "Open the guide in sudokUI": "Den Leitfaden in sudokUI öffnen",
    "Practise it on a real puzzle.": "Übe sie an einem echten Sudoku.",
    "sudokUI generates a puzzle that needs {name} and takes you straight to the position where it applies. Hints draw the pattern on the board and explain the step.": "sudokUI erzeugt ein Sudoku, das {name} braucht, und bringt dich direkt zu der Position, in der die Technik greift. Hinweise zeichnen das Muster auf das Spielfeld und erklären den Schritt.",
    "Practice {name}": "{name} üben",
    "Open in the app's guide": "Im Leitfaden der App öffnen",
    "In a puzzle's HoDoKu rating": "In der HoDoKu-Bewertung eines Sudokus",
    "Each time the solver needs {name}, the puzzle's HoDoKu rating grows by {score}. Its class is {level}.": "Jedes Mal, wenn der Löser {name} braucht, steigt die HoDoKu-Bewertung des Sudokus um {score}. Die Technik gehört zur Stufe {level}.",
    "It is needed in {freq} that sudokUI generates.": "Sie wird in {freq} gebraucht, die sudokUI erzeugt.",
    "How the HoDoKu rating works": "So funktioniert die HoDoKu-Bewertung",
    "More {family}": "Mehr aus der Familie {family}",
    "Sudoku solving techniques: all {n} explained": "Sudoku-Lösungsstrategien: alle {n} erklärt",
    "All {n} sudoku solving techniques explained in plain words, from Naked Single to Exocet, grouped by family. Practise {p} of them free in the app.": "Alle {n} Lösungsstrategien für Sudoku einfach erklärt, vom Nackten Single bis zum Exocet, nach Familien geordnet. {p} davon kannst du kostenlos in der App üben.",
    "Sudoku solving techniques": "Sudoku-Lösungsstrategien",
    "All {n} solving techniques in sudokUI's catalogue, grouped by the idea behind them. Each one says what the pattern is, why it works and how to spot it.": "Alle {n} Lösungstechniken im Katalog von sudokUI, geordnet nach der Idee dahinter. Zu jeder steht, was das Muster ist, warum es funktioniert und wie du es erkennst.",
    "Play sudokUI": "sudokUI spielen",
    "How they fit together": "Wie sie zusammenhängen",
    "Worth learning first": "Was sich zuerst zu lernen lohnt",
    "How often a technique is needed, weighted by its rating cost, over the {sample} puzzles sudokUI has generated and rated. Difficulty and frequency are different things: a hard technique that turns up often repays the effort of learning it.": "Wie oft eine Technik gebraucht wird, gewichtet nach ihren Technikpunkten, über die {sample} Sudokus, die sudokUI erzeugt und bewertet hat. Schwierigkeit und Häufigkeit sind zweierlei: Eine schwere Technik, die oft vorkommt, lohnt die Mühe, sie zu lernen.",
    "{level}, needed in {freq}": "{level}, nötig in {freq}",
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
    "Free sudoku difficulty checker: paste any puzzle to see its level, from Easy to Extreme, and its HoDoKu rating, and save the gauge as a picture.": "Prüfe kostenlos, wie schwer ein Sudoku ist: Füge es ein, sieh seine Stufe von Leicht bis Extrem und seine HoDoKu-Bewertung und speichere die Anzeige als Bild.",
    "Sudoku difficulty rating": "Sudoku-Schwierigkeit",
    "Sudoku difficulty checker": "Sudoku-Schwierigkeit prüfen",
    "Paste any sudoku to see how hard it is: its level, from Easy to Extreme, and its HoDoKu rating, on a gauge you can save as a picture. It is free, and nothing is installed.": "Füge ein beliebiges Sudoku ein und sieh, wie schwer es ist: seine Stufe, von Leicht bis Extrem, und seine HoDoKu-Bewertung, auf einer Anzeige, die du als Bild speichern kannst. Es ist kostenlos, und nichts wird installiert.",
    "Rate your own sudoku": "Bewerte dein eigenes Sudoku",
    "Rate this puzzle": "Dieses Sudoku bewerten",
    "Paste a puzzle: 81 characters, with 0 or . for empty cells": "Füge ein Sudoku ein: 81 Zeichen, mit 0 oder . für leere Felder",
    "Paste a puzzle: 81 characters (0 or . for empty cells) on one line or nine, a pencil-mark grid, a sudokUI link, or a puzzle's link from the other sites sudokUI can import from": "Füge ein Sudoku ein: 81 Zeichen (0 oder . für leere Felder) in einer Zeile oder in neun, ein Gitter mit Notizen, einen sudokUI-Link oder den Link eines Sudokus von den anderen Seiten, aus denen sudokUI importieren kann",
    "This box needs JavaScript. You can also {open} and choose Import.": "Dieses Eingabefeld braucht JavaScript. Du kannst auch {open} und Importieren wählen.",
    "open sudokUI": "sudokUI öffnen",
    "A puzzle needs exactly 81 cells. This one has {n}.": "Ein Sudoku braucht genau 81 Felder. Dieses hat {n}.",
    "The puzzle is rated here, on your own device, by the same engine as the app, and is never sent anywhere: only a count that a rating was shown, or that its picture was saved or shared, goes to sudokUI, as the {privacy} explains. No string at hand? {open}, choose New, then Custom, and type the puzzle onto the board. See also {hodoku}.": "Das Sudoku wird hier bewertet, auf deinem eigenen Gerät, vom selben Löser wie in der App, und nie irgendwohin gesendet: Nur eine Zählung, dass eine Bewertung angezeigt oder ihr Bild gespeichert oder geteilt wurde, geht an sudokUI, wie die {privacy} erklärt. Kein Text zur Hand? {open}, wähle Neu, dann Eigenes Sudoku, und tippe das Sudoku auf das Spielfeld. Siehe auch {hodoku}.",
    "privacy page": "Datenschutzseite",
    "Open sudokUI": "Öffne sudokUI",
    "how this compares with HoDoKu": "den Vergleich mit HoDoKu",
    "The five levels and two picks": "Die fünf Stufen und zwei Untergruppen",
    "Level": "Stufe",
    "Total score": "Bewertung",
    "Typical techniques": "Typische Techniken",
    "Score of every technique": "Punkte jeder Technik",
    "The cost added to a puzzle's HoDoKu rating each time the solver needs the technique, and how many of the puzzles sudokUI generates need it at least once (measured on {sample} puzzles).": "Die Punkte, die jedes Mal zur HoDoKu-Bewertung eines Sudokus hinzukommen, wenn der Löser die Technik braucht, und wie viele der Sudokus, die sudokUI erzeugt, sie mindestens einmal brauchen (gemessen an {sample} Sudokus).",
    "Technique": "Technik",
    "Class": "Stufe",
    "Score": "Punkte",
    "Needed in": "Nötig in",
    "Every technique explained": "Alle Techniken erklärt",
    "sudokUI's own price for this technique: HoDoKu's rating does not use it": "Der eigene Preis von sudokUI für diese Technik: Die HoDoKu-Bewertung nutzt sie nicht",
    "HoDoKu counts it as its {kind}, adding {score} to a puzzle's HoDoKu rating": "HoDoKu zählt sie als seine {kind} und rechnet {score} zur HoDoKu-Bewertung eines Sudokus",
    "In sudokUI's engine": "In der Engine von sudokUI",
    "HoDoKu counts {name} as its {kind}: each time the solver needs it, the puzzle's HoDoKu rating grows by {score}. Its class is {level}.": "HoDoKu zählt {name} als seine {kind}: Jedes Mal, wenn der Löser sie braucht, steigt die HoDoKu-Bewertung des Sudokus um {score}. Ihre Stufe ist {level}.",
    "{name} is one of sudokUI's own techniques: HoDoKu's rating does not use it. In sudokUI's engine it costs {score}, a price sudokUI chose. Its class is {level}.": "{name} ist eine eigene Technik von sudokUI: Die HoDoKu-Bewertung nutzt sie nicht. In der Engine von sudokUI kostet sie {score}, ein Preis, den sudokUI gewählt hat. Ihre Stufe ist {level}.",
    "HoDoKu has it too, but leaves it out of its rating by default.": "HoDoKu kennt sie auch, lässt sie aber standardmäßig aus seiner Bewertung heraus."
  }
};

export default de;
