// French Learn section, part 3 of 3 while it is being translated: the glossary.
import type { LearnLocale } from '../learnLocale';

const part: Pick<LearnLocale, 'glossary'> = {
  "glossary": {
    "cell": {
      "term": "case",
      "aka": [
        "cellule"
      ],
      "definition": "L’une des 81 cases de la grille. Elle contient un chiffre donné, un chiffre que vous avez placé ou, tant qu’elle n’est pas résolue, des notes."
    },
    "row": {
      "term": "ligne",
      "aka": [],
      "definition": "Une rangée horizontale de neuf cases. Chaque chiffre de 1 à 9 apparaît exactement une fois dans chaque ligne."
    },
    "column": {
      "term": "colonne",
      "aka": [],
      "definition": "Une rangée verticale de neuf cases. Chaque chiffre de 1 à 9 apparaît exactement une fois dans chaque colonne."
    },
    "box": {
      "term": "bloc",
      "aka": [
        "région",
        "carré",
        "sous-grille"
      ],
      "definition": "L’un des neuf carrés de trois cases sur trois délimités par des traits épais. Chaque chiffre de 1 à 9 apparaît exactement une fois dans chaque bloc. Les blocs sont numérotés de 1 à 9 à partir du coin supérieur gauche, ligne par ligne."
    },
    "unit": {
      "term": "unité",
      "aka": [
        "groupe",
        "région",
        "zone"
      ],
      "definition": "Une ligne, une colonne ou un bloc, c’est-à-dire tout groupe de neuf cases qui doit contenir chaque chiffre de 1 à 9 exactement une fois. La grille compte 27 unités."
    },
    "line": {
      "term": "rangée",
      "aka": [],
      "definition": "Une ligne ou une colonne. Ce mot s’emploie quand une règle fonctionne de la même façon dans les deux sens."
    },
    "band": {
      "term": "bande",
      "aka": [],
      "definition": "Trois blocs côte à côte, qui couvrent trois lignes consécutives. La grille compte trois bandes : en haut, au milieu et en bas. À ne pas confondre avec un niveau de difficulté."
    },
    "stack": {
      "term": "pile",
      "aka": [
        "tour"
      ],
      "definition": "Trois blocs l’un au-dessus de l’autre, qui couvrent trois colonnes consécutives. La grille compte trois piles : à gauche, au milieu et à droite."
    },
    "chute": {
      "term": "bande ou pile",
      "aka": [
        "chute"
      ],
      "definition": "Une bande ou une pile, c’est-à-dire trois blocs alignés, avec les trois lignes ou colonnes qui les traversent."
    },
    "intersection": {
      "term": "intersection",
      "aka": [
        "mini-ligne",
        "mini-colonne"
      ],
      "definition": "Les trois cases qu’un bloc partage avec une ligne ou une colonne qui le croise. Les candidats verrouillés agissent sur des intersections, et un nœud groupé se trouve à l’intérieur de l’une d’elles."
    },
    "peer": {
      "term": "voisin",
      "aka": [
        "partenaire"
      ],
      "definition": "Une case qui partage une ligne, une colonne ou un bloc avec une autre case. Chaque case a 20 voisins, et aucun voisin ne peut contenir le même chiffre que la case elle-même."
    },
    "sees": {
      "term": "voit",
      "aka": [
        "se voient"
      ],
      "definition": "Deux cases se voient quand elles partagent une ligne, une colonne ou un bloc : elles ne peuvent donc pas contenir le même chiffre. Deux candidats d’un même chiffre se voient quand leurs cases se voient."
    },
    "digit": {
      "term": "chiffre",
      "aka": [
        "nombre",
        "numéro",
        "valeur"
      ],
      "definition": "L’un des neuf symboles de 1 à 9. Les chiffres sont des étiquettes, pas des quantités : aucun calcul n’intervient."
    },
    "given": {
      "term": "chiffre donné",
      "aka": [
        "donnée",
        "chiffre initial"
      ],
      "definition": "Un chiffre inscrit dans la grille dès le départ. Les chiffres donnés sont toujours justes et ne peuvent pas être modifiés."
    },
    "solution": {
      "term": "solution",
      "aka": [],
      "definition": "Une grille entièrement remplie qui conserve tous les chiffres donnés et respecte la règle dans les 27 unités."
    },
    "proper-puzzle": {
      "term": "grille valide",
      "aka": [
        "grille bien posée"
      ],
      "definition": "Une grille qui a exactement une solution. Les techniques d’unicité ne sont valables que pour les grilles valides."
    },
    "pencil-mark": {
      "term": "note",
      "aka": [
        "note au crayon",
        "annotation"
      ],
      "definition": "Un petit chiffre écrit dans une case comme aide-mémoire, en général pour retenir un candidat. sudokUI offre deux positions pour les notes : en coin et au centre."
    },
    "pencil-mark-grid": {
      "term": "grille des candidats",
      "aka": [
        "grille annotée",
        "PM"
      ],
      "definition": "La grille où sont inscrits tous les candidats de chaque case non résolue. La plupart des techniques au-delà des singletons se lisent sur cette grille."
    },
    "corner-mark": {
      "term": "note en coin",
      "aka": [
        "Coin"
      ],
      "definition": "Une note placée à l’endroit fixe de son chiffre dans une disposition de trois sur trois ; quand des notes au centre partagent la case, les notes en coin font le tour de son bord dans l’ordre des chiffres ou, si « Les notes en coin gardent leur place » est activé dans les Paramètres, se rangent sur deux rangs, chacune à sa propre place. Le coin est une position, pas une signification, même si la notation Snyder y va d’ordinaire."
    },
    "centre-mark": {
      "term": "note au centre",
      "aka": [
        "Centre",
        "note centrale"
      ],
      "definition": "Une note écrite au milieu de la case, l’endroit habituel pour la liste complète des candidats. Le bouton Vérifier lit les notes au centre comme les candidats restants de la case ; les indices et Analyser lisent indifféremment les notes en coin et au centre, dès que vous avez indiqué que vos notes sont vos candidats restants."
    },
    "snyder-notation": {
      "term": "notation Snyder",
      "aka": [
        "notes Snyder"
      ],
      "definition": "Une méthode de notation qui doit son nom à Thomas Snyder : dans chaque bloc, un chiffre n’est noté que s’il a exactement deux places possibles, bien que certains joueurs le notent aussi avec trois. Les notes sont partielles : une note absente ne signifie donc pas que le chiffre est éliminé."
    },
    "cell-name": {
      "term": "nom de case",
      "aka": [
        "notation r1c1"
      ],
      "definition": "L’adresse d’une case, écrite avec ses numéros de ligne et de colonne comptés depuis le coin supérieur gauche : r3c5 est la case de la ligne 3 et de la colonne 5. Certains joueurs regroupent des cases, si bien que r57c2 signifie r5c2 et r7c2 ; les indices de sudokUI nomment chaque case séparément."
    },
    "auto-candidates": {
      "term": "candidats automatiques",
      "aka": [
        "Candidats auto",
        "Auto"
      ],
      "definition": "Un outil de sudokUI, activé par le bouton Candidats auto, qui calcule les candidats de chaque case non résolue et les tient à jour. Une nouvelle partie commence avec l’outil désactivé ; une grille d’entraînement qui va droit à sa technique commence avec l’outil activé."
    },
    "check": {
      "term": "Vérifier",
      "aka": [],
      "definition": "Un bouton de sudokUI qui compare les chiffres que vous avez placés avec la solution et vérifie que chaque case annotée indique encore son vrai chiffre : parmi les candidats automatiques s’ils sont activés, sinon parmi vos notes au centre, et aussi parmi vos notes en coin dès que vous avez indiqué que vos notes sont vos candidats restants. Les erreurs sont teintées de rouge."
    },
    "steps": {
      "term": "Étapes",
      "aka": [],
      "definition": "La liste de sudokUI qui présente tout le chemin de résolution depuis le début de la grille, avec l’étape clé signalée. Cliquer sur une étape place la grille dans la position qui la précède immédiatement."
    },
    "candidate": {
      "term": "candidat",
      "aka": [
        "possibilité"
      ],
      "definition": "Un chiffre encore possible dans une case non résolue : aucun voisin de la case ne le contient, et aucune logique ne l’a exclu. La résolution retire des candidats jusqu’à ce qu’il n’en reste qu’un dans chaque case."
    },
    "placement": {
      "term": "placement",
      "aka": [],
      "definition": "Le fait d’écrire un chiffre dans une case comme sa valeur définitive. Un indice qui aboutit à un placement a prouvé que ce chiffre doit aller là."
    },
    "elimination": {
      "term": "élimination",
      "aka": [
        "exclusion"
      ],
      "definition": "Le retrait d’un candidat d’une case parce que la logique prouve que ce chiffre ne peut pas y aller. La plupart des techniques avancées aboutissent à des éliminations, pas à des placements."
    },
    "contradiction": {
      "term": "contradiction",
      "aka": [
        "conflit"
      ],
      "definition": "Un état qui enfreint les règles : une case sans candidat, un chiffre sans place dans une unité, ou le même chiffre deux fois dans une unité. Une hypothèse qui y mène est fausse."
    },
    "single": {
      "term": "singleton",
      "aka": [
        "single"
      ],
      "definition": "Un placement forcé parce qu’il ne reste qu’une possibilité : une case avec un seul candidat (singleton nu) ou un chiffre avec une seule case possible dans une unité (singleton caché)."
    },
    "full-house": {
      "term": "dernière case libre",
      "aka": [
        "Full House",
        "dernier chiffre"
      ],
      "definition": "Une unité où il ne reste qu’une case vide, qui doit recevoir le seul chiffre qui manque à l’unité. C’est le plus simple des singletons ; au sens strict, « dernier chiffre » désigne la dernière case vide de toute la grille."
    },
    "naked": {
      "term": "nu",
      "aka": [
        "nue"
      ],
      "definition": "Qualifie un motif trouvé dans les cases : N cases d’une unité ne contiennent que N candidats à elles toutes. Un singleton nu est une case avec un seul candidat ; une paire nue retire ses deux chiffres des autres cases de l’unité."
    },
    "hidden": {
      "term": "caché",
      "aka": [
        "cachée"
      ],
      "definition": "Qualifie un motif trouvé dans les chiffres : N chiffres d’une unité n’ont que N cases où aller. Un singleton caché est un chiffre qui n’a qu’une case possible ; une paire cachée retire tous les autres candidats de ses deux cases."
    },
    "subset": {
      "term": "sous-ensemble",
      "aka": [
        "paire",
        "triplet",
        "quadruplet"
      ],
      "definition": "N cases d’une unité qui doivent contenir N chiffres à elles toutes, trouvées sous forme de motif nu ou caché. Les tailles deux, trois et quatre s’appellent paire, triplet et quadruplet."
    },
    "locked-set": {
      "term": "ensemble verrouillé",
      "aka": [
        "sous-ensemble nu"
      ],
      "definition": "N cases non résolues d’une unité qui contiennent exactement N candidats à elles toutes. Ces chiffres doivent remplir ces cases, ils sont donc retirés de toutes les autres cases de l’unité. La paire verrouillée et le triplet verrouillé de HoDoKu sont le cas particulier où l’ensemble se trouve aussi dans une seule intersection."
    },
    "locked-candidates": {
      "term": "candidats verrouillés",
      "aka": [
        "réduction par intersection"
      ],
      "definition": "Un chiffre dont les cases possibles dans une unité se trouvent toutes dans son intersection avec une seconde unité. Le chiffre doit aller dans l’intersection, il est donc retiré du reste de la seconde unité."
    },
    "pointing": {
      "term": "pointage",
      "aka": [
        "candidats verrouillés type 1",
        "paire pointante",
        "triplet pointant"
      ],
      "definition": "Des candidats verrouillés qui partent d’un bloc : toutes les places d’un chiffre dans le bloc se trouvent dans une même ligne ou colonne, donc le chiffre est retiré du reste de cette ligne ou colonne."
    },
    "claiming": {
      "term": "réclamation",
      "aka": [
        "candidats verrouillés type 2",
        "réduction bloc/ligne"
      ],
      "definition": "Des candidats verrouillés qui partent d’une rangée : toutes les places d’un chiffre dans une ligne ou une colonne se trouvent dans un même bloc, donc le chiffre est retiré du reste de ce bloc."
    },
    "bivalue-cell": {
      "term": "case bivaluée",
      "aka": [],
      "definition": "Une case non résolue qui a exactement deux candidats. Exactement l’un d’eux est vrai, si bien que les deux sont reliés à la fois par un lien fort et par un lien faible."
    },
    "conjugate-pair": {
      "term": "paire conjuguée",
      "aka": [],
      "definition": "Les deux seuls candidats d’un chiffre dans une unité. Exactement l’un des deux est vrai : si l’un est faux, l’autre est vrai (lien fort), et si l’un est vrai, l’autre est faux (lien faible)."
    },
    "bilocation": {
      "term": "bilocation",
      "aka": [],
      "definition": "Un chiffre qui n’a plus que deux cases possibles dans une unité. Ces deux candidats forment une paire conjuguée."
    },
    "link": {
      "term": "lien",
      "aka": [],
      "definition": "Une relation logique entre deux candidats, ou entre des nœuds, qu’une chaîne peut utiliser. Les liens sont forts ou faibles, et un lien fort peut aussi servir de lien faible."
    },
    "strong-link": {
      "term": "lien fort",
      "aka": [
        "inférence forte"
      ],
      "definition": "Un lien entre les candidats A et B qui signifie que si A est faux, alors B est vrai : au moins l’un des deux est vrai. Les paires conjuguées et les cases bivaluées donnent des liens forts."
    },
    "weak-link": {
      "term": "lien faible",
      "aka": [
        "inférence faible"
      ],
      "definition": "Un lien entre les candidats A et B qui signifie que si A est vrai, alors B est faux : au plus l’un des deux est vrai. Deux candidats d’une même case, ou d’un même chiffre dans une même unité, sont reliés par un lien faible."
    },
    "inference": {
      "term": "inférence",
      "aka": [],
      "definition": "Un pas de raisonnement d’un candidat au suivant. Une inférence forte dit que si celui-ci est faux, celui-là est vrai ; une inférence faible dit que si celui-ci est vrai, celui-là est faux."
    },
    "chain": {
      "term": "chaîne",
      "aka": [],
      "definition": "Une suite de nœuds reliés par des liens, où chaque inférence mène à la suivante, de sorte qu’un état du premier nœud impose un état du dernier."
    },
    "node": {
      "term": "nœud",
      "aka": [],
      "definition": "Un élément d’une chaîne. C’est le plus souvent un seul candidat, c’est-à-dire un chiffre dans une case, mais ce peut aussi être un nœud groupé ou un ALS."
    },
    "aic": {
      "term": "AIC",
      "aka": [
        "chaîne d’inférences alternées",
        "alternating inference chain"
      ],
      "definition": "Une chaîne dont les liens alternent entre forts et faibles, et qui commence et finit par un lien fort. Au moins l’un de ses deux nœuds d’extrémité est vrai, donc tout candidat relié par un lien faible aux deux extrémités est éliminé."
    },
    "grouped-node": {
      "term": "nœud groupé",
      "aka": [
        "nœud de groupe"
      ],
      "definition": "Un nœud formé des deux ou trois candidats d’un chiffre à l’intérieur d’une même intersection. Il compte comme vrai dès que l’une de ses cases contient le chiffre."
    },
    "nice-loop": {
      "term": "Nice Loop",
      "aka": [
        "boucle"
      ],
      "definition": "Une chaîne de liens forts et faibles alternés qui se referme en boucle en revenant à son point de départ. La boucle est continue si l’alternance tient sur tout le tour, et discontinue si elle se rompt en un nœud."
    },
    "continuous-loop": {
      "term": "boucle continue",
      "aka": [
        "Nice Loop continu",
        "boucle AIC"
      ],
      "definition": "Un Nice Loop dont les liens alternent sans interruption. Chacun de ses liens, fort ou faible, a alors exactement une extrémité vraie, donc tout autre candidat relié par un lien faible aux deux extrémités de l’un de ses liens est éliminé."
    },
    "discontinuous-loop": {
      "term": "boucle discontinue",
      "aka": [
        "Nice Loop discontinu"
      ],
      "definition": "Un Nice Loop dont l’alternance se rompt en un nœud. Deux liens forts qui s’y rejoignent prouvent que ce candidat est vrai, et deux liens faibles qui s’y rejoignent prouvent qu’il est faux. Quand un lien fort sur un chiffre et un lien faible sur un autre se rejoignent dans une même case, le chiffre du lien faible y est faux."
    },
    "x-cycle": {
      "term": "X-Cycle",
      "aka": [
        "fishy cycle"
      ],
      "definition": "Un Nice Loop sur un seul chiffre : une chaîne fermée de liens forts et faibles entre les cases possibles de ce chiffre."
    },
    "x-chain": {
      "term": "chaîne X",
      "aka": [
        "X-Chain"
      ],
      "definition": "Une AIC sur un seul chiffre. Au moins une extrémité est vraie, donc le chiffre est retiré de toutes les cases qui voient les deux extrémités."
    },
    "xy-chain": {
      "term": "chaîne XY",
      "aka": [
        "XY-Chain"
      ],
      "definition": "Une AIC formée uniquement de cases bivaluées, reliées entre elles par des liens faibles sur un chiffre commun. Si les deux extrémités contiennent le chiffre Z, Z est retiré de toutes les cases qui voient les deux extrémités."
    },
    "remote-pair": {
      "term": "paire distante",
      "aka": [
        "Remote Pair"
      ],
      "definition": "Une chaîne XY d’un nombre pair de cases qui contiennent toutes les deux mêmes chiffres. Les deux chiffres sont retirés de toutes les cases qui voient les deux extrémités."
    },
    "colouring": {
      "term": "coloriage",
      "aka": [
        "coloriage simple",
        "Simple Colors",
        "coloration"
      ],
      "definition": "Donner deux couleurs aux candidats d’une grappe, de sorte que les extrémités de chaque paire conjuguée soient de couleurs différentes. Exactement une couleur est vraie partout : deux candidats d’une même couleur qui se voient rendent cette couleur fausse (color wrap), et un candidat extérieur qui voit les deux couleurs est éliminé (color trap)."
    },
    "multi-colouring": {
      "term": "coloriage multiple",
      "aka": [
        "Multi Colors"
      ],
      "definition": "Colorier deux grappes distinctes d’un même chiffre. Si une couleur d’une grappe voit les deux couleurs de l’autre, elle est fausse ; si une couleur de l’une et une couleur de l’autre se voient, un candidat qui voit les deux autres couleurs est éliminé."
    },
    "cluster": {
      "term": "grappe",
      "aka": [
        "cluster"
      ],
      "definition": "Un ensemble de candidats reliés entre eux par des paires conjuguées (et, dans Medusa 3D, par des cases bivaluées). Fixer l’un d’eux les fixe tous, c’est pourquoi une grappe peut être coloriée en deux couleurs."
    },
    "3d-medusa": {
      "term": "Medusa 3D",
      "aka": [
        "3D Medusa"
      ],
      "definition": "Un coloriage étendu à plusieurs chiffres, qui relie les candidats à la fois par des paires conjuguées et par des cases bivaluées. Ses règles étendent le color wrap et le color trap aux candidats d’une même case."
    },
    "forcing-chain": {
      "term": "chaîne forcée",
      "aka": [
        "Forcing Chain"
      ],
      "definition": "Une technique qui suit chaque cas d’une prémisse, par exemple chaque candidat d’une case, jusqu’à ses conséquences. Ce qui vaut dans tous les cas est vrai, et tout cas qui aboutit à une contradiction est faux."
    },
    "forcing-net": {
      "term": "réseau forcé",
      "aka": [
        "Forcing Net"
      ],
      "definition": "Une chaîne forcée dont le raisonnement peut se ramifier puis se rejoindre, si bien qu’une conclusion peut dépendre de plusieurs conclusions antérieures à la fois. C’est la dernière technique logique que sudokUI essaie avant la force brute."
    },
    "nishio": {
      "term": "Nishio",
      "aka": [
        "chaîne forcée Nishio",
        "Nishio Forcing Chain"
      ],
      "definition": "Le test d’un candidat : supposer qu’il est vrai et en suivre les conséquences. Si elles mènent à une contradiction, le candidat est faux et il est éliminé. Au sens strict, seul ce chiffre est suivi ; sudokUI suit les singletons de tous les chiffres."
    },
    "fish": {
      "term": "poisson",
      "aka": [
        "fish",
        "Squirmbag",
        "Whale",
        "Leviathan"
      ],
      "definition": "Un motif sur un chiffre : N ensembles de base dont les candidats pour ce chiffre se trouvent tous dans N ensembles de couverture. Tout candidat du chiffre situé dans les ensembles de couverture mais hors des ensembles de base est éliminé. Les tailles 2 à 7 sont le X-Wing, le Swordfish, le Jellyfish, le Squirmbag, le Whale et le Leviathan."
    },
    "x-wing": {
      "term": "X-Wing",
      "aka": [],
      "definition": "Le plus petit poisson : dans deux lignes (ou colonnes), un chiffre n’a de places que dans les deux mêmes colonnes (ou lignes), il est donc retiré du reste de celles-ci. Malgré son nom, c’est un poisson, pas un wing."
    },
    "swordfish": {
      "term": "Swordfish",
      "aka": [
        "espadon"
      ],
      "definition": "Un poisson de taille trois : dans trois rangées, un chiffre n’a de places que dans les trois mêmes rangées qui les croisent, il est donc retiré du reste de celles-ci."
    },
    "jellyfish": {
      "term": "Jellyfish",
      "aka": [
        "méduse"
      ],
      "definition": "Un poisson de taille quatre : dans quatre rangées, un chiffre n’a de places que dans les quatre mêmes rangées qui les croisent, il est donc retiré du reste de celles-ci."
    },
    "base-set": {
      "term": "ensemble de base",
      "aka": [
        "unité de base",
        "secteur de base"
      ],
      "definition": "L’une des N unités qui définissent un poisson. Aucun candidat du chiffre ne peut se trouver dans deux ensembles de base, même si les unités elles-mêmes peuvent se chevaucher ; un candidat qui s’y trouve quand même est traité comme un aileron interne. Chaque ensemble de base doit contenir le chiffre exactement une fois, ce qui fait N cases vraies en tout."
    },
    "cover-set": {
      "term": "ensemble de couverture",
      "aka": [
        "unité de couverture",
        "secteur de couverture"
      ],
      "definition": "L’une des N unités qui, ensemble, contiennent tous les candidats des ensembles de base d’un poisson. Les ensembles de base exigent N cases vraies et chaque ensemble de couverture n’en prend qu’une, donc les candidats de couverture situés hors des ensembles de base perdent le chiffre."
    },
    "fin": {
      "term": "aileron",
      "aka": [
        "aileron externe",
        "exo fin"
      ],
      "definition": "Un candidat de base d’un poisson qui se trouve hors de tout ensemble de couverture. Soit l’un des ailerons est vrai, soit le poisson simple tient, donc un poisson à aileron n’élimine, parmi les candidats de couverture hors des ensembles de base, que ceux qui voient aussi chaque aileron."
    },
    "finned-fish": {
      "term": "poisson à aileron",
      "aka": [
        "finned fish",
        "X-Wing à aileron",
        "Swordfish à aileron"
      ],
      "definition": "Un poisson avec un ou plusieurs ailerons. Ses éliminations sont celles du poisson simple qui voient aussi chaque aileron."
    },
    "endo-fin": {
      "term": "aileron interne",
      "aka": [
        "endo fin"
      ],
      "definition": "Un candidat de base qui se trouve dans deux ensembles de base, ce qui n’est possible que dans les poissons Franken et mutants. Il est traité comme un aileron, car s’il était vrai, les ensembles de base contiendraient moins de N cases vraies."
    },
    "cannibalism": {
      "term": "cannibalisme",
      "aka": [
        "poisson cannibale"
      ],
      "definition": "Un candidat de base qui se trouve dans deux ensembles de couverture est éliminé par son propre poisson, car s’il était vrai, un ensemble de couverture contiendrait le chiffre deux fois. Dans un poisson à aileron, il doit aussi voir chaque aileron."
    },
    "sashimi": {
      "term": "sashimi",
      "aka": [
        "poisson sashimi"
      ],
      "definition": "Un poisson à aileron qui ne serait pas un vrai poisson de sa taille sans ses ailerons, par exemple parce qu’un ensemble de base n’aurait plus qu’un candidat. Les éliminations suivent la même règle que pour tout poisson à aileron."
    },
    "franken-fish": {
      "term": "poisson Franken",
      "aka": [
        "Franken Fish"
      ],
      "definition": "Un poisson dans lequel des blocs sont admis parmi les ensembles de base ou de couverture. Hormis les blocs, un côté n’utilise que des lignes et l’autre que des colonnes."
    },
    "mutant-fish": {
      "term": "poisson mutant",
      "aka": [
        "Mutant Fish"
      ],
      "definition": "Un poisson dont les ensembles de base ou de couverture mélangent librement lignes, colonnes et blocs."
    },
    "kraken-fish": {
      "term": "poisson Kraken",
      "aka": [
        "Kraken Fish"
      ],
      "definition": "Un poisson à aileron combiné à des chaînes : un candidat est éliminé s’il est faux à la fois quand le poisson simple tient et quand n’importe lequel des ailerons est vrai."
    },
    "turbot-fish": {
      "term": "Turbot Fish",
      "aka": [],
      "definition": "Une chaîne sur un seul chiffre, faite de deux paires conjuguées reliées par un lien faible. Le chiffre est retiré de toutes les cases qui voient les deux extrémités libres. Le gratte-ciel et le cerf-volant en sont des cas particuliers."
    },
    "skyscraper": {
      "term": "gratte-ciel",
      "aka": [
        "Skyscraper"
      ],
      "definition": "Deux paires conjuguées parallèles d’un même chiffre, dans deux lignes ou deux colonnes, avec une extrémité de chacune dans la même rangée qui les croise. Le chiffre est retiré des cases qui voient les deux autres extrémités."
    },
    "two-string-kite": {
      "term": "cerf-volant",
      "aka": [
        "2-String Kite",
        "cerf-volant à deux fils"
      ],
      "definition": "Une paire conjuguée dans une ligne et une autre dans une colonne pour le même chiffre, avec une extrémité de chacune dans le même bloc. Le chiffre est retiré de la case qui voit les deux autres extrémités."
    },
    "empty-rectangle": {
      "term": "rectangle vide",
      "aka": [
        "Empty Rectangle",
        "ER"
      ],
      "definition": "Un bloc dont les candidats d’un chiffre se trouvent tous dans une ligne et une colonne du bloc, combiné à une paire conjuguée hors du bloc. Ensemble, ils agissent comme une chaîne qui retire le chiffre d’une case."
    },
    "wing": {
      "term": "wing",
      "aka": [],
      "definition": "Un petit motif, comme le XY-Wing, le XYZ-Wing, le WXYZ-Wing ou le W-Wing, qui prouve qu’un chiffre Z doit aller dans l’une de quelques cases. Z est retiré de toutes les cases qui les voient toutes. Le X-Wing est un poisson, pas un wing."
    },
    "pivot": {
      "term": "pivot",
      "aka": [
        "charnière"
      ],
      "definition": "La case centrale d’un XY-Wing ou d’un XYZ-Wing, qui voit les deux pinces. Dans un XY-Wing, elle contient XY ; dans un XYZ-Wing, elle contient XYZ, donc les éliminations doivent aussi la voir."
    },
    "pincer": {
      "term": "pince",
      "aka": [
        "case pince"
      ],
      "definition": "L’une des deux cases extérieures d’un XY-Wing ou d’un XYZ-Wing, qui voient chacune le pivot. Les pinces contiennent XZ et YZ."
    },
    "xy-wing": {
      "term": "XY-Wing",
      "aka": [
        "Y-Wing"
      ],
      "definition": "Un pivot bivalué XY qui voit deux pinces bivaluées XZ et YZ. Quelle que soit la valeur du pivot, l’une des pinces vaut Z, donc Z est retiré de toutes les cases qui voient les deux pinces."
    },
    "xyz-wing": {
      "term": "XYZ-Wing",
      "aka": [],
      "definition": "Un XY-Wing dont le pivot contient aussi Z. L’une des trois cases vaut Z, donc Z n’est retiré que des cases qui voient le pivot et les deux pinces."
    },
    "wxyz-wing": {
      "term": "WXYZ-Wing",
      "aka": [
        "bent quad"
      ],
      "definition": "Quatre cases qui contiennent quatre chiffres à elles toutes, où chaque chiffre sauf Z est restreint, c’est-à-dire que toutes ses places se voient. L’une des quatre doit alors valoir Z, donc Z est retiré de toutes les cases qui voient tous les Z parmi elles. sudokUI le trouve sous la forme d’une case bivaluée plus un ensemble de trois cases."
    },
    "w-wing": {
      "term": "W-Wing",
      "aka": [],
      "definition": "Deux cases bivaluées aux mêmes chiffres XZ, reliées par un lien fort sur X dont chaque extrémité voit l’une d’elles. L’une des deux cases vaut Z, donc Z est retiré de toutes les cases qui voient les deux."
    },
    "almost-locked-set": {
      "term": "ALS",
      "aka": [
        "ensemble presque verrouillé",
        "almost locked set"
      ],
      "definition": "N cases non résolues d’une unité qui contiennent exactement N+1 candidats à elles toutes. Si l’un de ces chiffres est retiré de toutes ces cases, elles deviennent un ensemble verrouillé des N chiffres restants. Une case bivaluée est le plus petit ALS."
    },
    "restricted-common-candidate": {
      "term": "candidat commun restreint",
      "aka": [
        "RCC",
        "restricted common"
      ],
      "definition": "Un chiffre commun à deux ALS, dont toutes les cases dans l’un voient toutes ses cases dans l’autre, aucune d’elles ne se trouvant dans une case que les deux ensembles partagent. Il peut être vrai dans au plus un ensemble, et un ensemble qui le perd devient un ensemble verrouillé."
    },
    "als-xz": {
      "term": "ALS-XZ",
      "aka": [],
      "definition": "Deux ALS reliés par un RCC X et qui partagent un autre chiffre Z. L’un des ensembles devient verrouillé, donc Z est retiré de toutes les cases qui voient tous les Z des deux. Avec deux RCC (doublement liés), les deux ensembles deviennent verrouillés."
    },
    "als-xy-wing": {
      "term": "ALS-XY-Wing",
      "aka": [],
      "definition": "Trois ALS A, B et C, où A et C partagent chacun un RCC différent avec B, et où A et C partagent un chiffre Z. Z est retiré de toutes les cases qui voient tous les Z de A et de C."
    },
    "death-blossom": {
      "term": "Death Blossom",
      "aka": [],
      "definition": "Une case tige dont chaque candidat est un RCC avec son propre ALS, les pétales. Quel que soit le candidat que prend la tige, un pétale devient verrouillé, donc un chiffre Z commun à tous les pétales est retiré des cases qui voient tous leurs Z."
    },
    "sue-de-coq": {
      "term": "Sue de Coq",
      "aka": [],
      "definition": "Deux ou trois cases d’une intersection dont les candidats se répartissent entre un ensemble dans le reste du bloc et un ensemble dans le reste de la rangée. Chaque partie est verrouillée, donc ses chiffres sont retirés du reste de son unité."
    },
    "template": {
      "term": "gabarit",
      "aka": [
        "template",
        "superposition de motifs",
        "Pattern Overlay",
        "POM"
      ],
      "definition": "Une façon complète, compatible avec la grille actuelle, de placer un chiffre dans les neuf lignes, colonnes et blocs. Un candidat qui ne figure dans aucun gabarit est éliminé, et une case qui figure dans tous les gabarits reçoit le chiffre."
    },
    "exocet": {
      "term": "Exocet",
      "aka": [
        "Junior Exocet",
        "JE"
      ],
      "definition": "Deux cases de base dans une intersection, avec trois ou quatre candidats à elles deux, et deux cases cibles dans les deux autres blocs de leur bande ou pile, qui ne les voient pas. Quand chaque chiffre de base est confiné à au plus deux rangées dans le reste de la bande ou pile, les cibles doivent prendre les deux mêmes chiffres que la base, donc les cibles perdent tout candidat que les cases de base n’ont pas."
    },
    "uniqueness": {
      "term": "unicité",
      "aka": [
        "technique d’unicité"
      ],
      "definition": "Le fait qu’une grille valide ait exactement une solution, utilisé comme argument de résolution. Tout candidat qui laisserait un motif mortel, et donc deux solutions, est faux."
    },
    "unique-solution": {
      "term": "solution unique",
      "aka": [],
      "definition": "La seule et unique façon de compléter une grille valide à partir de ses chiffres donnés. sudokUI vérifie que chaque grille qu’il génère, et chaque grille que vous importez ou saisissez, a exactement une solution."
    },
    "deadly-pattern": {
      "term": "motif mortel",
      "aka": [],
      "definition": "Un ensemble de cases sans chiffre donné, dont les chiffres pourraient être échangés entre eux sans enfreindre aucune règle. Cela signifierait deux solutions, donc la solution d’une grille valide ne contient jamais un tel motif."
    },
    "unique-rectangle": {
      "term": "rectangle unique",
      "aka": [
        "UR",
        "rectangle interdit",
        "test d’unicité"
      ],
      "definition": "Quatre cases sans chiffre donné, sur deux lignes, deux colonnes et deux blocs, qui partagent les deux mêmes candidats. Avec seulement ces deux chiffres dans les quatre cases, ce serait un motif mortel, donc au moins un candidat supplémentaire du rectangle est vrai."
    },
    "corner": {
      "term": "coin",
      "aka": [
        "coins"
      ],
      "definition": "L’une des quatre cases d’un motif en rectangle, là où ses deux lignes et ses deux colonnes se croisent. Dans un rectangle unique, deux coins ne contiennent que la paire, le plancher, et deux contiennent autre chose en plus, le toit."
    },
    "floor": {
      "term": "plancher",
      "aka": [
        "cases du plancher"
      ],
      "definition": "Les deux coins d’un rectangle unique qui ne contiennent que sa paire. Quoi qu’il arrive par ailleurs, ils ne pourront jamais valoir que ces deux chiffres, et c’est ce qui rend le rectangle dangereux ; les deux autres coins forment le toit."
    },
    "roof": {
      "term": "toit",
      "aka": [
        "cases du toit"
      ],
      "definition": "Les deux coins d’un rectangle unique qui contiennent un candidat en plus de sa paire. Au moins l’un de ces candidats supplémentaires doit être vrai, sinon les quatre coins formeraient un motif mortel, et chaque test d’unicité est une façon d’exploiter ce fait."
    },
    "extra-candidate": {
      "term": "candidat supplémentaire",
      "aka": [
        "extras",
        "candidats supplémentaires"
      ],
      "definition": "Dans un rectangle unique, un candidat d’un coin en plus de la paire du rectangle. Les candidats supplémentaires se trouvent dans le toit, et au moins l’un d’eux est vrai."
    },
    "hidden-rectangle": {
      "term": "rectangle caché",
      "aka": [
        "Hidden Rectangle",
        "HR"
      ],
      "definition": "Un rectangle unique repéré grâce à des paires conjuguées sur ses deux chiffres plutôt que grâce à des cases bivaluées. Il retire l’un des deux chiffres du coin opposé aux paires conjuguées."
    },
    "avoidable-rectangle": {
      "term": "rectangle évitable",
      "aka": [
        "Avoidable Rectangle",
        "AR"
      ],
      "definition": "Un rectangle dont certaines cases sont déjà résolues par vous, sans être des chiffres donnés, et dont les autres pourraient compléter un motif mortel. Le candidat qui le compléterait est faux."
    },
    "bug": {
      "term": "BUG",
      "aka": [
        "bivalue universal grave"
      ],
      "definition": "Un état où chaque case non résolue a exactement deux candidats et où chaque candidat apparaît exactement deux fois dans chacune de ses unités. Un tel état n’a aucune solution ou en a plusieurs, donc une grille valide ne peut jamais l’atteindre."
    },
    "bug-plus-one": {
      "term": "BUG+1",
      "aka": [],
      "definition": "Un BUG avec un candidat supplémentaire dans une case. Ce candidat, celui qui apparaît trois fois dans ses unités, doit être vrai."
    },
    "technique": {
      "term": "technique",
      "aka": [
        "stratégie"
      ],
      "definition": "Un schéma logique qui porte un nom et justifie un placement ou une élimination, comme un singleton caché ou un X-Wing. Chaque technique a des points qui comptent dans la difficulté HoDoKu."
    },
    "technique-score": {
      "term": "points de technique",
      "aka": [
        "points d’étape"
      ],
      "definition": "Le nombre fixe de points qu’une technique ajoute à chaque utilisation. sudokUI utilise les points par défaut de HoDoKu, de 4 pour un singleton nu jusqu’à 10 000 pour la force brute, et fixe les points des techniques absentes de HoDoKu à côté de ceux de leurs plus proches parentes."
    },
    "solve-path": {
      "term": "chemin de résolution",
      "aka": [
        "chemin de solution"
      ],
      "definition": "La liste ordonnée des étapes qui résolvent une grille. sudokUI la construit en essayant les techniques dans un ordre fixe, à peu près de la plus facile à la plus difficile, et en retenant à chaque étape la première qui fonctionne ; il l’affiche sous Étapes."
    },
    "crux": {
      "term": "étape clé",
      "aka": [
        "étape la plus difficile"
      ],
      "definition": "L’étape la plus coûteuse du chemin de résolution : celle dont la technique vaut le plus de points, ou la première d’entre elles en cas d’égalité. sudokUI la signale dans la liste Étapes."
    },
    "rating": {
      "term": "difficulté HoDoKu",
      "aka": [
        "difficulté",
        "difficulté de la grille"
      ],
      "definition": "La difficulté d’une grille exprimée par un nombre, appelée difficulté HoDoKu : la somme des points de technique de toutes les étapes du chemin de résolution. Les points et l’ordre de résolution suivent HoDoKu, mais le solveur de sudokUI connaît des techniques que HoDoKu ignore, si bien que sur beaucoup de grilles le nombre diffère de celui que donne HoDoKu lui-même."
    },
    "difficulty-band": {
      "term": "niveau de difficulté",
      "aka": [
        "niveau"
      ],
      "definition": "L’un des cinq niveaux de HoDoKu : Facile, Moyen, Difficile, Diabolique et Extrême. Le niveau d’une grille est le plus haut niveau des techniques de son chemin de résolution, relevé d’un niveau à la fois tant que son total de points dépasse la limite du niveau : 800, 1 000, 1 600 et 1 800, comme dans HoDoKu. Nouvelle partie propose aussi Débutant, les grilles Facile à 400 points ou moins, et Cauchemar, les grilles Extrême au-delà de 3 000 points."
    },
    "brute-force": {
      "term": "force brute",
      "aka": [
        "essai-erreur",
        "retour sur trace",
        "backtracking"
      ],
      "definition": "La résolution par essais et erreurs : essayer un chiffre, continuer, et revenir en arrière quand une contradiction apparaît. Dans sudokUI, elle vérifie qu’une grille a une solution unique, et c’est le dernier recours du solveur, à 10 000 points."
    },
    "hodoku": {
      "term": "HoDoKu",
      "aka": [],
      "definition": "Un programme de sudoku gratuit et libre (GPLv3) écrit en Java par Bernhard Hobiger, connu pour son solveur, son guide des techniques et ses points de difficulté. sudokUI lui emprunte les points des techniques, l’ordre de résolution et les cinq niveaux de difficulté ; son solveur connaît aussi des techniques que HoDoKu ignore, si bien que sa difficulté HoDoKu suit l’échelle de HoDoKu sans toujours donner le nombre de HoDoKu."
    }
  }
};

export default part;
