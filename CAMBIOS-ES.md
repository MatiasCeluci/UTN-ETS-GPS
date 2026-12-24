# UTN ETS GPS

GPS para Euro Truck Simulator 2 / American Truck Simulator.
Basado en [TruckNav-Sim](https://github.com/Rares-Muntean/TruckNav-Sim) de Rares Muntean
(GPL-3.0). Esta versión modificada también es GPL-3.0.

## Versión 1.6.0
- **Voces argentinas de ElevenLabs:** dos voces nuevas para la guía, **Nicolás** (hombre,
  por defecto) y **Gery** (mujer), con frases en argentino ("Doblá a la derecha",
  "En la rotonda, agarrá la segunda salida"). Se eligen en Ajustes › Navegación › Voz,
  junto a la voz española y la del sistema. También suenan en la PC.

## Versión 1.5.0
- **Resumen al terminar el viaje:** cuando entregás la carga aparece una pantalla con
  el recorrido dibujado (salida, recargas, peajes y llegada), el pago, la XP, si
  llegaste a tiempo, un recibo con peajes/multas y el neto, el tiempo de conducción,
  parado y descansos (SIM o REAL), daño de la carga y desgaste del remolque, km
  recorridos, velocidad máxima, paradas y combustible usado.

## Versión 1.4.0
- **Banderas en el mapa:** bandera verde donde tenés que cargar y bandera roja donde
  tenés que entregar.
- **Ruta a la carga más confiable:** ahora también calcula la ruta hasta el lugar de
  carga cuando el juego todavía no marcó el trabajo como "activo", y con remolque propio
  (mercado de cargas) mientras la carga no esté puesta.
- Preparado para voz de **ElevenLabs** (si se configura la clave, la voz se genera con
  ElevenLabs; si no, sigue la voz natural actual).

## Versión 1.3.1
- **Arreglo:** actualizar desde la PC daba un error ("spawn EACCES") al abrir el
  instalador. Ahora se abre bien y Windows pide permiso de administrador como siempre.

## Versión 1.3.0
- **Voz natural:** frases grabadas con una voz neuronal en español de España (ya no suena
  robótica). Se puede elegir "Natural" o "Del sistema" en Ajustes › Navegación.
  También suena en la PC si elegís que la voz salga por ahí.
- **Zoom:** la cámara ya no se aleja sola al ir rápido; mantiene el zoom que pongas
  y lo recuerda para la próxima vez.
- **Marchas corregidas:** las cajas con reductoras (12+2) mostraban 2 de más.
  Hay un ajuste "Corrección de marcha" por si tu camión es distinto.
- **Buscar el remolque:** si todavía no cargaste, la ruta te lleva primero al remolque
  (posición exacta) y, al engancharlo, sola al destino.
- **Mejor depósito de entrega:** si la empresa tiene varios depósitos en la ciudad,
  usa la distancia del GPS del juego para descartar los que no son.
- **Destino arreglado:** ya no aparece texto raro en la barra de abajo.
- **Panel del viaje:** tocando la barra de abajo se abre con la llegada (SIM / REAL),
  el plazo de entrega y si llegás antes o tarde, el pago del trabajo, y barras de
  descanso y combustible (autonomía en km).

## Versión 1.2.0
- **Aviso de actualizaciones:** al abrir la app (celular y PC) te avisa si hay una versión
  nueva y elegís Actualizar, Ahora no u Omitir esta versión. También hay un botón
  "Buscar actualizaciones" al pie de Ajustes.
- En la PC el instalador se descarga y se abre solo; en el celular se descarga el .apk nuevo
  y se instala encima sin perder tus ajustes.
- Incluye todo lo de la 1.1.0: pantalla de manejo estilo GPS camionero, cámara 3D,
  recálculo más rápido y voz con distancias reales.

## Versión 1.1.0
- **Pantalla de manejo estilo GPS camionero** (Ajustes › Navegación › Pantalla de manejo):
  cartel de giro arriba a la izquierda con distancia real y "Luego", relojes real y del
  juego arriba a la derecha, marcha y velocímetro con cartel de límite, combustible,
  y barra de abajo con destino, km, REAL / SIM, carga y tiempo que queda.
- **Cámara 3D** que sigue al camión con la flecha abajo de la pantalla y zoom automático
  según la velocidad (se acerca antes de los giros).
- **Flecha nueva** (círculo azul con borde blanco) y **ruta celeste gruesa** con flechas
  blancas en cada giro. Tema nuevo por defecto: "GPS nocturno".
- **Recálculo más rápido:** al salirse de la ruta calcula solo una ruta (antes 3),
  reintenta a los 2 s (antes 5 s), detecta antes el desvío y también si vas en contra.
- **Voz corregida:** dice la distancia real ("En 300 metros, gire a la derecha"), avisa
  antes en autopista según la velocidad y encadena giros seguidos ("…y luego, a la izquierda").
  Voz en español de España.

## Versión 1.0.0
- **Nuevo nombre e ícono:** UTN ETS GPS (id Android `ar.utn.etsgps`, se instala aparte de TruckNav).
- **Mapa estilo Apple Maps:** rutas con borde, etiquetas con halo, áreas y edificios suaves,
  nombres de países en mayúsculas, ruta azul con borde. Temas "Mapa oscuro" (por defecto)
  y "Mapa claro", además de Pampa nocturna, Negro OLED y Clásico.
- **Hora del juego y hora real juntas:** reloj doble en el panel de velocidad, y tiempo
  restante en juego + real en la barra de viaje, las rutas y las tarjetas del trabajo.
- **Guía por voz en español** (voz del teléfono o de Windows), con frases completas
  ("En 500 metros, doblá a la izquierda").
- **La voz puede sonar en la PC:** Ajustes › Navegación › Dónde suena la voz › PC.
  El celular manda la frase al programa de la PC (puerto 8628) y la PC la dice por tus
  auriculares. Botón "Probar voz".
- Más textos traducidos (indicaciones de giro, botones, descripciones de mapas).
- Lavado de cara: paneles con efecto vidrio, esquinas más redondeadas, acento azul.

## Versión anterior (TruckNav ES)
- Español, temas Pampa nocturna/OLED, IPs recientes y botón Buscar PC.
