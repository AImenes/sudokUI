// French Learn section, part 2 of 3 while it is being translated: the
// families, the bands, the rating, How to solve, the landing pages, the
// glossary's groups, the Intuition guide and the interface strings.
import type { LearnLocale } from '../learnLocale';
import { COUNTS } from '../landing';
import { levels, categoryLabels } from './names.fr';

const part: Pick<LearnLocale, 'categories' | 'levels' | 'bandLeads' | 'bandNotes' | 'rating' | 'method' | 'landings' | 'glossaryGroups' | 'intuition' | 'strings'> = {
  "categories": {
    "Singles": {
      "label": categoryLabels["Singles"],
      "note": "La base de toute résolution : une case qui n’admet qu’un seul chiffre, ou un chiffre qui n’a qu’une seule case possible."
    },
    "Intersections": {
      "label": categoryLabels["Intersections"],
      "note": "Là où un bloc croise une ligne ou une colonne : quand les candidats d’un chiffre sont confinés au croisement, ils l’éliminent du reste de l’autre unité."
    },
    "Subsets": {
      "label": categoryLabels["Subsets"],
      "note": "N cases qui, à elles toutes, ne peuvent contenir que N chiffres y verrouillent ces chiffres, que ce soit à découvert ou de façon cachée."
    },
    "Basic Fish": {
      "label": categoryLabels["Basic Fish"],
      "note": "Un chiffre dont les places dans N lignes tombent dans les mêmes N colonnes (ou l’inverse), ce qui l’élimine du reste de ces rangées."
    },
    "Finned Fish": {
      "label": categoryLabels["Finned Fish"],
      "note": "Un poisson avec des candidats supplémentaires : l’aileron. Il fonctionne toujours, mais seulement sur les cases qui voient aussi l’aileron."
    },
    "Complex Fish": {
      "label": categoryLabels["Complex Fish"],
      "note": "Des poissons qui utilisent des blocs en plus des lignes et des colonnes."
    },
    "Single Digit Patterns": {
      "label": categoryLabels["Single Digit Patterns"],
      "note": "De courtes chaînes sur un seul chiffre, formées de deux liens forts reliés par un lien faible."
    },
    "Wings": {
      "label": categoryLabels["Wings"],
      "note": "Quelques cases dont les candidats garantissent que l’une d’elles contient un chiffre précis, si bien que toute case qui les voit toutes perd ce chiffre."
    },
    "Uniqueness": {
      "label": categoryLabels["Uniqueness"],
      "note": "Des motifs qui donneraient deux solutions à la grille, et qui ne peuvent donc pas apparaître dans une grille qui en a exactement une. Certains joueurs les laissent de côté, car ils reposent sur l’unicité de la solution ; un paramètre les exclut des indices."
    },
    "Chains and Loops": {
      "label": categoryLabels["Chains and Loops"],
      "note": "Des inférences transmises le long de liens forts et faibles jusqu’à ce que les deux extrémités permettent de conclure."
    },
    "Coloring": {
      "label": categoryLabels["Coloring"],
      "note": "Les candidats reliés par des liens forts reçoivent deux couleurs : une couleur est entièrement vraie, l’autre entièrement fausse."
    },
    "Almost Locked Sets": {
      "label": categoryLabels["Almost Locked Sets"],
      "note": "Des groupes de cases à un candidat près d’être verrouillés, que l’on fait jouer les uns contre les autres."
    },
    "Miscellaneous": {
      "label": categoryLabels["Miscellaneous"],
      "note": "Des motifs rares qui n’entrent dans aucune autre famille."
    },
    "Last Resort": {
      "label": categoryLabels["Last Resort"],
      "note": "Des méthodes par essai, pour les positions où il ne reste plus aucun motif à repérer."
    }
  },
  "levels": levels,
  "bandLeads": {
    "Beginner": "Un début en douceur",
    "Easy": "Tranquille",
    "Medium": "Les notes aident",
    "Hard": "Une astuce ou plusieurs",
    "Unfair": "Pour experts",
    "Extreme": "Pour experts, et long",
    "Nightmare": "Le plus difficile qui soit"
  },
  "bandNotes": {
    "Beginner": "dernières cases libres et singletons faciles",
    "Easy": "singletons seulement",
    "Medium": "candidats verrouillés et sous-ensembles",
    "Hard": "poissons, wings, cerfs-volants et rectangles uniques",
    "Unfair": "chaînes, ALS et poissons à aileron",
    "Extreme": "longues chaînes, coloriage et réseaux",
    "Nightmare": "réseaux forcés et Exocet"
  },
  "rating": {
    "summary": "sudokUI évalue une grille en la résolvant comme le ferait une personne. À chaque étape, il prend la technique la plus facile qui fait avancer et ajoute les points de cette technique. Le total est la difficulté HoDoKu.",
    "points": [
      {
        "title": "La technique la plus facile d’abord",
        "text": "Les techniques sont essayées dans un ordre fixe, des singletons aux réseaux forcés, et la première qui fonctionne est appliquée. La difficulté mesure donc un chemin construit avec les étapes les plus faciles disponibles, et non le chemin le plus astucieux."
      },
      {
        "title": "Des points compatibles avec HoDoKu",
        "text": "Les points et l’ordre de recherche sont ceux de HoDoKu par défaut pour toutes les techniques que les deux partagent ; HoDoKu est l’analyseur de sudoku de référence. Un singleton nu coûte 4, un X-Wing 140, un réseau forcé 700. Le solveur de sudokUI connaît aussi des techniques que HoDoKu n’a pas, comme le WXYZ-Wing, la Chute Remote Pair et la Medusa 3D, notées à côté de leurs plus proches parentes ; il utilise le Death Blossom, que HoDoKu désactive par défaut, et n’a pas les poissons Franken à aileron de HoDoKu. La difficulté HoDoKu suit donc l’échelle et les règles de HoDoKu, mais sur beaucoup de grilles ce n’est pas la valeur que donne HoDoKu lui-même, et parfois pas le niveau non plus."
      },
      {
        "title": "Pourquoi la valeur peut différer de celle de HoDoKu",
        "text": "La difficulté additionne les étapes de l’unique chemin que suit le solveur. Quand plusieurs étapes valent les mêmes points, le solveur peut prendre celle qui en fait davantage, comme une boucle qui place un chiffre plutôt qu’une boucle qui ne fait qu’éliminer des candidats, et une étape qui en fait davantage peut raccourcir le chemin. La même grille peut donc avoir ici une difficulté plus basse que dans HoDoKu lui-même. La difficulté affichée suit aussi votre paramètre d’unicité : avec les techniques d’unicité désactivées, une grille est évaluée sans elles, comme vous la jouez."
      },
      {
        "title": "Les cinq niveaux de HoDoKu",
        "text": "Le niveau est fixé comme le fait HoDoKu. Il part du niveau de la technique la plus difficile du chemin de résolution, puis monte d’un niveau à la fois tant que le total dépasse la limite du niveau : 800 pour Facile, 1 000 pour Moyen, 1 600 pour Difficile et 1 800 pour Diabolique. Extrême n’a pas de limite. Un chemin de résolution avec un X-Wing rend une grille au moins Difficile, et un total de plus de 1 800 la rend Extrême."
      },
      {
        "title": "Débutant et Cauchemar",
        "text": "Nouvelle partie propose aussi deux choix plus resserrés : Débutant, les grilles de niveau Facile d’une difficulté de 400 ou moins, et Cauchemar, les grilles de niveau Extrême d’une difficulté de plus de 3 000. Ils déterminent les grilles que vous recevez ; le niveau qu’affiche une grille reste l’un des cinq."
      },
      {
        "title": "Évaluez n’importe quelle grille",
        "text": "Importez une grille de 81 caractères ou saisissez-la à la main. sudokUI vérifie d’abord qu’elle a exactement une solution, puis l’évalue avant que vous ne jouiez."
      }
    ],
    "solveTimeNote": "Des repères approximatifs, tirés des temps typiques que rapportent les joueurs en ligne, répartis comme se répartissent les temps de résolution : la plupart près du milieu, une longue traîne derrière. Le seuil Classe mondiale est fixé par des joueurs de championnat. Écrire vos propres notes prend plus de temps que les candidats automatiques, et le papier plus encore, si bien que chaque façon de résoudre a son propre tableau. Les grilles Débutant et Cauchemar ont leurs propres lignes dans le tableau, donc les lignes Facile et Extrême concernent le reste de ces niveaux. Une grille en haut de son niveau prend plus de temps qu’une grille en bas.",
    "modes": {
      "auto": "avec candidats automatiques",
      "marks": "avec vos propres notes",
      "paper": "sur papier"
    }
  },
  "method": {
    "name": "Comment résolvent les meilleurs",
    "title": "Comment résoudre un sudoku comme les champions | sudokUI",
    "description": "Les champions de sudoku ne commencent jamais par les candidats : singletons d’abord, seules les paires sûres notées, puis un ordre fixe. Comment s’y entraîner.",
    "h1": "Comment résolvent les meilleurs joueurs de sudoku",
    "lead": "Les joueurs les plus rapides n’écrivent presque rien. Ils balaient la grille, ne notent que ce qui est certain, et ne recourent aux notes et aux techniques plus difficiles que lorsque la grille les y oblige. L’ordre dans lequel ils travaillent est celui qu’enseigne sudokUI.",
    "sections": [
      {
        "heading": "Commencez sans rien écrire",
        "paragraphs": [
          "Un joueur de compétition place les dix premiers chiffres avant qu’un débutant ait fini d’écrire les candidats. Il prend un chiffre à la fois et balaie la grille à sa recherche : partout où les lignes et les colonnes qui le contiennent déjà ne laissent qu’une case libre dans un bloc, c’est un singleton caché, et le chiffre y va. Puis le chiffre suivant. Ce balayage croisé trouve à lui seul l’essentiel d’une grille facile, et il fonctionne sur papier, sur un téléphone, partout.",
          "Une grille de candidats complète est tout le contraire. Elle demande des minutes d’écriture, elle cache les quelques notes qui comptent parmi des dizaines qui ne comptent pas, et chaque placement oblige à effacer. Les meilleurs joueurs ne commencent jamais par là.",
          "Un placement n’est pas la fin d’un balayage, mais le début d’un balayage plus petit. Chaque chiffre placé change sa ligne, sa colonne et son bloc, alors le joueur rapide regarde d’abord là : ce chiffre est-il maintenant un singleton dans un bloc voisin, et la case qu’il vient de remplir a-t-elle laissé un singleton quelque part dans ses rangées ? C’est seulement ensuite que le balayage reprend avec le chiffre suivant. C’est un passage complet de 1 à 9 sans aucun placement qui signale que les singletons sont épuisés, et pas avant."
        ]
      },
      {
        "heading": "Ne notez que les paires : la notation Snyder",
        "paragraphs": [
          "Quand il ne reste à un chiffre que deux places dans un bloc, exactement deux et pas plus, les joueurs l’écrivent en petit dans le coin des deux cases. Rien d’autre n’est noté. Ces paires en coin, nommées d’après le champion Thomas Snyder qui a rendu l’habitude célèbre, sont la matière première de l’étape suivante : deux notes en coin sur une même ligne d’un bloc forment une paire pointante, deux chiffres qui partagent les deux mêmes cases forment une paire cachée, et deux blocs dont les paires s’alignent sont le début d’un X-Wing.",
          "Dans sudokUI, le mode Coin est fait pour cela : les notes sont liées à leur chiffre, la paire reste visible quand la case est sélectionnée, et les indices raisonnent à partir de vos notes plutôt que d’une grille de candidats que vous n’avez jamais écrite."
        ]
      },
      {
        "heading": "L’ordre que demande la grille",
        "paragraphs": [
          "D’abord les singletons, jusqu’à ce qu’il n’en reste plus. Puis les paires de bloc, pointage et réclamation, qui ne coûtent rien une fois les notes en coin posées. Puis les paires et triplets nus et cachés dans les rangées. Ce n’est que lorsque tout cela est épuisé que les meilleurs joueurs remplissent les candidats restants, et ils les remplissent pour toute la grille d’un coup, jamais case par case.",
          "Une fois les candidats en place, la recherche s’élargit : X-Wing, gratte-ciel et cerfs-volants sur un chiffre, puis XY-Wing et W-Wing sur des cases bivaluées, puis les chaînes. C’est le même ordre que suit le solveur de sudokUI quand il évalue une grille, et c’est pourquoi le guide des techniques est trié ainsi et pourquoi un indice nomme la technique la plus facile qui fonctionne, jamais une plus difficile.",
          "L’ordre est une échelle qu’on gravit depuis le bas à chaque fois, pas une séquence parcourue une seule fois. Après chaque succès sur un barreau plus haut (une paire pointante, une paire cachée, un X-Wing), revenez directement aux singletons : une élimination libère souvent un singleton, et ce singleton en libère trois autres. Personne ne continue à chercher des X-Wing tant qu’un singleton est disponible. Le solveur fait de même : il repart de la technique la plus facile après chaque étape."
        ]
      },
      {
        "heading": "Grilles expertes : les candidats, puis les liens",
        "paragraphs": [
          "Sur les grilles que publient les sites pour experts, l’ouverture est la même, mais courte : les singletons s’épuisent vite. Ensuite, les joueurs les plus forts pensent en liens plutôt qu’en motifs nommés. Un chiffre qui a deux places dans une unité est un lien fort ; une case bivaluée est un lien fort entre deux chiffres. Les chaînes de liens forts et faibles prouvent des éliminations, et les techniques nommées, du X-Wing jusqu’à la chaîne d’inférences alternées, sont toutes des cas particuliers d’une même chaîne. Le coloriage est la même idée, avec de la peinture à la place des flèches.",
          "Les motifs d’unicité sont l’autre raccourci des experts : une grille publiée a une seule solution, donc toute disposition qui en permettrait deux est interdite, et la famille du rectangle unique en tire des éliminations en quelques secondes."
        ]
      },
      {
        "heading": "La vitesse, c’est la reconnaissance",
        "paragraphs": [
          "À une difficulté donnée, le joueur le plus rapide n’est pas celui qui écrit le plus vite, mais celui qui voit le motif en premier. Les champions disent voir un X-Wing comme un lecteur voit un mot, sans l’épeler. Cela vient de la répétition sur ce motif précis, et c’est à cela que sert le mode entraînement : choisissez une technique, recevez une grille qui en a besoin sans rien de plus difficile en travers du chemin, et trouvez le motif comme tout prochain coup, encore et encore.",
          "Deux habitudes font baisser les temps. Ne défaites pas un bon travail en remplissant les candidats trop tôt, et ne cherchez pas une technique difficile tant qu’une facile est encore disponible. Dans le guide, le tri « Les plus utiles à apprendre » montre quelles techniques rapportent le plus à l’entraînement : celles dont on a souvent besoin, pondérées par ce qu’elles coûtent."
        ]
      },
      {
        "heading": "Comment s’entraîner ici",
        "paragraphs": [
          "Les nouvelles parties commencent avec les candidats automatiques désactivés, comme commencerait un champion ; l’exception est une grille d’entraînement qui saute directement à sa technique. Utilisez les notes en coin pour les paires Snyder et laissez le reste vide. Quand vous êtes bloqué, Analyser montre toutes les techniques qui fonctionnent dans la position exacte avec vos propres notes, et vous apprenez ainsi ce que vous avez manqué plutôt que ce qu’aurait montré une grille de candidats. Analyser compte comme une aide, comme tout le reste du cadre Aides : terminez sans rien en utiliser et la partie compte comme une résolution sans aide."
        ]
      }
    ]
  },
  "landings": {
    "/daily-sudoku/": {
      "name": "Sudoku du jour",
      "title": "Sudoku du jour gratuit : la même grille pour tous | sudokUI",
      "description": "Un nouveau sudoku chaque jour, le même pour tous les joueurs du monde. Gratuit, sans compte ni pub. Jouez la grille du jour et comparez vos temps entre amis.",
      "h1": "Sudoku du jour",
      "lead": "Une nouvelle grille de sudoku chaque jour, identique pour tous les joueurs du monde. Résolvez-la, puis comparez vos temps avec des amis qui ont joué exactement la même grille.",
      "sections": [
        {
          "heading": "Comment ça marche",
          "paragraphs": [
            "Une grille est publiée pour chaque jour, la même pour tout le monde, sans aucun compte. Une nouvelle s’ouvre à minuit, à votre heure locale. Quand vous avez terminé, vous pouvez envoyer votre temps et voir où vous vous situez par rapport à tous ceux qui l’ont jouée : combien l’ont résolue, la médiane, et la part des joueurs que vous avez devancés."
          ]
        },
        {
          "heading": "Quelle est sa difficulté ?",
          "paragraphs": [
            "La grille du jour est généralement de niveau Moyen ou Difficile. Son niveau et sa difficulté HoDoKu s’affichent dans la barre du haut, comme pour toute autre grille."
          ]
        },
        {
          "heading": "Une course équitable",
          "paragraphs": [
            "La grille du jour commence avec les candidats automatiques désactivés pour tout le monde. Terminez sans rien utiliser du cadre Aides, comme les indices, les vérifications ou les candidats automatiques, et la partie compte comme une résolution sans aide.",
            "Quand vous avez terminé, Défier un ami ouvre le menu de partage de votre téléphone ou de votre tablette avec un message contenant votre temps et un lien vers la grille du jour ; sur un ordinateur, ou là où il n’y a pas de menu de partage, le message est copié pour que vous le colliez."
          ]
        }
      ],
      "cta": "Jouer la grille du jour",
      "related": [
        "Comment fonctionne la difficulté HoDoKu",
        "Toutes les techniques expliquées"
      ]
    },
    "/sudoku-solver/": {
      "name": "Solveur de sudoku",
      "title": "Solveur de sudoku qui explique chaque étape | sudokUI",
      "description": "Entrez une grille de sudoku et voyez-la résolue étape par étape : chaque technique nommée, dessinée sur la grille et expliquée. Gratuit, privé, hors ligne.",
      "h1": "Un solveur de sudoku qui explique chaque étape",
      "lead": "Entrez n’importe quelle grille et sudokUI la résout comme le ferait une personne : une technique nommée à la fois, dessinée sur la grille et expliquée avec des mots.",
      "sections": [
        {
          "heading": "Entrez votre grille",
          "paragraphs": [
            "Choisissez Importer et collez la grille sous forme de 81 caractères (des chiffres, avec des points ou des zéros pour les cases vides), ou choisissez Nouveau, puis Grille personnalisée, et saisissez les chiffres donnés sur la grille. sudokUI vérifie que la grille a exactement une solution avant de commencer."
          ]
        },
        {
          "heading": "Voyez tout le chemin de résolution",
          "paragraphs": [
            "Étapes liste chaque étape d’une solution complète, la technique la plus facile d’abord, et marque l’étape la plus coûteuse comme étape clé. Cliquez sur une étape pour ramener la grille à la position juste avant elle."
          ]
        },
        {
          "heading": "Ou avancez étape par étape",
          "paragraphs": [
            "Indice nomme d’abord la technique suivante, puis la montre sur la grille avec une explication, puis l’applique si vous le voulez. Analyser liste toutes les techniques qui fonctionnent dans la position actuelle, pas seulement la plus facile, et Vérifier signale les chiffres erronés."
          ]
        },
        {
          "heading": `${COUNTS.implemented} techniques, vérifiées automatiquement`,
          "paragraphs": [
            `Le solveur connaît ${COUNTS.implemented} techniques, du singleton nu à l’Exocet et aux réseaux forcés. Chaque indice est vérifié par rapport à la vraie solution de la grille avant d’être affiché.`
          ]
        },
        {
          "heading": "Privé et hors ligne",
          "paragraphs": [
            "Tout se passe sur votre appareil. Pas de compte, pas de publicité, aucun envoi de données, et l’application continue de fonctionner sans connexion une fois chargée."
          ]
        }
      ],
      "cta": "Ouvrir le solveur",
      "puzzleBox": "Résoudre cette grille",
      "related": [
        "Toutes les techniques expliquées",
        "Comment fonctionne la difficulté HoDoKu"
      ]
    },
    "/hodoku/": {
      "name": "HoDoKu",
      "title": "Difficulté HoDoKu d’un sudoku, en ligne et gratuit | sudokUI",
      "description": "sudokUI évalue et explique les sudokus avec les points et l’ordre de HoDoKu, dans le navigateur : téléphone, tablette, Mac ou PC. Rien à installer, hors ligne.",
      "h1": "Une difficulté compatible HoDoKu, dans votre navigateur",
      "lead": "sudokUI évalue et explique les sudokus comme le fait HoDoKu, sans rien à installer. Il fonctionne dans n’importe quel navigateur, sur téléphone, tablette ou ordinateur, et continue de fonctionner hors ligne.",
      "sections": [
        {
          "heading": "Ce qu’est HoDoKu",
          "paragraphs": [
            "HoDoKu est un générateur, solveur, entraîneur et analyseur de sudoku gratuit, créé par Bernhard Hobiger, écrit en Java et publié sous licence GPLv3. Son catalogue de techniques et ses points sont devenus une référence commune pour évaluer la difficulté d’un sudoku. La dernière version, la 2.2, date de 2012."
          ]
        },
        {
          "heading": "Ce que sudokUI partage avec lui",
          "paragraphs": [
            "sudokUI reprend les points par défaut et l’ordre de recherche de HoDoKu pour toutes les techniques que les deux partagent, et évalue une grille de la même façon : la résoudre en prenant à chaque étape la première technique qui fonctionne, et additionner les points. Le total est la difficulté HoDoKu.",
            "Les cinq niveaux de difficulté sont aussi ceux de HoDoKu, avec les limites de HoDoKu : Facile (800), Moyen (1 000), Difficile (1 600), Diabolique (1 800) et Extrême, sans limite. Le niveau d’une grille est le plus haut niveau des techniques de son chemin de résolution, relevé tant que sa difficulté dépasse la limite, comme dans HoDoKu."
          ]
        },
        {
          "heading": "Où ils diffèrent",
          "paragraphs": [
            "sudokUI est un projet indépendant, sans lien avec HoDoKu.",
            "Il ajoute des techniques que HoDoKu n’a pas, comme le WXYZ-Wing, la Chute Remote Pair, la Medusa 3D, Fireworks, Tridagon et l’Exocet, notées à côté de leurs plus proches parentes ; il laisse de côté quelques-unes de celles de HoDoKu, comme les poissons Franken à aileron, Mutant et Kraken ; et il utilise le Death Blossom, que HoDoKu désactive par défaut. Sur beaucoup de grilles, l’une d’elles entre en jeu, et le chemin de résolution, la difficulté et parfois le niveau peuvent alors différer de ceux de HoDoKu.",
            "Nouvelle partie propose aussi deux choix plus resserrés que HoDoKu n’a pas : Débutant, les grilles de niveau Facile d’une difficulté de 400 ou moins, et Cauchemar, les grilles de niveau Extrême d’une difficulté de plus de 3 000. Le niveau d’une grille est toujours l’un des cinq de HoDoKu."
          ]
        },
        {
          "heading": "La même grille dans les deux",
          "paragraphs": [
            "Une grille écrite sous forme de 81 caractères fonctionne dans les deux programmes. Collez-la dans la fenêtre Importer de sudokUI pour voir sa difficulté, son chemin de résolution complet et toutes les techniques disponibles dans n’importe quelle position."
          ]
        }
      ],
      "cta": "Ouvrir sudokUI",
      "related": [
        "Comment fonctionne la difficulté HoDoKu",
        "Points de chaque technique",
        "Le site de HoDoKu"
      ]
    }
  },
  "glossaryGroups": {
    "The board": "La grille",
    "Notation": "Notation",
    "Basic logic": "Logique de base",
    "Links and chains": "Liens et chaînes",
    "Fish": "Poissons",
    "Wings and other patterns": "Wings et autres motifs",
    "Uniqueness": "Unicité",
    "Solving and rating": "Résolution et difficulté"
  },
  "intuition": {
    "lead": "Le catalogue de sudokUI nomme 80 techniques. Sous elles se trouvent trois idées et une promesse que fait la grille. Apprenez les idées et chaque nom devient une nouvelle forme de quelque chose que vous connaissez déjà. Chaque idée est expliquée deux fois ici : une fois rigoureusement, et une fois comme vous l’expliqueriez à un enfant de 12 ans.",
    "parts": {
      "rule": {
        "nav": "La règle",
        "heading": "L’unique règle",
        "intro": "Chaque ligne, chaque colonne et chaque bloc contient chaque chiffre exactement une fois. Tout le reste découle de cette phrase."
      },
      "locked": {
        "nav": "Ensembles verrouillés",
        "heading": "Ensembles verrouillés : ce qui doit tenir",
        "intro": "Le premier moteur. Quand des éléments doivent tenir dans exactement autant de places, ils remplissent ces places entièrement, et rien d’autre ne peut y aller."
      },
      "almost": {
        "nav": "Presque verrouillés",
        "heading": "Presque verrouillé : un de trop",
        "intro": "Le deuxième moteur. Un groupe à un chiffre près d’être verrouillé est presque aussi utile qu’un groupe verrouillé, car ce qui le gâche doit se produire à un endroit que l’on peut désigner."
      },
      "chains": {
        "nav": "Chaînes",
        "heading": "Chaînes : si ce n’est pas ceci, c’est cela",
        "intro": "Le troisième moteur, et le parapluie qui couvre la plupart des autres. Une chaîne transmet une inférence de candidat en candidat jusqu’à ce que ses deux extrémités s’accordent sur quelque chose."
      },
      "unique": {
        "nav": "Une solution",
        "heading": "La promesse : une seule solution",
        "intro": "Une branche à part, avec sa propre logique. Une grille correcte a exactement une solution, et cette promesse est elle-même une information exploitable."
      },
      "sets": {
        "nav": "En dessous",
        "heading": "Sous tout cela",
        "intro": "Les trois moteurs se révèlent être une seule idée de comptage, vue à des degrés différents."
      },
      "names": {
        "nav": "Noms et histoire",
        "heading": "Pourquoi les noms sont un fouillis",
        "intro": "Beaucoup de ces noms viennent de forums internet des alentours de 2005, avant que quiconque ait réuni les techniques en une seule théorie. Ils sont restés parce qu’ils étaient faciles à retenir et très utilisés, pas parce qu’ils étaient systématiques."
      },
      "fast": {
        "nav": "Gagner en vitesse",
        "heading": "Gagner en vitesse",
        "intro": "Savoir à quelle idée appartient un motif, c’est ce qui transforme des dizaines de noms en une poignée d’habitudes."
      }
    },
    "sections": {
      "two-facts": {
        "heading": "Deux faits dans une règle",
        "paragraphs": [
          "Exactement une fois, ce sont deux promesses. Au moins une fois : si un chiffre n’a plus que deux places dans une unité, l’une d’elles est la bonne. Au plus une fois : deux candidats du même chiffre dans des cases qui se voient, parce qu’elles partagent une ligne, une colonne ou un bloc, ne peuvent pas être vrais tous les deux. Une case fait les deux mêmes promesses : elle contient au moins un chiffre, et au plus un.",
          "Quand il reste exactement deux options, deux places pour un chiffre dans une unité ou deux candidats dans une case, les joueurs appellent le premier type de promesse un lien fort ; le second type est un lien faible. Presque toutes les techniques de ce site, du singleton caché au réseau forcé, combinent ces deux faits jusqu’à ce qu’un candidat soit exclu ou qu’un chiffre soit imposé. Seules les techniques d’unicité ajoutent un fait qui leur est propre, plus bas.",
          "Il y a deux façons de poser la question. Demandez à une case quels chiffres elle peut encore contenir, ou demandez à un chiffre où il peut encore aller dans une unité. La première façon trouve les motifs nus, la seconde les motifs cachés, et les bons joueurs passent de l’une à l’autre sans y penser."
        ],
        "eli12": "Imaginez une ligne comme une équipe de neuf joueurs qui portent les maillots 1 à 9, et deux joueurs ne partagent jamais un maillot. Si seuls deux joueurs peuvent porter le maillot 7, l’un d’eux le porte. Et si un joueur porte le maillot 7, personne d’autre dans l’équipe ne peut le porter. C’est tout le jeu. Presque toutes les astuces sont ces deux pensées, enchaînées."
      },
      "singles": {
        "heading": "Singletons : une chose, une place",
        "paragraphs": [
          "Un singleton nu est une case qui n’a plus qu’un candidat : une place, un chiffre. Un singleton caché est un chiffre qui n’a plus qu’une place dans une unité. Ce sont les plus petits ensembles verrouillés qui soient, vus des deux côtés : on interroge la case, ou on interroge le chiffre. Une dernière case libre, la dernière case vide d’une unité, est les deux à la fois."
        ],
        "eli12": "Chaque siège doit être occupé et tout le monde doit s’asseoir, une personne par siège. Si un siège n’a qu’une personne qui pourrait s’y asseoir, cette personne s’y assied. Si une personne n’a qu’un siège possible, elle le prend. C’est la même idée vue des deux bouts."
      },
      "subsets": {
        "heading": "Sous-ensembles : deux, trois ou quatre à la fois",
        "paragraphs": [
          "Agrandissez le singleton. Si deux cases d’une unité ne peuvent contenir que les deux mêmes chiffres, ces chiffres y sont pris, donc aucune autre case de l’unité ne peut les avoir : c’est une paire nue. Si deux chiffres ne peuvent aller que dans les deux mêmes cases d’une unité, ces cases sont prises, donc elles ne peuvent rien contenir d’autre : c’est une paire cachée. Les triplets et les quadruplets fonctionnent de la même façon.",
          "Nu et caché sont deux descriptions d’un même fait. Dans une unité de sept cases vides, un triplet nu laisse les quatre autres cases aux quatre autres chiffres, et ces quatre cases forment un quadruplet caché. C’est aussi pourquoi personne n’a besoin d’un quintuplet nu ou caché : son autre face compte toujours quatre cases ou moins."
        ],
        "eli12": "Une ligne a sept chaises vides et sept personnes encore à placer, une par chaise. Trois des chaises sont si petites que seules les trois mêmes personnes peuvent s’y asseoir. Ces chaises finiront par accueillir exactement ces trois personnes, donc ces trois-là ne peuvent s’asseoir nulle part ailleurs. Dans l’autre sens : les quatre autres personnes n’ont plus que les quatre autres chaises, donc ces chaises sont réservées. Un seul fait, raconté des deux bouts.",
        "caption": "Une ligne, un fait. Les trois cases bleues ne peuvent contenir que 1, 2 et 3 : un triplet nu. Il ne reste donc à 4, 5, 6 et 7 que les quatre cases dorées : un quadruplet caché. Les deux descriptions éliminent les mêmes candidats rouges."
      },
      "intersections": {
        "heading": "Là où un bloc croise une rangée",
        "paragraphs": [
          "Un bloc et une ligne partagent trois cases. Si tous les candidats d’un chiffre dans le bloc se trouvent dans ce croisement, le bloc y placera le chiffre, donc le reste de la ligne ne peut pas l’avoir : c’est le pointage. Inversez les rôles et c’est la réclamation : une ligne dont tous les candidats pour un chiffre se trouvent dans un même bloc élimine ce chiffre du reste du bloc. Les colonnes fonctionnent de la même façon.",
          "C’est le plus petit ensemble verrouillé entre deux unités : une unité obligée de placer son chiffre à l’intérieur d’une autre. Une paire verrouillée est une paire nue située dans le croisement, elle élimine donc dans les deux unités à la fois."
        ],
        "eli12": "Un bloc a besoin d’un 4, et ses seules places possibles pour lui sont le long de son bord du haut. Ce bord fait partie d’une longue ligne qui traverse la grille et qui ne peut contenir qu’un seul 4, donc le 4 du bloc est le 4 de cette ligne. Le reste de la longue ligne ne peut pas être un 4. Ça marche aussi dans l’autre sens : si les seules places d’une ligne pour un 4 sont dans un même bloc, le reste de ce bloc ne peut pas être un 4."
      },
      "fish": {
        "heading": "Poissons : un chiffre, plusieurs lignes",
        "paragraphs": [
          "Suivez maintenant un chiffre dans toute la grille. Si dans deux lignes le chiffre ne peut aller que dans les deux mêmes colonnes, les deux lignes occuperont ces deux colonnes, une chacune, donc rien d’autre dans ces colonnes ne peut être ce chiffre : c’est un X-Wing. Trois lignes dans trois colonnes, c’est un Swordfish, quatre dans quatre un Jellyfish. Dans un Swordfish, une ligne peut avoir deux places ou trois ; ce qui compte, c’est qu’elles tombent toutes dans les trois mêmes colonnes.",
          "Réduisez un X-Wing à une ligne et une colonne et vous obtenez un singleton caché : une ligne où le chiffre ne tient que dans une colonne. Un singleton caché est donc vraiment un poisson de taille 1, un X-Wing un poisson de taille 2 et un Swordfish un poisson de taille 3, et les lignes et les colonnes peuvent échanger leurs rôles. Le pointage et la réclamation sont aussi des poissons de taille 1, avec un bloc d’un côté. Un poisson de plus de quatre lignes n’est jamais nécessaire, car un poisson sur cinq lignes s’accompagne toujours d’un plus petit dans les colonnes, tout comme un quintuplet nu s’accompagne d’un sous-ensemble caché de quatre cases ou moins."
        ],
        "eli12": "Deux lignes ont chacune besoin d’un 5. Dans les deux lignes, le 5 ne peut aller que dans la deuxième colonne ou dans la huitième. Quoi qu’il arrive, une ligne prend la deuxième colonne et l’autre la huitième, parce qu’une colonne ne peut pas avoir deux 5. Donc les deux colonnes reçoivent leur 5 de ces deux lignes, et toutes les autres cases de ces colonnes peuvent oublier le 5."
      },
      "sideways": {
        "heading": "Le même tour, vu de côté",
        "paragraphs": [
          "Imaginez la grille comme un cube dont les trois directions sont les lignes, les colonnes et les chiffres. La grille habituelle montre les lignes face aux colonnes. Tournez le cube et vous voyez à la place les lignes face aux chiffres. Pour un chiffre, notez pour chaque ligne les colonnes où il peut encore aller. Chaque ligne devient une petite case dont les candidats sont des numéros de colonne, et les neuf lignes se comportent comme une unité : chaque numéro de colonne appartient à exactement l’une d’elles.",
          "Un X-Wing, ce sont alors deux de ces cases qui contiennent les deux mêmes numéros de colonne : une paire nue. Un Swordfish est un triplet nu et un Jellyfish un quadruplet nu. Tourné autrement, le cube montre une paire nue comme une paire cachée. Tout poisson de lignes et de colonnes sans aileron est un sous-ensemble déguisé, et tout sous-ensemble dans une ligne ou une colonne aussi ; un sous-ensemble à l’intérieur d’un bloc, ou un poisson qui utilise un bloc, n’a pas de tel jumeau, car un bloc n’est pas l’une des directions du cube."
        ],
        "eli12": "Écrivez sur une carte les places possibles de chaque ligne pour un 5. Deux cartes disent seulement la troisième colonne et la huitième. Chacune de ces lignes a besoin d’un 5 et aucune colonne ne peut en prendre deux, donc à elles deux elles occupent les deux colonnes, et aucune autre carte ne peut utiliser l’une ou l’autre. Deux cartes coincées avec les deux mêmes choix, c’est simplement une paire, comme deux cases qui ne peuvent être qu’un 3 ou un 8. Le X-Wing est une paire, vue de côté.",
        "caption": "À gauche : où peut aller le 5 dans une grille avec un X-Wing dans les lignes 2 et 7. À droite : les mêmes 5 classés par ligne, comme des cases contenant des numéros de colonne. Les lignes 2 et 7 ne contiennent que 3 et 8, une paire nue, donc aucune autre ligne ne peut placer son 5 dans la colonne 3 ou 8."
      },
      "fins": {
        "heading": "Ailerons, et poissons avec des blocs",
        "paragraphs": [
          "Un poisson à aileron est un poisson avec quelques candidats supplémentaires, l’aileron, regroupés dans un même bloc. Soit le poisson est réel, soit l’aileron contient le chiffre ; donc une case située dans les colonnes du poisson, hors de ses lignes, et qui voit toutes les cases de l’aileron perd le chiffre dans les deux cas. Un poisson sashimi est un poisson à aileron dont la ligne à aileron, sans son aileron, n’aurait plus qu’une seule place. Les poissons Franken laissent des blocs remplacer des lignes ou des colonnes.",
          "« Soit ceci, soit cela », c’est ainsi que pensent les chaînes, et les chaînes viennent plus loin. Un poisson à aileron est le premier endroit de cette page où un ensemble verrouillé et une chaîne se rencontrent."
        ],
        "eli12": "Un poisson à aileron est un X-Wing avec un coin en désordre : une ligne a une ou deux places en plus pour le 5, toutes dans le même bloc qu’un de ses coins. Soit le X-Wing bien rangé est réel, soit le 5 est dans ces places en plus. Une case ne perd vraiment son 5 que si elle le perd dans les deux histoires : elle est dans une des colonnes du X-Wing, hors de ses deux lignes, et elle voit toutes les places en plus."
      },
      "als": {
        "heading": "Ensembles presque verrouillés",
        "paragraphs": [
          "Un ensemble presque verrouillé, ce sont N cases d’une même unité qui contiennent à elles toutes N+1 chiffres. Retirez n’importe lequel de ces chiffres et les cases se verrouillent sur les autres. Le plus petit est une simple case bivaluée : une case, deux candidats.",
          "Cela fait de tout ensemble presque verrouillé un interrupteur. Si l’un de ses chiffres se révèle impossible, l’ensemble devient verrouillé et place tous les autres."
        ],
        "eli12": "Quatre amis assis ensemble choisissent chacun une friandise différente dans une liste de cinq. Si l’une des cinq vient à manquer, les quatre amis doivent prendre les quatre autres, une chacun, donc chacune de ces quatre friandises est choisie."
      },
      "bent": {
        "heading": "Sous-ensembles pliés : les wings",
        "paragraphs": [
          "Placez un triplet nu dans une ligne : il est verrouillé. Pliez-le à angle droit, de sorte que les trois cases se trouvent dans deux unités, et il fonctionne encore presque. C’est un XY-Wing ou un XYZ-Wing : trois cases, trois chiffres, pliés. Quatre cases et quatre chiffres font un WXYZ-Wing, un quadruplet plié, et cinq font un VWXYZ-Wing, un quintuplet plié.",
          "Pourquoi ça marche : dans un sous-ensemble plié, chaque chiffre sauf un a ses candidats dans des cases qui se voient toutes, donc il peut servir au plus une fois. Un seul chiffre, Z, peut se répéter, parce que ses cases ne se voient pas toutes. Sans Z, les cases auraient besoin d’autant de chiffres différents qu’il y a de cases, avec un chiffre de moins à leur disposition. C’est impossible, donc Z est dans le motif, et toute case qui voit chaque Z du motif perd Z.",
          "Le XY-Wing et le XYZ-Wing ne diffèrent que sur un point : la case du milieu, le pivot, contient-elle aussi Z ? Si c’est le cas, les cases qui perdent Z doivent aussi voir le pivot."
        ],
        "eli12": "Quatre amis prennent chacun une friandise, et personne ne peut avoir la même friandise que quelqu’un qu’il voit. Il n’y a que quatre sortes. Trois sortes ne peuvent aller qu’à un ami au plus, parce que tous ceux qui pourraient les prendre se voient entre eux. Seuls les biscuits pourraient aller à deux amis assis loin l’un de l’autre. Sans biscuit, quatre amis auraient besoin de quatre friandises différentes parmi trois sortes. Donc quelqu’un a un biscuit, et quiconque voit tous ceux qui pourraient prendre un biscuit ne peut pas en avoir.",
        "caption": "En haut : un triplet nu dans une ligne. En bas : les trois mêmes chiffres pliés à angle droit, un XY-Wing. Le pivot bleu contient 1 et 2 et voit les deux pinces dorées. Quel que soit le pivot, une pince doit être 3, donc les deux cases au 3 rouge, qui voient les deux pinces, ne peuvent pas être 3."
      },
      "als-xz": {
        "heading": "ALS-XZ : le parent de tous les wings pliés",
        "paragraphs": [
          "Prenez deux ensembles presque verrouillés sans case commune, contenant tous deux les chiffres X et Z. Si chaque X du premier ensemble voit chaque X du second, au plus un ensemble peut avoir X, donc au moins un ensemble s’en passe. Un ensemble sans X se verrouille sur ses autres chiffres, dont Z. Donc au moins l’un des deux ensembles place Z, et Z peut être éliminé de toute case qui voit tous les Z des deux ensembles.",
          "Chaque wing plié du catalogue est cette règle avec un ensemble fait d’une seule case bivaluée : un XY-Wing est une case bivaluée plus un ensemble de deux cases, un WXYZ-Wing une case bivaluée plus un ensemble de trois cases. C’est pourquoi certains guides appellent désormais les plus grands wings simplement ALS-XZ, et pourquoi sudokUI trouve un wing de cinq cases de cette forme sous le nom ALS-XZ.",
          "L’idée s’étend à partir de là. Un ALS-XY-Wing est un XY-Wing dont les trois cases sont devenues des ensembles, le Death Blossom donne à chaque candidat d’une case un ensemble à lui, et le Sue de Coq répartit les cases encombrées du croisement d’un bloc et d’une rangée entre un ensemble dans le reste de la rangée et un autre dans le reste du bloc."
        ],
        "eli12": "Personne ne peut avoir la même friandise que quelqu’un qu’il voit, et les amis d’une même table se voient. Deux tables ont chacune une friandise de plus sur leur liste qu’elles n’ont d’amis, donc une table qui perd une friandise prend toutes les autres. Les deux listes ont des chips et du chocolat. Tous ceux qui pourraient manger des chips à une table voient ceux de l’autre table, donc une table au plus a des chips. Une table sans chips prend tout le reste, chocolat compris. Donc quiconque voit tous ceux qui pourraient manger du chocolat ne peut pas en avoir."
      },
      "w-wing": {
        "heading": "Tous les wings ne sont pas pliés",
        "paragraphs": [
          "Le W-Wing partage le nom mais pas l’idée. Ce sont deux cases bivaluées identiques reliées par un lien fort sur l’un de leurs chiffres, ce qui en fait une courte chaîne plutôt qu’un XYZ-Wing plus grand. Le W ne signifie pas une lettre de plus."
        ],
        "eli12": "Deux cases ne peuvent chacune être qu’un 1 ou un 2. Ailleurs, une ligne, une colonne ou un bloc n’a plus que deux places pour le 2, et chaque case en voit une différente. Si la première case est un 2, la place qu’elle voit n’en est pas un, donc l’autre place est le 2, et la seconde case, qui la voit, doit être un 1. Donc l’une des deux cases est toujours un 1, et une case qui voit les deux n’en est pas un."
      },
      "links": {
        "heading": "Liens forts et liens faibles",
        "paragraphs": [
          "Un lien fort relie deux candidats dont au moins un est vrai : un chiffre qui n’a plus que deux places dans une unité, ou une case à deux candidats. Un lien faible relie deux candidats dont au plus un est vrai : deux candidats d’un même chiffre qui se voient, ou deux candidats dans une même case. Une chaîne les fait alterner, en commençant et en finissant par un lien fort. Si cette extrémité est fausse, la suivante est vraie, donc celle d’après est fausse, et ainsi de suite.",
          "Quand une chaîne commence et finit sur le même chiffre, l’une de ses deux extrémités est vraie, donc toute case qui voit les deux extrémités perd ce chiffre. Quand une chaîne se referme en une boucle dont les liens alternent sur tout le tour, chacun de ses liens faibles peut éliminer des candidats à lui seul."
        ],
        "eli12": "Chaque chiffre possible dans une case est un interrupteur, allumé si c’est la réponse. Un lien fort, ce sont deux interrupteurs dont au moins un est allumé, un lien faible deux dont au plus un est allumé. Alignez-les fort, faible, fort : si le premier est éteint, le deuxième est allumé, le troisième éteint, le quatrième allumé. Donc le premier ou le dernier est allumé, et s’ils sont tous les deux un 6, une case qui voit les deux bouts n’est pas un 6."
      },
      "one-digit": {
        "heading": "Chaînes à un chiffre : cerfs-volants, gratte-ciel et Turbot Fish",
        "paragraphs": [
          "Une chaîne qui suit un seul chiffre est une chaîne X. Sa forme utile la plus courte, ce sont deux liens forts reliés par un lien faible, quatre candidats en tout, et ses formes ont leurs propres noms : un gratte-ciel quand les deux liens forts sont parallèles, un cerf-volant (2-String Kite) quand l’un suit une ligne et l’autre descend une colonne et qu’ils se rejoignent dans un bloc, et un Turbot Fish pour les autres formes.",
          "Un X-Wing est cette chaîne refermée en boucle, et un rectangle vide partage les candidats d’un bloc en un groupe de ligne et un groupe de colonne, dont au moins un contient le chiffre. Les chaînes plus longues sur un chiffre sont aussi des chaînes X, et les boucles sont des X-Cycles."
        ],
        "eli12": "Une ligne et une colonne n’ont chacune que deux places pour le 4. Une place de chacune se trouve dans le même bloc, et ce sont deux cases différentes ; appelez les deux autres les bouts. Existe-t-il un monde où aucun des bouts n’est le 4 ? Alors la ligne et la colonne mettraient toutes les deux leur 4 dans ce bloc, dans deux cases différentes, et un bloc ne peut pas contenir deux 4. Ce monde n’existe pas. Donc au moins un bout est le 4, et une case qui voit les deux bouts n’en est pas un.",
        "caption": "Un cerf-volant (2-String Kite) sur le 4. La ligne 2 n’a que deux places pour le 4, et la colonne 3 aussi ; la place dorée de chacune se trouve dans le bloc 1. Si aucun bout bleu n’était un 4, les deux cases dorées le seraient, et un bloc ne peut pas contenir deux 4. Donc un bout est un 4, et la case rouge, qui voit les deux bouts, n’en est pas un."
      },
      "colouring": {
        "heading": "Coloriage : deux mondes",
        "paragraphs": [
          "Partez d’un candidat d’un chiffre et suivez ses liens forts de proche en proche, en coloriant alternativement de deux couleurs. Tout ce que vous atteignez forme une seule grappe, et dans cette grappe une couleur est entièrement vraie et l’autre entièrement fausse ; vous ne savez simplement pas encore laquelle. Si une couleur mettait le chiffre deux fois dans une unité, cette couleur est fausse. Si une case voit les deux couleurs, elle perd le chiffre quelle que soit la couleur gagnante. Une grappe séparée a besoin de ses propres couleurs.",
          "Le coloriage simple représente une seule grappe de liens forts d’un coup, il trouve donc toute chaîne X construite uniquement avec les liens de cette grappe. Le coloriage multiple relie deux grappes, et la Medusa 3D colorie tous les chiffres à la fois."
        ],
        "eli12": "Choisissez une place où un 7 pourrait aller et peignez-la en violet foncé. Chaque fois qu’une ligne, une colonne ou un bloc n’a que deux places pour le 7 et que l’une est peinte, peignez l’autre de la teinte opposée, pour que le violet foncé et le violet clair alternent. Continuez jusqu’à ce que plus rien ne puisse être peint. Maintenant, soit toutes les places violet foncé sont des 7 et aucune place violet clair n’en est un, soit c’est l’inverse. Toute autre place qui voit les deux teintes n’est pas un 7, dans un cas comme dans l’autre."
      },
      "pairs": {
        "heading": "Chaînes de paires",
        "paragraphs": [
          "Une case bivaluée est un lien fort à l’intérieur d’une case : si ce n’est pas un chiffre, c’est l’autre. Sautez d’une case bivaluée à une autre case bivaluée qui la voit, par un chiffre qu’elles partagent, et quittez chaque case par son autre chiffre : c’est une chaîne XY. Sa version à trois cases est à nouveau le XY-Wing, ce qui explique comment un même motif peut être à la fois un wing, un sous-ensemble plié, une paire d’ensembles presque verrouillés et une chaîne. Une paire distante est une chaîne XY dont toutes les cases contiennent les deux mêmes chiffres."
        ],
        "eli12": "Dans une file de dominos, chacun porte deux chiffres et n’en montre qu’un. Chacun partage un chiffre avec le domino d’avant et son autre chiffre avec le domino d’après, et des voisins sont dans la même ligne, colonne ou bloc, donc ils ne peuvent pas montrer tous les deux le chiffre qu’ils partagent. Si le premier cache son chiffre extérieur, il montre le chiffre partagé, donc le deuxième montre son autre chiffre, et ainsi de suite le long de la file. Donc un chiffre extérieur est montré, et si les deux sont pareils, une case qui voit les deux bouts n’est pas ce chiffre."
      },
      "aic": {
        "heading": "Une chaîne pour les gouverner toutes",
        "paragraphs": [
          "Une chaîne d’inférences alternées (AIC) admet tous les types de liens à la fois : un chiffre le long d’une unité, deux chiffres dans une case, un groupe de candidats dans un bloc, et même un ensemble presque verrouillé entier. La plupart des motifs nommés sont de courtes AIC ou des boucles : le X-Wing, le gratte-ciel, le XY-Wing, le W-Wing et l’ALS-XZ, entre autres. Un Nice Loop est la même chose écrite sous forme de boucle.",
          "Les chaînes forcées sont la dernière étape avant de deviner. Supposez un candidat et suivez toutes ses conséquences, puis faites de même pour les autres possibilités. Si toutes les branches s’accordent sur quelque chose, c’est vrai, et si une branche aboutit à une contradiction, son hypothèse de départ était fausse. Elles sont puissantes, mais il n’y a aucune forme à repérer, c’est pourquoi sudokUI les réserve aux grilles les plus difficiles."
        ],
        "eli12": "Un travail de détective. Une case ne peut être qu’un 3 ou un 5. Supposez que c’est un 3 et suivez tout ce qui doit se passer ensuite. Puis supposez que c’est un 5 et suivez cela aussi. Si les deux histoires finissent avec la même autre case qui est un 9, cette case est un 9, quoi que devienne la première case. Ça ne marche que si les histoires couvrent tous les chiffres que la première case pourrait être."
      },
      "deadly": {
        "heading": "Motifs mortels",
        "paragraphs": [
          "Quatre cases dans deux lignes, deux colonnes et deux blocs, qui ne pourraient contenir que les deux mêmes chiffres, seraient un piège : les deux chiffres pourraient échanger leurs places et les deux versions conviendraient. Cela fait deux solutions, donc une grille à solution unique ne finit jamais ainsi. Si trois coins du rectangle ne contiennent que 1 et 2 et que le quatrième contient 1, 2 et 5, le quatrième doit être 5. C’est un rectangle unique. Le BUG+1 utilise la même promesse sur un piège qui couvre toute la grille, et les rectangles évitables sur des rectangles dont les coins comprennent des chiffres que vous avez placés vous-même.",
          "Ces techniques ne sont valables que si la grille a vraiment une seule solution. sudokUI n’accepte que les grilles qui en ont une, donc ici elles sont toujours sûres."
        ],
        "eli12": "Quatre cases vides sont aux coins d’un rectangle, dans deux lignes, deux colonnes et seulement deux blocs. Trois d’entre elles ne peuvent être qu’un 1 ou un 2. Si la quatrième était aussi un 1 ou un 2, on pourrait échanger tous les 1 et les 2 entre les quatre coins et la grille marcherait encore : deux réponses. Une bonne grille n’en a qu’une, donc le quatrième coin n’est ni un 1 ni un 2.",
        "caption": "Un rectangle unique. Trois coins bleus ne contiennent que 1 et 2. Si le quatrième coin était aussi 1 ou 2, les 1 et les 2 pourraient s’échanger et la grille aurait deux solutions. Ses 1 et 2 disparaissent donc, et c’est un 5."
      },
      "truths": {
        "heading": "Vérités et liens",
        "paragraphs": [
          "La logique des ensembles d’Allan Barker décrit presque tout d’un coup. Une vérité est un groupe de candidats dont exactement un est vrai : les candidats d’une case, ou les places d’un chiffre dans une unité. Un lien est un lien faible étendu à tout un groupe : de tous ses candidats, au plus un est vrai. Si N vérités qui n’ont aucun candidat en commun sont couvertes par N liens, les vérités épuisent tous les liens, donc tout autre candidat de ces liens est faux. Cette seule règle, c’est tout ensemble verrouillé et tout poisson sans aileron.",
          "Autorisez un lien de plus qu’il n’y a de vérités et vous obtenez les chaînes, les poissons à aileron et les wings, où un candidat ne tombe que s’il se trouve dans deux des liens à la fois. La plupart des noms de techniques sont des façons courtes de dire où sont les vérités et les liens."
        ],
        "eli12": "Trois tâches ont chacune besoin d’exactement un bénévole, et seuls trois bénévoles peuvent faire l’une d’elles. Aucun bénévole ne peut prendre deux tâches. Donc les trois bénévoles finissent occupés par ces tâches, et aucun d’eux n’est libre pour quoi que ce soit d’autre sur sa liste."
      },
      "x-wing-first": {
        "heading": "Le X-Wing est venu en premier",
        "paragraphs": [
          "Dès juin 2005, un habitué d’un forum comptait déjà X-Wing et Swordfish parmi les rares noms sur lesquels la plupart des joueurs s’accordaient, et personne dans cette discussion ne savait dire qui les avait inventés. Le poisson à deux lignes était connu et nommé avant que les joueurs voient que trois ou quatre lignes fonctionnent aussi, alors la famille a été nommée autour de lui : Swordfish, Jellyfish, puis Squirmbag, Whale et Leviathan pour des tailles dont personne n’a besoin. C’est pourquoi le X-Wing est un poisson et non un wing.",
          "Squirmbag était impopulaire, et dès la fin de 2005 des joueurs proposaient Starfish à la place. Le X désigne très probablement la forme en diagonale des quatre coins. Le chasseur de Star Wars et le biplan Fairey Swordfish sont des histoires populaires sans source connue, alors considérez-les comme du folklore."
        ]
      },
      "letters": {
        "heading": "Des lettres qui comptent les chiffres",
        "paragraphs": [
          "Dans les wings, les lettres comptent presque les chiffres. Le XYZ-Wing, le WXYZ-Wing et le VWXYZ-Wing utilisent trois, quatre et cinq chiffres, donc en tant que sous-ensembles pliés ce sont un triplet, un quadruplet et un quintuplet. Le XY-Wing utilise lui aussi trois chiffres, un triplet plié comme le XYZ-Wing, mais ses lettres ne nomment que les deux de son pivot. Le Y-Wing n’est pas une technique différente ni plus récente. Il est né en 2005 comme abréviation de XY-Wing sur un forum, et les deux noms sont encore utilisés. Les wings plus grands, à partir de VWXYZ, ont aussi des noms, mais on les trouve sous le nom ALS-XZ, la règle dont ils viennent, et certains guides n’utilisent plus que ce nom.",
          "Le W-Wing casse la règle : c’est une chaîne, et son W ne compte rien."
        ]
      },
      "shape-names": {
        "heading": "Des noms qui enseignent",
        "paragraphs": [
          "Le 26 décembre 2005, un utilisateur de forum appelé Havard a publié le Skyscraper (gratte-ciel) et le 2-String Kite (cerf-volant), tout en admettant que les deux étaient des Turbot Fish. Un autre habitué a demandé pourquoi une technique existante avait besoin de nouveaux noms, et a listé dix noms déjà utilisés pour la même famille. Havard a répondu que les noms aident à se souvenir du motif. Les noms de forme ont gagné, parce qu’ils enseignent mieux.",
          "On dit généralement que le Sue de Coq doit son nom au pseudonyme de forum du joueur qui l’a publié le premier, sous le nom de Two-Sector Disjoint Subsets. Bob Hanson a lui-même nommé la Medusa 3D : une vue en trois dimensions lui a fait penser à Méduse et à sa chevelure."
        ]
      },
      "history": {
        "heading": "Comment la résolution a changé",
        "paragraphs": [
          "Les techniques sont arrivées comme des astuces séparées aux noms séparés, et la théorie qui les relie est venue plus tard. C’est cet ordre qui explique pourquoi le catalogue ressemble à un zoo."
        ],
        "points": [
          {
            "when": "Mi-2005",
            "what": "X-Wing et Swordfish sont déjà des noms courants, et les poissons jusqu’à cinq lignes ont des noms sur un forum de programmeurs."
          },
          {
            "when": "Automne 2005",
            "what": "Les noms ne sont pas encore fixés : un joueur appelle Swordfish tout poisson de trois lignes ou plus, un autre dit avoir trouvé le X-Wing tout seul et l’avoir appelé rectangle. Le Sue de Coq est publié sous le nom de Two-Sector Disjoint Subsets."
          },
          {
            "when": "Novembre 2005",
            "what": "Le principe BUG : si chaque case non résolue a deux candidats et que chaque candidat apparaît deux fois dans chaque unité, la grille ne peut pas avoir exactement une solution."
          },
          {
            "when": "Décembre 2005",
            "what": "Le Skyscraper (gratte-ciel) et le 2-String Kite (cerf-volant) reçoivent leurs noms. La Medusa 3D, le coloriage de Bob Hanson sur tous les chiffres, est déjà l’un des noms en usage."
          },
          {
            "when": "Janvier 2006",
            "what": "Un habitué d’un forum résume ce que les joueurs remarquaient : le XY-Wing n’est qu’une courte chaîne forcée, et le X-Wing et le Turbot Fish sont des X-Cycles."
          },
          {
            "when": "Vers 2006 et 2007",
            "what": "Un guide des poissons publié sur un forum couvre les blocs (poissons Franken et Mutant) et les poissons Kraken, et le rectangle vide est en usage."
          },
          {
            "when": "Depuis",
            "what": "Les idées unificatrices prennent le dessus : les ensembles presque verrouillés montrent que les wings pliés sont une seule règle, la logique des ensembles montre que poissons, sous-ensembles et chaînes sont une seule idée de comptage, et l’échelle de difficulté d’un programme devient l’étalon commun de la difficulté."
          }
        ]
      },
      "see": {
        "heading": "Difficile à voir ne veut pas dire difficile à comprendre",
        "paragraphs": [
          "Une échelle de difficulté très utilisée place la paire nue à 3,0, le X-Wing à 3,2 et la paire cachée à 3,4, alors que dans une ligne ou une colonne ces trois techniques sont un seul motif vu sous différents angles. Elle place le Turbot Fish à 6,6, alors que d’autres guides, dont HoDoKu, l’enseignent tôt. Ces échelles mesurent à quel point un motif est difficile à repérer, pas sa profondeur. Une fois l’idée connue, un nouveau motif n’est plus une chose à mémoriser, mais une chose familière à un nouvel endroit.",
          "Alors balayez la grille par idée, pas par nom. Comptez d’abord : les singletons. Cherchez ensuite les verrous : paires et triplets dans une unité, un chiffre confiné au croisement d’un bloc et d’une rangée, un chiffre qui s’aligne dans les mêmes colonnes sur plusieurs lignes. Cherchez ensuite les presque-verrous : les cases bivaluées sont le plus petit ensemble presque verrouillé et le point de départ de tout wing et de toute chaîne XY. Suivez enfin les liens : un chiffre qui a deux places dans une unité est un lien fort qui n’attend que d’être enchaîné.",
          "L’onglet Comment résoudre montre comment les meilleurs joueurs ordonnent tout cela en pratique, et le mode entraînement vous présente la plupart des techniques, une à la fois, comme le coup suivant."
        ],
        "eli12": "Vous n’apprenez pas des dizaines d’astuces. Vous apprenez trois idées et une promesse : ce qui doit tenir, ce qui tient presque, « si ce n’est pas ceci, c’est cela », et la promesse d’une seule réponse. Tout le reste, c’est cela avec d’autres vêtements."
      }
    }
  },
  "strings": {
    "Search {n} techniques": "Rechercher parmi {n} techniques",
    "Search techniques": "Rechercher des techniques",
    "Order of the list": "Ordre de la liste",
    "Technique families": "Familles de techniques",
    "No technique matches “{q}”.": "Aucune technique ne correspond à « {q} ».",
    "By family": "Par famille",
    "Easiest first": "Les plus faciles d’abord",
    "Most often needed": "Les plus souvent nécessaires",
    "Most often needed first": "Les plus fréquentes d’abord",
    "Most worth learning": "Les plus utiles à apprendre",
    "Most worth learning first": "Les plus utiles d’abord",
    "In the order the solver tries them: a technique is only needed once everything above it has run dry.": "Dans l’ordre où le solveur les essaie : une technique n’est nécessaire qu’une fois que tout ce qui la précède ne donne plus rien.",
    "The techniques that turn up in the most puzzles sudokUI generates, whatever their difficulty.": "Les techniques présentes dans le plus de grilles générées par sudokUI, quelle que soit leur difficulté.",
    "How often a technique is needed, weighted by its rating cost. Difficulty and frequency are different things: a hard technique that turns up often repays the effort of learning it, and those come first.": "La fréquence à laquelle une technique est nécessaire, pondérée par ce qu’elle ajoute à la difficulté. Difficulté et fréquence sont deux choses différentes : une technique difficile qui revient souvent vaut l’effort de l’apprendre, et celles-là passent en premier.",
    "Learn next": "À apprendre ensuite",
    "Learn next first": "Les prochaines à apprendre d’abord",
    "The techniques most worth learning that you have used least on your own. Every move you make is credited with the easiest technique that justifies it, and a technique you have played unaided moves down the list. Your play stays on this device.": "Les techniques les plus utiles à apprendre que vous avez le moins utilisées par vous-même. Chaque coup que vous jouez est attribué à la technique la plus facile qui le justifie, et une technique que vous avez jouée sans aide descend dans la liste. Votre jeu reste sur cet appareil.",
    "Your play: {n} unaided, {h} from hints": "Votre jeu : {n} sans aide, {h} avec indices",
    "Added to a puzzle's HoDoKu rating each time the solver needs this technique": "Ajouté à la difficulté HoDoKu d’une grille chaque fois que le solveur a besoin de cette technique",
    "Needed in {freq}": "Nécessaire dans {freq}",
    "Never needed": "Jamais nécessaire",
    "Why it works": "Pourquoi ça marche",
    "How to spot it": "Comment la repérer",
    "Needed in {freq} that sudokUI generates.": "Nécessaire dans {freq} que génère sudokUI.",
    "Also called {list}.": "Autres noms : {list}.",
    "Practice this technique": "S’entraîner sur cette technique",
    "Scan the running game for this technique (counts as assistance)": "Chercher cette technique dans la partie en cours (compte comme une aide)",
    "Is it on my board?": "Est-elle sur ma grille ?",
    "Open as a page ↗": "Ouvrir comme page ↗",
    "Worked example": "Exemple commenté",
    "{name} example on a sudoku board": "Exemple de {name} sur une grille de sudoku",
    "Puzzle: {credit}.": "Grille : {credit}.",
    "a published example": "un exemple publié",
    "In this puzzle the position comes after harder steps.": "Dans cette grille, la position vient après des étapes plus difficiles.",
    "Earlier steps already removed {list}.": "Des étapes précédentes ont déjà éliminé {list}.",
    "{d} from {cells}": "{d} de {cells}",
    "{digits} from {cells}": "{digits} de {cells}",
    "{list} and {last}": "{list} et {last}",
    "and {n} more": "et {n} de plus",
    "Open this position on the board": "Ouvrir cette position sur la grille",
    "The solver uses this on the hardest puzzles. It has no pattern to spot, so it is not offered in practice.": "Le solveur l’utilise sur les grilles les plus difficiles. Elle n’a aucun motif à repérer, donc elle n’est pas proposée à l’entraînement.",
    "The solver uses this on the hardest puzzles. So few puzzles need it that it is not offered in practice.": "Le solveur l’utilise sur les grilles les plus difficiles. Si peu de grilles en ont besoin qu’elle n’est pas proposée à l’entraînement.",
    "Implemented, but never needed: an easier technique always reaches the same result first.": "Implémentée, mais jamais nécessaire : une technique plus facile arrive toujours la première au même résultat.",
    "Only ever needed in puzzles made by hand for it: none can be generated, so it is not offered in practice.": "Nécessaire uniquement dans des grilles faites à la main pour elle : aucune ne peut être générée, donc elle n’est pas proposée à l’entraînement.",
    "Not implemented in sudokUI: the chain engines already find everything it can.": "Non implémentée dans sudokUI : les moteurs de chaînes trouvent déjà tout ce qu’elle peut trouver.",
    "Glossary: {term}": "Glossaire : {term}",
    "The words sudoku solvers use, and that the hints in sudokUI use, each defined once.": "Les mots qu’emploient les joueurs de sudoku, et qu’emploient les indices de sudokUI, chacun défini une fois.",
    "See": "Voir",
    "In English: {term}": "En anglais : {term}",
    "Ideas on this page": "Idées de cette page",
    "Explain it like I'm 12": "Expliquez-moi comme si j’avais 12 ans",
    "In the catalogue": "Dans le catalogue",
    "How fast is fast?": "Rapide, c’est combien ?",
    "Slow": "Lent",
    "Typical": "Typique",
    "Fast": "Rapide",
    "Expert": "Expert",
    "World class": "Classe mondiale",
    "above {n}": "au-delà de {n}",
    "up to {n}": "jusqu’à {n}",
    "no limit": "sans limite",
    "Slow is where the slowest fifth begins. Typical is the median solver. Fast is faster than four solvers in five, Expert faster than 99 in 100, World class faster than 999 in 1,000.": "Lent marque le début du cinquième le plus lent. Typique correspond au joueur médian. Rapide est plus rapide que quatre joueurs sur cinq, Expert plus rapide que 99 sur 100, Classe mondiale plus rapide que 999 sur 1 000.",
    "The app says where each of your solves lands.": "L’application indique où se situe chacune de vos résolutions.",
    "fewer than 1 in {n} puzzles": "moins de 1 grille sur {n}",
    "every puzzle": "toutes les grilles",
    "{p}% of puzzles": "{p} % des grilles",
    "1 in {n} puzzles": "1 grille sur {n}",
    "Where 5 can go": "Où peut aller le 5",
    "The same, by row": "La même chose, par ligne",
    "row {n}": "ligne {n}",
    "row": "ligne",
    "columns": "colonnes",
    "Naked triple: three cells in one row": "Triplet nu : trois cases dans une ligne",
    "Bent triple: an XY-Wing": "Triplet plié : un XY-Wing",
    "An X-Wing on 5, and the same 5s listed by row as a naked pair": "Un X-Wing sur le 5, et les mêmes 5 classés par ligne comme une paire nue",
    "A naked triple and a hidden quad in the same row": "Un triplet nu et un quadruplet caché dans la même ligne",
    "A naked triple in one row, and the same three digits bent round a corner as an XY-Wing": "Un triplet nu dans une ligne, et les trois mêmes chiffres pliés à angle droit en XY-Wing",
    "A 2-String Kite on 4": "Un cerf-volant (2-String Kite) sur le 4",
    "A Unique Rectangle in rows 1 and 2, columns 1 and 4": "Un rectangle unique dans les lignes 1 et 2, colonnes 1 et 4",
    "Techniques": "Techniques",
    "Intuition": "Intuition",
    "Glossary": "Glossaire",
    "Difficulty rating": "Difficulté",
    "Play": "Jouer",
    "Learn": "Apprendre",
    "Language": "Langue",
    "sudokUI is a free, open-source sudoku app: no ads, no account, works offline.": "sudokUI est une application de sudoku gratuite et open source : sans pub, sans compte, et qui fonctionne hors ligne.",
    "Play at sudokui.app": "Jouer sur sudokui.app",
    "Source on GitHub": "Code source sur GitHub",
    "Sudoku techniques": "Techniques de sudoku",
    "{name}: sudoku technique explained": "{name} : technique de sudoku expliquée",
    "{what} Why it works, how to spot it, and a puzzle to practise on.": "{what} Pourquoi ça marche, comment la repérer, et une grille pour s’entraîner.",
    "How the {name} works in sudoku: the pattern, why it is valid and how to spot it. {level} technique, rating score {score}.": "Comment fonctionne la technique {name} au sudoku : le motif, pourquoi il est valide et comment le repérer. Niveau {level}, {score} points de difficulté.",
    "{name} in sudoku": "{name} au sudoku",
    "rating cost {score}": "coûte {score} points",
    "also called {list}": "autres noms : {list}",
    "how it fits": "sa place dans l’ensemble",
    "Step {n} of this puzzle's solution, found and verified by the sudokUI engine. Cells are named by row and column: r2c3 is row 2, column 3.": "Étape {n} de la solution de cette grille, trouvée et vérifiée par le moteur de sudokUI. Les cases sont nommées par ligne et colonne : r2c3 est la case de la ligne 2, colonne 3.",
    "In this puzzle the position comes after steps harder than the technique itself.": "Dans cette grille, la position vient après des étapes plus difficiles que la technique elle-même.",
    "Play this puzzle from the start": "Jouer cette grille depuis le début",
    "Open the guide in sudokUI": "Ouvrir le guide dans sudokUI",
    "Practise it on a real puzzle.": "Entraînez-vous sur une vraie grille.",
    "sudokUI generates a puzzle that needs {name} and takes you straight to the position where it applies. Hints draw the pattern on the board and explain the step.": "sudokUI génère une grille qui demande la technique {name} et vous emmène directement à la position où elle s’applique. Les indices dessinent le motif sur la grille et expliquent l’étape.",
    "Practice {name}": "S’entraîner : {name}",
    "Open in the app's guide": "Ouvrir dans le guide de l’application",
    "In a puzzle's HoDoKu rating": "Dans la difficulté HoDoKu d’une grille",
    "Each time the solver needs {name}, the puzzle's HoDoKu rating grows by {score}. Its class is {level}.": "Chaque fois que le solveur a besoin de la technique {name}, la difficulté HoDoKu de la grille augmente de {score}. Son niveau est {level}.",
    "It is needed in {freq} that sudokUI generates.": "Elle est nécessaire dans {freq} que génère sudokUI.",
    "How the HoDoKu rating works": "Comment fonctionne la difficulté HoDoKu",
    "More {family}": "Autres techniques : {family}",
    "Sudoku solving techniques: all {n} explained": "Techniques de sudoku : les {n} expliquées",
    "All {n} sudoku solving techniques explained in plain words, from Naked Single to Exocet, grouped by family. Practise {p} of them free in the app.": "Les {n} techniques pour résoudre un sudoku expliquées simplement, du singleton nu à l’Exocet, par famille. Entraînez-vous gratuitement sur {p} d’entre elles.",
    "Sudoku solving techniques": "Techniques de résolution du sudoku",
    "All {n} solving techniques in sudokUI's catalogue, grouped by the idea behind them. Each one says what the pattern is, why it works and how to spot it.": "Les {n} techniques de résolution du catalogue de sudokUI, regroupées selon l’idée qui les sous-tend. Chacune dit ce qu’est le motif, pourquoi il marche et comment le repérer.",
    "Play sudokUI": "Jouer à sudokUI",
    "How they fit together": "Comment elles s’articulent",
    "Worth learning first": "À apprendre en priorité",
    "How often a technique is needed, weighted by its rating cost, over the {sample} puzzles sudokUI has generated and rated. Difficulty and frequency are different things: a hard technique that turns up often repays the effort of learning it.": "La fréquence à laquelle une technique est nécessaire, pondérée par ce qu’elle ajoute à la difficulté, sur les {sample} grilles que sudokUI a générées et évaluées. Difficulté et fréquence sont deux choses différentes : une technique difficile qui revient souvent vaut l’effort de l’apprendre.",
    "{level}, needed in {freq}": "{level}, nécessaire dans {freq}",
    "Sudoku glossary: every solving term explained": "Glossaire du sudoku : tous les termes expliqués",
    "Plain-English definitions of sudoku solving terms: candidates, strong and weak links, conjugate pairs, almost locked sets, fins, deadly patterns and more.": "Les termes du sudoku définis simplement : candidats, liens forts et faibles, paires conjuguées, ensembles presque verrouillés, ailerons, motifs mortels et plus.",
    "Sudoku glossary": "Glossaire du sudoku",
    "The words sudoku solvers use, and that sudokUI's hints use, each defined once and precisely.": "Les mots qu’emploient les joueurs de sudoku, et qu’emploient les indices de sudokUI, chacun défini une fois, avec précision.",
    "also {list}": "aussi {list}",
    "See the terms at work: {techniques}, or {play} and ask for a hint.": "Voyez ces termes à l’œuvre : {techniques}, ou {play} et demandez un indice.",
    "every technique explained": "toutes les techniques expliquées",
    "play sudokUI": "jouez à sudokUI",
    "How sudoku techniques fit together": "Comment s’articulent les techniques de sudoku",
    "Every sudoku technique comes down to three ideas: locked sets, almost locked sets and chains. Each one explained simply, plus where the names came from.": "Toute technique de sudoku tient en trois idées : ensembles verrouillés, presque verrouillés et chaînes. Chacune expliquée simplement, et l’origine des noms.",
    "In the catalogue:": "Dans le catalogue :",
    "Open in the app": "Ouvrir dans l’application",
    "All techniques": "Toutes les techniques",
    "Sudoku difficulty rating checker: how hard is your puzzle?": "Niveau de difficulté sudoku : testez votre grille",
    "Free sudoku difficulty checker: paste any puzzle to see its level, from Easy to Extreme, and its HoDoKu rating, and save the gauge as a picture.": "Testez gratuitement la difficulté d’un sudoku : collez une grille pour voir son niveau, de Facile à Extrême, sa difficulté HoDoKu, et gardez la jauge en image.",
    "Sudoku difficulty rating": "Difficulté d’un sudoku",
    "Sudoku difficulty checker": "Testez la difficulté d’un sudoku",
    "Paste any sudoku to see how hard it is: its level, from Easy to Extreme, and its HoDoKu rating, on a gauge you can save as a picture. It is free, and nothing is installed.": "Collez n’importe quel sudoku pour voir sa difficulté : son niveau, de Facile à Extrême, et sa difficulté HoDoKu, sur une jauge que vous pouvez enregistrer en image. C’est gratuit, et rien n’est installé.",
    "Rate your own sudoku": "Évaluez votre propre sudoku",
    "Rate this puzzle": "Évaluer cette grille",
    "Paste a puzzle: 81 characters, with 0 or . for empty cells": "Collez une grille : 81 caractères, avec 0 ou . pour les cases vides",
    "Paste a puzzle: 81 characters (0 or . for empty cells) on one line or nine, a pencil-mark grid, a sudokUI link, or a puzzle's link from the other sites sudokUI can import from": "Collez une grille : 81 caractères (0 ou . pour les cases vides) sur une ligne ou sur neuf, une grille de notes, un lien sudokUI, ou le lien d’une grille venant des autres sites depuis lesquels sudokUI peut importer",
    "This box needs JavaScript. You can also {open} and choose Import.": "Ce champ nécessite JavaScript. Vous pouvez aussi {open} et choisir Importer.",
    "open sudokUI": "ouvrir sudokUI",
    "A puzzle needs exactly 81 cells. This one has {n}.": "Une grille doit avoir exactement 81 cases. Celle-ci en a {n}.",
    "The puzzle is rated here, on your own device, by the same engine as the app, and is never sent anywhere: only a count that a rating was shown, or that its picture was saved or shared, goes to sudokUI, as the {privacy} explains. No string at hand? {open}, choose New, then Custom, and type the puzzle onto the board. See also {hodoku}.": "La grille est évaluée ici, sur votre propre appareil, par le même moteur que l’application, et n’est jamais envoyée nulle part : seul un décompte indiquant qu’une difficulté a été affichée, ou que son image a été enregistrée ou partagée, parvient à sudokUI, comme l’explique la {privacy}. Vous n’avez pas la grille sous forme de texte ? {open}, choisissez Nouveau, puis Grille personnalisée, et saisissez la grille case par case. Voir aussi {hodoku}.",
    "privacy page": "page de confidentialité",
    "Open sudokUI": "Ouvrez sudokUI",
    "how this compares with HoDoKu": "la comparaison avec HoDoKu",
    "The five levels and two picks": "Les cinq niveaux et deux choix plus resserrés",
    "Level": "Niveau",
    "Total score": "Difficulté HoDoKu",
    "Typical techniques": "Techniques typiques",
    "Score of every technique": "Points de chaque technique",
    "The cost added to a puzzle's HoDoKu rating each time the solver needs the technique, and how many of the puzzles sudokUI generates need it at least once (measured on {sample} puzzles).": "Le coût ajouté à la difficulté HoDoKu d’une grille chaque fois que le solveur a besoin de la technique, et la part des grilles générées par sudokUI qui en ont besoin au moins une fois (mesurée sur {sample} grilles).",
    "Technique": "Technique",
    "Class": "Niveau",
    "Score": "Points",
    "Needed in": "Nécessaire dans",
    "Every technique explained": "Toutes les techniques expliquées"
  }
};

export default part;
