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
