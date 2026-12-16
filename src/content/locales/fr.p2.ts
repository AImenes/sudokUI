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
      "note": "La base de toda resolución: una casilla con un solo número posible, o un número con una sola casilla posible."
    },
    "Intersections": {
      "label": categoryLabels["Intersections"],
      "note": "Donde una caja cruza una fila o una columna: si los candidatos de un número quedan confinados a la intersección, ese número se elimina del resto de la otra unidad."
    },
    "Subsets": {
      "label": categoryLabels["Subsets"],
      "note": "N casillas que entre todas solo admiten N números dejan esos números bloqueados en ellas, tanto si el patrón está a la vista como si está oculto."
    },
    "Basic Fish": {
      "label": categoryLabels["Basic Fish"],
      "note": "Un número cuyas posiciones en N filas caen en las mismas N columnas (o al revés), lo que lo elimina del resto de esas líneas."
    },
    "Finned Fish": {
      "label": categoryLabels["Finned Fish"],
      "note": "Un pez con candidatos de más: la aleta. Sigue funcionando, pero solo en las casillas que también ven la aleta."
    },
    "Complex Fish": {
      "label": categoryLabels["Complex Fish"],
      "note": "Peces que usan cajas además de filas y columnas."
    },
    "Single Digit Patterns": {
      "label": categoryLabels["Single Digit Patterns"],
      "note": "Cadenas cortas sobre un solo número, formadas por dos enlaces fuertes unidos por uno débil."
    },
    "Wings": {
      "label": categoryLabels["Wings"],
      "note": "Unas pocas casillas cuyos candidatos garantizan que una de ellas contiene un número concreto, así que toda casilla que las vea a todas pierde ese número."
    },
    "Uniqueness": {
      "label": categoryLabels["Uniqueness"],
      "note": "Patrones que darían al sudoku dos soluciones y que, por eso, no pueden aparecer en un sudoku que tiene exactamente una. Algunos jugadores los dejan de lado, porque se apoyan en que el sudoku tenga una sola solución; un ajuste los deja fuera de las pistas."
    },
    "Chains and Loops": {
      "label": categoryLabels["Chains and Loops"],
      "note": "Inferencias que se transmiten a lo largo de enlaces fuertes y débiles hasta que los dos extremos permiten concluir algo."
    },
    "Coloring": {
      "label": categoryLabels["Coloring"],
      "note": "Los candidatos unidos por enlaces fuertes reciben dos colores: un color es verdadero por completo y el otro, falso por completo."
    },
    "Almost Locked Sets": {
      "label": categoryLabels["Almost Locked Sets"],
      "note": "Grupos de casillas a un solo candidato de quedar bloqueados, que se combinan unos con otros."
    },
    "Miscellaneous": {
      "label": categoryLabels["Miscellaneous"],
      "note": "Patrones poco frecuentes que no encajan en ninguna otra familia."
    },
    "Last Resort": {
      "label": categoryLabels["Last Resort"],
      "note": "Métodos basados en probar, para posiciones en las que ya no queda ningún patrón que encontrar."
    }
  },
  "levels": levels,
  "bandLeads": {
    "Beginner": "Un comienzo suave",
    "Easy": "Tranquilo",
    "Medium": "Las anotaciones ayudan",
    "Hard": "Un truco o varios",
    "Unfair": "Para expertos",
    "Extreme": "Para expertos, y largo",
    "Nightmare": "Lo más difícil que existe"
  },
  "bandNotes": {
    "Beginner": "full houses y únicos sencillos",
    "Easy": "solo únicos",
    "Medium": "candidatos bloqueados y subconjuntos",
    "Hard": "peces, wings, kites y rectángulos únicos",
    "Unfair": "cadenas, ALS y peces con aletas",
    "Extreme": "cadenas largas, coloreado y redes",
    "Nightmare": "redes forzadas y Exocets"
  },
  "rating": {
    "summary": "sudokUI calcula la dificultad de un sudoku resolviéndolo como lo haría una persona. En cada paso usa la técnica más fácil que permite avanzar y suma los puntos de esa técnica. El total es la dificultad HoDoKu del sudoku.",
    "points": [
      {
        "title": "La técnica más fácil, primero",
        "text": "Las técnicas se prueban en un orden fijo, desde los únicos hasta las redes forzadas, y se aplica la primera que funciona. Por eso la dificultad mide una ruta hecha con los pasos más fáciles disponibles, no la ruta más ingeniosa."
      },
      {
        "title": "Puntos compatibles con HoDoKu",
        "text": "Los puntos y el orden de búsqueda son los predeterminados de HoDoKu para todas las técnicas que ambos comparten; HoDoKu es el analizador de sudokus de referencia. Un Único desnudo cuesta 4; un X-Wing, 140; una Forcing Net, 700. El resolvedor de sudokUI también conoce técnicas que HoDoKu no tiene, como WXYZ-Wing, Chute Remote Pair y 3D Medusa, con puntos cercanos a los de sus parientes más próximos. Usa Death Blossom, que HoDoKu tiene desactivada por defecto, y le faltan los peces Franken con aleta de HoDoKu. Así, la dificultad HoDoKu sigue la escala y las reglas de HoDoKu, pero en muchos sudokus no es el número que da el propio HoDoKu, y a veces tampoco el nivel."
      },
      {
        "title": "Por qué el número puede diferir del de HoDoKu",
        "text": "La dificultad es la suma de los puntos de los pasos de la única ruta que sigue el resolvedor. Donde varios pasos valen los mismos puntos, el resolvedor puede tomar uno que hace más, como un bucle que coloca un número en lugar de uno que solo elimina candidatos, y un paso que hace más puede acortar la ruta. Así, el mismo sudoku puede tener aquí una dificultad más baja que en el propio HoDoKu. La dificultad que se muestra también sigue tu ajuste de unicidad: con las técnicas de unicidad desactivadas, se calcula sin ellas, tal como juegas tú."
      },
      {
        "title": "Los cinco niveles de HoDoKu",
        "text": "El nivel se fija como lo fija HoDoKu. Empieza en el nivel de la técnica más difícil de la ruta de resolución y sube un nivel cada vez mientras el total supere el límite del nivel: 800 para Fácil, 1000 para Medio, 1600 para Difícil y 1800 para Injusto. Extremo no tiene límite. Una ruta de resolución con un X-Wing hace el sudoku como mínimo Difícil, y un total de más de 1800 lo hace Extremo."
      },
      {
        "title": "Principiante y Pesadilla",
        "text": "Nueva partida también ofrece dos opciones más acotadas: Principiante, los sudokus de nivel Fácil con una dificultad de 400 o menos, y Pesadilla, los de nivel Extremo con una dificultad de más de 3000. Deciden qué sudokus te tocan, pero el nivel que muestra un sudoku sigue siendo uno de los cinco."
      },
      {
        "title": "Evalúa cualquier sudoku",
        "text": "Importa un sudoku de 81 caracteres o escríbelo a mano. sudokUI comprueba primero que tiene exactamente una solución y después calcula su dificultad, antes de que empieces a jugar."
      }
    ],
    "solveTimeNote": "Referencias aproximadas a partir de los tiempos típicos que comunican los jugadores en línea, repartidas como se reparten los tiempos de resolución: la mayoría cerca del centro y una larga cola detrás. La marca de Clase mundial la fijan los jugadores de campeonato. Escribir tus propias anotaciones lleva más tiempo que usar candidatos automáticos, y el papel, más todavía, así que cada forma de resolver tiene su propia tabla. Los sudokus de Principiante y de Pesadilla tienen filas propias, así que las filas de Fácil y de Extremo son para el resto de esos niveles. Un sudoku en lo más alto de su nivel lleva más tiempo que uno en lo más bajo.",
    "modes": {
      "auto": "con candidatos automáticos",
      "marks": "con tus propias anotaciones",
      "paper": "en papel"
    }
  },
  "method": {
    "name": "Cómo resuelven los mejores",
    "title": "Cómo resolver un sudoku como los mejores | sudokUI",
    "description": "Los campeones de sudoku no empiezan rellenando candidatos: buscan únicos, anotan solo pares seguros y suben de dificultad en orden fijo. Cómo entrenarlo.",
    "h1": "Cómo resuelven el sudoku los mejores jugadores",
    "lead": "Los jugadores más rápidos casi no escriben nada. Recorren la cuadrícula con la vista, anotan solo lo que es seguro y recurren a las anotaciones y a técnicas más difíciles solo cuando el sudoku los obliga. El orden en que trabajan es el orden que enseña sudokUI.",
    "sections": [
      {
        "heading": "Empieza sin escribir nada",
        "paragraphs": [
          "Un jugador de competición coloca los diez primeros números antes de que un principiante haya terminado de escribir los candidatos. Toma un número cada vez y recorre la cuadrícula buscándolo: allí donde las filas y columnas en las que ya está dejan una sola casilla libre en una caja, hay un único oculto, y ahí lo coloca. Luego, el siguiente número. Este barrido cruzado resuelve por sí solo la mayor parte de un sudoku fácil, y funciona en papel, en el móvil, en cualquier sitio.",
          "Una cuadrícula completa de candidatos es justo lo contrario. Cuesta minutos escribirla, esconde las pocas anotaciones que importan entre docenas que no importan, y cada colocación obliga a borrar. Los mejores jugadores nunca empiezan por ahí.",
          "Una colocación no es el final de un barrido, sino el comienzo de otro más pequeño. Cada número colocado cambia su fila, su columna y su caja, así que el jugador rápido mira ahí primero: ¿ese número es ahora un único en una caja vecina? ¿La casilla que acaba de ocupar ha dejado un único en alguna de sus líneas? Solo entonces sigue el barrido con el siguiente número. Solo una pasada completa del 1 al 9 sin colocar nada indica que se han acabado los únicos."
        ]
      },
      {
        "heading": "Anota solo los pares: la notación Snyder",
        "paragraphs": [
          "Cuando a un número le quedan exactamente dos sitios en una caja, ni uno más, lo escriben pequeño en la esquina de las dos casillas. No se anota nada más. Estos pares de esquina, que llevan el nombre del campeón Thomas Snyder, quien hizo famosa la costumbre, son la materia prima de la siguiente etapa: dos notas de esquina en una misma fila de una caja forman un par puntero, dos números que comparten las mismas dos casillas forman un par oculto, y dos cajas cuyos pares se alinean son el comienzo de un X-Wing.",
          "En sudokUI, el modo Esquina está pensado para esto: cada nota va en el sitio fijo de su número, el par sigue visible cuando seleccionas la casilla, y las pistas razonan a partir de tus anotaciones, no de una cuadrícula de candidatos que nunca escribiste."
        ]
      },
      {
        "heading": "El orden que pide el sudoku",
        "paragraphs": [
          "Primero los únicos, hasta que no quede ninguno. Después los pares de caja, punteros y reclamantes, que no cuestan nada una vez puestas las notas de esquina. Luego los pares y tríos desnudos y ocultos en las líneas. Solo cuando todo eso se ha agotado rellenan los mejores jugadores los candidatos que faltan, y los rellenan en toda la cuadrícula a la vez, nunca casilla por casilla.",
          "Con los candidatos puestos, la búsqueda se amplía: X-Wings, Skyscrapers y kites sobre un solo número; después, XY-Wings y W-Wings sobre casillas bivalor; después, cadenas. Es el mismo orden que sigue el resolvedor de sudokUI cuando calcula la dificultad de un sudoku, y por eso la guía de técnicas está ordenada así y una pista nombra la técnica más fácil que funciona, nunca una más difícil.",
          "El orden es una escalera que se sube desde abajo cada vez, no una secuencia que se recorre una sola vez. Tras cualquier éxito en un peldaño más alto, sea un par puntero, un par oculto o un X-Wing, vuelve directamente a los únicos: una eliminación suele liberar un único, y ese único libera tres más. Nadie sigue buscando X-Wings mientras hay un único disponible. El resolvedor trabaja igual: después de cada paso vuelve a empezar por la técnica más fácil."
        ]
      },
      {
        "heading": "Sudokus para expertos: candidatos y después enlaces",
        "paragraphs": [
          "En los sudokus que publican las webs para expertos, la apertura es la misma, pero corta: los únicos se acaban pronto. A partir de ahí, los jugadores más fuertes piensan en enlaces más que en patrones con nombre. Un número con dos sitios en una unidad es un enlace fuerte; una casilla bivalor es un enlace fuerte entre dos números. Las cadenas de enlaces fuertes y débiles demuestran eliminaciones, y las técnicas con nombre, desde el X-Wing hasta la cadena de inferencias alternas, son todas casos particulares de una misma cadena. El coloreado es la misma idea, con pintura en lugar de flechas.",
          "Los patrones de unicidad son el otro atajo de los expertos: un sudoku publicado tiene una sola solución, así que cualquier disposición que permitiera dos está prohibida, y la familia del rectángulo único convierte eso en eliminaciones en cuestión de segundos."
        ]
      },
      {
        "heading": "La velocidad es reconocimiento",
        "paragraphs": [
          "El jugador más rápido en una dificultad dada no es el que escribe más deprisa, sino el que ve antes el patrón. Los campeones cuentan que ven un X-Wing como un lector ve una palabra, sin deletrearla. Eso se consigue repitiendo ese patrón concreto, y para eso está el modo de práctica: elige una técnica, recibe un sudoku que la necesita sin nada más difícil por medio, y encuentra el patrón como tu siguiente jugada, una y otra vez.",
          "Dos hábitos mantienen bajos los tiempos. No deshagas el buen trabajo rellenando candidatos demasiado pronto, y no busques una técnica difícil mientras todavía haya una fácil disponible. En la guía, el orden «Las que más vale aprender» muestra qué técnicas compensa más practicar: las que se necesitan a menudo, ponderadas por lo que cuestan."
        ]
      },
      {
        "heading": "Cómo entrenarlo aquí",
        "paragraphs": [
          "Las partidas nuevas empiezan con los candidatos automáticos desactivados, como empezaría un campeón; la excepción es un sudoku de práctica que salta directamente a su técnica. Usa las notas de esquina para los pares Snyder y deja el resto en blanco. Cuando te atasques, Explorar muestra todas las técnicas que funcionan en esa posición exacta con tus propias anotaciones, así que aprendes lo que se te pasó y no lo que habría mostrado una cuadrícula de candidatos. Explorar cuenta como ayuda, igual que todo lo demás del cuadro Ayuda: si terminas sin usar nada de ello, la partida cuenta como resuelta sin ayuda."
        ]
      }
    ]
  },
  "landings": {
    "/daily-sudoku/": {
      "name": "Sudoku diario",
      "title": "Sudoku diario gratis: el mismo para todo el mundo | sudokUI",
      "description": "Un sudoku nuevo cada día, igual para todos los jugadores del mundo. Gratis, sin cuenta ni anuncios. Resuelve el sudoku del día y compara tiempos con amigos.",
      "h1": "Sudoku diario",
      "lead": "Un sudoku nuevo cada día, idéntico para todos los jugadores del mundo. Resuélvelo y compara tiempos con amigos que han jugado exactamente el mismo tablero.",
      "sections": [
        {
          "heading": "Cómo funciona",
          "paragraphs": [
            "Se publica un sudoku para cada día, el mismo tablero para todos, sin ninguna cuenta. A medianoche, hora local, se abre uno nuevo. Al terminar, puedes enviar tu tiempo y ver cómo quedas frente a todos los demás que lo han jugado: cuántos lo resolvieron, la mediana y la proporción a la que has superado."
          ]
        },
        {
          "heading": "¿Qué dificultad tiene?",
          "paragraphs": [
            "El sudoku del día suele ser Medio o Difícil. Su nivel y su dificultad HoDoKu se muestran en la barra superior, como en cualquier otro sudoku."
          ]
        },
        {
          "heading": "Una carrera justa",
          "paragraphs": [
            "El sudoku del día empieza con los candidatos automáticos desactivados para todos. Si terminas sin usar nada del cuadro Ayuda, como las pistas, las revisiones o los candidatos automáticos, la partida cuenta como resuelta sin ayuda.",
            "Al terminar, el botón «Reta a un amigo» abre el menú de compartir del móvil o la tableta con un mensaje con tu tiempo y un enlace al sudoku del día; en un ordenador, o donde no hay menú de compartir, copia el mensaje para que lo pegues."
          ]
        }
      ],
      "cta": "Juega al sudoku del día",
      "related": [
        "Cómo se calcula la dificultad HoDoKu",
        "Todas las técnicas explicadas"
      ]
    },
    "/sudoku-solver/": {
      "name": "Resolvedor de sudokus",
      "title": "Resolver sudoku paso a paso, con explicaciones | sudokUI",
      "description": "Introduce cualquier sudoku y míralo resuelto paso a paso: cada técnica con su nombre, dibujada en el tablero y explicada. Gratis, privado y sin conexión.",
      "h1": "Un resolvedor de sudokus que explica cada paso",
      "lead": "Introduce cualquier sudoku y sudokUI lo resuelve como lo haría una persona: una técnica cada vez, con su nombre, dibujada en el tablero y explicada con palabras.",
      "sections": [
        {
          "heading": "Introduce tu sudoku",
          "paragraphs": [
            "Elige Importar y pega el sudoku como 81 caracteres (números, con puntos o ceros para las casillas vacías), o elige Nuevo y luego Personalizado, y escribe los números dados en el tablero. sudokUI comprueba que el sudoku tiene exactamente una solución antes de empezar."
          ]
        },
        {
          "heading": "Mira la ruta de resolución completa",
          "paragraphs": [
            "Pasos muestra todos los pasos de una solución completa, con la técnica más fácil primero, y marca el paso más costoso como paso clave. Haz clic en cualquier paso para llevar el tablero a la posición justo anterior."
          ]
        },
        {
          "heading": "O avanza paso a paso",
          "paragraphs": [
            "Pista nombra primero la siguiente técnica, después la muestra en el tablero con una explicación y, por último, la aplica si quieres. Explorar muestra todas las técnicas que funcionan en la posición actual, no solo la más fácil, y Revisar marca los números incorrectos."
          ]
        },
        {
          "heading": `${COUNTS.implemented} técnicas, verificadas automáticamente`,
          "paragraphs": [
            `El resolvedor conoce ${COUNTS.implemented} técnicas, desde el Único desnudo hasta el Exocet y las Forcing Nets. Cada pista se comprueba con la solución real del sudoku antes de mostrarse.`
          ]
        },
        {
          "heading": "Privado y sin conexión",
          "paragraphs": [
            "Todo funciona en tu dispositivo. No hay cuenta ni publicidad, no se sube nada, y la app sigue funcionando sin conexión una vez cargada."
          ]
        }
      ],
      "cta": "Abre el resolvedor",
      "puzzleBox": "Resolver este sudoku",
      "related": [
        "Todas las técnicas explicadas",
        "Cómo se calcula la dificultad HoDoKu"
      ]
    },
    "/hodoku/": {
      "name": "HoDoKu",
      "title": "Sudoku: dificultad como en HoDoKu, en tu navegador | sudokUI",
      "description": "sudokUI mide la dificultad de cada sudoku y lo explica con los puntos y el orden de HoDoKu, en cualquier navegador: móvil, tableta, Mac o PC, sin conexión.",
      "h1": "Dificultad compatible con HoDoKu, en tu navegador",
      "lead": "sudokUI mide la dificultad de los sudokus y los explica como lo hace HoDoKu, sin instalar nada. Funciona en cualquier navegador, en el móvil, la tableta o el ordenador, y sigue funcionando sin conexión.",
      "sections": [
        {
          "heading": "Qué es HoDoKu",
          "paragraphs": [
            "HoDoKu es un programa gratuito de Bernhard Hobiger para generar, resolver, practicar y analizar sudokus, escrito en Java y publicado bajo la GPLv3. Su catálogo de técnicas y sus puntuaciones se convirtieron en una referencia habitual para medir la dificultad de un sudoku. La última versión, la 2.2, es de 2012."
          ]
        },
        {
          "heading": "Qué comparte sudokUI con HoDoKu",
          "paragraphs": [
            "sudokUI usa los puntos y el orden de búsqueda predeterminados de HoDoKu para todas las técnicas que ambos comparten, y calcula la dificultad de un sudoku de la misma manera: lo resuelve con la primera técnica que funciona en cada paso y suma los puntos. El total es la dificultad HoDoKu.",
            "Los cinco niveles también son los de HoDoKu, con sus mismos límites: Fácil (800), Medio (1000), Difícil (1600), Injusto (1800) y Extremo sin límite. El nivel de un sudoku es el más alto entre los de las técnicas de su ruta de resolución, subido mientras su dificultad HoDoKu supere el límite, como en HoDoKu."
          ]
        },
        {
          "heading": "En qué se diferencian",
          "paragraphs": [
            "sudokUI es un proyecto independiente y no tiene relación con HoDoKu.",
            "Añade técnicas que HoDoKu no tiene, como WXYZ-Wing, Chute Remote Pair, 3D Medusa, Fireworks, Tridagon y Exocet, con puntos cercanos a los de sus parientes más próximos, y deja fuera algunas de HoDoKu, como los peces Franken con aleta, los peces mutantes y los peces Kraken, y usa Death Blossom, que HoDoKu tiene desactivada por defecto. En muchos sudokus entra en juego algo de esto, y entonces la ruta, la dificultad y a veces el nivel pueden ser distintos de los de HoDoKu.",
            "Nueva partida también ofrece dos opciones más acotadas que HoDoKu no tiene: Principiante, los sudokus de nivel Fácil con una dificultad de 400 o menos, y Pesadilla, los de nivel Extremo con una dificultad de más de 3000. El nivel de un sudoku siempre es uno de los cinco de HoDoKu."
          ]
        },
        {
          "heading": "El mismo sudoku en los dos",
          "paragraphs": [
            "Un sudoku escrito como 81 caracteres funciona en los dos programas. Pégalo en la ventana Importar de sudokUI para ver su dificultad, su ruta de resolución completa y todas las técnicas disponibles en cualquier posición."
          ]
        }
      ],
      "cta": "Abre sudokUI",
      "related": [
        "Cómo se calcula la dificultad HoDoKu",
        "Puntuación de cada técnica",
        "La web de HoDoKu"
      ]
    }
  },
  "glossaryGroups": {
    "The board": "El tablero",
    "Notation": "Notación",
    "Basic logic": "Lógica básica",
    "Links and chains": "Enlaces y cadenas",
    "Fish": "Peces",
    "Wings and other patterns": "Wings y otros patrones",
    "Uniqueness": "Unicidad",
    "Solving and rating": "Resolución y dificultad"
  },
  "intuition": {
    "lead": "El catálogo de sudokUI recoge 80 técnicas. Por debajo de todas ellas hay tres ideas y una promesa que hace el propio sudoku. Aprende las ideas y cada nombre se convertirá en una forma nueva de algo que ya conoces. Aquí cada idea se explica dos veces: una con rigor, y otra como se la explicarías a un niño de 12 años.",
    "parts": {
      "rule": {
        "nav": "La regla",
        "heading": "La única regla",
        "intro": "Cada fila, cada columna y cada caja contiene cada número exactamente una vez. Todo lo demás se deduce de esa frase."
      },
      "locked": {
        "nav": "Conjuntos bloqueados",
        "heading": "Conjuntos bloqueados: lo que tiene que caber",
        "intro": "El primer motor. Cuando varias cosas tienen que caber en exactamente tantos sitios como cosas hay, ocupan esos sitios por completo, y ahí no puede ir nada más."
      },
      "almost": {
        "nav": "Casi bloqueados",
        "heading": "Casi bloqueados: uno de más",
        "intro": "El segundo motor. Un grupo al que solo le sobra un número para estar bloqueado es casi tan útil como uno bloqueado, porque lo que le impide bloquearse tiene que ocurrir en un sitio que puedes señalar."
      },
      "chains": {
        "nav": "Cadenas",
        "heading": "Cadenas: si no es esto, es aquello",
        "intro": "El tercer motor, y el paraguas bajo el que caben la mayoría de los demás. Una cadena pasa una inferencia de candidato en candidato hasta que sus dos extremos coinciden en algo."
      },
      "unique": {
        "nav": "Una solución",
        "heading": "La promesa: una sola solución",
        "intro": "Una rama aparte, con su propia lógica. Un sudoku válido tiene exactamente una solución, y esa promesa es en sí misma un indicio."
      },
      "sets": {
        "nav": "En el fondo",
        "heading": "Lo que hay debajo de todo",
        "intro": "Los tres motores resultan ser una sola idea de recuento, vista con distinta fuerza."
      },
      "names": {
        "nav": "Nombres e historia",
        "heading": "Por qué los nombres son un lío",
        "intro": "Muchos de estos nombres vienen de foros de internet de hacia 2005, antes de que nadie uniera las técnicas en una sola teoría. Se quedaron porque eran fáciles de recordar y se usaban mucho, no porque fueran sistemáticos."
      },
      "fast": {
        "nav": "Ganar velocidad",
        "heading": "Ganar velocidad",
        "intro": "Saber a qué idea pertenece un patrón es lo que convierte decenas de nombres en un puñado de hábitos."
      }
    },
    "sections": {
      "two-facts": {
        "heading": "Dos hechos en una regla",
        "paragraphs": [
          "Exactamente una vez son dos promesas. Al menos una vez: si a un número solo le quedan dos sitios en una unidad, va en uno de ellos. Como mucho una vez: dos candidatos del mismo número en casillas que se ven, porque comparten fila, columna o caja, no pueden ser verdaderos los dos. Una casilla hace las mismas dos promesas: contiene al menos un número, y como mucho uno.",
          "Cuando quedan exactamente dos opciones, dos sitios para un número en una unidad o dos candidatos en una casilla, al primer tipo de hecho, el de al menos una vez, se le llama enlace fuerte; el segundo tipo, el de como mucho una vez, es un enlace débil. Casi todas las técnicas de este sitio, desde el Único oculto hasta la Forcing Net, combinan estos dos hechos hasta descartar un candidato o forzar un número. Solo las técnicas de unicidad añaden un hecho propio, como verás más abajo.",
          "Hay dos maneras de hacer la pregunta. Pregúntale a una casilla qué números puede contener todavía, o pregúntale a un número dónde puede ir todavía dentro de una unidad. La primera manera encuentra los patrones desnudos; la segunda, los ocultos, y los buenos jugadores pasan de una a otra sin pensarlo."
        ],
        "eli12": "Imagina que una fila es un equipo de nueve jugadores con las camisetas del 1 al 9, y que no hay dos jugadores con la misma camiseta. Si solo dos jugadores pueden llevar la camiseta del 7, uno de ellos la lleva. Además, si un jugador lleva la camiseta del 7, nadie más del equipo puede llevarla. En eso consiste todo el juego. Casi todos los trucos ingeniosos son esas dos ideas, encadenadas una tras otra."
      },
      "singles": {
        "heading": "Únicos: una cosa, un sitio",
        "paragraphs": [
          "Un Único desnudo es una casilla a la que le queda un solo candidato: un sitio, un número. Un Único oculto es un número al que le queda un solo sitio en una unidad. Son los conjuntos bloqueados más pequeños que existen, vistos desde las dos direcciones: pregúntale a la casilla o pregúntale al número. Un Full House, la última casilla vacía de una unidad, es las dos cosas a la vez."
        ],
        "eli12": "Hay que ocupar todos los asientos y todo el mundo tiene que sentarse, una persona por asiento. Si en un asiento solo se puede sentar una persona, esa persona se sienta ahí. Si una persona solo tiene un asiento posible, se sienta en él. Es la misma idea vista desde lados opuestos."
      },
      "subsets": {
        "heading": "Subconjuntos: dos, tres o cuatro a la vez",
        "paragraphs": [
          "Ahora amplía la idea del único. Si dos casillas de una unidad solo pueden contener los mismos dos números, esos números se gastan ahí, así que ninguna otra casilla de la unidad puede tenerlos: es un Par desnudo. Si dos números solo pueden ir en las mismas dos casillas de una unidad, esas casillas quedan ocupadas, así que no pueden contener nada más: es un Par oculto. Los tríos y los cuartetos funcionan igual.",
          "Desnudo y oculto son dos descripciones de un mismo hecho. En una unidad con siete casillas vacías, un trío desnudo deja las otras cuatro casillas para los otros cuatro números, y esas cuatro casillas son un cuarteto oculto. Por eso tampoco hace falta nunca un quinteto desnudo u oculto: su otra cara siempre es de cuatro o menos."
        ],
        "eli12": "Una fila tiene siete sillas vacías y siete personas que aún tienen que sentarse, una por silla. Tres de las sillas son tan pequeñas que en ellas solo caben las mismas tres personas. Esas sillas acabarán ocupadas exactamente por esas tres personas, así que esas tres no pueden sentarse en ningún otro sitio. Míralo al revés: a las otras cuatro personas ya solo les quedan las otras cuatro sillas, así que esas sillas ya tienen dueño. Un solo hecho, contado desde los dos lados.",
        "caption": "Una fila, un hecho. Las tres casillas azules solo pueden contener 1, 2 y 3: un trío desnudo. Así, al 4, el 5, el 6 y el 7 solo les quedan las cuatro casillas doradas: un cuarteto oculto. Las dos descripciones eliminan los mismos candidatos rojos."
      },
      "intersections": {
        "heading": "Donde una caja se cruza con una línea",
        "paragraphs": [
          "Una caja y una fila comparten tres casillas. Si todos los candidatos de un número en la caja están en esa intersección, la caja colocará el número ahí, así que el resto de la fila no puede tenerlo: son los Candidatos bloqueados (puntero). Si intercambias los papeles, tienes los Candidatos bloqueados (reclamante): una fila cuyos candidatos para un número están todos dentro de una caja elimina ese número del resto de la caja. Con las columnas funciona igual.",
          "Es el conjunto bloqueado más pequeño entre dos unidades: una unidad obligada a colocar su número dentro de otra. Un Par bloqueado es un par desnudo situado en la intersección, así que sus dos números desaparecen del resto de ambas unidades a la vez."
        ],
        "eli12": "Una caja necesita un 4, y los únicos sitios donde puede ir están en su borde de arriba. Ese borde forma parte de una fila larga que cruza toda la cuadrícula, y esa fila solo puede tener un 4, así que el 4 de la caja es el 4 de esa fila. El resto de la fila larga no puede ser un 4. También funciona al revés: si los únicos sitios para un 4 en una fila están dentro de una caja, el resto de esa caja no puede ser un 4."
      },
      "fish": {
        "heading": "Peces: un número, muchas filas",
        "paragraphs": [
          "Ahora sigue un solo número por toda la cuadrícula. Si en dos filas el número solo puede ir en las mismas dos columnas, las dos filas se repartirán esas dos columnas, una cada una, así que ninguna otra casilla de esas columnas puede ser ese número: es un X-Wing. Tres filas en tres columnas es un Swordfish, y cuatro en cuatro, un Jellyfish. En un Swordfish una fila puede tener dos sitios o tres; lo que importa es que todos caigan en las mismas tres columnas.",
          "Reduce un X-Wing a una fila y una columna y obtienes un Único oculto: una fila donde el número solo cabe en una columna. Así que un Único oculto es en realidad un pez de tamaño 1, un X-Wing un pez de tamaño 2 y un Swordfish un pez de tamaño 3, y las filas y las columnas pueden intercambiar los papeles. Los Candidatos bloqueados, puntero y reclamante, también son peces de tamaño 1, con una caja en uno de los lados. Nunca hace falta un pez de más de cuatro, porque un pez en cinco filas siempre viene acompañado de otro más pequeño en las columnas, igual que un quinteto desnudo viene con un subconjunto oculto de cuatro o menos."
        ],
        "eli12": "Dos filas necesitan un 5 cada una. En las dos filas, el 5 solo puede ir en la segunda columna o en la octava. Salga como salga, una fila se queda con la segunda columna y la otra con la octava, porque una columna no puede tener dos 5. Así que las dos columnas reciben su 5 de estas dos filas, y todas las demás casillas de esas columnas pueden olvidarse del 5."
      },
      "sideways": {
        "heading": "El mismo truco, visto de lado",
        "paragraphs": [
          "Imagina el sudoku como un cubo cuyas tres direcciones son las filas, las columnas y los números. La cuadrícula habitual muestra filas frente a columnas. Gira el cubo y verás, en cambio, filas frente a números. Para un número concreto, anota para cada fila las columnas donde todavía puede ir. Cada fila se convierte en una pequeña casilla cuyos candidatos son números de columna, y las nueve filas se comportan como una unidad: cada número de columna pertenece exactamente a una de ellas.",
          "Ahora un X-Wing son dos de esas casillas con los mismos dos números de columna: un Par desnudo. Un Swordfish es un Trío desnudo, y un Jellyfish, un Cuarteto desnudo. Girado de otra manera, el cubo muestra un par desnudo como un par oculto. Todo pez de filas y columnas sin aleta es un subconjunto disfrazado, y todo subconjunto en una fila o columna también es un pez disfrazado; un subconjunto dentro de una caja, o un pez que usa una caja, no tiene ese gemelo, porque una caja no es una de las direcciones del cubo."
        ],
        "eli12": "Para cada fila, apunta en una tarjeta los sitios donde podría ir su 5. Dos tarjetas dicen solo la tercera columna y la octava. Cada una de esas filas necesita un 5 y ninguna columna puede aceptar dos, así que entre las dos ocupan ambas columnas, y ninguna otra tarjeta puede usar ninguna de ellas. Dos tarjetas que solo tienen las mismas dos opciones son simplemente un par, como dos casillas que solo pueden ser un 3 o un 8. El X-Wing es un par, visto de lado.",
        "caption": "Izquierda: dónde puede ir el 5 en una cuadrícula con un X-Wing en las filas 2 y 7. Derecha: los mismos 5 ordenados por fila, como casillas que contienen números de columna. Las filas 2 y 7 solo contienen 3 y 8, un par desnudo, así que ninguna otra fila puede poner su 5 en la columna 3 ni en la 8."
      },
      "fins": {
        "heading": "Aletas, y peces con cajas",
        "paragraphs": [
          "Un pez con aletas es un pez con unos pocos candidatos de más, la aleta, agrupados en una sola caja. O el pez es real o la aleta tiene el número, así que una casilla de las columnas del pez, fuera de sus filas, que vea todas las casillas de la aleta pierde el número en cualquier caso. Un pez Sashimi es un pez con aletas en el que a la fila de la aleta, sin su aleta, solo le quedaría un sitio. Los peces Franken permiten que las cajas hagan de filas o de columnas.",
          "O esto o aquello: así piensan las cadenas, y las cadenas vienen más adelante. Un pez con aletas es el primer sitio de esta página donde se encuentran un conjunto bloqueado y una cadena."
        ],
        "eli12": "Un pez con aletas es un X-Wing con una esquina desordenada: una fila tiene uno o dos sitios de más para el 5, todos en la misma caja que una de las esquinas de esa fila. O el X-Wing ordenado es de verdad, o el 5 está en esos sitios de más. Una casilla pierde su 5 con seguridad solo si lo pierde en las dos historias: está en una de las columnas del X-Wing, fuera de sus dos filas, y ve todos los sitios de más."
      },
      "als": {
        "heading": "Conjuntos casi bloqueados",
        "paragraphs": [
          "Un conjunto casi bloqueado son N casillas de una unidad que tienen entre todas N+1 números. Quita cualquiera de esos números y las casillas forman un conjunto bloqueado con los restantes. El más pequeño es una sola casilla bivalor: una casilla, dos candidatos.",
          "Eso convierte cada conjunto casi bloqueado en un interruptor. Si uno de sus números resulta imposible, el conjunto queda bloqueado y coloca todos los demás."
        ],
        "eli12": "Cuatro amigos sentados juntos eligen cada uno un snack distinto de una lista de cinco. Si se acaba uno de los cinco, los cuatro amigos tienen que quedarse con los otros cuatro, uno cada uno, así que esos cuatro snacks se eligen todos."
      },
      "bent": {
        "heading": "Subconjuntos doblados: los wings",
        "paragraphs": [
          "Pon un trío desnudo en una fila y queda bloqueado. Dóblalo por una esquina, de modo que las tres casillas queden en dos unidades, y casi sigue funcionando. Eso es un XY-Wing o un XYZ-Wing: tres casillas, tres números, doblados. Cuatro casillas y cuatro números forman un WXYZ-Wing, un cuarteto doblado, y cinco forman un VWXYZ-Wing, un quinteto doblado.",
          "Por qué funciona: en un subconjunto doblado, todos los números menos uno tienen sus candidatos en casillas que se ven todas entre sí, así que cada uno puede usarse como mucho una vez. Solo un número, Z, podría repetirse, porque sus casillas no se ven todas entre sí. Sin Z, las casillas necesitarían tantos números distintos como casillas hay, pero solo dispondrían de un número menos. Eso es imposible, así que Z está en el patrón, y cualquier casilla que vea todos los Z del patrón pierde Z.",
          "El XY-Wing y el XYZ-Wing solo se diferencian en si la casilla central, el pivote, también contiene Z. Si la contiene, las casillas de las que se elimina Z también tienen que ver el pivote."
        ],
        "eli12": "Cuatro amigos toman un snack cada uno, y nadie puede tener el mismo snack que alguien a quien ve. Solo hay cuatro tipos. Tres de los tipos pueden ir como mucho a un amigo cada uno, porque todos los que podrían tomarlos se ven entre sí. Solo las galletas podrían ir a dos amigos sentados separados. Sin galletas, cuatro amigos necesitarían cuatro snacks distintos de solo tres tipos. Así que alguien tiene una galleta, y quien pueda ver a todos los que podrían tomar galleta no puede tener ninguna.",
        "caption": "Arriba: un trío desnudo en una fila. Abajo: los mismos tres números doblados por una esquina, un XY-Wing. El pivote azul contiene 1 y 2 y ve las dos pinzas doradas. Sea cual sea el pivote, una pinza tiene que ser 3, así que las dos casillas con un 3 rojo, que ven ambas pinzas, no pueden ser 3."
      },
      "als-xz": {
        "heading": "ALS-XZ: el padre de todos los wings doblados",
        "paragraphs": [
          "Toma dos conjuntos casi bloqueados sin ninguna casilla en común, que contengan los dos los números X y Z. Si todos los X del primer conjunto ven todos los X del segundo, como mucho un conjunto puede tener X, así que al menos un conjunto se queda sin él. Un conjunto sin X queda bloqueado con sus otros números, Z entre ellos. Por tanto, al menos uno de los dos conjuntos coloca Z, y Z se puede eliminar de cualquier casilla que vea todos los Z de ambos conjuntos.",
          "Cada wing doblado del catálogo es esta regla con uno de los conjuntos formado por una sola casilla bivalor: un XY-Wing es una casilla bivalor más un conjunto de dos casillas, y un WXYZ-Wing, una casilla bivalor más un conjunto de tres casillas. Por eso algunas guías llaman ahora a los wings más grandes simplemente ALS-XZ, y por eso sudokUI encuentra un wing de cinco casillas con esa forma como ALS-XZ.",
          "A partir de ahí la idea crece. El ALS-XY-Wing es un XY-Wing cuyas tres casillas se han convertido en conjuntos, el Death Blossom le da a cada candidato de una casilla un conjunto propio, y el Sue de Coq reparte las casillas abarrotadas del cruce entre una caja y una línea: una parte va a un conjunto del resto de la línea y otra a un conjunto del resto de la caja."
        ],
        "eli12": "Nadie puede tener el mismo snack que alguien a quien ve, y los amigos de una misma mesa se ven entre sí. Hay dos mesas, y cada una tiene en su lista un snack más que amigos, así que una mesa que pierde un snack se queda con todos los demás. Las dos listas tienen patatas fritas y chocolate. Todos los que podrían comer patatas en una mesa pueden ver a todos los que podrían comerlas en la otra, así que como mucho una mesa recibe patatas. Una mesa sin patatas se queda con todo lo demás, chocolate incluido. Así que quien pueda ver a todos los que podrían comer chocolate, en las dos mesas, no puede tener chocolate."
      },
      "w-wing": {
        "heading": "No todos los wings están doblados",
        "paragraphs": [
          "El W-Wing comparte el nombre, pero no la idea. Son dos casillas bivalor idénticas unidas por un enlace fuerte en uno de sus números, lo que lo convierte en una cadena corta y no en un XYZ-Wing más grande. La W no significa una letra más."
        ],
        "eli12": "Hay dos casillas que solo pueden ser un 1 o un 2. En otra parte, una fila, una columna o una caja tiene solo dos sitios libres para el 2, y cada casilla ve uno distinto de ellos. Si la primera casilla es un 2, el sitio que ve no lo es, así que el otro sitio es el 2, y la segunda casilla, que lo ve, tiene que ser un 1. Así que una de las dos casillas siempre es un 1, y una casilla que vea las dos no puede serlo."
      },
      "links": {
        "heading": "Enlaces fuertes y débiles",
        "paragraphs": [
          "Un enlace fuerte une dos candidatos de los que al menos uno es verdadero: un número al que le quedan dos sitios en una unidad, o una casilla con dos candidatos. Un enlace débil une dos de los que como mucho uno es verdadero: dos candidatos de un mismo número que se ven, o dos candidatos de una misma casilla. Una cadena los alterna, y empieza y termina con un enlace fuerte. Si este extremo es falso, el siguiente es verdadero, así que el de después es falso, y así sucesivamente.",
          "Cuando una cadena empieza y termina en el mismo número, uno de sus dos extremos es verdadero, así que cualquier casilla que vea los dos extremos pierde ese número. Cuando una cadena se cierra en un bucle cuyos enlaces alternan en toda la vuelta, cada enlace débil del bucle puede eliminar candidatos por su cuenta."
        ],
        "eli12": "Cada número posible de una casilla es un interruptor de la luz, encendido si es la respuesta. Un enlace fuerte son dos interruptores con al menos uno encendido, y uno débil, dos con uno encendido como mucho. Colócalos uno tras otro: fuerte, débil, fuerte. Si el primero está apagado, el segundo está encendido, el tercero apagado y el cuarto encendido. Así que el primero o el último está encendido, y si los dos son un 6, una casilla que vea los dos extremos no es un 6."
      },
      "one-digit": {
        "heading": "Cadenas de un solo número: kites, skyscrapers y turbots",
        "paragraphs": [
          "Una cadena que sigue un solo número es una X-Chain. Su forma útil más corta son dos enlaces fuertes unidos por uno débil, cuatro candidatos en total, y sus formas tienen nombre propio: un Skyscraper cuando los dos enlaces fuertes son paralelos, un 2-String Kite cuando uno va a lo largo de una fila y el otro a lo largo de una columna y se encuentran en una caja, y un Turbot Fish para las demás formas.",
          "Un X-Wing es esa cadena cerrada en un bucle, y un Empty Rectangle divide los candidatos de una caja en un grupo de fila y un grupo de columna, de los que al menos uno contiene el número. Las cadenas más largas de un solo número también son X-Chains, y los bucles son X-Cycles."
        ],
        "eli12": "Una fila y una columna tienen cada una solo dos sitios para el 4. Un sitio de cada una está en la misma caja, y son dos casillas distintas; a los otros dos llámalos los extremos. Imagina que ninguno de los extremos fuera el 4. Entonces la fila y la columna pondrían las dos su 4 en esa caja, en dos casillas distintas, y una caja no puede tener dos 4. Eso es imposible. Así que al menos un extremo es el 4, y una casilla que vea los dos extremos no puede serlo.",
        "caption": "Un 2-String Kite en el 4. La fila 2 solo tiene dos sitios para el 4, y la columna 3 también; la casilla dorada de cada una está en la caja 1. Si ninguno de los extremos azules fuera 4, las dos casillas doradas lo serían, y una caja no puede tener dos 4. Así que un extremo es 4, y la casilla roja, que ve los dos extremos, no lo es."
      },
      "colouring": {
        "heading": "Coloreado: dos mundos",
        "paragraphs": [
          "Empieza por un candidato de un número y sigue sus enlaces fuertes hacia fuera, coloreando alternativamente con dos colores. Todo lo que alcances es un clúster, y en él un color es verdadero por completo y el otro falso por completo; solo que todavía no sabes cuál. Si un color pusiera el número dos veces en una unidad, ese color es falso. Si una casilla ve los dos colores, pierde el número gane el color que gane. Un clúster separado necesita sus propios colores.",
          "Simple Colors muestra de una sola vez un clúster entero de enlaces fuertes, así que encuentra todas las X-Chains construidas solo con los enlaces de ese clúster. Multi Colors une dos clústeres, y 3D Medusa colorea a través de todos los números a la vez."
        ],
        "eli12": "Elige un sitio donde podría ir un 7 y píntalo de morado oscuro. Cada vez que una fila, una columna o una caja tenga solo dos sitios para el 7 y uno esté pintado, pinta el otro del tono contrario, de modo que el morado oscuro y el morado claro se van turnando. Sigue hasta que no puedas pintar nada más. Ahora, o todos los sitios morado oscuro son un 7 y ninguno morado claro lo es, o al revés. Cualquier otro sitio que vea los dos tonos no es un 7, pase lo que pase."
      },
      "pairs": {
        "heading": "Cadenas de pares",
        "paragraphs": [
          "Una casilla bivalor es un enlace fuerte dentro de una casilla: si no es un número, es el otro. Salta de una casilla bivalor a otra casilla bivalor que la vea, a través de un número que compartan, y sal de cada casilla por su otro número: eso es una XY-Chain. Su versión de tres casillas vuelve a ser el XY-Wing, y así un mismo patrón puede ser a la vez un wing, un subconjunto doblado, un par de conjuntos casi bloqueados y una cadena. Un Remote Pair es una XY-Chain cuyas casillas tienen todas los mismos dos números."
        ],
        "eli12": "Imagina una hilera de fichas de dominó: cada una tiene dos números y solo enseña uno. Cada ficha comparte un número con la anterior y el otro con la siguiente, y las vecinas están en la misma fila, columna o caja, así que no pueden enseñar las dos el número que comparten. Si la primera esconde su número exterior, enseña el compartido, así que la segunda enseña su otro número, y así hasta el final de la hilera. Así que uno de los dos números exteriores se ve, y si los dos coinciden, una casilla que vea los dos extremos no es ese número."
      },
      "aic": {
        "heading": "Una cadena para unirlas a todas",
        "paragraphs": [
          "Una AIC, o cadena de inferencias alternas, admite todos los tipos de enlace a la vez: un número a lo largo de una unidad, dos números en una casilla, un grupo de candidatos en una caja, incluso un conjunto casi bloqueado entero. La mayoría de los patrones con nombre son AIC cortas o bucles: entre ellos, el X-Wing, el Skyscraper, el XY-Wing, el W-Wing y el ALS-XZ. Un Nice Loop es lo mismo escrito como bucle.",
          "Las cadenas forzadas son el último paso antes de adivinar. Supón un candidato y sigue todas sus consecuencias, y luego haz lo mismo con las alternativas. Si todas las ramas coinciden en algo, eso es verdadero, y si una rama acaba en una contradicción, la suposición de la que partía era falsa. Son potentes, pero no tienen una forma que buscar, y por eso sudokUI las reserva para los sudokus más difíciles."
        ],
        "eli12": "Trabajo de detective. Una casilla solo puede ser un 3 o un 5. Supón que es un 3 y sigue todo lo que tiene que pasar después. Luego supón que es un 5 y síguelo también. Si en las dos historias la misma otra casilla acaba siendo un 9, esa casilla es un 9, sea cual sea al final el número de la primera. Solo funciona cuando las historias cubren todos los números que podría ser la primera casilla."
      },
      "deadly": {
        "heading": "Patrones mortales",
        "paragraphs": [
          "Cuatro casillas en dos filas, dos columnas y dos cajas que solo pudieran contener los mismos dos números serían una trampa: los dos números podrían intercambiar sus posiciones y las dos versiones encajarían. Eso son dos soluciones, así que un sudoku con una sola solución nunca acaba así. Si tres esquinas del rectángulo solo contienen 1 y 2 y la cuarta contiene 1, 2 y 5, la cuarta tiene que ser 5. Eso es un Rectángulo único. El BUG+1 usa la misma promesa con una trampa que cubre toda la cuadrícula, y los Rectángulos evitables, con rectángulos cuyas esquinas incluyen números que has colocado tú.",
          "Estas técnicas solo son válidas cuando el sudoku tiene de verdad una sola solución. sudokUI solo acepta sudokus que la tienen, así que aquí siempre son seguras."
        ],
        "eli12": "Cuatro casillas vacías ocupan las esquinas de un rectángulo, en dos filas, dos columnas y solo dos cajas. Tres de ellas solo pueden ser un 1 o un 2. Si la cuarta también fuera un 1 o un 2, podrías intercambiar los 1 y los 2 de las cuatro esquinas y el sudoku seguiría funcionando: dos respuestas. Un buen sudoku solo tiene una, así que la cuarta esquina no es ni un 1 ni un 2.",
        "caption": "Un Rectángulo único. Tres esquinas azules solo contienen 1 y 2. Si la cuarta esquina también fuera 1 o 2, los 1 y los 2 podrían intercambiarse y el sudoku tendría dos soluciones. Así que su 1 y su 2 se eliminan, y es 5."
      },
      "truths": {
        "heading": "Verdades y enlaces",
        "paragraphs": [
          "La lógica de conjuntos de Allan Barker lo describe casi todo de una vez. Una verdad es un grupo de candidatos de los que exactamente uno es verdadero: los candidatos de una casilla, o los sitios de un número en una unidad. Un enlace es un enlace débil extendido a todo un grupo: de todos sus candidatos, como mucho uno es verdadero. Si N verdades que no comparten ningún candidato están cubiertas por N enlaces, las verdades ocupan todos los enlaces, así que cualquier otro candidato de esos enlaces es falso. Todos los conjuntos bloqueados y todos los peces sin aleta son esa única regla.",
          "Permite que haya un enlace más que verdades y obtienes las cadenas, los peces con aletas y los wings, en los que un candidato cae solo si está en dos de los enlaces a la vez. La mayoría de los nombres de técnicas son formas breves de decir dónde están las verdades y los enlaces."
        ],
        "eli12": "Tres tareas necesitan exactamente un ayudante cada una, y solo hay tres ayudantes capaces de hacer alguna de ellas. Ningún ayudante puede encargarse de dos tareas. Así que los tres ayudantes acaban ocupados con estas tareas, y ninguno queda libre para nada más de su lista."
      },
      "x-wing-first": {
        "heading": "Primero fue el X-Wing",
        "paragraphs": [
          "Ya en junio de 2005, un habitual de un foro contaba X-Wing y Swordfish entre los pocos nombres en los que estaban de acuerdo la mayoría de los jugadores, y nadie en aquel hilo sabía decir quién los había acuñado. El pez de dos filas ya se conocía y tenía nombre antes de que los jugadores vieran que con tres o cuatro filas también funciona, así que la familia se bautizó a partir de él: Swordfish, Jellyfish, y después Squirmbag, Whale y Leviathan para tamaños que nadie necesita. Por eso el X-Wing es un pez y no un wing.",
          "Squirmbag no gustaba, y hacia finales de 2005 los jugadores proponían Starfish en su lugar. Lo más probable es que la X represente la forma diagonal de las cuatro esquinas. El caza de Star Wars y el biplano Fairey Swordfish son historias populares sin una fuente conocida, así que tómalas como folclore."
        ]
      },
      "letters": {
        "heading": "Letras que cuentan números",
        "paragraphs": [
          "En los wings, las letras casi cuentan números. El XYZ-Wing, el WXYZ-Wing y el VWXYZ-Wing usan tres, cuatro y cinco números, así que como subconjuntos doblados son un trío, un cuarteto y un quinteto. El XY-Wing también usa tres números, un trío doblado como el XYZ-Wing, pero sus letras solo nombran los dos de su pivote. El Y-Wing no es una técnica distinta ni más nueva. Nació en 2005 como abreviatura de XY-Wing en los foros, y los dos nombres se siguen usando. Los wings más grandes, de VWXYZ en adelante, también tienen nombre, pero se encuentran como ALS-XZ, la regla de la que vienen, y algunas guías ya solo usan ese nombre.",
          "El W-Wing se sale de la norma: es una cadena, y su W no cuenta nada."
        ]
      },
      "shape-names": {
        "heading": "Nombres que enseñan",
        "paragraphs": [
          "El 26 de diciembre de 2005, un usuario llamado Havard publicó en un foro el Skyscraper y el 2-String Kite, aunque admitía que los dos eran Turbot Fish. Otro habitual preguntó por qué una técnica que ya existía necesitaba nombres nuevos, y enumeró diez nombres que ya se usaban para la misma familia. Havard respondió que los nombres ayudan a recordar el patrón. Ganaron los nombres que describen formas, porque enseñan mejor.",
          "Se suele decir que el Sue de Coq debe su nombre al apodo en el foro del jugador que lo publicó por primera vez, como Two-Sector Disjoint Subsets. A 3D Medusa le puso el nombre el propio Bob Hanson: una vista tridimensional le hizo pensar en Medusa y su cabellera."
        ]
      },
      "history": {
        "heading": "Cómo cambió la forma de resolver",
        "paragraphs": [
          "Las técnicas llegaron como trucos sueltos con nombres sueltos, y la teoría que las une vino después. Ese orden es la razón de que el catálogo parezca un zoológico."
        ],
        "points": [
          {
            "when": "Mediados de 2005",
            "what": "X-Wing y Swordfish ya son nombres habituales, y en un foro de programadores tienen nombre los peces de hasta cinco filas."
          },
          {
            "when": "Otoño de 2005",
            "what": "Los nombres aún no están asentados: un jugador llama Swordfish a todo pez de tres o más filas, y otro dice que encontró el X-Wing por su cuenta y lo llamó rectángulo. El Sue de Coq se publica como Two-Sector Disjoint Subsets."
          },
          {
            "when": "Noviembre de 2005",
            "what": "El principio BUG: si cada casilla sin resolver tiene dos candidatos y cada candidato aparece dos veces en cada unidad, la cuadrícula no puede tener exactamente una solución."
          },
          {
            "when": "Diciembre de 2005",
            "what": "El Skyscraper y el 2-String Kite reciben su nombre. 3D Medusa, el coloreado de Bob Hanson a través de todos los números, ya es uno de los nombres en uso."
          },
          {
            "when": "Enero de 2006",
            "what": "Un habitual de un foro resume lo que los jugadores venían notando: el XY-Wing no es más que una cadena forzada corta, y el X-Wing y el Turbot Fish son X-Cycles."
          },
          {
            "when": "Hacia 2006 y 2007",
            "what": "Una guía de peces publicada en un foro trata las cajas (peces Franken y mutantes) y los peces Kraken, y el Empty Rectangle está en uso."
          },
          {
            "when": "Desde entonces",
            "what": "Se imponen las ideas que unifican: los conjuntos casi bloqueados muestran que los wings doblados son una sola regla, la lógica de conjuntos muestra que los peces, los subconjuntos y las cadenas son una sola idea de recuento, y la escala de un programa se convierte en la vara de medir común de la dificultad."
          }
        ]
      },
      "see": {
        "heading": "Difícil de ver no es difícil de entender",
        "paragraphs": [
          "Una escala de valoración muy extendida da 3,0 al Par desnudo, 3,2 al X-Wing y 3,4 al Par oculto, aunque en una fila o columna los tres son un mismo patrón visto desde lados distintos. Al Turbot Fish le da 6,6, y aun así otras guías, HoDoKu entre ellas, lo enseñan pronto. Las puntuaciones miden lo difícil que es ver un patrón, no lo profundo que es. Cuando conoces la idea, un patrón nuevo deja de ser algo que memorizar y se convierte en algo conocido en un sitio nuevo.",
          "Así que recorre la cuadrícula por ideas, no por nombres. Primero cuenta: únicos. Luego busca bloqueos: pares y tríos en una unidad, un número encerrado en la intersección de una caja y una línea, un número que se alinea en las mismas columnas a lo largo de varias filas. Luego busca casi bloqueos: las casillas bivalor son el conjunto casi bloqueado más pequeño y el punto de partida de todo wing y de toda XY-Chain. Luego sigue los enlaces: un número con dos sitios en una unidad es un enlace fuerte esperando a que lo encadenen.",
          "La pestaña Cómo resolver muestra el orden que siguen en realidad los mejores jugadores, y el modo de práctica te pone delante la mayoría de las técnicas, de una en una, justo como tu siguiente jugada."
        ],
        "eli12": "No aprendes decenas de trucos. Aprendes tres ideas y una promesa: cosas que tienen que caber, cosas que casi caben, «si no es esto, es aquello» y la promesa de que solo hay una respuesta. Todo lo demás es eso mismo, vestido con otra ropa."
      }
    }
  },
  "strings": {
    "Search {n} techniques": "Buscar entre {n} técnicas",
    "Search techniques": "Buscar técnicas",
    "Order of the list": "Orden de la lista",
    "Technique families": "Familias de técnicas",
    "No technique matches “{q}”.": "Ninguna técnica coincide con «{q}».",
    "By family": "Por familia",
    "Easiest first": "Las más fáciles primero",
    "Most often needed": "Las que más se necesitan",
    "Most often needed first": "Primero las que más se necesitan",
    "Most worth learning": "Las que más vale aprender",
    "Most worth learning first": "Primero las que más vale aprender",
    "In the order the solver tries them: a technique is only needed once everything above it has run dry.": "En el orden en que las prueba el resolvedor: una técnica solo hace falta cuando todas las anteriores ya no dan más de sí.",
    "The techniques that turn up in the most puzzles sudokUI generates, whatever their difficulty.": "Las técnicas que aparecen con más frecuencia en los sudokus que genera sudokUI, sea cual sea su dificultad.",
    "How often a technique is needed, weighted by its rating cost. Difficulty and frequency are different things: a hard technique that turns up often repays the effort of learning it, and those come first.": "Con qué frecuencia se necesita una técnica, ponderada por lo que suma a la dificultad. Dificultad y frecuencia son cosas distintas: una técnica difícil que aparece a menudo compensa el esfuerzo de aprenderla, y esas van primero.",
    "Learn next": "Aprender a continuación",
    "Learn next first": "Primero lo que toca aprender",
    "The techniques most worth learning that you have used least on your own. Every move you make is credited with the easiest technique that justifies it, and a technique you have played unaided moves down the list. Your play stays on this device.": "Las técnicas que más vale aprender y que menos has usado por tu cuenta. Cada movimiento que haces se atribuye a la técnica más fácil que lo justifica, y una técnica que has jugado sin ayuda baja en la lista. Tu juego se queda en este dispositivo.",
    "Your play: {n} unaided, {h} from hints": "Tu juego: {n} por tu cuenta, {h} con pistas",
    "Added to a puzzle's HoDoKu rating each time the solver needs this technique": "Se suma a la dificultad HoDoKu de un sudoku cada vez que el resolvedor necesita esta técnica",
    "Needed in {freq}": "Se necesita en {freq}",
    "Never needed": "Nunca se necesita",
    "Why it works": "Por qué funciona",
    "How to spot it": "Cómo detectarla",
    "Needed in {freq} that sudokUI generates.": "Se necesita en {freq} que genera sudokUI.",
    "Also called {list}.": "Otros nombres: {list}.",
    "Practice this technique": "Practicar esta técnica",
    "Scan the running game for this technique (counts as assistance)": "Buscar esta técnica en la partida en curso (cuenta como ayuda)",
    "Is it on my board?": "¿Está en mi tablero?",
    "Open as a page ↗": "Abrir como página ↗",
    "Worked example": "Ejemplo resuelto",
    "{name} example on a sudoku board": "Ejemplo de {name} en un tablero de sudoku",
    "Puzzle: {credit}.": "Sudoku: {credit}.",
    "a published example": "un ejemplo publicado",
    "In this puzzle the position comes after harder steps.": "En este sudoku, la posición llega después de pasos más difíciles.",
    "Earlier steps already removed {list}.": "Los pasos anteriores ya eliminaron {list}.",
    "{d} from {cells}": "el {d} de {cells}",
    "{digits} from {cells}": "los candidatos {digits} de {cells}",
    "{list} and {last}": "{list} y {last}",
    "and {n} more": "y {n} más",
    "Open this position on the board": "Abrir esta posición en el tablero",
    "The solver uses this on the hardest puzzles. It has no pattern to spot, so it is not offered in practice.": "El resolvedor la usa en los sudokus más difíciles. No tiene ningún patrón que detectar, así que no se ofrece en el modo de práctica.",
    "The solver uses this on the hardest puzzles. So few puzzles need it that it is not offered in practice.": "El resolvedor la usa en los sudokus más difíciles. La necesitan tan pocos sudokus que no se ofrece en el modo de práctica.",
    "Implemented, but never needed: an easier technique always reaches the same result first.": "Implementada, pero nunca necesaria: una técnica más fácil siempre llega antes al mismo resultado.",
    "Only ever needed in puzzles made by hand for it: none can be generated, so it is not offered in practice.": "Solo hace falta en sudokus construidos a mano para ella: no se puede generar ninguno, así que no se ofrece para practicar.",
    "Not implemented in sudokUI: the chain engines already find everything it can.": "No implementada en sudokUI: los motores de cadenas ya encuentran todo lo que ella podría encontrar.",
    "Glossary: {term}": "Glosario: {term}",
    "The words sudoku solvers use, and that the hints in sudokUI use, each defined once.": "Las palabras que usan los jugadores de sudoku y las pistas de sudokUI, cada una definida una sola vez.",
    "See": "Véase",
    "In English: {term}": "En inglés: {term}",
    "Ideas on this page": "Ideas de esta página",
    "Explain it like I'm 12": "Explícamelo como si tuviera 12 años",
    "In the catalogue": "En el catálogo",
    "How fast is fast?": "¿Qué se considera rápido?",
    "Slow": "Lento",
    "Typical": "Típico",
    "Fast": "Rápido",
    "Expert": "Experto",
    "World class": "Clase mundial",
    "above {n}": "más de {n}",
    "up to {n}": "hasta {n}",
    "no limit": "sin límite",
    "Slow is where the slowest fifth begins. Typical is the median solver. Fast is faster than four solvers in five, Expert faster than 99 in 100, World class faster than 999 in 1,000.": "Lento marca dónde empieza la quinta parte más lenta. Típico es la mediana de los jugadores. Rápido es más rápido que cuatro de cada cinco jugadores; Experto, más rápido que 99 de cada 100; Clase mundial, más rápido que 999 de cada 1000.",
    "The app says where each of your solves lands.": "La app te dice dónde queda cada uno de tus tiempos.",
    "fewer than 1 in {n} puzzles": "menos de 1 de cada {n} sudokus",
    "every puzzle": "todos los sudokus",
    "{p}% of puzzles": "el {p}% de los sudokus",
    "1 in {n} puzzles": "1 de cada {n} sudokus",
    "Where 5 can go": "Dónde puede ir el 5",
    "The same, by row": "Lo mismo, por filas",
    "row {n}": "fila {n}",
    "row": "fila",
    "columns": "columnas",
    "Naked triple: three cells in one row": "Trío desnudo: tres casillas en una fila",
    "Bent triple: an XY-Wing": "Trío doblado: un XY-Wing",
    "An X-Wing on 5, and the same 5s listed by row as a naked pair": "Un X-Wing en el 5, y esos mismos 5 listados por filas como un par desnudo",
    "A naked triple and a hidden quad in the same row": "Un trío desnudo y un cuarteto oculto en la misma fila",
    "A naked triple in one row, and the same three digits bent round a corner as an XY-Wing": "Un trío desnudo en una fila, y los mismos tres números doblados en una esquina como un XY-Wing",
    "A 2-String Kite on 4": "Un 2-String Kite en el 4",
    "A Unique Rectangle in rows 1 and 2, columns 1 and 4": "Un rectángulo único en las filas 1 y 2 y las columnas 1 y 4",
    "Techniques": "Técnicas",
    "Intuition": "Intuición",
    "Glossary": "Glosario",
    "Difficulty rating": "Dificultad",
    "Play": "Jugar",
    "Learn": "Aprender",
    "Language": "Idioma",
    "sudokUI is a free, open-source sudoku app: no ads, no account, works offline.": "sudokUI es una app de sudoku gratuita y de código abierto: sin anuncios, sin cuenta y funciona sin conexión.",
    "Play at sudokui.app": "Juega en sudokui.app",
    "Source on GitHub": "Código fuente en GitHub",
    "Sudoku techniques": "Técnicas de sudoku",
    "{name}: sudoku technique explained": "{name}: técnica de sudoku explicada",
    "{what} Why it works, how to spot it, and a puzzle to practise on.": "{what} Por qué funciona, cómo detectarla y un sudoku para practicarla.",
    "How the {name} works in sudoku: the pattern, why it is valid and how to spot it. {level} technique, rating score {score}.": "Cómo funciona {name} en el sudoku: el patrón, por qué es válido y cómo detectarlo. Técnica de nivel {level}, {score} puntos.",
    "{name} in sudoku": "{name} en el sudoku",
    "rating cost {score}": "suma {score} puntos",
    "also called {list}": "otros nombres: {list}",
    "how it fits": "cómo encaja",
    "Step {n} of this puzzle's solution, found and verified by the sudokUI engine. Cells are named by row and column: r2c3 is row 2, column 3.": "Paso {n} de la solución de este sudoku, encontrado y verificado por el motor de sudokUI. Las casillas se nombran por fila y columna: r2c3 es la casilla de la fila 2, columna 3.",
    "In this puzzle the position comes after steps harder than the technique itself.": "En este sudoku, la posición llega después de pasos más difíciles que la propia técnica.",
    "Play this puzzle from the start": "Juega este sudoku desde el principio",
    "Open the guide in sudokUI": "Abre la guía en sudokUI",
    "Practise it on a real puzzle.": "Practícala en un sudoku real.",
    "sudokUI generates a puzzle that needs {name} and takes you straight to the position where it applies. Hints draw the pattern on the board and explain the step.": "sudokUI genera un sudoku que necesita {name} y te lleva directamente a la posición donde se aplica. Las pistas dibujan el patrón en el tablero y explican el paso.",
    "Practice {name}": "Practica {name}",
    "Open in the app's guide": "Ábrela en la guía de la app",
    "In a puzzle's HoDoKu rating": "En la dificultad HoDoKu de un sudoku",
    "Each time the solver needs {name}, the puzzle's HoDoKu rating grows by {score}. Its class is {level}.": "Cada vez que el resolvedor necesita {name}, la dificultad HoDoKu del sudoku aumenta en {score}. Es una técnica de nivel {level}.",
    "It is needed in {freq} that sudokUI generates.": "Se necesita en {freq} que genera sudokUI.",
    "How the HoDoKu rating works": "Cómo se calcula la dificultad HoDoKu",
    "More {family}": "Otras técnicas de la familia: {family}",
    "Sudoku solving techniques: all {n} explained": "Técnicas de sudoku: las {n} explicadas una a una",
    "All {n} sudoku solving techniques explained in plain words, from Naked Single to Exocet, grouped by family. Practise {p} of them free in the app.": "Las {n} técnicas para resolver sudokus explicadas con sencillez, del Único desnudo al Exocet y agrupadas por familias. Practica {p} de ellas gratis en la app.",
    "Sudoku solving techniques": "Técnicas para resolver sudokus",
    "All {n} solving techniques in sudokUI's catalogue, grouped by the idea behind them. Each one says what the pattern is, why it works and how to spot it.": "Las {n} técnicas de resolución del catálogo de sudokUI, agrupadas según la idea en la que se basan. Cada una explica cuál es el patrón, por qué funciona y cómo detectarlo.",
    "Play sudokUI": "Juega en sudokUI",
    "How they fit together": "Cómo encajan entre sí",
    "Worth learning first": "Qué aprender primero",
    "How often a technique is needed, weighted by its rating cost, over the {sample} puzzles sudokUI has generated and rated. Difficulty and frequency are different things: a hard technique that turns up often repays the effort of learning it.": "Con qué frecuencia se necesita cada técnica, ponderada por lo que suma a la dificultad, en los {sample} sudokus que sudokUI ha generado y evaluado. Dificultad y frecuencia son cosas distintas: una técnica difícil que aparece a menudo compensa el esfuerzo de aprenderla.",
    "{level}, needed in {freq}": "{level}, se necesita en {freq}",
    "Sudoku glossary: every solving term explained": "Glosario de sudoku: todos los términos explicados",
    "Plain-English definitions of sudoku solving terms: candidates, strong and weak links, conjugate pairs, almost locked sets, fins, deadly patterns and more.": "Definiciones sencillas de los términos del sudoku: candidatos, enlaces fuertes y débiles, pares conjugados, conjuntos casi bloqueados, aletas y más.",
    "Sudoku glossary": "Glosario de sudoku",
    "The words sudoku solvers use, and that sudokUI's hints use, each defined once and precisely.": "Las palabras que usan los jugadores de sudoku y las pistas de sudokUI, cada una definida una sola vez y con precisión.",
    "also {list}": "también {list}",
    "See the terms at work: {techniques}, or {play} and ask for a hint.": "Mira los términos en acción: {techniques}, o {play} y pide una pista.",
    "every technique explained": "todas las técnicas explicadas",
    "play sudokUI": "juega en sudokUI",
    "How sudoku techniques fit together": "Cómo encajan las técnicas de sudoku",
    "Every sudoku technique comes down to three ideas: locked sets, almost locked sets and chains. Each one explained simply, plus where the names came from.": "Toda técnica de sudoku se reduce a tres ideas: conjuntos bloqueados, casi bloqueados y cadenas. Cada una explicada con sencillez, y el origen de los nombres.",
    "In the catalogue:": "En el catálogo:",
    "Open in the app": "Abrir en la app",
    "All techniques": "Todas las técnicas",
    "Sudoku difficulty rating checker: how hard is your puzzle?": "Dificultad del sudoku: comprueba qué nivel tiene el tuyo",
    "Free sudoku difficulty checker: paste any puzzle to see its level, from Easy to Extreme, and its HoDoKu rating, and save the gauge as a picture.": "Calcula gratis la dificultad de un sudoku: pega cualquiera y mira su nivel, de Fácil a Extremo, y su dificultad HoDoKu, y guarda el indicador como imagen.",
    "Sudoku difficulty rating": "Dificultad del sudoku",
    "Sudoku difficulty checker": "Calcula la dificultad de un sudoku",
    "Paste any sudoku to see how hard it is: its level, from Easy to Extreme, and its HoDoKu rating, on a gauge you can save as a picture. It is free, and nothing is installed.": "Pega cualquier sudoku y mira lo difícil que es: su nivel, de Fácil a Extremo, y su dificultad HoDoKu, en un indicador que puedes guardar como imagen. Es gratis y no hay que instalar nada.",
    "Rate your own sudoku": "Calcula la dificultad de tu sudoku",
    "Rate this puzzle": "Calcular la dificultad",
    "Paste a puzzle: 81 characters, with 0 or . for empty cells": "Pega un sudoku: 81 caracteres, con 0 o . para las casillas vacías",
    "Paste a puzzle: 81 characters (0 or . for empty cells) on one line or nine, a pencil-mark grid, a sudokUI link, or a puzzle's link from the other sites sudokUI can import from": "Pega un sudoku: 81 caracteres (0 o . para las casillas vacías) en una línea o en nueve, una cuadrícula con sus candidatos, un enlace de sudokUI o el enlace de un sudoku de las otras webs desde las que sudokUI puede importar",
    "This box needs JavaScript. You can also {open} and choose Import.": "Este cuadro necesita JavaScript. También puedes {open} y elegir Importar.",
    "open sudokUI": "abrir sudokUI",
    "A puzzle needs exactly 81 cells. This one has {n}.": "Un sudoku necesita exactamente 81 casillas. Este tiene {n}.",
    "The puzzle is rated here, on your own device, by the same engine as the app, and is never sent anywhere: only a count that a rating was shown, or that its picture was saved or shared, goes to sudokUI, as the {privacy} explains. No string at hand? {open}, choose New, then Custom, and type the puzzle onto the board. See also {hodoku}.": "La dificultad se calcula aquí, en tu propio dispositivo, con el mismo motor que la aplicación, y el sudoku nunca se envía a ningún sitio: solo llega a sudokUI un recuento de que se mostró una dificultad, o de que se guardó o se compartió su imagen, como explica la {privacy}. ¿No tienes el sudoku en texto? {open}, elige Nuevo y luego Personalizado, y escribe el sudoku en el tablero. Consulta también {hodoku}.",
    "privacy page": "página de privacidad",
    "Open sudokUI": "Abre sudokUI",
    "how this compares with HoDoKu": "cómo se compara con HoDoKu",
    "The five levels and two picks": "Los cinco niveles y dos opciones más acotadas",
    "Level": "Nivel",
    "Total score": "Dificultad HoDoKu",
    "Typical techniques": "Técnicas típicas",
    "Score of every technique": "Puntuación de cada técnica",
    "The cost added to a puzzle's HoDoKu rating each time the solver needs the technique, and how many of the puzzles sudokUI generates need it at least once (measured on {sample} puzzles).": "Lo que suma cada técnica a la dificultad HoDoKu de un sudoku cada vez que el resolvedor la necesita, y cuántos de los sudokus que genera sudokUI la necesitan al menos una vez (medido en {sample} sudokus).",
    "Technique": "Técnica",
    "Class": "Nivel",
    "Score": "Puntuación",
    "Needed in": "Se necesita en",
    "Every technique explained": "Todas las técnicas explicadas",
  }
};

export default part;
