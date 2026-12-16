# Bodrio Mods (pagina de GitHub Pages)

- `index.html`   -> la pagina web con tus mods (lee manifest.json)
- `manifest.json` -> lista de mods; el mod "Bodrio Mod Hub" tambien lee este archivo
- `mods/`        -> aqui van los archivos .geode (nombre = <id del mod>.geode)

## Publicar / actualizar un mod
1. Sube el .geode a la carpeta `mods/` con el nombre `<id>.geode` (ej. `viceonpan.bodrio-demonlist.geode`).
2. En `manifest.json` sube el campo `"version"` (debe ser la misma que la del mod.json del mod).
3. Commit. En 1-2 minutos GitHub Pages lo publica y el Hub lo ve.

## Activar GitHub Pages
Repo -> Settings -> Pages -> Source: "Deploy from a branch" -> Branch: main, carpeta /(root) -> Save.
La pagina queda en https://viceonpan.github.io/<nombre-del-repo>/

## Iconos (opcional)
Sube un png cuadrado a `icons/<id>.png` y en el manifest anade `"icon": "icons/<id>.png"` al mod.
El Hub dentro del juego y la pagina web lo muestran; sin icono se usa la inicial del nombre.

## Dificultades personalizadas (mod "Bodrio Custom Difficulties")
Archivo `difficulties.json` en la raiz + iconos en `difficulties/` (png con fondo transparente, ~128x128).

    "difficulties": { "<id>": { "name": "...", "icon": "difficulties/<id>.png", "scale": 1, "offsetX": 0, "offsetY": 0 } }
    "levels":  { "<id de nivel>": "<id de dificultad>" }        (uno por uno)
    "groups":  { "<id de dificultad>": [id, id, id] }            (varios niveles de golpe)

Para agregar una dificultad nueva: sube su png a `difficulties/`, anade el bloque en "difficulties" y asignale niveles.
No hace falta recompilar el mod ni actualizarlo: los cambios se ven al reiniciar el juego.

## Pagina para mandar dificultades (`submit/`)
Web con login de moderadores, hecha con Firebase (gratis). Pasos en `submit/SETUP.md`.
