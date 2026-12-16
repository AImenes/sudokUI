// French Learn section, part 1 of 3 while it is being translated: the
// technique guide (what, why, spot), the aliases and the kin lines.
// Keyed exactly like EN in ../learnLocale.ts; see docs/translations.md.
import type { LearnLocale } from '../learnLocale';
import { techNames } from './names.fr';

const part: Pick<LearnLocale, 'techNames' | 'techDocs' | 'techAka' | 'kin'> = {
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
      "spot": "Cherchez deux ou trois cases chargées là où un bloc croise une ligne ou une colonne, avec une case bivaluée ailleurs dans chacune de ces unités."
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
  }
};

export default part;
