# La última uva

Juego de móvil para el día después de Nochevieja. Cada uno entra por el enlace, sin cuentas.

Al entrar hay dos secciones, **Preguntas** y **Premios**. Una persona lleva la batuta: abre cada sección cuando quiere, puede parar y retomarla, y puede pasarle la batuta a otra.

- **Preguntas:** cada uno escribe una en secreto. Salen mezcladas, se cuentan en voz alta y luego se descubre de quién era. Al acabar se puede escribir otra ronda.
- **Premios:** 15 premios. Un minuto para defender candidatos, voto secreto, sobre y ganador. El palmarés queda guardado.

## Estructura

Web estática sin build: `index.html`, `estilo.css`, `app.js`, `sw.js` (instalable).
Los textos de los premios están en `PREMIOS`, al principio de `app.js`.

## Base de datos

`supabase/` (en orden): tablas `nochevieja_*` con RLS y sin políticas, así que la web no puede leerlas. Solo llama a funciones `nochevieja_*`, que nunca devuelven quién vota a quién.

La web anterior del portfolio está en la rama `portfolio-antiguo`.

Tipografías: Anton, Archivo y DSEG7 (todas con licencia SIL OFL).
