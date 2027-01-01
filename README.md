# 🍇 La última uva

Juego de móvil para el día después de Nochevieja. Cada uno entra por el enlace, sin cuentas.

1. **Sala:** nombre, avatar y una pregunta secreta sobre anoche.
2. **Preguntas:** salen mezcladas, se cuentan en voz alta y luego se descubre quién la escribió.
3. **Gala:** 15 premios. Un minuto para defender candidatos, voto secreto, sobre y ganador.
4. **Palmarés:** queda guardado y se puede mandar al grupo.

Quien entra primero lleva el mando. Cualquiera puede cogerlo desde el menú.

## Estructura

Web estática sin build: `index.html`, `styles.css`, `app.js`, `sw.js` (instalable).
Los textos de los premios están en `PREMIOS`, al principio de `app.js`.

## Base de datos

`supabase/nochevieja.sql`: tablas `nochevieja_*` con RLS y sin políticas, así que la web no puede leerlas. Solo llama a funciones `nochevieja_*`, que nunca devuelven quién vota a quién.

La web anterior del portfolio está en la rama `portfolio-antiguo`.
