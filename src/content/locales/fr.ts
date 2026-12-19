// French text of the Learn section: the glossary, the technique guide, the
// Intuition guide, How to solve, the rating, the landing pages and the
// interface strings. Keyed exactly like EN in ../learnLocale.ts; the
// terminology follows docs/translations.md (German and French) and
// docs/glossary_de_fr.md. tests/learnLocale.test.ts checks that every piece
// is here, in house style, with its placeholders and numbers.
import type { LearnLocale } from '../learnLocale';
import { COUNTS } from '../landing';
import { techNames, levels, categoryLabels } from './names.fr';

const fr: LearnLocale = {
  "techNames": techNames,
  "techDocs": {
    "FULL_HOUSE": {
      "what": "Une ligne, une colonne ou un bloc a huit de ses neuf cases remplies, si bien qu’il reste exactement une case vide.",
      "why": "Une unité doit contenir chaque chiffre de 1 à 9 exactement une fois : le seul chiffre absent des huit cases remplies se place donc dans la case vide.",
      "spot": "Cherchez une ligne, une colonne ou un bloc où huit chiffres sont déjà placés, puis trouvez quel chiffre de 1 à 9 manque."
    },
    "NAKED_SINGLE": {
      "what": "Il ne reste qu’un seul candidat dans une case vide, tous les autres chiffres ayant été exclus pour cette case.",
      "why": "Chaque case doit contenir un chiffre, et huit des neuf sont exclus ici : le seul candidat restant se place donc dans la case.",
      "spot": "Cherchez les cases vides dont la ligne, la colonne et le bloc montrent déjà ensemble beaucoup de chiffres différents, puis vérifiez s’il ne reste qu’un chiffre."
    },
    "HIDDEN_SINGLE": {
      "what": "Dans une ligne, une colonne ou un bloc, un chiffre X n’est candidat que dans une seule case, quels que soient les autres candidats de cette case.",
      "why": "Chaque unité doit contenir X une fois, et une seule case de cette unité peut encore le recevoir : X se place donc dans cette case.",
      "spot": "Prenez un chiffre à la fois, écartez toutes les cases qui voient un exemplaire déjà placé, et cherchez une unité où il ne lui reste qu’une place."
    },
    "LOCKED_PAIR": {
      "what": "Deux cases du même bloc et de la même ligne ou colonne sont des cases bivaluées avec les deux mêmes candidats, X et Y.",
      "why": "Ces deux cases prennent X et Y dans un ordre ou dans l’autre, donc aucune autre case qui voit les deux ne peut contenir l’un de ces chiffres. X et Y sont éliminés de toutes les autres cases du bloc et de la ligne ou colonne commune.",
      "spot": "Si deux cases bivaluées d’un bloc ont les mêmes candidats et partagent une ligne ou une colonne, cherchez ces chiffres ailleurs dans les deux unités."
    },
    "LOCKED_TRIPLE": {
      "what": "Trois cases vides d’un bloc, qui partagent aussi une ligne ou une colonne, ne contiennent à elles trois que les candidats X, Y et Z, sans qu’une case doive forcément avoir les trois.",
      "why": "Trois cases qui se voient toutes ont besoin de trois chiffres différents, et seuls X, Y et Z sont disponibles : les trois y sont donc utilisés. X, Y et Z sont éliminés de toutes les autres cases du bloc et de cette ligne ou colonne.",
      "spot": "Examinez les trois cases où un bloc croise une ligne ou une colonne : toutes doivent être vides et n’avoir à elles trois que trois candidats différents."
    },
    "LOCKED_CANDIDATES_1": {
      "what": "Dans un bloc, tous les candidats d’un chiffre X se trouvent sur la même ligne ou dans la même colonne, dans deux ou trois cases.",
      "why": "Le bloc doit contenir X, et toutes ses places possibles sont sur une ligne ou une colonne : le X de cette ligne ou colonne doit donc être dans le bloc. X est éliminé des cases de cette ligne ou colonne situées hors du bloc.",
      "spot": "Parcourez un bloc chiffre par chiffre : quand tous les candidats d’un chiffre partagent une ligne ou une colonne, suivez-la au-delà du bloc."
    },
    "LOCKED_CANDIDATES_2": {
      "what": "Dans une ligne ou une colonne, tous les candidats d’un chiffre X se trouvent dans le même bloc, dans deux ou trois cases.",
      "why": "La ligne ou colonne doit contenir X, et toutes ses places possibles sont dans un bloc : le X de ce bloc doit donc être sur cette ligne ou colonne. X est éliminé des cases du bloc situées hors de cette ligne ou colonne.",
      "spot": "Parcourez une ligne ou une colonne chiffre par chiffre : quand tous les candidats d’un chiffre tombent dans un bloc, examinez le reste de ce bloc."
    },
    "NAKED_PAIR": {
      "what": "Deux cases de la même unité qui contiennent chacune exactement les deux mêmes candidats, X et Y, et rien d’autre.",
      "why": "Une case doit prendre X et l’autre Y, dans un ordre ou dans l’autre, donc aucun des deux chiffres ne peut aller ailleurs dans une unité qui contient les deux cases. Retirez X et Y de toutes les autres cases de chacune de ces unités.",
      "spot": "Trouvez deux cases bivaluées qui se voient et montrent les deux mêmes chiffres, puis cherchez ces chiffres ailleurs dans chaque unité qu’elles partagent."
    },
    "NAKED_TRIPLE": {
      "what": "Trois cases vides de la même unité dont les candidats, pris ensemble, sont exactement trois chiffres X, Y et Z, sans qu’une case doive forcément avoir les trois.",
      "why": "Trois cases d’une unité ont besoin de trois chiffres différents, et seuls X, Y et Z sont disponibles : ces cases les prennent donc tous les trois. Retirez X, Y et Z de toutes les autres cases de chaque unité qui contient les trois cases.",
      "spot": "Dans une unité, rassemblez les cases qui n’ont que deux ou trois candidats et vérifiez si trois d’entre elles n’ont que trois chiffres à elles toutes."
    },
    "HIDDEN_PAIR": {
      "what": "Deux chiffres X et Y, encore absents d’une unité, dont les seules places dans cette unité sont les deux mêmes cases.",
      "why": "L’unité a besoin de X et de Y, et seules ces deux cases peuvent les recevoir : l’une doit donc être X et l’autre Y. Retirez de ces deux cases tous les candidats sauf X et Y.",
      "spot": "Parcourez une unité chiffre par chiffre en notant où chacun peut aller, et repérez deux chiffres limités aux deux mêmes cases."
    },
    "HIDDEN_TRIPLE": {
      "what": "Trois chiffres, encore absents d’une unité, dont les places dans cette unité tiennent dans les trois mêmes cases, sans qu’un chiffre doive forcément apparaître dans les trois.",
      "why": "L’unité a besoin des trois chiffres dans trois cases différentes, et seules ces trois cases peuvent les recevoir : les chiffres remplissent donc les trois cases. Retirez de ces trois cases tous les candidats sauf ces trois chiffres.",
      "spot": "Pour chaque chiffre absent d’une unité, listez ses cases possibles, puis cherchez trois chiffres dont les listes réunies ne désignent que trois cases."
    },
    "NAKED_QUADRUPLE": {
      "what": "Quatre cases vides de la même unité dont les candidats, pris ensemble, sont exactement quatre chiffres, sans qu’une case doive forcément avoir les quatre.",
      "why": "Quatre cases d’une unité ont besoin de quatre chiffres différents, et seuls ces quatre-là sont disponibles : les cases les prennent donc tous. Retirez ces quatre chiffres de toutes les autres cases de cette unité.",
      "spot": "Dans une unité avec beaucoup de cases vides, cherchez quatre cases dont les candidats ne sortent jamais des quatre mêmes chiffres."
    },
    "HIDDEN_QUADRUPLE": {
      "what": "Quatre chiffres, encore absents d’une unité, dont les places dans cette unité tiennent dans les quatre mêmes cases, sans qu’un chiffre doive forcément apparaître dans les quatre.",
      "why": "L’unité a besoin des quatre chiffres dans quatre cases différentes, et seules ces quatre cases peuvent les recevoir : les chiffres remplissent donc les quatre cases. Retirez de ces quatre cases tous les candidats sauf ces quatre chiffres.",
      "spot": "Dans une unité avec beaucoup de cases vides, trouvez les chiffres qui ont au plus quatre places, puis vérifiez si quatre d’entre eux tiennent dans les quatre mêmes cases."
    },
    "X_WING": {
      "what": "Le chiffre X a exactement deux candidats dans chacune de deux lignes, tous les quatre dans les deux mêmes colonnes, ou de même en échangeant lignes et colonnes.",
      "why": "Chaque ligne place X dans l’une des deux colonnes, et les deux lignes ne peuvent pas partager une colonne : chaque colonne reçoit donc son X de ces quatre cases. Retirez X de toutes les autres cases de ces colonnes, ou de ces lignes dans la forme inversée.",
      "spot": "Filtrez sur un chiffre et cherchez deux lignes, ou deux colonnes, dont les deux seuls candidats forment les coins d’un rectangle."
    },
    "SWORDFISH": {
      "what": "Le chiffre X a deux ou trois candidats dans chacune de trois lignes, tous dans les trois mêmes colonnes, ou de même en échangeant lignes et colonnes.",
      "why": "Chacune des trois lignes place X dans une colonne différente parmi les trois : les trois colonnes reçoivent donc leur X de ces lignes. Retirez X de toutes les autres cases de ces colonnes, ou de ces lignes dans la forme inversée.",
      "spot": "Filtrez sur un chiffre et trouvez trois lignes dont les candidats réunis ne couvrent que trois colonnes : une ligne peut n’en utiliser que deux."
    },
    "JELLYFISH": {
      "what": "Le chiffre X a deux à quatre candidats dans chacune de quatre lignes, tous dans les quatre mêmes colonnes, ou de même en échangeant lignes et colonnes.",
      "why": "Chacune des quatre lignes place X dans une colonne différente parmi les quatre : les quatre colonnes reçoivent donc leur X de ces lignes. Retirez X de toutes les autres cases de ces colonnes, ou de ces lignes dans la forme inversée.",
      "spot": "Filtrez sur un chiffre et trouvez quatre lignes dont les candidats réunis ne couvrent que quatre colonnes : une ligne peut n’en utiliser que deux."
    },
    "SQUIRMBAG": {
      "what": "Le chiffre X a deux à cinq candidats dans chacune de cinq lignes, tous dans les cinq mêmes colonnes, ou de même en échangeant lignes et colonnes.",
      "why": "Chacune des cinq lignes place X dans une colonne différente parmi les cinq : les cinq colonnes reçoivent donc leur X de ces lignes. Retirez X de toutes les autres cases de ces colonnes, ou de ces lignes dans la forme inversée.",
      "spot": "Regardez les colonnes hors du motif : au plus quatre ont encore besoin de X, et elles forment des poissons plus petits ou des singletons qui donnent les mêmes éliminations."
    },
    "WHALE": {
      "what": "Le chiffre X a deux à six candidats dans chacune de six lignes, tous dans les six mêmes colonnes, ou de même en échangeant lignes et colonnes.",
      "why": "Chacune des six lignes place X dans une colonne différente parmi les six : les six colonnes reçoivent donc leur X de ces lignes. Retirez X de toutes les autres cases de ces colonnes, ou de ces lignes dans la forme inversée.",
      "spot": "Regardez les colonnes hors du motif : au plus trois ont encore besoin de X, et elles forment des poissons plus petits ou des singletons qui donnent les mêmes éliminations."
    },
    "LEVIATHAN": {
      "what": "Le chiffre X a deux à sept candidats dans chacune de sept lignes, tous dans les sept mêmes colonnes, ou de même en échangeant lignes et colonnes.",
      "why": "Chacune des sept lignes place X dans une colonne différente parmi les sept : les sept colonnes reçoivent donc leur X de ces lignes. Retirez X de toutes les autres cases de ces colonnes, ou de ces lignes dans la forme inversée.",
      "spot": "Regardez les colonnes hors du motif : au plus deux ont encore besoin de X, et elles forment un X-Wing ou des singletons qui donnent les mêmes éliminations."
    },
    "REMOTE_PAIR": {
      "what": "Une chaîne d’au moins quatre cases bivaluées qui ont toutes les deux mêmes candidats X et Y, chaque case voyant la suivante.",
      "why": "Deux cases consécutives de la chaîne doivent différer, donc la chaîne alterne entre X et Y. Une case hors de la chaîne qui voit deux de ses cases séparées par un nombre impair de liens voit un X et un Y : X et Y en sont donc tous deux retirés.",
      "spot": "Trouvez au moins quatre cases bivaluées ayant les deux mêmes candidats, reliez celles qui se voient, et coloriez la chaîne en alternant deux couleurs."
    },
    "CHUTE_REMOTE_PAIR": {
      "what": "Deux cases bivaluées contenant chacune X et Y, dans une même bande ou pile (trois blocs alignés), ne se voient pas, et les trois cases de celle-ci qui ne voient aucune d’elles n’ont aucun X, placé ou candidat.",
      "why": "Le bloc de ces trois cases doit avoir son X dans la ligne ou la colonne d’une case de la paire, ce qui fait de cette case un Y. Y est retiré de toute case qui voit les deux cases de la paire, et X aussi si les trois cases n’ont pas non plus de Y.",
      "spot": "Cherchez dans chaque bande ou pile deux cases bivaluées identiques sans unité commune, puis testez X puis Y dans les trois cases de celle-ci qui ne voient aucune d’elles."
    },
    "BUG_PLUS_1": {
      "what": "Toutes les cases non résolues sont bivaluées sauf une, qui a trois candidats, et chaque candidat apparaît exactement deux fois par unité, sauf X, trois fois dans chacune des unités de cette case.",
      "why": "Sans X dans cette case, la grille ne serait faite que de cases bivaluées avec chaque candidat deux fois par unité, et toute solution aurait une jumelle utilisant l’autre candidat de chaque case. Si la grille a une seule solution, X se place donc dans cette case.",
      "spot": "Quand toutes les cases non résolues sauf une sont bivaluées, trouvez la case à trois candidats : celui qui apparaît trois fois dans sa ligne est X."
    },
    "SKYSCRAPER": {
      "what": "Deux lignes (ou colonnes) contiennent chacune une paire conjuguée du chiffre X ; une extrémité de chacune se trouve dans la même colonne (ou ligne), et les autres extrémités ne se voient pas.",
      "why": "Les deux extrémités situées dans la même colonne (ou ligne) ne peuvent pas être X toutes les deux, donc au moins une des deux autres extrémités est X. X est éliminé de toute case hors du motif qui voit ces deux extrémités.",
      "spot": "Choisissez un chiffre, trouvez deux lignes où il a exactement deux places, et vérifiez si deux de ces places sont dans la même colonne."
    },
    "TWO_STRING_KITE": {
      "what": "Une ligne et une colonne contiennent chacune une paire conjuguée de X, sur quatre cases différentes ; une extrémité de chacune se trouve dans un même bloc, et les autres ne se voient pas.",
      "why": "Les deux extrémités situées dans le bloc commun ne peuvent pas être X toutes les deux, donc au moins une des deux autres extrémités est X. X est éliminé de toute case hors du motif qui voit ces deux extrémités.",
      "spot": "Trouvez un bloc où une paire conjuguée de ligne et une paire conjuguée de colonne ont chacune une extrémité, puis examinez la case qui voit leurs deux autres extrémités."
    },
    "TURBOT_FISH": {
      "what": "Le chiffre X forme deux paires conjuguées sur quatre cases différentes ; une extrémité d’une paire voit une extrémité de l’autre, et les extrémités restantes ne se voient pas.",
      "why": "Les deux extrémités qui se voient ne peuvent pas être X toutes les deux, donc au moins une des extrémités restantes est X. X est éliminé de toute case hors du motif qui voit les deux extrémités restantes.",
      "spot": "Le gratte-ciel et le cerf-volant (2-String Kite) en sont des cas particuliers ; sinon, cherchez des formes où au moins une des paires conjuguées est dans un bloc."
    },
    "EMPTY_RECTANGLE": {
      "what": "Les candidats X d’un bloc sont tous sur une ligne et une colonne ; une colonne (ou ligne) hors du bloc n’a que deux places pour X, dont une sur cette ligne (ou colonne).",
      "why": "L’une des deux places est X ; si c’est celle de la ligne du bloc, le X du bloc est dans sa colonne. Dans les deux cas, la case hors du bloc où cette colonne croise la ligne de l’autre place voit un X et le perd.",
      "spot": "Cherchez un bloc où quatre cases formant un rectangle n’ont pas de candidat X, ce qui laisse X sur une ligne et une colonne."
    },
    "W_WING": {
      "what": "Deux cases bivaluées, ayant toutes deux les candidats X et Z, ne se voient pas ; une paire conjuguée de X a une extrémité qui voit la première, l’autre qui voit la seconde.",
      "why": "Une extrémité de la paire conjuguée est forcément X, donc la case bivaluée qu’elle voit perd X et devient Z. Au moins une case bivaluée est donc Z : Z est éliminé de toute case hors du motif qui voit les deux cases bivaluées.",
      "spot": "Trouvez deux cases bivaluées identiques qui ne se voient pas, puis cherchez sur l’un de leurs chiffres une paire conjuguée qui les relie."
    },
    "XY_WING": {
      "what": "Une case pivot bivaluée avec les candidats X et Y voit deux pinces bivaluées, l’une avec les candidats X et Z, l’autre avec les candidats Y et Z.",
      "why": "Si le pivot est X, la pince qui a X devient Z ; si le pivot est Y, la pince qui a Y devient Z. Au moins une pince est donc Z : Z est éliminé de toute autre case qui voit les deux pinces.",
      "spot": "À partir d’une case bivaluée, parcourez les cases bivaluées qu’elle voit pour en trouver deux qui se partagent ses chiffres et ont un nouveau chiffre en commun."
    },
    "XYZ_WING": {
      "what": "Une case pivot avec exactement trois candidats X, Y et Z voit deux pinces bivaluées, l’une avec les candidats X et Z, l’autre avec les candidats Y et Z.",
      "why": "Si le pivot est X ou Y, la pince qui contient ce chiffre devient Z ; sinon, le pivot lui-même est Z. Au moins une des trois cases est donc Z : Z est éliminé de toute autre case qui voit les trois.",
      "spot": "Trouvez une case à trois candidats, puis cherchez dans son bloc et sur sa ligne ou sa colonne deux cases bivaluées contenant des paires différentes de ses candidats."
    },
    "WXYZ_WING": {
      "what": "Trois cases d’une unité contiennent à elles trois exactement les candidats W, X, Y et Z ; une quatrième case, bivaluée avec X et Z, voit chacune de celles qui ont X.",
      "why": "Si la case bivaluée est X, les trois cases perdent X et doivent se partager W, Y et Z, donc l’une d’elles est Z ; sinon, la case bivaluée est Z. Z est éliminé de toute autre case qui voit toutes les cases du motif ayant le candidat Z.",
      "spot": "Cherchez trois cases d’une unité ayant à elles trois quatre candidats, puis une quatrième case, bivaluée, à proximité, formée de deux de ces chiffres."
    },
    "UNIQUENESS_1": {
      "what": "Quatre cases formant un rectangle sur exactement deux blocs, dont trois ne contiennent que X et Y et la quatrième contient X, Y et au moins un autre candidat.",
      "why": "Si la quatrième case était X ou Y, les quatre cases ne contiendraient que X et Y, et les échanger donnerait une deuxième solution. Si la grille a une seule solution, X et Y sont donc retirés de la quatrième case.",
      "spot": "Cherchez trois cases bivaluées avec les deux mêmes candidats sur trois coins d’un rectangle situé sur exactement deux blocs."
    },
    "UNIQUENESS_2": {
      "what": "Un rectangle sur exactement deux blocs dont deux coins ne contiennent que X et Y et les deux autres contiennent chacun exactement X, Y et Z.",
      "why": "Si aucun de ces deux coins n’était Z, le rectangle ne contiendrait que X et Y, et les échanger donnerait une deuxième solution. Si la grille a une seule solution, au moins l’un est donc Z, et Z est retiré de toute autre case qui voit les deux.",
      "spot": "Trouvez deux cases bivaluées avec la même paire sur un rectangle, puis vérifiez si les deux coins restants ajoutent le même candidat supplémentaire, et lui seul."
    },
    "UNIQUENESS_3": {
      "what": "Un rectangle sur exactement deux blocs : deux coins ne contiennent que X et Y, les autres partagent une unité, et leurs candidats supplémentaires et ceux de K autres cases de cette unité font K+1 chiffres en tout.",
      "why": "Si la grille a une seule solution, l’un de ces coins prend un candidat supplémentaire, sinon échanger X et Y donnerait une deuxième solution. Ce coin et les K cases utilisent les K+1 chiffres, qui sont retirés des autres cases de cette unité hors du rectangle.",
      "spot": "Quand les deux coins ayant des candidats supplémentaires partagent une unité, cherchez-y des cases dont tous les candidats sont parmi ces candidats supplémentaires."
    },
    "UNIQUENESS_4": {
      "what": "Un rectangle sur exactement deux blocs : deux coins ne contiennent que X et Y, les deux autres ont aussi des candidats supplémentaires et sont les seules places de X dans une unité commune.",
      "why": "L’un de ces deux coins est forcément X. Si l’autre était Y, le rectangle ne contiendrait que X et Y et les échanger donnerait une deuxième solution : si la grille a une seule solution, Y est donc retiré de ces deux coins.",
      "spot": "Après avoir trouvé deux coins bivalués, vérifiez si X ou Y a exactement deux places dans une unité commune aux deux autres coins."
    },
    "UNIQUENESS_5": {
      "what": "Un rectangle sur exactement deux blocs dont un coin ne contient que X et Y et les trois autres contiennent chacun exactement X, Y et Z.",
      "why": "Si aucun des trois n’était Z, le rectangle ne contiendrait que X et Y, et les échanger donnerait une deuxième solution. Si la grille a une seule solution, au moins l’un est donc Z, et Z est retiré des autres cases qui voient les trois.",
      "spot": "Partez d’une case bivaluée et cherchez un rectangle dont les trois autres coins montrent chacun la même paire plus un même candidat supplémentaire."
    },
    "UNIQUENESS_6": {
      "what": "Un rectangle sur exactement deux blocs : deux coins opposés ne contiennent que X et Y, les autres ont aussi des candidats supplémentaires, et ses deux lignes, ou ses deux colonnes, n’ont pas d’autre X.",
      "why": "Si un coin avec des candidats supplémentaires était X, le reste du rectangle serait réduit à X et Y, et les échanger donnerait une deuxième solution. Si la grille a une seule solution, X est donc retiré des deux coins qui ont des candidats supplémentaires.",
      "spot": "Avec des coins bivalués en diagonale, vérifiez si X ou Y forme une paire conjuguée dans le rectangle sur les deux lignes ou sur les deux colonnes."
    },
    "HIDDEN_RECTANGLE": {
      "what": "Un rectangle sur exactement deux blocs avec X et Y dans chaque coin, l’un n’ayant rien d’autre, et X limité aux coins du rectangle dans la ligne et la colonne du coin opposé.",
      "why": "Si le coin opposé était Y, X serait forcé dans les deux coins adjacents et Y dans la case bivaluée, si bien que X et Y pourraient s’échanger pour une deuxième solution. Si la grille a une seule solution, Y est donc retiré du coin opposé.",
      "spot": "À partir d’une case bivaluée, examinez le coin opposé : l’un des deux chiffres doit former une paire conjuguée à la fois dans la ligne et dans la colonne de ce coin."
    },
    "AVOIDABLE_RECTANGLE_1": {
      "what": "Un rectangle sur exactement deux blocs avec trois coins résolus, dont aucun n’est un chiffre donné : les deux qui voient le coin non résolu sont Y, et celui qui lui est opposé est X.",
      "why": "Si le coin non résolu était X, les quatre cases ne contiendraient que X et Y, et les échanger donnerait une deuxième solution sans toucher à aucun chiffre donné. Si la grille a une seule solution, X est donc retiré de ce coin.",
      "spot": "Distinguez bien à l’œil les chiffres donnés de vos propres placements, puis cherchez trois de vos placements sur un rectangle n’utilisant que deux chiffres."
    },
    "AVOIDABLE_RECTANGLE_2": {
      "what": "Un rectangle sur exactement deux blocs : deux coins d’une même ligne ou colonne sont résolus, sans être des chiffres donnés, et chaque coin non résolu ne contient que Z et le chiffre du coin opposé en diagonale.",
      "why": "Si aucun des coins non résolus n’était Z, le rectangle contiendrait deux chiffres échangeables sans toucher à un chiffre donné, ce qui ferait une deuxième solution. Si la grille a une seule solution, l’un est donc Z, et Z est retiré de toute autre case qui voit les deux.",
      "spot": "Cherchez deux de vos propres placements sur une même ligne ou colonne d’un rectangle dont les coins restants sont des cases bivaluées ayant un candidat commun."
    },
    "EXTENDED_RECTANGLE": {
      "what": "Six cases non résolues au croisement de deux lignes et trois colonnes, ou de deux colonnes et trois lignes, sur exactement trois blocs, contenant trois chiffres plus les candidats supplémentaires d’une case ou un chiffre supplémentaire.",
      "why": "Sans candidats supplémentaires, les deux cases de chaque bloc pourraient échanger leurs valeurs, ce qui donnerait une deuxième solution. Si la grille a une seule solution, la case qui a des candidats supplémentaires perd les trois chiffres, ou le chiffre supplémentaire est retiré des cases extérieures qui voient chaque case du motif qui le contient.",
      "spot": "Cherchez trois chiffres qui reviennent dans deux lignes ou deux colonnes traversant les trois mêmes blocs, avec une paire de cases par bloc."
    },
    "FINNED_X_WING": {
      "what": "Deux lignes (ou colonnes) ont le candidat X aux quatre coins d’un rectangle, et leurs seuls autres candidats X, les ailerons, sont tous dans le bloc d’un des coins.",
      "why": "Si aucun aileron n’est vrai, un X-Wing simple retire X ailleurs dans ses colonnes ; si l’un l’est, son bloc n’a pas d’autre X. Les cases de ces colonnes situées dans le bloc des ailerons, hors des deux lignes, perdent X, ou de même en échangeant lignes et colonnes.",
      "spot": "Cherchez deux lignes ou colonnes qui formeraient un X-Wing sans quelques candidats en trop, tous dans le bloc d’un des coins."
    },
    "SASHIMI_X_WING": {
      "what": "Deux lignes (ou colonnes) ont le candidat X à trois coins d’un rectangle, et leurs seuls autres candidats X, les ailerons, sont tous dans le bloc du coin manquant.",
      "why": "Si aucun aileron n’est vrai, les deux colonnes reçoivent leur X des deux lignes ; si l’un l’est, son bloc n’a pas d’autre X. Les cases de ces colonnes situées dans le bloc des ailerons, hors des deux lignes, perdent X, ou de même en échangeant lignes et colonnes.",
      "spot": "Cherchez un X-Wing auquel il manque un coin, où la ligne ou la colonne du coin manquant a ses autres candidats X dans le bloc de ce coin."
    },
    "FINNED_SWORDFISH": {
      "what": "Trois lignes (ou colonnes) n’ont le candidat X que dans trois colonnes (ou lignes) communes, plus des ailerons, des cases en trop toutes dans un même bloc, avec au moins deux candidats hors aileron par ligne.",
      "why": "Si aucun aileron n’est vrai, un Swordfish simple retire X ailleurs dans ses colonnes ; si l’un l’est, son bloc n’a pas d’autre X. Les cases de ces colonnes situées dans le bloc des ailerons, hors des trois lignes, perdent X, ou de même en échangeant lignes et colonnes.",
      "spot": "Quand trois lignes forment presque un Swordfish, vérifiez si tous les candidats X en trop sont dans un même bloc traversé par l’une de ses trois colonnes."
    },
    "SASHIMI_SWORDFISH": {
      "what": "Trois lignes (ou colonnes) n’ont le candidat X que dans trois colonnes (ou lignes) communes, plus des ailerons, des cases en trop dans un même bloc, et une ligne à aileron n’a qu’un candidat hors aileron.",
      "why": "Si aucun aileron n’est vrai, les trois colonnes reçoivent leur X des trois lignes ; si l’un l’est, son bloc n’a pas d’autre X. Les cases de ces colonnes situées dans le bloc des ailerons, hors des trois lignes, perdent X, ou de même en échangeant lignes et colonnes.",
      "spot": "Cherchez un Swordfish dont une ligne n’a qu’un seul candidat hors aileron, plus d’autres candidats X dans un bloc traversé par une autre colonne du Swordfish."
    },
    "FINNED_JELLYFISH": {
      "what": "Quatre lignes (ou colonnes) n’ont le candidat X que dans quatre colonnes (ou lignes) communes, plus des ailerons, des cases en trop toutes dans un même bloc, avec au moins deux candidats hors aileron par ligne.",
      "why": "Si aucun aileron n’est vrai, un Jellyfish simple retire X ailleurs dans ses colonnes ; si l’un l’est, son bloc n’a pas d’autre X. Les cases de ces colonnes situées dans le bloc des ailerons, hors des quatre lignes, perdent X, ou de même en échangeant lignes et colonnes.",
      "spot": "Trouvez quatre lignes dont les candidats X tiennent dans quatre colonnes à part quelques candidats en trop, tous dans un bloc traversé par l’une de ces colonnes."
    },
    "SASHIMI_JELLYFISH": {
      "what": "Quatre lignes (ou colonnes) n’ont le candidat X que dans quatre colonnes (ou lignes) communes, plus des ailerons, des cases en trop dans un même bloc, et une ligne à aileron n’a qu’un candidat hors aileron.",
      "why": "Si aucun aileron n’est vrai, les quatre colonnes reçoivent leur X des quatre lignes ; si l’un l’est, son bloc n’a pas d’autre X. Les cases de ces colonnes situées dans le bloc des ailerons, hors des quatre lignes, perdent X, ou de même en échangeant lignes et colonnes.",
      "spot": "Trouvez quatre lignes qui tiennent dans quatre colonnes, dont une n’a qu’un seul candidat hors aileron, ses candidats en trop étant dans un bloc traversé par une autre colonne."
    },
    "SUE_DE_COQ": {
      "what": "Deux ou trois cases d’un bloc sur une même ligne ou colonne contiennent deux candidats de plus qu’il n’y a de cases ; deux cases bivaluées, une ailleurs dans chaque unité, se partagent quatre de ces candidats.",
      "why": "Avec autant de cases que de candidats, le motif place chaque candidat une fois. Les candidats de la case bivaluée du bloc sont retirés du reste du bloc, ceux de l’autre case bivaluée du reste de la ligne ou colonne, et tout candidat restant des deux.",
      "spot": "Cherchez des cases chargées là où un bloc croise une ligne ou une colonne ; des cases bivaluées, ou des groupes plus grands, ailleurs dans chaque unité peuvent compléter le compte."
    },
    "SIMPLE_COLORS": {
      "what": "Pour un chiffre X, les cases reliées par des paires conjuguées forment une grappe, coloriée en deux couleurs de sorte que les deux cases de chaque paire conjuguée aient des couleurs opposées.",
      "why": "Une couleur a X dans toutes ses cases, l’autre dans aucune. Si deux cases d’une même couleur se voient, cette couleur est fausse et X est retiré de toutes ses cases ; toute case non coloriée qui voit des cases des deux couleurs perd aussi X.",
      "spot": "Choisissez un chiffre, marquez chaque unité où il a exactement deux places, et suivez les paires qui partagent une case pour construire la grappe."
    },
    "MULTI_COLORS": {
      "what": "Pour un chiffre X, deux grappes distinctes de paires conjuguées sont chacune coloriées en alternance avec leurs deux propres couleurs, et une case de l’une voit une case de l’autre.",
      "why": "Deux couleurs qui se voient ne peuvent pas être vraies toutes les deux, donc X est retiré de toute case hors des deux grappes qui voit des cases des deux couleurs restantes. Une couleur qui voit les deux couleurs de l’autre grappe est fausse : retirez X de toutes ses cases.",
      "spot": "Coloriez en quatre couleurs deux grappes distinctes du même chiffre, puis cherchez une unité contenant une case coloriée de chaque grappe."
    },
    "MEDUSA_3D": {
      "what": "Des candidats de plusieurs chiffres, reliés par des paires conjuguées ou par une case bivaluée commune, forment une grappe coloriée en alternance en deux couleurs, de sorte que les candidats liés aient des couleurs opposées.",
      "why": "Exactement une couleur est entièrement vraie. Une couleur entière est retirée si elle met deux chiffres dans une case, un chiffre deux fois dans une unité, ou laisse une case sans candidat ; un candidat non colorié est retiré s’il est faux quelle que soit la couleur vraie.",
      "spot": "Partez d’une case bivaluée et étendez-vous par les paires conjuguées et les autres cases bivaluées, en coloriant les candidats en alternance au fur et à mesure."
    },
    "X_CHAIN": {
      "what": "Au moins quatre cases ayant le candidat X forment une chaîne dont les liens alternent entre paires conjuguées (forts) et cases qui se voient (faibles), en commençant et finissant par un lien fort.",
      "why": "Si une extrémité n’est pas X, les liens forts imposent X et les liens faibles l’interdisent tour à tour, ce qui rend l’autre extrémité X. Au moins une extrémité est donc X : X est retiré de toute case hors de la chaîne qui voit les deux extrémités.",
      "spot": "Filtrez la grille sur un chiffre, marquez ses paires conjuguées, et reliez les paires bout à bout partout où deux de leurs cases se voient."
    },
    "X_CYCLES": {
      "what": "Une boucle fermée de cases ayant le candidat X dont les liens alternent fort et faible tout du long, ou partout sauf en une case où se rejoignent deux liens forts ou deux liens faibles.",
      "why": "Dans une boucle qui alterne parfaitement, chaque lien faible a X à une extrémité, donc X est retiré des cases extérieures qui voient les deux extrémités d’un lien faible. Deux liens forts qui se rejoignent placent X dans leur case, et deux liens faibles l’en retirent.",
      "spot": "Tracez les paires conjuguées d’un chiffre, reliez-les là où des cases se voient, et vérifiez si la chaîne revient à sa case de départ."
    },
    "GROUPED_X_CYCLES": {
      "what": "Une boucle X-Cycle où un groupe de deux ou trois candidats X, dans un même bloc et une même ligne ou colonne, agit comme une seule case, vraie si l’un de ses membres est X.",
      "why": "Voir un groupe, c’est voir chacun de ses membres. Une boucle qui alterne parfaitement retire X des cases extérieures qui voient les deux extrémités d’un lien faible ; un nœud qui joint deux liens forts est vrai, donc les cases qui le voient perdent X, et un nœud qui joint deux liens faibles perd X.",
      "spot": "Cherchez une unité dont les candidats X sont tous dans un groupe plus une autre case ou un autre groupe : ces deux extrémités sont reliées par un lien fort."
    },
    "XY_CHAIN": {
      "what": "Une chaîne de cases bivaluées, chacune voyant la suivante et reliée à elle par un candidat commun qui change à chaque case, laissant aux deux extrémités un candidat Z inutilisé.",
      "why": "Si une extrémité n’est pas Z, elle prend son candidat de liaison, ce qui force chaque case suivante sur son autre candidat jusqu’à ce que l’extrémité opposée devienne Z. Au moins une extrémité est Z : Z est donc retiré de toute case hors de la chaîne qui voit les deux extrémités.",
      "spot": "Partez d’une case bivaluée, supposez qu’elle n’est pas Z, suivez les chiffres forcés à travers les cases bivaluées, et arrêtez-vous quand l’une devient Z."
    },
    "TWINNED_XY_CHAIN": {
      "what": "Six cases au croisement de deux lignes et trois colonnes, ou l’inverse, ayant à elles toutes exactement six chiffres différents comme candidats, les cases du motif qui contiennent un même chiffre se voyant toutes.",
      "why": "Chaque chiffre peut remplir au plus une case du motif, or six cases demandent six chiffres : chaque chiffre est donc utilisé exactement une fois. Chacun des six chiffres, X, est retiré de toute case hors du motif qui voit toutes les cases du motif contenant X.",
      "spot": "Trouvez trois cases bivaluées d’une même ligne ou colonne qui partagent un chiffre, puis cherchez les trois autres cases sur une ligne ou une colonne parallèle."
    },
    "NICE_LOOP": {
      "what": "Une boucle de candidats dont les liens alternent fort et faible, soit parfaitement sur tout le tour, soit partout sauf en un candidat où se rejoignent deux liens forts ou deux liens faibles.",
      "why": "Si l’alternance est parfaite, une extrémité de chaque lien faible est vraie : si les deux extrémités partagent une case, ses autres candidats partent, sinon leur chiffre quitte les cases qui voient les deux. Un candidat où se rejoignent deux liens forts est placé, celui où se rejoignent deux liens faibles est éliminé.",
      "spot": "Suivez des liens alternés à partir d’une case bivaluée ou d’une paire conjuguée, et guettez le moment où la chaîne revient se lier à son candidat de départ."
    },
    "GROUPED_NICE_LOOP": {
      "what": "Un Nice Loop avec au moins un nœud groupé : deux ou trois cases ayant le candidat X dans un même bloc et une même ligne ou colonne, vrai si l’une devient X.",
      "why": "Si l’alternance est parfaite, une extrémité de chaque lien faible est vraie, ce qui élimine tout candidat lié faiblement à ses deux extrémités. Un nœud où se rejoignent deux liens forts est vrai : un candidat est placé, un groupe retire X des cases extérieures qui voient toutes ses cases.",
      "spot": "Quand les seules places de X dans une unité sont un groupe plus une autre case ou un autre groupe, utilisez ce lien fort pour prolonger une boucle."
    },
    "ALS_XZ": {
      "what": "Deux ALS (ensembles presque verrouillés), chacun dans une unité, sans case commune, contiennent tous les deux les chiffres X et Z, et chaque X de l’un voit chaque X de l’autre.",
      "why": "X ne peut pas être placé dans les deux ensembles, donc au moins un ensemble se retrouve avec autant de candidats que de cases et doit contenir Z. Z est donc retiré de toute case hors des deux ensembles qui voit chaque Z des deux ensembles.",
      "spot": "Commencez par de petits ensembles comme les cases bivaluées, trouvez-en deux qui partagent deux chiffres, puis vérifiez si les cases de l’un de ces chiffres se voient toutes."
    },
    "ALS_XY_WING": {
      "what": "Trois ALS (ensembles presque verrouillés) sans case commune : chaque X de la charnière voit chaque X d’une aile, chaque Y de la charnière voit chaque Y de l’autre, et les deux ailes contiennent un autre chiffre Z.",
      "why": "Il ne peut manquer qu’un chiffre à la charnière, donc elle contient X ou Y, ce qui retire ce chiffre de l’aile correspondante, qui devient un ensemble verrouillé contenant Z. Z est donc retiré de toute case hors des trois ensembles qui voit chaque Z des deux ailes.",
      "spot": "Imaginez un XY-Wing dont les cases sont devenues des ensembles : trouvez une charnière liée à deux ailes par des chiffres différents, puis cherchez un Z commun."
    },
    "ALS_XY_CHAIN": {
      "what": "Quatre ALS (ensembles presque verrouillés) forment une chaîne : deux ensembles consécutifs partagent un chiffre de liaison dont les cases se voient toutes, les liaisons de chaque ensemble intermédiaire diffèrent, et les deux extrémités contiennent un autre chiffre Z.",
      "why": "Si une extrémité ne contient pas Z, elle se verrouille et place son chiffre de liaison, qui est retiré de l’ensemble suivant, et ainsi de suite jusqu’à ce que l’extrémité opposée doive placer Z. Z est donc retiré de toute case hors de la chaîne qui voit chaque Z des deux extrémités.",
      "spot": "Construisez la chaîne maillon par maillon à partir de petits ensembles comme les cases bivaluées, et après trois liaisons, vérifiez si les deux extrémités ont un candidat commun."
    },
    "AIC": {
      "what": "Une chaîne de candidats, qui peut mêler plusieurs chiffres, dont les liens alternent fort, faible, fort et ainsi de suite, en commençant et finissant par un lien fort.",
      "why": "Si une extrémité est fausse, les liens forcent l’autre à être vraie : au moins une extrémité est donc vraie. Tout candidat lié faiblement aux deux extrémités est éliminé, que ce soit par une case commune ou par le même chiffre dans des cases qui se voient.",
      "spot": "Les paires conjuguées et les cases bivaluées donnent les liens forts : reliez-les là où deux candidats partagent une case, ou un chiffre et une unité."
    },
    "AIC_GROUPED": {
      "what": "Une chaîne AIC avec au moins un nœud groupé : deux ou trois cases ayant le candidat X dans un même bloc et une même ligne ou colonne, vrai si l’une devient X.",
      "why": "Un groupe et un autre nœud X sont liés fortement quand ils sont à eux deux les seules places de X dans une unité, faiblement quand toutes leurs cases se voient. Au moins une extrémité de la chaîne est vraie : tout candidat lié faiblement aux deux extrémités est donc éliminé.",
      "spot": "Quand une chaîne bloque sur une unité où X a trois places, vérifiez si deux d’entre elles forment un groupe, ce qui rétablit un lien fort."
    },
    "AIC_ALS": {
      "what": "Une chaîne AIC qui utilise un ALS comme lien fort entre deux de ses chiffres : si X n’est nulle part dans l’ALS, Y doit s’y trouver quelque part.",
      "why": "Sans X, l’ALS a N candidats pour N cases, donc tous sont placés, Y compris. Au moins une extrémité est vraie, ce qui élimine les candidats liés faiblement aux deux : un chiffre de l’ALS est lié faiblement à ce chiffre dans les cases extérieures qui voient chaque case de l’ALS qui le contient.",
      "spot": "Une case bivaluée donne déjà un lien fort ; regardez donc ensuite deux cases d’une même unité qui ont à elles deux trois candidats."
    },
    "DEATH_BLOSSOM": {
      "what": "Chaque candidat d’une case tige a son propre pétale, un ALS (ensemble presque verrouillé) qui n’a ce candidat que dans des cases voyant la tige ; chaque pétale contient Z, que la tige n’a pas.",
      "why": "Quel que soit le chiffre que prend la tige, il est retiré de son pétale, qui devient un ensemble verrouillé et doit contenir Z. Z est donc retiré de toute case hors de la tige et des pétales qui voit chaque Z de chaque pétale.",
      "spot": "Partez d’une case à deux ou trois candidats, puis cherchez à proximité un petit ensemble par candidat, tous ayant en commun un autre chiffre."
    },
    "FRANKEN_X_WING": {
      "what": "Deux unités de base (lignes ou blocs) sans candidat X commun ont tous leurs candidats X dans deux unités de couverture (colonnes ou blocs) qui n’en partagent aucun, ou lignes et colonnes échangées.",
      "why": "Chaque unité de base place X une fois, dans des cases distinctes, et chaque unité de couverture n’a de place que pour un X : les deux unités de couverture reçoivent donc le leur de la base. Retirez X de toutes les cases des unités de couverture situées hors des unités de base.",
      "spot": "Filtrez sur X et confrontez deux lignes ou blocs à deux colonnes ou blocs : au moins une des quatre unités doit être un bloc."
    },
    "FRANKEN_SWORDFISH": {
      "what": "Trois unités de base (lignes ou blocs) sans candidat X commun ont tous leurs candidats X dans trois unités de couverture (colonnes ou blocs) qui n’en partagent aucun, ou lignes et colonnes échangées.",
      "why": "Chaque unité de base place X une fois, dans des cases distinctes, et chaque unité de couverture n’a de place que pour un X : les trois unités de couverture reçoivent donc le leur de la base. Retirez X de toutes les cases des unités de couverture situées hors des unités de base.",
      "spot": "Filtrez sur X et confrontez trois lignes ou blocs à trois colonnes ou blocs : au moins une des six unités doit être un bloc."
    },
    "FINNED_FRANKEN_X_WING": {
      "what": "Un Franken X-Wing à aileron : deux lignes ou blocs contre deux colonnes ou blocs, dont la base contient aussi des ailerons, candidats hors des unités de couverture ou dans deux unités de base.",
      "why": "Si aucun aileron n’est X, la base place X dans les deux unités de couverture, un dans chacune : leurs autres cases perdent X. Si un aileron est X, les cases qui le voient perdent X. Retirez donc X des cases de couverture hors de la base qui voient tous les ailerons.",
      "spot": "Quand un Franken X-Wing est presque complet, notez les candidats en trop comme ailerons et cherchez les cases de couverture qui les voient tous."
    },
    "FINNED_FRANKEN_SWORDFISH": {
      "what": "Un Franken Swordfish à aileron : trois lignes ou blocs contre trois colonnes ou blocs, dont la base contient aussi des ailerons, candidats hors des unités de couverture ou dans deux unités de base.",
      "why": "Si aucun aileron n’est X, la base place X dans les trois unités de couverture, un dans chacune : leurs autres cases perdent X. Si un aileron est X, les cases qui le voient perdent X. Retirez donc X des cases de couverture hors de la base qui voient tous les ailerons.",
      "spot": "Quand un Franken Swordfish est presque complet, notez les candidats en trop comme ailerons et cherchez les cases de couverture qui les voient tous."
    },
    "FIREWORKS": {
      "what": "Trois chiffres absents d’une ligne et d’une colonne dont les candidats dans ces deux unités, hors du bloc où elles se croisent, sont tous dans une seule case aile de chacune.",
      "why": "Chaque chiffre est dans une aile, ou sinon dans le bloc à la fois pour la ligne et pour la colonne, ce qui ne peut être que la case où elles se croisent. Trois chiffres remplissent donc ces trois cases, qui perdent tous leurs candidats sauf ces trois chiffres.",
      "spot": "Examinez une ligne et une colonne qui se croisent dans un bloc à la recherche de chiffres dont les candidats hors de ce bloc sont dans une seule case de chacune."
    },
    "TRIDAGON": {
      "what": "Quatre blocs formant un rectangle ont chacun trois cases en diagonale, l’un orienté à l’inverse des trois autres ; une seule case, le gardien, a des candidats autres que X, Y, Z.",
      "why": "Douze cases de ce type ne peuvent jamais toutes être remplies avec X, Y et Z sans répéter un chiffre dans une ligne, une colonne ou un bloc. Le gardien doit donc prendre l’un de ses autres candidats, et X, Y et Z en sont éliminés.",
      "spot": "Cherchez quatre blocs remplis des trois mêmes candidats ; les diagonales peuvent repasser d’un bord du bloc à l’autre, en se décalant à droite ou à gauche en descendant."
    },
    "SK_LOOP": {
      "what": "Quatre cases résolues formant un rectangle sur quatre blocs ; leurs lignes et colonnes à l’intérieur de ces blocs donnent huit paires de cases, chacune avec quatre candidats, dont deux partagés avec chaque paire adjacente.",
      "why": "Deux paires adjacentes partagent un bloc, une ligne ou une colonne, donc chaque chiffre partagé ne tient qu’une fois dans leurs quatre cases. Huit liens de ce type remplissent au plus seize cases, exactement la taille de la boucle : chaque chiffre partagé est donc utilisé et éliminé du reste de cette unité.",
      "spot": "Cherchez quatre cases résolues formant un rectangle sur quatre blocs, chacune ayant, dans son bloc, le reste de sa ligne et de sa colonne non résolu."
    },
    "ALIGNED_PAIR_EXCLUSION": {
      "what": "Deux cases qui se voient, avec un ou plusieurs ALS (ensembles presque verrouillés), cases bivaluées comprises, dont chaque case voit les deux cases.",
      "why": "Les deux cases ne peuvent contenir ni le même chiffre, ni deux chiffres qui sont tous deux candidats d’un tel ALS, auquel il manquerait alors un chiffre. Un candidat de l’une ou l’autre case est éliminé quand toutes ses combinaisons avec les candidats de l’autre case sont exclues.",
      "spot": "Choisissez deux cases d’une même unité ayant peu de candidats, puis cherchez des cases bivaluées ou de petits ALS que les deux voient."
    },
    "EXOCET": {
      "what": "Sur une ligne ou une colonne, deux cases de base d’un même bloc ont à elles deux trois ou quatre candidats ; ses deux autres blocs ont chacun une cible qui ne voit ni la base ni l’autre cible.",
      "why": "Quand chaque chiffre de base, une fois placé dans une case de base, est aussi forcé dans une cible, les cibles contiennent les deux chiffres de la base. Les cibles perdent tout candidat qui n’est pas un chiffre de base, et les chiffres de base absents des deux cibles quittent les deux cases de base.",
      "spot": "Partez de deux cases d’un même bloc et d’une même ligne ou colonne ayant trois ou quatre candidats, puis suivez chaque chiffre seul de la base jusqu’aux cibles."
    },
    "DOUBLE_EXOCET": {
      "what": "Deux Exocet valides dont les paires de base sont dans des blocs différents de la même ligne ou colonne, chaque paire ayant les quatre mêmes candidats dans ses deux cases.",
      "why": "Les quatre cases de base partagent une ligne ou une colonne et ne contiennent que ces quatre candidats : à elles quatre, elles prennent ainsi les quatre chiffres. Ces chiffres sont donc éliminés de toutes les autres cases de cette ligne ou colonne, en plus des éliminations propres à chaque Exocet.",
      "spot": "Après avoir trouvé un Exocet, cherchez dans un autre bloc de la même ligne ou colonne une deuxième paire de base avec les quatre mêmes candidats."
    },
    "PATTERN_OVERLAY": {
      "what": "On liste tous les motifs complets d’un chiffre X : neuf cases, une par ligne, par colonne et par bloc, comprenant chaque X placé et sinon uniquement des cases ayant le candidat X.",
      "why": "Dans la solution, les neuf cases qui contiennent X forment exactement l’un de ces motifs. Un candidat X qui n’appartient à aucun motif est éliminé, et une case vide qui appartient à tous les motifs est forcément X.",
      "spot": "Choisissez un chiffre déjà placé plusieurs fois et avec peu de candidats restants, pour qu’il ne reste qu’une poignée de motifs complets à écrire."
    },
    "FORCING_CHAIN": {
      "what": "Une hypothèse, ou chacune d’un ensemble d’hypothèses couvrant tous les cas, comme tous les candidats d’une case, est suivie à travers les étapes qu’elle impose.",
      "why": "Parmi des hypothèses couvrant tous les cas, l’une est forcément vraie : tout placement ou toute élimination que chacune d’elles impose est donc certain. Une hypothèse qui mène à une contradiction est fausse : un candidat supposé vrai est éliminé, un candidat supposé faux est placé.",
      "spot": "Commencez là où le choix est le plus réduit, une case bivaluée ou une paire conjuguée, et notez chaque branche dans sa propre couleur pour les comparer."
    },
    "DIGIT_FORCING_CHAIN": {
      "what": "Un candidat est suivi dans les deux sens, une fois supposé vrai et une fois supposé faux, en plaçant chaque fois les singletons nus et cachés qui en découlent, puis on compare les deux résultats.",
      "why": "Le candidat est soit vrai, soit faux : tout ce sur quoi les deux branches s’accordent est donc certain. Un chiffre que les deux placent dans la même case est placé, un candidat que les deux retirent est éliminé. Si la branche où il est supposé faux aboutit à une contradiction, le candidat lui-même est placé.",
      "spot": "Partez d’un candidat d’une case bivaluée ou d’une paire conjuguée, car là, la branche où il est faux impose aussi tout de suite un placement."
    },
    "NISHIO_FORCING_CHAIN": {
      "what": "Un candidat est supposé vrai, et les singletons qu’il impose aboutissent à une contradiction : une case vide sans candidat, ou une unité sans place pour un chiffre qui lui manque.",
      "why": "Chaque singleton nu ou caché de la branche est une conséquence certaine de l’hypothèse, donc la contradiction prouve que l’hypothèse est fausse. Le candidat supposé est éliminé, et rien d’autre de la branche n’est conservé.",
      "spot": "Testez un candidat X dont la case voit plusieurs cases bivaluées contenant X, car le supposer vrai fait de chacune d’elles un singleton nu."
    },
    "CELL_FORCING_CHAIN": {
      "what": "Chaque candidat d’une case est supposé vrai tour à tour, en plaçant chaque fois les singletons nus et cachés qui en découlent, puis on compare les résultats.",
      "why": "La case doit contenir l’un de ses candidats, donc l’une des branches suit le cas vrai. Un chiffre que toutes les branches placent dans la même case est placé, et un candidat que toutes retirent est éliminé.",
      "spot": "Choisissez une case à deux ou trois candidats qui voit des cases bivaluées partageant ces candidats, pour que chaque hypothèse déclenche une suite de singletons."
    },
    "UNIT_FORCING_CHAIN": {
      "what": "Chaque place d’un chiffre X dans une unité est supposée vraie tour à tour, en plaçant chaque fois les singletons nus et cachés qui en découlent, puis on compare les résultats.",
      "why": "X doit aller quelque part dans l’unité, donc l’une des branches suit le cas vrai. Un chiffre que toutes les branches placent dans la même case est placé, et un candidat que toutes retirent est éliminé.",
      "spot": "Commencez par une paire conjuguée, qui ne demande que deux branches, puis essayez des chiffres auxquels il reste trois places dans une unité."
    },
    "FORCING_NET": {
      "what": "Un candidat est supposé vrai et suivi à travers les candidats verrouillés ainsi que les singletons nus et cachés, chaque étape pouvant s’appuyer sur plusieurs précédentes, jusqu’à ce qu’une contradiction apparaisse.",
      "why": "Chaque étape est une conséquence certaine de l’hypothèse, donc une contradiction, une case vide sans candidat ou une unité sans place pour un chiffre, prouve que l’hypothèse est fausse. Seul le candidat supposé est éliminé.",
      "spot": "Quand les singletons s’arrêtent sans contradiction, cherchez un chiffre limité, dans une unité, aux cases où un bloc croise une ligne ou une colonne."
    },
    "BRUTE_FORCE": {
      "what": "Aucun motif : on essaie des chiffres dans les cases vides l’une après l’autre, en revenant en arrière à chaque impasse, jusqu’à ce que toute la grille soit remplie.",
      "why": "Une grille remplie sans enfreindre de règle est une solution, et une grille valide n’en a qu’une. Un chiffre de cette solution est placé dans une case vide, sans raisonnement qu’un joueur pourrait suivre.",
      "spot": "Il n’y a rien à repérer : si vous devez deviner à la main, choisissez une case bivaluée et notez où la supposition a commencé."
    }
  },
  "techAka": {
    "FULL_HOUSE": [],
    "NAKED_SINGLE": [
      "Candidat unique"
    ],
    "HIDDEN_SINGLE": [],
    "LOCKED_CANDIDATES_1": [
      "Paire pointante"
    ],
    "LOCKED_CANDIDATES_2": [
      "Réduction bloc/ligne"
    ],
    "NAKED_PAIR": [],
    "HIDDEN_PAIR": [],
    "X_WING": [],
    "SWORDFISH": [
      "Espadon"
    ],
    "JELLYFISH": [
      "Méduse"
    ],
    "REMOTE_PAIR": [
      "Paires distantes"
    ],
    "SKYSCRAPER": [],
    "TWO_STRING_KITE": [
      "Cerf-volant à deux fils"
    ],
    "EMPTY_RECTANGLE": [],
    "UNIQUENESS_1": [
      "Rectangle interdit"
    ],
    "FINNED_X_WING": [],
    "SASHIMI_X_WING": [],
    "FINNED_SWORDFISH": [],
    "SASHIMI_SWORDFISH": [],
    "FINNED_JELLYFISH": [],
    "SASHIMI_JELLYFISH": [],
    "SIMPLE_COLORS": [
      "coloriage"
    ],
    "MULTI_COLORS": [],
    "MEDUSA_3D": [],
    "X_CHAIN": [],
    "X_CYCLES": [],
    "XY_CHAIN": [],
    "NICE_LOOP": [
      "boucle continue",
      "boucle discontinue"
    ],
    "AIC": [
      "chaîne AIC"
    ],
    "PATTERN_OVERLAY": [
      "gabarits"
    ],
    "FORCING_CHAIN": [],
    "FORCING_NET": [],
    "BRUTE_FORCE": [
      "essai-erreur",
      "retour sur trace"
    ]
  },
  "kin": {
    "FULL_HOUSE": [
      "singleton nu et caché à la fois"
    ],
    "NAKED_SINGLE": [
      "sous-ensemble nu de taille un"
    ],
    "HIDDEN_SINGLE": [
      "poisson de taille 1",
      "sous-ensemble caché de taille un"
    ],
    "LOCKED_PAIR": [
      "paire nue qui élimine dans deux unités"
    ],
    "LOCKED_TRIPLE": [
      "triplet nu qui élimine dans deux unités"
    ],
    "LOCKED_CANDIDATES_1": [
      "poisson de taille 1, bloc sur rangée"
    ],
    "LOCKED_CANDIDATES_2": [
      "réduction bloc/ligne",
      "poisson de taille 1, rangée sur bloc"
    ],
    "NAKED_PAIR": [
      "l’autre face d’un sous-ensemble caché",
      "dans une rangée, X-Wing vu de côté"
    ],
    "NAKED_TRIPLE": [
      "l’autre face d’un sous-ensemble caché",
      "dans une rangée, Swordfish vu de côté"
    ],
    "NAKED_QUADRUPLE": [
      "l’autre face d’un sous-ensemble caché",
      "dans une rangée, Jellyfish vu de côté"
    ],
    "HIDDEN_PAIR": [
      "l’autre face d’un sous-ensemble nu",
      "dans une rangée, X-Wing vu de côté"
    ],
    "HIDDEN_TRIPLE": [
      "l’autre face d’un sous-ensemble nu",
      "dans une rangée, Swordfish vu de côté"
    ],
    "HIDDEN_QUADRUPLE": [
      "l’autre face d’un sous-ensemble nu",
      "dans une rangée, Jellyfish vu de côté"
    ],
    "X_WING": [
      "poisson de taille 2",
      "paire nue vue de côté",
      "X-Cycle à 4 candidats"
    ],
    "SWORDFISH": [
      "poisson de taille 3",
      "triplet nu vu de côté"
    ],
    "JELLYFISH": [
      "poisson de taille 4",
      "quadruplet nu vu de côté"
    ],
    "SQUIRMBAG": [
      "poisson de taille 5",
      "l’autre face d’un poisson plus petit"
    ],
    "WHALE": [
      "poisson de taille 6",
      "l’autre face d’un poisson plus petit"
    ],
    "LEVIATHAN": [
      "poisson de taille 7",
      "l’autre face d’un poisson plus petit"
    ],
    "SKYSCRAPER": [
      "forme de Turbot Fish",
      "chaîne X à 4 candidats",
      "deux X-Wing sashimi"
    ],
    "TWO_STRING_KITE": [
      "forme de Turbot Fish",
      "chaîne X à 4 candidats"
    ],
    "TURBOT_FISH": [
      "chaîne X à 4 candidats"
    ],
    "EMPTY_RECTANGLE": [
      "Nice Loop groupé"
    ],
    "W_WING": [
      "une courte AIC, pas un sous-ensemble coudé"
    ],
    "XY_WING": [
      "Y-Wing",
      "triplet coudé",
      "chaîne XY de 3 cases"
    ],
    "XYZ_WING": [
      "triplet coudé",
      "ALS-XZ"
    ],
    "WXYZ_WING": [
      "quadruplet coudé",
      "ALS-XZ"
    ],
    "SIMPLE_COLORS": [
      "toutes les chaînes X d’une grappe"
    ],
    "MULTI_COLORS": [
      "chaînes X et boucles entre deux grappes"
    ],
    "MEDUSA_3D": [
      "coloriage étendu à tous les chiffres"
    ],
    "REMOTE_PAIR": [
      "chaîne XY d’une seule paire"
    ],
    "X_CHAIN": [
      "AIC à un seul chiffre"
    ],
    "X_CYCLES": [
      "Nice Loop à un seul chiffre"
    ],
    "GROUPED_X_CYCLES": [
      "Nice Loop groupé à un seul chiffre"
    ],
    "XY_CHAIN": [
      "XY-Wing : le cas à 3 cases"
    ],
    "NICE_LOOP": [
      "une AIC écrite en boucle"
    ],
    "AIC": [
      "englobe les chaînes X et XY"
    ],
    "ALS_XZ": [
      "chaîne d’ALS de deux ensembles",
      "le VWXYZ-Wing en est un cas particulier"
    ],
    "ALS_XY_WING": [
      "XY-Wing fait d’ensembles"
    ],
    "ALS_XY_CHAIN": [
      "chaîne XY faite d’ensembles"
    ],
    "DEATH_BLOSSOM": [
      "chaîne forcée de case via des ensembles"
    ],
    "SUE_DE_COQ": [
      "Two-Sector Disjoint Subsets"
    ],
    "AVOIDABLE_RECTANGLE_1": [
      "rectangle unique avec vos cases résolues"
    ],
    "AVOIDABLE_RECTANGLE_2": [
      "rectangle unique avec vos cases résolues"
    ],
    "ALIGNED_PAIR_EXCLUSION": [
      "le XYZ-Wing en est un cas particulier"
    ],
    "PATTERN_OVERLAY": [
      "tous les motifs d’un chiffre, simultanément"
    ]
  },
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
    "summary": "La difficulté est celle de HoDoKu, calculée par une copie fidèle de son solveur. À chaque étape, le solveur prend la technique la plus facile qui fait avancer, dans l’ordre de HoDoKu, et ajoute les points de cette technique. Le total est la difficulté HoDoKu, le nombre que donne HoDoKu lui-même ; vos indices peuvent suivre un autre chemin.",
    "points": [
      {
        "title": "La technique la plus facile d’abord",
        "text": "Les techniques sont essayées dans l’ordre fixe de HoDoKu, des singletons aux réseaux forcés, et la première qui fonctionne est appliquée. La difficulté mesure donc un chemin construit avec les étapes les plus faciles disponibles, et non le chemin le plus astucieux."
      },
      {
        "title": "Le nombre de HoDoKu lui-même",
        "text": "La difficulté vient d’une copie du solveur de HoDoKu 2.2, l’analyseur de sudoku de référence, transposée étape par étape et laissée telle quelle : les mêmes techniques, le même ordre et les mêmes points. Un singleton nu coûte 4, un X-Wing 140, un réseau forcé 700. Comparée à HoDoKu lui-même sur 12 472 grilles, elle donne pour chacune le même niveau, le même score et le même chemin de résolution, et aucune modification du solveur de sudokUI ne la change."
      },
      {
        "title": "Pas le chemin de vos indices",
        "text": "Par défaut, les indices et les Étapes utilisent d’abord les techniques de HoDoKu, et ne passent aux techniques que connaît le solveur propre à sudokUI et que HoDoKu n’a pas, comme le WXYZ-Wing, la Chute Remote Pair et la Medusa 3D, que là où celles de HoDoKu ne trouvent rien. Dans les Paramètres, ils peuvent utiliser à la place toutes les techniques de sudokUI, comme le font toujours l’entraînement et Analyser. Là où une technique s’applique à plusieurs endroits, un indice peut aussi en choisir un autre que HoDoKu, si bien que les étapes que vous voyez ne donnent pas toujours la difficulté affichée. Avec l’unicité désactivée dans les Paramètres, vos indices évitent les techniques d’unicité ; la difficulté reste celle de HoDoKu, la même pour tous."
      },
      {
        "title": "Plus tard, une difficulté propre à sudokUI",
        "text": "sudokUI aura sa propre difficulté, calculée à partir du temps que mettent les joueurs à résoudre ses grilles, avec le score de HoDoKu parmi ses données. D’ici là, la difficulté HoDoKu est la référence, et vous pouvez la vérifier dans HoDoKu lui-même."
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
      "description": "sudokUI donne à chaque sudoku la difficulté de HoDoKu lui-même, par une copie de son solveur, dans le navigateur : téléphone, tablette, Mac ou PC, hors ligne.",
      "h1": "Une difficulté compatible HoDoKu, dans votre navigateur",
      "lead": "sudokUI évalue les sudokus exactement comme le fait HoDoKu, sans rien à installer. Il fonctionne dans n’importe quel navigateur, sur téléphone, tablette ou ordinateur, et continue de fonctionner hors ligne.",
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
            "sudokUI évalue chaque grille avec une copie du solveur de HoDoKu 2.2, transposée étape par étape : les techniques, l’ordre de recherche et les points de HoDoKu, et sa façon d’évaluer, qui résout la grille en prenant à chaque étape la première technique qui fonctionne et additionne les points. Comparée à HoDoKu lui-même sur 12 472 grilles, elle donne pour chacune la même difficulté, le même niveau et le même chemin de résolution.",
            "Les cinq niveaux de difficulté sont aussi ceux de HoDoKu, avec les limites de HoDoKu : Facile (800), Moyen (1 000), Difficile (1 600), Diabolique (1 800) et Extrême, sans limite. Le niveau d’une grille est le plus haut niveau des techniques de son chemin de résolution, relevé tant que sa difficulté dépasse la limite, comme dans HoDoKu."
          ]
        },
        {
          "heading": "Où ils diffèrent",
          "paragraphs": [
            "sudokUI est un projet indépendant, sans lien avec HoDoKu.",
            "Pour les indices, les Étapes et l’entraînement, sudokUI utilise son propre solveur. Il ajoute des techniques que HoDoKu n’a pas, comme le WXYZ-Wing, la Chute Remote Pair, la Medusa 3D, Fireworks, Tridagon et l’Exocet, et laisse de côté quelques-unes de celles de HoDoKu, comme les poissons Mutant et Kraken. Le chemin de ses indices peut donc différer de celui de HoDoKu, et les points de ses étapes ne donnent pas toujours la difficulté affichée.",
            "sudokUI aura sa propre difficulté, calculée à partir du temps que mettent les joueurs à résoudre ses grilles, avec le score de HoDoKu parmi ses données. La difficulté HoDoKu reste : c’est la référence que chacun peut vérifier dans HoDoKu lui-même.",
            "Nouvelle partie propose aussi deux choix plus resserrés que HoDoKu n’a pas : Débutant, les grilles de niveau Facile d’une difficulté de 400 ou moins, et Cauchemar, les grilles de niveau Extrême d’une difficulté de plus de 3 000. Le niveau d’une grille est toujours l’un des cinq de HoDoKu."
          ]
        },
        {
          "heading": "La même grille dans les deux",
          "paragraphs": [
            "Une grille écrite sous forme de 81 caractères fonctionne dans les deux programmes et a la même difficulté dans les deux, à condition d’être écrite dans le même sens : HoDoKu cherche case par case, si bien qu’une grille tournée ou aux chiffres échangés peut avoir une autre difficulté, dans HoDoKu aussi. Collez-la dans la fenêtre Importer de sudokUI pour voir sa difficulté, le chemin de résolution de sudokUI et toutes les techniques disponibles dans n’importe quelle position."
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
      "definition": "Une note placée à l’endroit fixe de son chiffre dans une disposition de trois sur trois ; quand des notes au centre partagent la case, les notes en coin font le tour de son bord dans l’ordre des chiffres. Avec « Notes en coin » réglé sur Coins d’abord ou Deux rangées dans les Paramètres, elles occupent d’abord les coins, ou deux rangées, dans chaque case. Le coin est une position, pas une signification, même si la notation Snyder y va d’ordinaire."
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
      "definition": "Quatre cases sans chiffre donné, sur deux lignes, deux colonnes et deux blocs, qui partagent les deux mêmes candidats. Avec seulement ces deux chiffres dans les quatre cases, ce serait un motif mortel, donc au moins un candidat supplémentaire du rectangle est vrai. Un coin qui a déjà perdu l’un des deux chiffres à une étape précédente compte quand même : une fois les chiffres échangés, la grille resterait une solution valide."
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
      "definition": "La difficulté d’une grille exprimée par un nombre, appelée difficulté HoDoKu : la somme des points de technique de toutes les étapes du chemin de résolution de HoDoKu lui-même, calculée par une copie fidèle de son solveur, si bien que c’est le nombre que donne HoDoKu. Les Étapes de sudokUI suivent son propre solveur, qui peut prendre un autre chemin, si bien que leurs points ne font pas toujours la difficulté. Une difficulté propre à sudokUI viendra plus tard."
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
      "definition": "Un programme de sudoku gratuit et libre (GPLv3) écrit en Java par Bernhard Hobiger, connu pour son solveur, son guide des techniques et ses points de difficulté. sudokUI évalue chaque grille avec une copie fidèle du solveur de HoDoKu 2.2, si bien que sa difficulté HoDoKu et son niveau sont ceux de HoDoKu lui-même. Les indices et les Étapes utilisent le solveur propre à sudokUI, qui connaît aussi des techniques que HoDoKu ignore."
    }
  },
  "intuition": {
    "lead": "Le catalogue de sudokUI nomme 82 techniques. Sous elles se trouvent trois idées et une promesse que fait la grille. Apprenez les idées et chaque nom devient une nouvelle forme de quelque chose que vous connaissez déjà. Chaque idée est expliquée deux fois ici : une fois rigoureusement, et une fois comme vous l’expliqueriez à un enfant de 12 ans.",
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
    "How the {name} works in sudoku: the pattern, why it is valid and how to spot it. {level} technique, rating score {score}.": "La technique {name} au sudoku : le motif, pourquoi il est valide et comment le repérer. Niveau {level}, {score} points.",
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
    "Every technique explained": "Toutes les techniques expliquées",
    "sudokUI's own price for this technique: HoDoKu's rating does not use it": "Prix propre à sudokUI pour cette technique : la difficulté HoDoKu ne l’utilise pas",
    "HoDoKu counts it as its {kind}, adding {score} to a puzzle's HoDoKu rating": "HoDoKu la compte comme son {kind} et ajoute {score} à la difficulté HoDoKu d’une grille",
    "In sudokUI's engine": "Dans le moteur de sudokUI",
    "HoDoKu counts {name} as its {kind}: each time the solver needs it, the puzzle's HoDoKu rating grows by {score}. Its class is {level}.": "HoDoKu compte {name} comme son {kind} : chaque fois que le solveur en a besoin, la difficulté HoDoKu de la grille augmente de {score}. Son niveau est {level}.",
    "{name} is one of sudokUI's own techniques: HoDoKu's rating does not use it. In sudokUI's engine it costs {score}, a price sudokUI chose. Its class is {level}.": "{name} est l’une des techniques propres à sudokUI : la difficulté HoDoKu ne l’utilise pas. Dans le moteur de sudokUI, elle coûte {score}, un prix choisi par sudokUI. Son niveau est {level}.",
    "HoDoKu has it too, but leaves it out of its rating by default.": "HoDoKu l’a aussi, mais la laisse par défaut hors de sa difficulté."
  }
};

export default fr;
