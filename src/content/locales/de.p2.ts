// German Learn section, part 2 of 3 while it is being translated: the
// families, the bands, the rating, How to solve, the landing pages, the
// glossary's groups, the Intuition guide and the interface strings.
import type { LearnLocale } from '../learnLocale';
import { COUNTS } from '../landing';
import { levels, categoryLabels } from './names.de';

const part: Pick<LearnLocale, 'categories' | 'levels' | 'bandLeads' | 'bandNotes' | 'rating' | 'method' | 'landings' | 'glossaryGroups' | 'intuition' | 'strings'> = {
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
    "summary": "sudokUI bewertet ein Sudoku, indem es das Sudoku so löst, wie ein Mensch es tun würde. Bei jedem Schritt nimmt es die leichteste Technik, die weiterhilft, und addiert deren Punkte. Die Summe ist die HoDoKu-Bewertung.",
    "points": [
      {
        "title": "Die leichteste Technik zuerst",
        "text": "Die Techniken werden in einer festen Reihenfolge probiert, von den Singles bis zu den Forcing Nets, und die erste, die funktioniert, wird angewendet. Die Bewertung misst daher einen Weg aus den leichtesten verfügbaren Schritten, nicht den raffiniertesten."
      },
      {
        "title": "Mit HoDoKu kompatible Punkte",
        "text": "Punkte und Suchreihenfolge sind die Standardwerte von HoDoKu für jede Technik, die beide Programme kennen; HoDoKu ist das maßgebliche Programm zur Sudoku-Analyse. Ein Nackter Single kostet 4, ein X-Wing 140, ein Forcing Net 700. Der Löser von sudokUI kennt auch Techniken, die HoDoKu nicht hat, etwa WXYZ-Wing, Chute Remote Pair und 3D Medusa, mit Punkten nahe bei ihren engsten Verwandten; er nutzt die Death Blossom, die bei HoDoKu standardmäßig ausgeschaltet ist, und ihm fehlen die Franken-Fische mit Flossen von HoDoKu. Die HoDoKu-Bewertung folgt also der Skala und den Regeln von HoDoKu, ist aber bei vielen Sudokus nicht die Zahl, die HoDoKu selbst ausgibt, und manchmal auch nicht die Stufe."
      },
      {
        "title": "Warum die Zahl von der in HoDoKu abweichen kann",
        "text": "Die Bewertung zählt die Schritte des einen Wegs zusammen, den der Löser nimmt. Wo mehrere Schritte gleich viele Punkte wert sind, kann der Löser einen nehmen, der mehr bewirkt, etwa eine Schleife, die eine Ziffer setzt, statt einer, die nur Kandidaten streicht, und ein Schritt, der mehr bewirkt, kann den Weg verkürzen. Dasselbe Sudoku kann hier also niedriger bewertet werden als in HoDoKu selbst. Die angezeigte Bewertung folgt auch deiner Einstellung zur Eindeutigkeit: Sind die Eindeutigkeitstechniken ausgeschaltet, wird ein Sudoku ohne sie bewertet, so wie du es spielst."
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
    "description": "Sudoku-Meister fangen nie mit Kandidaten an: Sie suchen Singles, notieren nur sichere Paare und nehmen schwerere Strategien in fester Reihenfolge dazu. So übst du das.",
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
      "description": "Jeden Tag ein neues Sudoku, gleich für alle Spieler der Welt. Kostenlos, ohne Konto, ohne Werbung. Spiele das Sudoku des Tages und vergleiche Zeiten mit Freunden.",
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
      "description": "Gib ein beliebiges Sudoku ein und sieh, wie es Schritt für Schritt gelöst wird: jede Technik benannt, auf dem Spielfeld gezeigt und erklärt. Kostenlos, privat, offline.",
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
      "description": "sudokUI bewertet und erklärt Sudokus mit den Technikpunkten und der Suchreihenfolge von HoDoKu, in jedem Browser: Handy, Tablet, Mac oder PC. Ohne Installation, offline.",
      "h1": "HoDoKu-kompatible Bewertungen, in deinem Browser",
      "lead": "sudokUI bewertet und erklärt Sudokus so wie HoDoKu, ohne dass du etwas installieren musst. Es läuft in jedem Browser, auf Handy, Tablet oder Computer, und funktioniert auch offline weiter.",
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
            "sudokUI verwendet die Standardpunkte und die Suchreihenfolge von HoDoKu für jede Technik, die beide kennen, und bewertet ein Sudoku auf dieselbe Weise: Es löst das Sudoku bei jedem Schritt mit der ersten Technik, die funktioniert, und zählt die Punkte zusammen. Die Summe ist die HoDoKu-Bewertung.",
            "Auch die fünf Schwierigkeitsstufen sind die von HoDoKu, mit den Grenzen von HoDoKu: Leicht (800), Mittel (1.000), Schwer (1.600), Unfair (1.800) und Extrem ohne Grenze. Die Stufe eines Sudokus ist die höchste Stufe aller Techniken auf seinem Lösungsweg, angehoben, solange seine Bewertung über der Grenze liegt, wie in HoDoKu."
          ]
        },
        {
          "heading": "Wo sie sich unterscheiden",
          "paragraphs": [
            "sudokUI ist ein unabhängiges Projekt und steht in keiner Verbindung zu HoDoKu.",
            "Es ergänzt Techniken, die HoDoKu nicht hat, etwa WXYZ-Wing, Chute Remote Pair, 3D Medusa, Fireworks, Tridagon und Exocet, mit Punkten nahe bei ihren engsten Verwandten, lässt einige Techniken von HoDoKu weg, etwa Franken-Fische mit Flossen, Mutant- und Kraken-Fische, und nutzt die Death Blossom, die bei HoDoKu standardmäßig ausgeschaltet ist. Bei vielen Sudokus kommt etwas davon ins Spiel, und dann können der Lösungsweg, die Bewertung und manchmal auch die Stufe von denen in HoDoKu abweichen.",
            "Unter Neues Spiel gibt es außerdem zwei engere Untergruppen, die HoDoKu nicht hat: Anfänger, die Sudokus der Stufe Leicht mit einer Bewertung von 400 oder weniger, und Albtraum, die Sudokus der Stufe Extrem mit einer Bewertung über 3.000. Die Stufe eines Sudokus ist immer eine der fünf von HoDoKu."
          ]
        },
        {
          "heading": "Dasselbe Sudoku in beiden",
          "paragraphs": [
            "Ein Sudoku, das als 81 Zeichen geschrieben ist, funktioniert in beiden Programmen. Füge es in sudokUI unter Importieren ein, um seine Bewertung, seinen vollständigen Lösungsweg und jede Technik zu sehen, die in irgendeiner Position zur Verfügung steht."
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
        "eli12": "Vier leere Felder liegen an den Ecken eines Rechtecks, in zwei Zeilen, zwei Spalten und nur zwei Blöcken. Drei davon können nur eine 1 oder eine 2 sein. Wäre auch das vierte eine 1 oder eine 2, könntest du jede 1 und 2 an den vier Ecken tauschen, und das Sudoku würde immer noch aufgehen: zwei Antworten. Ein gutes Sudoku hat nur eine, also ist die vierte Ecke weder eine 1 noch eine 2.",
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
    "Free sudoku difficulty checker: paste any puzzle to see its level, from Easy to Extreme, and its HoDoKu rating, and save the gauge as a picture.": "Prüfe kostenlos die Schwierigkeit eines Sudokus: Füge eines ein, sieh seine Stufe von Leicht bis Extrem und seine HoDoKu-Bewertung, und speichere die Anzeige als Bild.",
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
  }
};

export default part;
