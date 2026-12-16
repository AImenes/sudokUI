// German Learn section, part 1 of 3 while it is being translated: the
// technique guide (what, why, spot), the aliases and the kin lines.
// Keyed exactly like EN in ../learnLocale.ts; see docs/translations.md.
import type { LearnLocale } from '../learnLocale';
import { techNames } from './names.de';

const part: Pick<LearnLocale, 'techNames' | 'techDocs' | 'techAka' | 'kin'> = {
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
      "spot": "Suche zwei oder drei Felder mit vielen Kandidaten, wo ein Block eine Zeile oder Spalte trifft, mit je einem bivalenten Feld an anderer Stelle in jeder dieser Einheiten."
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
  }
};

export default part;
