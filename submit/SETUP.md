# Configurar la pagina de dificultades (Firebase, gratis)

La pagina es estatica (GitHub Pages) y guarda los datos en Firebase. Todo cabe en el plan gratuito (Spark).

## 1. Crear el proyecto
1. Entra en https://console.firebase.google.com con tu cuenta de Google -> **Agregar proyecto** -> ponle un nombre (ej. `bodrio-difficulties`).
2. Puedes desactivar Google Analytics. Espera a que se cree.

## 2. Base de datos
1. Menu izquierdo -> **Compilacion (Build) -> Firestore Database -> Crear base de datos**.
2. Elige una ubicacion cercana y el modo **produccion**.
3. Pestana **Reglas** -> borra todo, pega el contenido de `firestore.rules` -> **Publicar**.

## 3. Login de moderadores
1. **Compilacion -> Authentication -> Comenzar -> Correo electronico/contrasena -> Habilitar -> Guardar**.
2. Pestana **Users -> Agregar usuario**: crea una cuenta por moderador (correo + contrasena). Copia el **UID** de cada uno.
3. Vuelve a **Firestore Database -> Datos -> Iniciar coleccion**:
   - ID de coleccion: `moderators`
   - ID del documento: el **UID** del moderador (pegalo exacto)
   - Agrega cualquier campo, por ejemplo `nombre` (string) con su nombre.
   Repite para cada moderador. Quitar a un moderador = borrar su documento.
4. **Authentication -> Settings -> Authorized domains**: comprueba que este `viceonpan.github.io` (si no, agregalo).

## 4. Conectar la pagina
1. **Configuracion del proyecto (rueda dentada) -> General -> Tus apps -> icono web `</>`** -> registra la app (sin Hosting).
2. Copia el objeto `firebaseConfig` y pega esos 4 valores (`apiKey`, `authDomain`, `projectId`, `appId`) en `submit/firebase-config.js`.
   Estos datos no son secretos; la seguridad la dan las reglas del paso 2.
3. Sube la carpeta `submit` al repo `bodrio-mods` (con **Upload files**). La pagina queda en
   `https://viceonpan.github.io/bodrio-mods/submit/`

## 5. Primer uso (una sola vez)
1. Abre la pagina, pulsa **Moderador** e inicia sesion.
2. Pulsa **Sincronizar dificultades**. Copia las dificultades de `difficulties.json` a Firebase; sin esto el servidor rechaza los envios
   (asi nadie puede inventar dificultades que no existen).
3. Cada vez que agregues una dificultad nueva en `difficulties.json`, vuelve a pulsar **Sincronizar dificultades**.

## Como funciona
- El ID del documento en `levels` es el ID del nivel. Firebase rechaza crear un documento que ya existe, asi que dos personas
  no pueden pisarse ni siquiera enviando a la vez.
- Solo los moderadores pueden borrar. Al borrar, el nivel queda libre y alguien puede enviar otra dificultad.

## Limites que conviene saber
- La pagina no puede comprobar que el nivel exista en los servidores de GD (no hay API publica para webs). Hay un boton "Ver nivel" (GDBrowser)
  para que los moderadores lo revisen y borren lo falso.
- Cualquiera puede enviar, asi que alguien podria "ocupar" niveles con dificultades falsas hasta que un moderador las borre.
  Si pasa mucho, se puede activar Firebase App Check (reCAPTCHA) o pasar a un sistema con aprobacion.
- El mod de Geode todavia lee solo `difficulties.json`: falta conectarlo a esta base de datos (siguiente paso).
