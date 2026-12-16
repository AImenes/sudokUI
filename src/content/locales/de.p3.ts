// German Learn section, part 3 of 3 while it is being translated: the glossary.
import type { LearnLocale } from '../learnLocale';

const part: Pick<LearnLocale, 'glossary'> = {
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
      "definition": "Eine Notiz an der festen Stelle ihrer Ziffer in einem Raster aus drei mal drei; sind auch Mittelnotizen im Feld, laufen die Ecknotizen in Ziffernfolge um seinen Rand, oder sie stehen, wenn „Ecknotizen behalten ihren Platz“ in den Einstellungen eingeschaltet ist, in zwei Reihen, jede an einem eigenen Platz. Ecke ist eine Position, keine Bedeutung, auch wenn die Snyder-Notation meist dort steht."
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
      "definition": "Vier Felder, keines davon eine Vorgabe, in zwei Zeilen, zwei Spalten und zwei Blöcken, mit denselben zwei Kandidaten. Stünden in allen vieren nur diese zwei Ziffern, wäre es ein tödliches Muster, also ist mindestens ein Zusatzkandidat im Rechteck wahr."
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
      "definition": "Die Schwierigkeit eines Sudokus als Zahl, HoDoKu-Bewertung genannt: die Summe der Technikpunkte aller Schritte entlang des Lösungswegs. Punkte und Lösungsreihenfolge folgen HoDoKu, aber der Löser von sudokUI kennt einige Techniken, die HoDoKu nicht kennt, deshalb weicht die Zahl bei vielen Sudokus von der ab, die HoDoKu selbst angibt."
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
      "definition": "Ein kostenloses Open-Source-Sudokuprogramm (GPLv3) in Java von Bernhard Hobiger, bekannt für seinen Löser, seinen Technikleitfaden und seine Schwierigkeitspunkte. sudokUI übernimmt von HoDoKu die Technikpunkte, die Lösungsreihenfolge und die fünf Schwierigkeitsstufen; der Löser von sudokUI kennt auch Techniken, die HoDoKu fehlen, deshalb folgt seine HoDoKu-Bewertung der Skala von HoDoKu, ist aber nicht immer die Zahl, die HoDoKu selbst ermittelt."
    }
  }
};

export default part;
