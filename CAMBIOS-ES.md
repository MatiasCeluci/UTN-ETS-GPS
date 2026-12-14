# TruckNav ES — versión modificada

Versión modificada de [TruckNav-Sim](https://github.com/Rares-Muntean/TruckNav-Sim)
(GPL-3.0, autor original: Rares Muntean). Esta versión también es GPL-3.0.

## Cambios
- **Idioma español** (rioplatense), elegido por defecto. Se agregó al selector de idiomas.
  También se tradujeron textos que estaban fijos en inglés (tipos de ruta, lugares
  cercanos, avisos de mapas, buscador).
- **Temas listos** en Ajustes › Apariencia: *Pampa nocturna* (nuevo, por defecto),
  *Negro OLED* (fondo negro puro) y *Clásico* (el original). Los colores de la
  interfaz ahora son variables CSS para poder cambiarlos en vivo.
- **IPs recientes**: la app recuerda las últimas 5 IPs que conectaron bien y se
  pueden elegir o borrar con un toque.
- **Buscar PC**: botón que recorre la red Wi‑Fi (192.168.0.x, 192.168.1.x,
  192.168.100.x, 10.0.0.x y las redes usadas antes) buscando la PC con TruckNav
  abierto en el puerto 30001.
- La app de Android se llama **TruckNav ES** y usa el id
  `com.munteanrares.ets2gps.es`, así se puede instalar junto a la oficial.

## Compilar la APK
GitHub › Actions › "Build Dev (Manual - Windows & Android)" › Run workflow.
Al terminar, la APK está en los artefactos como `TruckNav-Android-Dev`.
