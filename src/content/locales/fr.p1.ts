// French Learn section, part 1 of 3 while it is being translated: the
// technique guide (what, why, spot), the aliases and the kin lines.
// Keyed exactly like EN in ../learnLocale.ts; see docs/translations.md.
import type { LearnLocale } from '../learnLocale';
import { techNames } from './names.fr';

const part: Pick<LearnLocale, 'techNames' | 'techDocs' | 'techAka' | 'kin'> = {
  "techNames": techNames,
  "techDocs": {
    "FULL_HOUSE": {
      "what": "Una fila, columna o caja tiene ocho de sus nueve casillas llenas, así que queda exactamente una casilla vacía.",
      "why": "Una unidad debe contener cada número del 1 al 9 exactamente una vez, así que el único número que falta en las ocho casillas llenas se coloca en la casilla vacía.",
      "spot": "Busca una fila, columna o caja con ocho números ya colocados y averigua qué número del 1 al 9 falta."
    },
    "NAKED_SINGLE": {
      "what": "A una casilla vacía le queda exactamente un candidato, porque todos los demás números se han descartado para esa casilla.",
      "why": "Cada casilla debe contener un número, y aquí se han descartado ocho de los nueve, así que el único candidato que queda se coloca en la casilla.",
      "spot": "Busca casillas vacías cuya fila, columna y caja muestren ya entre todas muchos números distintos, y comprueba si solo queda un número."
    },
    "HIDDEN_SINGLE": {
      "what": "En una fila, columna o caja, un número X es candidato en exactamente una casilla, sean cuales sean los demás candidatos de esa casilla.",
      "why": "Cada unidad debe contener X una vez, y en esta unidad solo una casilla puede llevarlo todavía, así que X se coloca en esa casilla.",
      "spot": "Toma un número cada vez, descarta todas las casillas que ven ese número ya colocado y busca una unidad donde solo le quede un sitio."
    },
    "LOCKED_PAIR": {
      "what": "Dos casillas de la misma caja y de la misma fila o columna son casillas bivalor con los mismos dos candidatos, X e Y.",
      "why": "Esas dos casillas deben llevar X e Y en algún orden, así que ninguna otra casilla que vea ambas puede contener ninguno de los dos números. X e Y se eliminan de todas las demás casillas de la caja y de la fila o columna compartida.",
      "spot": "Si dos casillas bivalor de una caja tienen los mismos candidatos y comparten fila o columna, busca esos números en el resto de ambas unidades."
    },
    "LOCKED_TRIPLE": {
      "what": "Tres casillas vacías de una caja que además comparten fila o columna contienen entre ellas solo los candidatos X, Y y Z, aunque ninguna casilla necesita tener los tres.",
      "why": "Tres casillas que se ven todas entre sí necesitan tres números distintos, y solo están disponibles X, Y y Z, así que los tres se usan ahí. X, Y y Z se eliminan de todas las demás casillas de la caja y de esa fila o columna.",
      "spot": "Mira las tres casillas donde una caja cruza una fila o columna: todas deben estar vacías y tener entre ellas solo tres candidatos distintos."
    },
    "LOCKED_CANDIDATES_1": {
      "what": "Dentro de una caja, todos los candidatos de un número X están en la misma fila o en la misma columna, en dos o tres casillas.",
      "why": "La caja debe contener X, y todos sus sitios posibles están en una fila o columna, así que el X de esa fila o columna debe estar dentro de la caja. X se elimina de las casillas de esa fila o columna fuera de la caja.",
      "spot": "Recorre una caja número por número: cuando todos los candidatos de un número comparten fila o columna, sigue esa fila o columna fuera de la caja."
    },
    "LOCKED_CANDIDATES_2": {
      "what": "Dentro de una fila o columna, todos los candidatos de un número X están dentro de la misma caja, en dos o tres casillas.",
      "why": "La fila o columna debe contener X, y todos sus sitios posibles están dentro de una caja, así que el X de esa caja debe estar en esa fila o columna. X se elimina de las casillas de la caja fuera de esa fila o columna.",
      "spot": "Recorre una fila o columna número por número: cuando todos los candidatos de un número caen en una caja, mira el resto de esa caja."
    },
    "NAKED_PAIR": {
      "what": "Dos casillas de la misma unidad que tienen cada una exactamente los mismos dos candidatos, X e Y, y ningún otro.",
      "why": "Una casilla debe llevar X y la otra Y, en cualquier orden, así que ninguno de los dos números puede ir en otro sitio de una unidad que contenga ambas casillas. Elimina X e Y de todas las demás casillas de cada una de esas unidades.",
      "spot": "Encuentra dos casillas bivalor que se vean y muestren los mismos dos números, y busca esos números en el resto de cada unidad que compartan."
    },
    "NAKED_TRIPLE": {
      "what": "Tres casillas vacías de la misma unidad cuyos candidatos, tomados en conjunto, son exactamente tres números X, Y y Z, aunque ninguna casilla necesita tener los tres.",
      "why": "Tres casillas de una unidad necesitan tres números distintos, y solo están disponibles X, Y y Z, así que esas casillas se quedan con los tres. Elimina X, Y y Z de todas las demás casillas de cada unidad que contenga las tres casillas.",
      "spot": "En una unidad, reúne las casillas con solo dos o tres candidatos y comprueba si tres de ellas tienen entre todas solo tres números."
    },
    "HIDDEN_PAIR": {
      "what": "Dos números X e Y, ambos aún sin colocar en una unidad, cuyos únicos sitios posibles en esa unidad son las mismas dos casillas.",
      "why": "La unidad necesita tanto X como Y, y solo estas dos casillas pueden llevarlos, así que una casilla debe ser X y la otra Y. Elimina de ambas casillas todos los candidatos salvo X e Y.",
      "spot": "Recorre una unidad número por número, viendo dónde puede ir cada uno, y fíjate en dos números limitados a las mismas dos casillas."
    },
    "HIDDEN_TRIPLE": {
      "what": "Tres números, todos aún sin colocar en una unidad, cuyos sitios en esa unidad caen dentro de las mismas tres casillas, aunque un número no tiene por qué aparecer en las tres.",
      "why": "La unidad necesita los tres números en tres casillas distintas, y solo estas tres casillas pueden llevarlos, así que los números ocupan las tres casillas. Elimina de las tres casillas todos los candidatos salvo esos tres números.",
      "spot": "Para cada número que falta en una unidad, haz la lista de sus casillas posibles y busca tres números cuyas listas juntas solo nombren tres casillas."
    },
    "NAKED_QUADRUPLE": {
      "what": "Cuatro casillas vacías de la misma unidad cuyos candidatos, tomados en conjunto, son exactamente cuatro números, aunque ninguna casilla necesita tener los cuatro.",
      "why": "Cuatro casillas de una unidad necesitan cuatro números distintos, y solo están disponibles esos cuatro, así que las casillas se quedan con todos ellos. Elimina los cuatro números de todas las demás casillas de esa unidad.",
      "spot": "En una unidad con muchas casillas vacías, busca cuatro casillas cuyos candidatos nunca se salgan de los mismos cuatro números."
    },
    "HIDDEN_QUADRUPLE": {
      "what": "Cuatro números, todos aún sin colocar en una unidad, cuyos sitios en esa unidad caen dentro de las mismas cuatro casillas, aunque un número no tiene por qué aparecer en las cuatro.",
      "why": "La unidad necesita los cuatro números en cuatro casillas distintas, y solo estas cuatro casillas pueden llevarlos, así que los números ocupan las cuatro casillas. Elimina de las cuatro casillas todos los candidatos salvo esos cuatro números.",
      "spot": "En una unidad con muchas casillas vacías, busca números con cuatro sitios como mucho y comprueba si cuatro de ellos caben en las mismas cuatro casillas."
    },
    "X_WING": {
      "what": "El número X tiene exactamente dos candidatos en cada una de dos filas, y los cuatro están en las mismas dos columnas, o lo mismo con filas y columnas intercambiadas.",
      "why": "Cada fila coloca X en una de las dos columnas, y las dos filas no pueden compartir columna, así que cada columna obtiene su X de estas cuatro casillas. Elimina X de todas las demás casillas de esas columnas, o de esas filas en la forma intercambiada.",
      "spot": "Filtra por un número y busca dos filas, o dos columnas, cuyos dos únicos candidatos formen las esquinas de un rectángulo."
    },
    "SWORDFISH": {
      "what": "El número X tiene dos o tres candidatos en cada una de tres filas, todos en las mismas tres columnas, o lo mismo con filas y columnas intercambiadas.",
      "why": "Cada una de las tres filas coloca X en una columna distinta de las tres, así que las tres columnas obtienen su X de estas filas. Elimina X de todas las demás casillas de esas columnas, o de esas filas en la forma intercambiada.",
      "spot": "Filtra por un número y encuentra tres filas cuyos candidatos, juntos, ocupen solo tres columnas: una fila puede usar solo dos de ellas."
    },
    "JELLYFISH": {
      "what": "El número X tiene de dos a cuatro candidatos en cada una de cuatro filas, todos en las mismas cuatro columnas, o lo mismo con filas y columnas intercambiadas.",
      "why": "Cada una de las cuatro filas coloca X en una columna distinta de las cuatro, así que las cuatro columnas obtienen su X de estas filas. Elimina X de todas las demás casillas de esas columnas, o de esas filas en la forma intercambiada.",
      "spot": "Filtra por un número y encuentra cuatro filas cuyos candidatos, juntos, ocupen solo cuatro columnas: una fila puede usar solo dos de ellas."
    },
    "SQUIRMBAG": {
      "what": "El número X tiene de dos a cinco candidatos en cada una de cinco filas, todos en las mismas cinco columnas, o lo mismo con filas y columnas intercambiadas.",
      "why": "Cada una de las cinco filas coloca X en una columna distinta de las cinco, así que las cinco columnas obtienen su X de estas filas. Elimina X de todas las demás casillas de esas columnas, o de esas filas en la forma intercambiada.",
      "spot": "Mira las columnas fuera del patrón: como mucho cuatro necesitan aún X, y forman peces más pequeños o únicos que dan las mismas eliminaciones."
    },
    "WHALE": {
      "what": "El número X tiene de dos a seis candidatos en cada una de seis filas, todos en las mismas seis columnas, o lo mismo con filas y columnas intercambiadas.",
      "why": "Cada una de las seis filas coloca X en una columna distinta de las seis, así que las seis columnas obtienen su X de estas filas. Elimina X de todas las demás casillas de esas columnas, o de esas filas en la forma intercambiada.",
      "spot": "Mira las columnas fuera del patrón: como mucho tres necesitan aún X, y forman peces más pequeños o únicos que dan las mismas eliminaciones."
    },
    "LEVIATHAN": {
      "what": "El número X tiene de dos a siete candidatos en cada una de siete filas, todos en las mismas siete columnas, o lo mismo con filas y columnas intercambiadas.",
      "why": "Cada una de las siete filas coloca X en una columna distinta de las siete, así que las siete columnas obtienen su X de estas filas. Elimina X de todas las demás casillas de esas columnas, o de esas filas en la forma intercambiada.",
      "spot": "Mira las columnas fuera del patrón: como mucho dos necesitan aún X, y forman un X-Wing o únicos que dan las mismas eliminaciones."
    },
    "REMOTE_PAIR": {
      "what": "Una cadena de al menos cuatro casillas bivalor que tienen todas los mismos dos candidatos X e Y, en la que cada casilla ve la siguiente.",
      "why": "Dos casillas consecutivas de la cadena deben ser distintas, así que la cadena alterna entre X e Y. Una casilla fuera de la cadena que ve dos casillas de la cadena separadas por un número impar de pasos ve un X y un Y, así que se le eliminan tanto X como Y.",
      "spot": "Encuentra cuatro o más casillas bivalor con los mismos dos candidatos, une las que se ven entre sí y colorea la cadena alternando dos colores."
    },
    "CHUTE_REMOTE_PAIR": {
      "what": "Dos casillas bivalor con X e Y en una franja (tres cajas alineadas), que no se ven, donde las tres casillas de la franja que no ven ninguna de las dos no tienen X, ni colocado ni candidato.",
      "why": "La caja que contiene esas tres casillas debe tener su X en la fila o columna de una de las casillas del par, lo que hace que esa casilla sea Y. Se elimina Y de todas las casillas que ven ambas casillas del par, y también X si las tres casillas tampoco tienen Y.",
      "spot": "Busca en cada franja dos casillas bivalor idénticas sin unidad común, y comprueba X y luego Y en las tres casillas de la franja que no ven ninguna de las dos."
    },
    "BUG_PLUS_1": {
      "what": "Todas las casillas sin resolver son casillas bivalor salvo una con tres candidatos, y en cada unidad cada candidato aparece exactamente dos veces, salvo X, que aparece tres veces en cada una de las unidades de esa casilla.",
      "why": "Sin X en esa casilla, la cuadrícula solo tendría casillas bivalor, con cada candidato dos veces por unidad, así que cualquier solución tendría una gemela que usa el otro candidato de cada casilla. Suponiendo que el sudoku tenga exactamente una solución, X se coloca en esa casilla.",
      "spot": "Cuando todas las casillas sin resolver menos una son bivalor, busca la casilla con tres candidatos: el que aparece tres veces en su fila es X."
    },
    "SKYSCRAPER": {
      "what": "Dos filas (o columnas) tienen cada una un par conjugado del número X; un extremo de cada par está en la misma columna (o fila), y los otros extremos no se ven entre sí.",
      "why": "Los dos extremos que comparten columna (o fila) no pueden ser X a la vez, así que al menos uno de los otros dos extremos debe ser X. X se elimina de todas las casillas fuera del patrón que ven esos dos extremos.",
      "spot": "Elige un número, encuentra dos filas donde tenga exactamente dos sitios y comprueba si dos de esos sitios están en la misma columna."
    },
    "TWO_STRING_KITE": {
      "what": "Una fila y una columna tienen cada una un par conjugado de X, en cuatro casillas distintas; un extremo de cada par está en la misma caja, y los otros no se ven entre sí.",
      "why": "Los dos extremos de la caja compartida no pueden ser X a la vez, así que al menos uno de los otros dos extremos debe ser X. X se elimina de todas las casillas fuera del patrón que ven esos dos extremos.",
      "spot": "Encuentra una caja donde un par conjugado de fila y otro de columna tengan cada uno un extremo, y mira la casilla que ve los dos extremos lejanos."
    },
    "TURBOT_FISH": {
      "what": "El número X forma dos pares conjugados en cuatro casillas distintas; un extremo de un par ve un extremo del otro, y los extremos restantes no se ven entre sí.",
      "why": "Los dos extremos que se ven no pueden ser X a la vez, así que al menos uno de los extremos restantes debe ser X. X se elimina de todas las casillas fuera del patrón que ven los dos extremos restantes.",
      "spot": "Skyscraper y 2-String Kite son casos particulares; si no, busca formas en las que al menos uno de los pares conjugados esté en una caja."
    },
    "EMPTY_RECTANGLE": {
      "what": "Los candidatos de X de una caja están en una fila y una columna; una columna (o fila) fuera de ella solo tiene dos sitios para X, uno en esa fila (o columna).",
      "why": "Uno de los dos sitios es X; si es el de la fila de la caja, el X de la caja está en su columna. En cualquier caso, la casilla fuera de la caja donde esa columna cruza la fila del otro sitio ve un X y lo pierde.",
      "spot": "Busca una caja donde cuatro casillas que forman un rectángulo no tengan el candidato X, de modo que X quede solo en una fila y una columna."
    },
    "W_WING": {
      "what": "Dos casillas bivalor, ambas con los candidatos X y Z, no se ven; un par conjugado de X tiene un extremo que ve la primera y otro que ve la segunda.",
      "why": "Un extremo del par conjugado debe ser X, así que la casilla bivalor que ese extremo ve pierde X y pasa a ser Z. Por tanto, al menos una casilla bivalor es Z, y Z se elimina de todas las casillas fuera del patrón que ven ambas casillas bivalor.",
      "spot": "Encuentra dos casillas bivalor idénticas que no se vean y busca un par conjugado de uno de sus números que las una."
    },
    "XY_WING": {
      "what": "Una casilla pivote bivalor con los candidatos X e Y ve dos casillas pinza bivalor, una con los candidatos X y Z, y la otra con los candidatos Y y Z.",
      "why": "Si el pivote es X, la pinza con X pasa a ser Z; si el pivote es Y, la pinza con Y pasa a ser Z. Por tanto, al menos una pinza es Z, y Z se elimina de todas las demás casillas que ven ambas pinzas.",
      "spot": "Desde una casilla bivalor, busca, entre las casillas bivalor que ve, dos que se repartan sus números y compartan un número nuevo."
    },
    "XYZ_WING": {
      "what": "Una casilla pivote con exactamente tres candidatos X, Y y Z ve dos casillas pinza bivalor, una con los candidatos X y Z, y la otra con los candidatos Y y Z.",
      "why": "Si el pivote es X o Y, la pinza que tiene ese número pasa a ser Z; si no, el propio pivote es Z. Por tanto, al menos una de las tres casillas es Z, y Z se elimina de todas las demás casillas que ven las tres.",
      "spot": "Encuentra una casilla con tres candidatos y busca en su caja y en su fila o columna dos casillas bivalor con pares distintos de sus candidatos."
    },
    "WXYZ_WING": {
      "what": "Tres casillas de una unidad tienen entre ellas exactamente los candidatos W, X, Y y Z; una cuarta casilla, bivalor con X y Z, ve todas las que tienen X.",
      "why": "Si la casilla bivalor es X, las tres casillas pierden X y deben repartirse W, Y y Z, así que una de ellas es Z; si no, la casilla bivalor es Z. Z se elimina de todas las demás casillas que ven todas las casillas del patrón con el candidato Z.",
      "spot": "Busca tres casillas de una unidad con cuatro candidatos entre ellas y, después, una cuarta casilla cercana, bivalor, formada por dos de esos números."
    },
    "UNIQUENESS_1": {
      "what": "Cuatro casillas que forman un rectángulo en exactamente dos cajas, donde tres contienen solo X e Y y la cuarta contiene X, Y y al menos otro candidato.",
      "why": "Si la cuarta casilla fuera X o Y, las cuatro casillas contendrían solo X e Y, e intercambiarlos daría una segunda solución. Suponiendo que el sudoku tenga exactamente una solución, X e Y se eliminan de la cuarta casilla.",
      "spot": "Busca tres casillas bivalor con los mismos dos candidatos en tres esquinas de un rectángulo que esté en exactamente dos cajas."
    },
    "UNIQUENESS_2": {
      "what": "Un rectángulo en exactamente dos cajas donde dos esquinas contienen solo X e Y y las otras dos contienen cada una exactamente X, Y y Z.",
      "why": "Si ninguna de esas dos esquinas fuera Z, el rectángulo contendría solo X e Y, e intercambiarlos daría una segunda solución. Suponiendo que el sudoku tenga exactamente una solución, al menos una es Z, así que Z se elimina de todas las demás casillas que ven ambas.",
      "spot": "Encuentra dos casillas bivalor con el mismo par en un rectángulo y comprueba si las dos esquinas restantes añaden un solo candidato extra, el mismo en ambas."
    },
    "UNIQUENESS_3": {
      "what": "Un rectángulo en exactamente dos cajas: dos esquinas contienen solo X e Y, las otras comparten una unidad, y sus extras junto con los candidatos de otras K casillas de esa unidad reúnen K+1 números en total.",
      "why": "Suponiendo que el sudoku tenga exactamente una solución, una de esas esquinas toma un extra, porque si no, intercambiar X e Y daría una segunda solución. Esa esquina y las K casillas ocupan los K+1 números, que se eliminan de las demás casillas de esa unidad fuera del rectángulo.",
      "spot": "Cuando las dos esquinas con extras comparten una unidad, busca en ella casillas cuyos candidatos estén todos entre esos extras."
    },
    "UNIQUENESS_4": {
      "what": "Un rectángulo en exactamente dos cajas: dos esquinas contienen solo X e Y, y las otras dos también tienen extras y son los únicos sitios para X en una unidad que comparten.",
      "why": "Una de esas dos esquinas debe ser X. Si la otra fuera Y, el rectángulo contendría solo X e Y, e intercambiarlos daría una segunda solución, así que, suponiendo que el sudoku tenga exactamente una solución, se elimina Y de ambas esquinas.",
      "spot": "Tras encontrar dos esquinas bivalor, comprueba si X o Y tiene exactamente dos sitios en una unidad que compartan las otras dos esquinas."
    },
    "UNIQUENESS_5": {
      "what": "Un rectángulo en exactamente dos cajas donde una esquina contiene solo X e Y y las otras tres contienen cada una exactamente X, Y y Z.",
      "why": "Si ninguna de las tres fuera Z, el rectángulo contendría solo X e Y, e intercambiarlos daría una segunda solución. Suponiendo que el sudoku tenga exactamente una solución, al menos una es Z, así que Z se elimina de las demás casillas que ven las tres.",
      "spot": "Parte de una casilla bivalor y busca un rectángulo cuyas otras tres esquinas muestren cada una el mismo par más un candidato extra común."
    },
    "UNIQUENESS_6": {
      "what": "Un rectángulo en exactamente dos cajas: dos esquinas opuestas contienen solo X e Y, las otras también tienen extras, y sus dos filas, o sus dos columnas, no tienen ningún otro X.",
      "why": "Si una esquina con extras fuera X, el resto del rectángulo quedaría forzado a solo X e Y, e intercambiarlos daría una segunda solución. Suponiendo que el sudoku tenga exactamente una solución, X se elimina de las dos esquinas con extras.",
      "spot": "Con las esquinas bivalor en diagonal, comprueba si X o Y forma un par conjugado dentro del rectángulo en ambas filas o en ambas columnas."
    },
    "HIDDEN_RECTANGLE": {
      "what": "Un rectángulo en exactamente dos cajas con X e Y en cada esquina, una de ellas sin otros candidatos, y X limitado a esquinas del rectángulo en la fila y la columna de la esquina opuesta.",
      "why": "Si la esquina opuesta fuera Y, X quedaría forzado en las dos esquinas contiguas e Y en la casilla bivalor, y X e Y podrían intercambiarse para dar una segunda solución. Suponiendo que el sudoku tenga exactamente una solución, se elimina Y de la esquina opuesta.",
      "spot": "Desde una casilla bivalor, mira la esquina opuesta: uno de los dos números debe formar un par conjugado tanto en la fila como en la columna de esa esquina."
    },
    "AVOIDABLE_RECTANGLE_1": {
      "what": "Un rectángulo en exactamente dos cajas con tres esquinas resueltas, ninguna de ellas número dado: las dos que ven la esquina sin resolver son ambas Y, y la opuesta a ella es X.",
      "why": "Si la esquina sin resolver fuera X, las cuatro casillas contendrían solo X e Y, e intercambiarlos daría una segunda solución sin cambiar ningún número dado. Suponiendo que el sudoku tenga exactamente una solución, X se elimina de esa esquina.",
      "spot": "Haz que los números dados y los que colocas tú se distingan a simple vista, y busca tres de tus colocaciones en un rectángulo con solo dos números."
    },
    "AVOIDABLE_RECTANGLE_2": {
      "what": "Un rectángulo en exactamente dos cajas: dos esquinas de una fila o columna están resueltas, no son números dados, y cada esquina sin resolver contiene solo Z y el número de la esquina opuesta en diagonal.",
      "why": "Si ninguna esquina sin resolver fuera Z, el rectángulo contendría dos números que podrían intercambiarse sin tocar ningún número dado, lo que daría una segunda solución. Suponiendo que el sudoku tenga exactamente una solución, una de ellas es Z, así que Z se elimina de todas las demás casillas que ven ambas.",
      "spot": "Busca dos de tus propias colocaciones en una fila o columna de un rectángulo cuyas esquinas restantes sean casillas bivalor con un candidato común."
    },
    "EXTENDED_RECTANGLE": {
      "what": "Seis casillas sin resolver donde dos filas cruzan tres columnas, o dos columnas cruzan tres filas, en exactamente tres cajas, con tres números más los extras de una casilla o un número extra.",
      "why": "Sin extras, las dos casillas de cada caja podrían intercambiar sus números y dar una segunda solución. Suponiendo que el sudoku tenga exactamente una solución, la casilla con extras pierde los tres números, o el número extra se elimina de las casillas externas que ven todas las casillas del patrón que lo contienen.",
      "spot": "Busca tres números que se repitan en dos filas o columnas que atraviesan las mismas tres cajas, con un par de casillas por caja."
    },
    "FINNED_X_WING": {
      "what": "Dos filas (o columnas) tienen el candidato X en las cuatro esquinas de un rectángulo, y sus demás candidatos para X, las aletas, están todos en la caja de una de las esquinas.",
      "why": "Si ninguna aleta es verdadera, un X-Wing simple elimina X del resto de sus columnas; si alguna lo es, en su caja no puede haber otro X. Las casillas de esas columnas que están en la caja de las aletas, fuera de las dos filas, pierden X, y lo mismo con filas y columnas intercambiadas.",
      "spot": "Busca dos filas o columnas que formarían un X-Wing de no ser por unos candidatos extra, todos dentro de la caja de una esquina."
    },
    "SASHIMI_X_WING": {
      "what": "Dos filas (o columnas) tienen el candidato X en tres esquinas de un rectángulo, y sus demás candidatos para X, las aletas, están todos en la caja de la esquina que falta.",
      "why": "Si ninguna aleta es verdadera, las dos columnas reciben su X de las dos filas; si alguna lo es, en su caja no puede haber otro X. Las casillas de esas columnas que están en la caja de las aletas, fuera de las dos filas, pierden X, y lo mismo con filas y columnas intercambiadas.",
      "spot": "Busca un X-Wing al que le falte una esquina, donde la fila o columna del hueco tenga sus demás candidatos para X dentro de la caja del hueco."
    },
    "FINNED_SWORDFISH": {
      "what": "Tres filas (o columnas) solo tienen el candidato X en tres columnas (o filas) comunes y en las aletas, casillas extra situadas todas en una caja, con al menos dos candidatos que no son aletas en cada fila.",
      "why": "Si ninguna aleta es verdadera, un Swordfish simple elimina X del resto de sus columnas; si alguna lo es, en su caja no puede haber otro X. Las casillas de esas columnas que están en la caja de las aletas, fuera de las tres filas, pierden X, y lo mismo con filas y columnas intercambiadas.",
      "spot": "Cuando tres filas casi formen un Swordfish, comprueba si todos los candidatos extra para X están en una misma caja atravesada por una de sus tres columnas."
    },
    "SASHIMI_SWORDFISH": {
      "what": "Tres filas (o columnas) solo tienen el candidato X en tres columnas (o filas) comunes y en las aletas, casillas extra situadas en una caja, y una fila con aletas tiene un solo candidato que no es aleta.",
      "why": "Si ninguna aleta es verdadera, las tres columnas reciben su X de las tres filas; si alguna lo es, en su caja no puede haber otro X. Las casillas de esas columnas que están en la caja de las aletas, fuera de las tres filas, pierden X, y lo mismo con filas y columnas intercambiadas.",
      "spot": "Busca un Swordfish en el que una fila tenga un solo candidato que no es aleta y además otros candidatos para X en una caja atravesada por otra columna del Swordfish."
    },
    "FINNED_JELLYFISH": {
      "what": "Cuatro filas (o columnas) solo tienen el candidato X en cuatro columnas (o filas) comunes y en las aletas, casillas extra situadas todas en una caja, con al menos dos candidatos que no son aletas en cada fila.",
      "why": "Si ninguna aleta es verdadera, un Jellyfish simple elimina X del resto de sus columnas; si alguna lo es, en su caja no puede haber otro X. Las casillas de esas columnas que están en la caja de las aletas, fuera de las cuatro filas, pierden X, y lo mismo con filas y columnas intercambiadas.",
      "spot": "Busca cuatro filas cuyos candidatos para X quepan en cuatro columnas salvo unos pocos extra, todos en una caja atravesada por una de esas columnas."
    },
    "SASHIMI_JELLYFISH": {
      "what": "Cuatro filas (o columnas) solo tienen el candidato X en cuatro columnas (o filas) comunes y en las aletas, casillas extra situadas en una caja, y una fila con aletas tiene un solo candidato que no es aleta.",
      "why": "Si ninguna aleta es verdadera, las cuatro columnas reciben su X de las cuatro filas; si alguna lo es, en su caja no puede haber otro X. Las casillas de esas columnas que están en la caja de las aletas, fuera de las cuatro filas, pierden X, y lo mismo con filas y columnas intercambiadas.",
      "spot": "Busca cuatro filas que encajen en cuatro columnas, donde una fila tenga un solo candidato que no es aleta y sus extras estén en una caja atravesada por otra columna."
    },
    "SUE_DE_COQ": {
      "what": "Dos o tres casillas de una caja, en una misma fila o columna, tienen dos candidatos más que casillas; dos casillas bivalor, una en otra parte de cada unidad, se reparten cuatro de esos candidatos.",
      "why": "Con tantas casillas como candidatos, el patrón coloca cada candidato una vez. Los candidatos de la casilla bivalor de la caja se eliminan del resto de la caja; los de la otra casilla bivalor, del resto de la fila o columna; y cualquier candidato restante, del resto de ambas.",
      "spot": "Busca dos o tres casillas con muchos candidatos donde una caja se cruza con una fila o columna, con una casilla bivalor en otra parte de cada una de esas unidades."
    },
    "SIMPLE_COLORS": {
      "what": "Para un número X, las casillas unidas por pares conjugados forman un clúster, que se colorea con dos colores de modo que las dos casillas de cada par conjugado tengan colores opuestos.",
      "why": "Un color tiene X en todas sus casillas y el otro en ninguna. Si dos casillas de un mismo color se ven, ese color es falso y X se elimina de todas sus casillas; cualquier casilla sin color que vea casillas de ambos colores también pierde X.",
      "spot": "Elige un número, marca cada unidad donde tenga exactamente dos posiciones y sigue los pares que comparten una casilla para formar el clúster."
    },
    "MULTI_COLORS": {
      "what": "Para un número X, dos clústeres separados de pares conjugados se colorean cada uno de forma alterna con sus propios dos colores, y una casilla de uno ve una casilla del otro.",
      "why": "Dos colores que se ven no pueden ser verdaderos a la vez, así que X se elimina de cualquier casilla fuera de ambos clústeres que vea casillas de los dos colores restantes. Un color que ve los dos colores del otro clúster es falso: elimina X de todas sus casillas.",
      "spot": "Colorea con cuatro colores dos clústeres separados del mismo número y luego busca una unidad que contenga una casilla coloreada de cada clúster."
    },
    "MEDUSA_3D": {
      "what": "Candidatos de varios números, unidos por pares conjugados o por compartir una casilla bivalor, forman un clúster coloreado de forma alterna con dos colores, de modo que los candidatos enlazados tengan colores opuestos.",
      "why": "Exactamente un color es verdadero por completo. Un color entero se elimina si pone dos números en una casilla o un número dos veces en una unidad, o si deja una casilla sin candidatos; un candidato sin color se elimina si es falso sea cual sea el color verdadero.",
      "spot": "Empieza en una casilla bivalor y extiéndete hacia fuera por pares conjugados y otras casillas bivalor, coloreando los candidatos de forma alterna sobre la marcha."
    },
    "X_CHAIN": {
      "what": "Cuatro o más casillas con el candidato X en una cadena cuyos enlaces alternan entre pares conjugados (fuertes) y casillas que se ven (débiles), y que empieza y termina con un enlace fuerte.",
      "why": "Si un extremo no es X, los enlaces fuertes fuerzan X y los débiles lo prohíben, alternándose, hasta que el otro extremo es X. Por tanto, al menos un extremo es X, así que X se elimina de todas las casillas fuera de la cadena que ven ambos extremos.",
      "spot": "Filtra la cuadrícula por un número, marca sus pares conjugados y une los pares por sus extremos allí donde dos de sus casillas se ven."
    },
    "X_CYCLES": {
      "what": "Un bucle cerrado de casillas con el candidato X cuyos enlaces alternan entre fuertes y débiles en toda la vuelta, o en toda salvo en una casilla donde se juntan dos enlaces fuertes o dos débiles.",
      "why": "En un bucle que alterna por completo, cada enlace débil tiene X en uno de sus extremos, así que X se elimina de las casillas de fuera que ven ambos extremos de un mismo enlace débil. Dos enlaces fuertes que se juntan colocan X en esa casilla, y dos enlaces débiles que se juntan eliminan X de ella.",
      "spot": "Dibuja los pares conjugados de un número, únelos donde sus casillas se ven y comprueba si la cadena vuelve a su casilla de partida."
    },
    "GROUPED_X_CYCLES": {
      "what": "Un bucle X-Cycle en el que un grupo de dos o tres candidatos X, en una caja y en una fila o columna, actúa como una sola casilla: es verdadero si cualquiera de sus miembros es X.",
      "why": "Ver un grupo significa ver todos sus miembros. Un bucle que alterna por completo elimina X de las casillas de fuera que ven ambos extremos de un enlace débil; un nodo donde se juntan dos enlaces fuertes es verdadero, así que las casillas que lo ven pierden X; y uno donde se juntan dos enlaces débiles pierde X.",
      "spot": "Busca una unidad cuyos candidatos X estén todos en un grupo más otra casilla u otro grupo: esos dos extremos tienen un enlace fuerte."
    },
    "XY_CHAIN": {
      "what": "Una cadena de casillas bivalor en la que cada una ve la siguiente y se une a ella por un candidato común que cambia en cada casilla, y que deja un candidato sin usar, Z, en ambos extremos.",
      "why": "Si un extremo no es Z, toma su candidato de unión, lo que obliga a cada casilla siguiente a tomar su otro candidato hasta que el extremo opuesto es Z. Al menos un extremo es Z, así que Z se elimina de todas las casillas fuera de la cadena que ven ambos extremos.",
      "spot": "Empieza en una casilla bivalor, supón que no es Z, sigue los números forzados por las casillas bivalor y detente cuando una sea Z."
    },
    "TWINNED_XY_CHAIN": {
      "what": "Seis casillas donde dos filas cruzan tres columnas, o al revés, que tienen entre todas exactamente seis números distintos como candidatos, y en las que, para cada número, las casillas que lo contienen se ven todas entre sí.",
      "why": "Cada número puede ocupar como mucho una casilla del patrón, pero seis casillas necesitan seis números, así que cada número se usa exactamente una vez. Cualquiera de los seis números, X, se elimina de todas las casillas fuera del patrón que ven todas las casillas del patrón que contienen X.",
      "spot": "Busca tres casillas bivalor en una fila o columna que compartan un número y luego comprueba si una fila o columna paralela contiene las otras tres casillas."
    },
    "NICE_LOOP": {
      "what": "Un bucle de candidatos cuyos enlaces alternan entre fuertes y débiles, o bien perfectamente en toda la vuelta, o bien en todas partes salvo en un candidato donde se juntan dos enlaces fuertes o dos débiles.",
      "why": "Con alternancia perfecta, un extremo de cada enlace débil es verdadero: si ambos extremos comparten casilla, se eliminan los demás candidatos de esa casilla; si no, su número se elimina de las casillas que ven ambos. Un candidato donde se juntan dos enlaces fuertes se coloca, y uno donde se juntan dos débiles se elimina.",
      "spot": "Sigue enlaces alternos desde una casilla bivalor o un par conjugado y fíjate en si la cadena vuelve para enlazarse con su candidato de partida."
    },
    "GROUPED_NICE_LOOP": {
      "what": "Un Nice Loop con al menos un nodo agrupado, formado por dos o tres casillas con el candidato X en una caja y en una fila o columna, que es verdadero si cualquiera de ellas es X.",
      "why": "Con alternancia perfecta, un extremo de cada enlace débil es verdadero, lo que elimina cualquier candidato enlazado débilmente con sus dos extremos. Un nodo donde se juntan dos enlaces fuertes es verdadero: si es un candidato, se coloca; si es un grupo, elimina X de las casillas de fuera que ven todas sus casillas.",
      "spot": "Cuando las únicas posiciones de X en una unidad sean un grupo más otra casilla u otro grupo, usa ese enlace fuerte para alargar un bucle."
    },
    "ALS_XZ": {
      "what": "Dos conjuntos casi bloqueados, cada uno dentro de una unidad y sin casillas en común, contienen ambos dos números, X y Z, y cada X de uno ve cada X del otro.",
      "why": "X no puede ir en los dos conjuntos a la vez, así que al menos a uno le quedan tantos candidatos como casillas y debe contener Z. Por eso Z se elimina de todas las casillas fuera de ambos conjuntos que ven todos los Z de los dos conjuntos.",
      "spot": "Empieza con conjuntos pequeños, como las casillas bivalor, encuentra dos que compartan dos números y luego comprueba si las casillas de uno de esos números se ven todas entre sí."
    },
    "ALS_XY_WING": {
      "what": "Tres conjuntos casi bloqueados que no se solapan: cada X de la bisagra ve cada X de un ala, cada Y de la bisagra ve cada Y de la otra, y ambas alas contienen otro número Z.",
      "why": "A la bisagra solo le puede faltar un número, así que contiene X o Y, lo que elimina ese número del ala correspondiente, que se convierte en un conjunto bloqueado que contiene Z. Por eso Z se elimina de cualquier casilla fuera de los tres conjuntos que vea todos los Z de ambas alas.",
      "spot": "Imagina un XY-Wing cuyas casillas se han convertido en conjuntos: encuentra una bisagra unida a dos alas por números distintos y luego busca un Z común."
    },
    "ALS_XY_CHAIN": {
      "what": "Cuatro conjuntos casi bloqueados forman una cadena: los conjuntos contiguos comparten un número de unión cuyas casillas se ven todas entre sí, cada conjunto intermedio usa dos números de unión distintos, y ambos extremos contienen otro número Z.",
      "why": "Si un extremo no tiene Z, queda bloqueado y coloca su número de unión, lo que elimina ese número del conjunto siguiente, y así sucesivamente hasta que el extremo opuesto debe colocar Z. Por eso Z se elimina de cualquier casilla fuera de la cadena que vea todos los Z de ambos extremos.",
      "spot": "Construye la cadena enlace a enlace con conjuntos pequeños, como las casillas bivalor, y tras tres enlaces comprueba si ambos extremos comparten un candidato."
    },
    "AIC": {
      "what": "Una cadena de candidatos, que puede mezclar números, cuyos enlaces alternan fuerte, débil, fuerte y así sucesivamente, y que empieza y termina con un enlace fuerte.",
      "why": "Si un extremo es falso, los enlaces obligan a que el otro sea verdadero, así que al menos un extremo es verdadero. Se elimina cualquier candidato enlazado débilmente con ambos extremos, ya sea por compartir casilla o por ser el mismo número en casillas que se ven.",
      "spot": "Los pares conjugados y las casillas bivalor dan los enlaces fuertes: únelos donde dos candidatos compartan casilla, o compartan número y unidad."
    },
    "AIC_GROUPED": {
      "what": "Una AIC con al menos un nodo agrupado, formado por dos o tres casillas con el candidato X en una caja y en una fila o columna, que es verdadero si cualquiera de ellas es X.",
      "why": "Un grupo y otro nodo de X tienen un enlace fuerte cuando juntos son las únicas posiciones de X en una unidad, y un enlace débil cuando todas sus casillas se ven entre sí. Al menos un extremo de la cadena es verdadero, así que se elimina cualquier candidato enlazado débilmente con ambos extremos.",
      "spot": "Cuando una cadena se atasque en una unidad con tres posiciones para X, comprueba si dos de ellas forman un grupo, lo que recupera un enlace fuerte."
    },
    "AIC_ALS": {
      "what": "Una AIC que usa un ALS como enlace fuerte entre dos de sus números: si X no está en ningún lugar del ALS, Y tiene que estar en alguna parte de él.",
      "why": "Sin X, el ALS tiene N candidatos para N casillas, así que se colocan todos, Y incluido. Al menos un extremo es verdadero, lo que elimina los candidatos enlazados débilmente con ambos: un número del ALS tiene un enlace débil con ese número en las casillas de fuera que ven todas las casillas del ALS que lo contienen.",
      "spot": "Una casilla bivalor ya da un enlace fuerte, así que fíjate después en dos casillas de una unidad que tengan entre las dos tres candidatos."
    },
    "DEATH_BLOSSOM": {
      "what": "Cada candidato de una casilla tallo tiene su propio pétalo, un conjunto casi bloqueado que solo contiene ese candidato en casillas que ven el tallo; cada pétalo contiene Z, que el tallo no tiene.",
      "why": "Tome el tallo el número que tome, ese número se elimina de su pétalo, que se convierte en un conjunto bloqueado y debe contener Z. Por eso Z se elimina de cualquier casilla fuera del tallo y los pétalos que vea todos los Z de todos los pétalos.",
      "spot": "Empieza en una casilla con dos o tres candidatos y luego busca cerca un conjunto pequeño por cada candidato, todos con algún otro número en común."
    },
    "FRANKEN_X_WING": {
      "what": "Dos unidades base (filas o cajas) sin candidatos para X en común tienen todos sus candidatos X en dos unidades de cobertura (columnas o cajas) que tampoco comparten ninguno, o lo mismo con filas y columnas intercambiadas.",
      "why": "Cada unidad base coloca X una vez, en casillas distintas, y cada unidad de cobertura solo admite un X, así que las dos unidades de cobertura reciben el suyo de la base. Elimina X de todas las casillas de las unidades de cobertura que están fuera de las unidades base.",
      "spot": "Filtra por X y compara dos filas o cajas con dos columnas o cajas: al menos una de las cuatro unidades tiene que ser una caja."
    },
    "FRANKEN_SWORDFISH": {
      "what": "Tres unidades base (filas o cajas) sin candidatos para X en común tienen todos sus candidatos X en tres unidades de cobertura (columnas o cajas) que tampoco comparten ninguno, o lo mismo con filas y columnas intercambiadas.",
      "why": "Cada unidad base coloca X una vez, en casillas distintas, y cada unidad de cobertura solo admite un X, así que las tres unidades de cobertura reciben el suyo de la base. Elimina X de todas las casillas de las unidades de cobertura que están fuera de las unidades base.",
      "spot": "Filtra por X y compara tres filas o cajas con tres columnas o cajas: al menos una de las seis unidades tiene que ser una caja."
    },
    "FIREWORKS": {
      "what": "Tres números que faltan en una fila y en una columna y cuyos candidatos en esas dos unidades, fuera de la caja donde se cruzan, están todos en una única casilla ala de cada una.",
      "why": "Cada número está en un ala o, si no, dentro de la caja tanto en la fila como en la columna, y eso solo puede ser la casilla donde se cruzan. Por tanto, tres números ocupan estas tres casillas, que pierden todos los candidatos salvo esos tres números.",
      "spot": "Revisa una fila y una columna que se cruzan en una caja en busca de números cuyos candidatos fuera de esa caja estén en una sola casilla de cada una."
    },
    "TRIDAGON": {
      "what": "Cuatro cajas que forman un rectángulo tienen cada una tres casillas en diagonal, con una caja inclinada en sentido contrario a las otras tres; solo una casilla, la guardiana, tiene candidatos además de X, Y y Z.",
      "why": "Doce casillas así nunca pueden rellenarse todas con X, Y y Z sin repetir un número en alguna fila, columna o caja. Por eso la guardiana debe tomar uno de sus otros candidatos, y X, Y y Z se eliminan de ella.",
      "spot": "Busca cuatro cajas llenas de los mismos tres candidatos; las diagonales pueden dar la vuelta por el borde de la caja, avanzando a la derecha o a la izquierda según bajan."
    },
    "SK_LOOP": {
      "what": "Cuatro casillas resueltas que forman un rectángulo en cuatro cajas; sus filas y columnas dentro de esas cajas dan ocho parejas de casillas, cada una con cuatro candidatos, dos compartidos con cada pareja contigua.",
      "why": "Las parejas contiguas comparten una caja, fila o columna, así que cada número compartido solo cabe una vez en sus cuatro casillas. Ocho enlaces así llenan como mucho dieciséis casillas, justo el tamaño del bucle, así que cada número compartido se usa y se elimina del resto de esa unidad.",
      "spot": "Busca cuatro casillas resueltas que formen un rectángulo en cuatro cajas, cada una con las demás casillas de su fila y su columna dentro de la caja aún sin resolver."
    },
    "ALIGNED_PAIR_EXCLUSION": {
      "what": "Dos casillas que se ven, junto con uno o más conjuntos casi bloqueados, casillas bivalor incluidas, en los que todas las casillas ven a ambas.",
      "why": "Las dos casillas no pueden tener el mismo número, ni dos números que sean ambos candidatos de uno de esos ALS, porque le faltaría un número. Un candidato de cualquiera de las dos casillas se elimina cuando todas sus combinaciones con los candidatos de la otra casilla quedan descartadas.",
      "spot": "Elige dos casillas de la misma unidad con pocos candidatos y luego busca casillas bivalor o ALS pequeños que ambas casillas vean."
    },
    "EXOCET": {
      "what": "En una fila o columna, dos casillas base de una misma caja tienen entre ambas tres o cuatro candidatos; cada una de sus otras dos cajas tiene una casilla objetivo que no ve ninguna casilla base ni el otro objetivo.",
      "why": "Cuando cada número base, una vez colocado en una casilla base, queda forzado también en un objetivo, los objetivos contienen los dos números de la base. Los objetivos pierden todo candidato que no sea un número base, y los números base que no aparecen en ninguno de los dos objetivos se eliminan de las dos casillas base.",
      "spot": "Empieza por dos casillas de una misma caja y fila o columna con tres o cuatro candidatos, y luego sigue cada número por separado desde la base hasta los objetivos."
    },
    "DOUBLE_EXOCET": {
      "what": "Dos Exocets válidos cuyas parejas base están en cajas distintas de la misma fila o columna, y cada pareja tiene entre sus dos casillas los mismos cuatro candidatos.",
      "why": "Las cuatro casillas base comparten una fila o columna y solo tienen esos cuatro candidatos, así que entre todas toman los cuatro números. Por tanto, esos números se eliminan de todas las demás casillas de esa fila o columna, además de las eliminaciones propias de cada Exocet.",
      "spot": "Después de encontrar un Exocet, busca en otra caja de la misma fila o columna una segunda pareja base con los mismos cuatro candidatos."
    },
    "PATTERN_OVERLAY": {
      "what": "Se enumeran todos los patrones completos de un número X: nueve casillas, una en cada fila, columna y caja, que incluyen todos los X ya colocados y, por lo demás, solo casillas con el candidato X.",
      "why": "En la solución, las nueve casillas que contienen X forman exactamente uno de estos patrones. Un candidato X que no está en ningún patrón se elimina, y una casilla vacía que está en todos los patrones tiene que ser X.",
      "spot": "Elige un número que ya esté colocado varias veces y al que le queden pocos candidatos, para que solo haya que escribir un puñado de patrones completos."
    },
    "FORCING_CHAIN": {
      "what": "Se sigue una suposición, o cada una de un conjunto de suposiciones que cubre todos los casos, como todos los candidatos de una casilla, a través de los pasos que fuerza.",
      "why": "Una de las suposiciones de un conjunto que cubre todos los casos tiene que ser verdadera, así que cualquier colocación o eliminación que fuercen todas ellas es segura. Una suposición que lleva a una contradicción es falsa: un candidato supuesto verdadero se elimina, y uno supuesto falso se coloca.",
      "spot": "Empieza donde haya menos opciones, una casilla bivalor o un par conjugado, y anota cada recorrido con su propio color para compararlos."
    },
    "DIGIT_FORCING_CHAIN": {
      "what": "Se sigue un candidato en los dos sentidos, una vez suponiéndolo verdadero y otra falso, colocando cada vez los únicos desnudos y ocultos que resultan, y se comparan los dos resultados.",
      "why": "El candidato es verdadero o falso, así que todo aquello en lo que coinciden ambos recorridos es seguro: un número que los dos colocan en la misma casilla se coloca, y un candidato que los dos quitan se elimina. Si el recorrido en que se supone falso acaba en una contradicción, se coloca el propio candidato.",
      "spot": "Empieza por un candidato de una casilla bivalor o de un par conjugado, porque ahí el recorrido en que es falso también fuerza una colocación inmediata."
    },
    "NISHIO_FORCING_CHAIN": {
      "what": "Se supone que un candidato es verdadero, y los únicos que fuerza acaban en una contradicción: una casilla vacía sin candidatos, o una unidad sin sitio para un número que le falta.",
      "why": "Cada único desnudo u oculto del recorrido es una consecuencia segura de la suposición, así que la contradicción demuestra que la suposición es falsa. Se elimina el candidato supuesto, y no se conserva nada más del recorrido.",
      "spot": "Prueba un candidato X cuya casilla vea varias casillas bivalor que contengan X, porque suponerlo verdadero convierte cada una de ellas en un único desnudo."
    },
    "CELL_FORCING_CHAIN": {
      "what": "Se supone verdadero, por turnos, cada candidato de una casilla, colocando cada vez los únicos desnudos y ocultos que resultan, y se comparan los resultados.",
      "why": "La casilla tiene que contener uno de sus candidatos, así que uno de los recorridos sigue el caso verdadero. Un número que todos los recorridos colocan en la misma casilla se coloca, y un candidato que todos quitan se elimina.",
      "spot": "Elige una casilla con dos o tres candidatos que vea casillas bivalor que compartan esos candidatos, para que cada suposición desencadene una serie de únicos."
    },
    "UNIT_FORCING_CHAIN": {
      "what": "Se supone verdadera, por turnos, cada posición de un número X en una unidad, colocando cada vez los únicos desnudos y ocultos que resultan, y se comparan los resultados.",
      "why": "X tiene que ir en algún lugar de la unidad, así que uno de los recorridos sigue el caso verdadero. Un número que todos los recorridos colocan en la misma casilla se coloca, y un candidato que todos quitan se elimina.",
      "spot": "Empieza con un par conjugado, que solo necesita dos recorridos, y luego prueba números a los que les queden tres posiciones en una unidad."
    },
    "FORCING_NET": {
      "what": "Se supone que un candidato es verdadero y se sigue a través de candidatos bloqueados además de únicos desnudos y ocultos, donde cualquier paso puede apoyarse en varios anteriores, hasta que aparece una contradicción.",
      "why": "Cada paso es una consecuencia segura de la suposición, así que una contradicción, sea una casilla vacía sin candidatos o una unidad sin sitio para un número, demuestra que la suposición es falsa. Solo se elimina el candidato supuesto.",
      "spot": "Cuando los únicos se atasquen sin llegar a una contradicción, busca un número que en alguna unidad esté limitado a las casillas donde una caja se cruza con una fila o columna."
    },
    "BRUTE_FORCE": {
      "what": "Sin ningún patrón: se prueban números en las casillas vacías uno tras otro, retrocediendo en cada callejón sin salida, hasta llenar toda la cuadrícula.",
      "why": "Una cuadrícula llena sin romper ninguna regla es una solución, y un sudoku válido tiene exactamente una. Se coloca en una casilla vacía un número de esa solución, sin ningún razonamiento que un jugador pueda seguir.",
      "spot": "No hay nada que buscar: si tienes que adivinar a mano, elige una casilla bivalor y apunta desde dónde empezaste a adivinar."
    }
  },
  "techAka": {
    "FULL_HOUSE": [
      "Último número",
      "Última casilla libre"
    ],
    "NAKED_SINGLE": [
      "Candidato único",
      "Último número posible"
    ],
    "HIDDEN_SINGLE": [
      "Última casilla restante"
    ],
    "LOCKED_CANDIDATES_1": [
      "Par puntero",
      "Trío puntero"
    ],
    "LOCKED_CANDIDATES_2": [
      "Reducción caja-línea"
    ],
    "NAKED_PAIR": [
      "Pareja desnuda"
    ],
    "HIDDEN_PAIR": [
      "Pareja oculta"
    ],
    "X_WING": [
      "Ala X"
    ],
    "SWORDFISH": [
      "Pez espada"
    ],
    "REMOTE_PAIR": [
      "Par remoto"
    ],
    "SKYSCRAPER": [
      "Rascacielos"
    ],
    "TWO_STRING_KITE": [
      "Cometa de dos cuerdas"
    ],
    "EMPTY_RECTANGLE": [
      "Rectángulo vacío"
    ],
    "FINNED_X_WING": [
      "X-Wing con aletas"
    ],
    "SASHIMI_X_WING": [
      "X-Wing sashimi"
    ],
    "FINNED_SWORDFISH": [
      "Swordfish con aletas"
    ],
    "SASHIMI_SWORDFISH": [
      "Swordfish sashimi"
    ],
    "FINNED_JELLYFISH": [
      "Jellyfish con aletas"
    ],
    "SASHIMI_JELLYFISH": [
      "Jellyfish sashimi"
    ],
    "SIMPLE_COLORS": [
      "coloreado",
      "coloreado simple"
    ],
    "MULTI_COLORS": [
      "coloreado múltiple"
    ],
    "MEDUSA_3D": [
      "Medusa 3D"
    ],
    "X_CHAIN": [
      "cadena X"
    ],
    "X_CYCLES": [
      "ciclo X"
    ],
    "XY_CHAIN": [
      "cadena XY"
    ],
    "NICE_LOOP": [
      "bucle continuo",
      "bucle discontinuo"
    ],
    "AIC": [
      "cadena de inferencias alternas"
    ],
    "PATTERN_OVERLAY": [
      "superposición de patrones",
      "plantillas"
    ],
    "FORCING_CHAIN": [
      "cadena forzada"
    ],
    "FORCING_NET": [
      "red forzada"
    ],
    "BRUTE_FORCE": [
      "ensayo y error",
      "prueba y error"
    ]
  },
  "kin": {
    "FULL_HOUSE": [
      "único desnudo y oculto a la vez"
    ],
    "NAKED_SINGLE": [
      "subconjunto desnudo de tamaño uno"
    ],
    "HIDDEN_SINGLE": [
      "pez de tamaño 1",
      "subconjunto oculto de tamaño uno"
    ],
    "LOCKED_PAIR": [
      "Par desnudo que limpia dos unidades"
    ],
    "LOCKED_TRIPLE": [
      "Trío desnudo que limpia dos unidades"
    ],
    "LOCKED_CANDIDATES_1": [
      "pez de tamaño 1: caja sobre línea"
    ],
    "LOCKED_CANDIDATES_2": [
      "Reducción caja-línea",
      "pez de tamaño 1: línea sobre caja"
    ],
    "NAKED_PAIR": [
      "la otra cara de un subconjunto oculto",
      "en una línea: X-Wing visto de lado"
    ],
    "NAKED_TRIPLE": [
      "la otra cara de un subconjunto oculto",
      "en una línea: Swordfish visto de lado"
    ],
    "NAKED_QUADRUPLE": [
      "la otra cara de un subconjunto oculto",
      "en una línea: Jellyfish visto de lado"
    ],
    "HIDDEN_PAIR": [
      "la otra cara de un subconjunto desnudo",
      "en una línea: X-Wing visto de lado"
    ],
    "HIDDEN_TRIPLE": [
      "la otra cara de un subconjunto desnudo",
      "en una línea: Swordfish visto de lado"
    ],
    "HIDDEN_QUADRUPLE": [
      "la otra cara de un subconjunto desnudo",
      "en una línea: Jellyfish visto de lado"
    ],
    "X_WING": [
      "pez de tamaño 2",
      "Par desnudo visto de lado",
      "X-Cycle de 4 candidatos"
    ],
    "SWORDFISH": [
      "pez de tamaño 3",
      "Trío desnudo visto de lado"
    ],
    "JELLYFISH": [
      "pez de tamaño 4",
      "Cuarteto desnudo visto de lado"
    ],
    "SQUIRMBAG": [
      "pez de tamaño 5",
      "la otra cara de un pez menor"
    ],
    "WHALE": [
      "pez de tamaño 6",
      "la otra cara de un pez menor"
    ],
    "LEVIATHAN": [
      "pez de tamaño 7",
      "la otra cara de un pez menor"
    ],
    "SKYSCRAPER": [
      "forma de Turbot Fish",
      "X-Chain de 4 candidatos",
      "dos Sashimi X-Wings"
    ],
    "TWO_STRING_KITE": [
      "forma de Turbot Fish",
      "X-Chain de 4 candidatos"
    ],
    "TURBOT_FISH": [
      "X-Chain de 4 candidatos"
    ],
    "EMPTY_RECTANGLE": [
      "Grouped Nice Loop"
    ],
    "W_WING": [
      "una AIC corta, no un subconjunto doblado"
    ],
    "XY_WING": [
      "Y-Wing",
      "trío doblado",
      "XY-Chain de 3 casillas"
    ],
    "XYZ_WING": [
      "trío doblado",
      "ALS-XZ"
    ],
    "WXYZ_WING": [
      "cuarteto doblado",
      "ALS-XZ"
    ],
    "SIMPLE_COLORS": [
      "todas las X-Chains de un clúster"
    ],
    "MULTI_COLORS": [
      "X-Chains y bucles entre dos clústeres"
    ],
    "MEDUSA_3D": [
      "coloreado que abarca todos los números"
    ],
    "REMOTE_PAIR": [
      "XY-Chain de un solo par"
    ],
    "X_CHAIN": [
      "AIC de un solo número"
    ],
    "X_CYCLES": [
      "Nice Loop de un solo número"
    ],
    "GROUPED_X_CYCLES": [
      "Grouped Nice Loop de un solo número"
    ],
    "XY_CHAIN": [
      "XY-Wing: el caso de 3 casillas"
    ],
    "NICE_LOOP": [
      "una AIC escrita como bucle"
    ],
    "AIC": [
      "engloba las X-Chains y las XY-Chains"
    ],
    "ALS_XZ": [
      "cadena de ALS de dos conjuntos",
      "el VWXYZ-Wing es un caso particular"
    ],
    "ALS_XY_WING": [
      "XY-Wing hecho de conjuntos"
    ],
    "ALS_XY_CHAIN": [
      "XY-Chain hecha de conjuntos"
    ],
    "DEATH_BLOSSOM": [
      "Cell Forcing Chain a través de conjuntos"
    ],
    "SUE_DE_COQ": [
      "Two-Sector Disjoint Subsets"
    ],
    "AVOIDABLE_RECTANGLE_1": [
      "Rectángulo único con casillas resueltas por ti"
    ],
    "AVOIDABLE_RECTANGLE_2": [
      "Rectángulo único con casillas resueltas por ti"
    ],
    "ALIGNED_PAIR_EXCLUSION": [
      "el XYZ-Wing es un caso particular"
    ],
    "PATTERN_OVERLAY": [
      "todos los patrones de un número simultáneamente"
    ]
  }
};

export default part;
