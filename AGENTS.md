# ninidev20.dev

La web de **NiniDev20**, la identidad open source de Ricardo Sanjur y su comunidad. Lo que hay que construir está en [`docs/SPEC.md`](docs/SPEC.md): léela antes de trabajar.

## Reglas del proyecto

- **NiniDev20 es un mundo aparte de R. Sanjur.** No uses RS ID, RS Pay, paquetes `@rsanjur-dev/*` ni nada de la organización `rsanjur-dev`.
- **Despliegue con Cloudflare Workers Builds** en la cuenta de Cloudflare de NiniDev20. Push a `main` despliega. No hay `deploy.yml`.
- **Sin secretos en el repo ni en GitHub.** Los secretos del Worker (por ejemplo, el webhook de Discord) viven en Cloudflare y los configura el agente, nunca Ricardo.
- GitHub Actions solo corre checks (tests, typecheck, build), sin secretos.
- No publiques ideas de proyectos futuros en la web: un proyecto aparece cuando su repo es público.
- Antes de decir «listo»: tests, check, build y navegador real a 320, 360 y 390 px. Di qué se verificó y qué no.
- Copia en español (idioma de la v1).
- **Juego nuevo o que cambió de estado:** se edita solo `src/lib/juegos.ts` (el primero de la lista es el destacado) y se deja su clip de juego real en `static/juegos/clips/` (MP4 mudo de 640 × 360, menos de 800 KB, con su WebP del primer cuadro).

- **Cerrar o volver a abrir un juego:** `estado: 'pronto'` en su ficha de `src/lib/juegos.ts` lo deja como «Próximamente» en toda la web; con `juega` o `pruebas` vuelve. Lo que sale en su dirección lo decide su repo (`EN_PAUSA`). Para abrir, primero el juego y después la web. Myria y Aevora están así desde el 2026-12-28 (pedido de Ricardo).

## La cuenta (`/cuenta`)

Una sola cuenta para todos los juegos: `src/lib/cuenta/`. Guarda en la D1 `ninidev20-cuentas`, que solo toca este Worker; las tablas se crean solas.

- **Sumar un juego:** su ficha en `catalogo.ts`. El juego lee `GET /cuenta/api/yo` y guarda su partida con `POST /cuenta/api/partida`; si la partida trae `logros` (ids de la ficha), salen en la biblioteca.
- **Iniciar sesión desde un juego:** su botón abre `/cuenta?volver=<id del catálogo>` en la misma pestaña. Al terminar de entrar, por Google, GitHub o PIN, la persona vuelve sola a la dirección `jugar` de ese juego. Quien ya tenía la sesión abierta ve su cuenta y un botón para volver. Solo se aceptan ids del catálogo, nunca direcciones. El juego sabe si hay sesión por `cuenta` en `GET /cuenta/api/yo`: `null` sin sesión, y con ella `cuenta.nombre` y `cuenta.juegos`.
- **Quién cobra:** una sola capa para todo lo que se venda (`cobros.ts`). La venta con Polar está en pausa (`pronto` en el catálogo) y Tebex está conectado y apagado. Heliara, Zadkira y Villamona solo se venden con Tebex, también en pausa. Precios y términos de todos, en `/terminos`. Cómo funciona, cómo se enciende y qué hacer **antes** de cerrar Polar, en `docs/pagos.md`.
- **Ninarios:** la moneda de la cuenta, una sola para todos los juegos, y lo que cada uno vende con ella (`caja.ts`, `NINARIOS` y `tienda` en `catalogo.ts`). Está apagada. El saldo se calcula, no se guarda, y solo lo suben un aviso firmado de quien cobra o un premio del pase. Cómo funciona y cómo se enciende, en `docs/ninarios.md`.
- **Puertas para entrar** (`puertas.ts`): Google, GitHub y PIN al correo. Una sin configurar no sale; sin ninguna, la página dice que abren pronto. Al abrir la primera, poner «Tu cuenta» en `barra` (`destinos.ts`).
  - Google: ID de cliente en `IDS.google`. No lleva secreto. URI de redirección: `https://ninidev20.dev/cuenta`.
  - Todo secreto va también en `env` de `cloudflare.config.ts` como `bindings.secret()`, y se pone en Cloudflare antes de publicar. El comando de despliegue lleva `--force`, porque poner un secreto en el panel cuenta como cambio a mano y sin eso la siguiente publicación se frena.
  - GitHub: ID en `IDS.github` y el secreto `GITHUB_SECRETO` en Cloudflare. Misma URI.
  - Correo: secreto `RESEND_LLAVE` en Cloudflare y el dominio verificado en Resend. El tope es de 90 al día, por el plan gratis.
- Lo que se guarda está dicho en la página («Qué guardamos») y en la privacidad de cada juego. Si cambia, cambia allá.

## Cuánta gente juega (`/latido`, `/numeros`, `/privacidad`)

Totales anónimos de todos los juegos. `static/latido.js` corre en el navegador y manda un aviso cada cinco minutos de juego; `src/lib/numeros/` los suma en la D1 `ninidev20-numeros`, aparte de las cuentas. Las fichas muestran lo público y `/numeros`, lo de cada día, solo a la cuenta de Ricardo (`DUENO`).

- **Sumar un juego:** ya está al agregar su ficha en `juegos.ts`. El juego carga `/latido.js` con una etiqueta `<script type="module">`, después de su propia carga, y llama `latido.partida('<id>')` al empezar cada partida; para su menú, `latido.gente('<id>')`. Solo en `ninidev20.dev`. El ejemplo está en `src/juego/latido.ts` de cualquier juego.
- **Desde cuánta gente sale «jugando ahora»:** `MINIMO`, en `comun.ts`. El número es siempre el de verdad: nunca se infla ni se redondea hacia arriba.
- **Cupo:** un aviso gasta un pedido y hasta tres filas de D1 (medido). `TOPE` frena a los 15.000 avisos al día, unas 1.250 horas jugadas, para no dejar sin cupo a las salas ni a las cuentas. Mostrar el número gasta un pedido por visitante y minuto.
- **No cuentan** los robots, las pruebas con `navigator.webdriver`, quien escogió «No contarme» ni quien pide que no lo sigan.
- Si cambia lo que se manda o se guarda, cambia `/privacidad` en el mismo PR.

## Likes y favoritos

El corazón y la estrella de cada ficha (`src/lib/gustos/`). Viven en la D1 de las cuentas para borrarse con ellas, y los totales salen en el mismo `GET /latido` del conteo.

- **Sin cuenta:** los favoritos se quedan en el navegador. Un like se guarda con la huella de una marca al azar, distinta por juego. `FRENO_GUSTOS` frena a quien mande muchos desde una misma red; la IP no se guarda.
- **Con cuenta:** al entrar, lo del aparato pasa a la cuenta sin contarse dos veces. Al salir, el navegador olvida lo de la cuenta.
- El total lo llevan los disparadores de `gustos_total`: nunca se escribe a mano ni se infla. Con cero sale solo el corazón.
- `/recreo/` pone los favoritos primero al entrar, y no mueve nada mientras se tocan las estrellas.

## Los amigos (`/amigos`)

`src/lib/amigos/` guarda la lista en la misma base de las cuentas. Hacia afuera una persona es solo su **usuario**: ni el correo, ni el apodo de la cuenta, ni su número interno salen nunca de aquí (hay una prueba que lo cuida).

- **El timbre** (`timbre.ts`) es un Durable Object por cuenta que avisa al momento. Duerme entre avisos: estar conectado no gasta. `llamar.ts` es cómo se le habla desde la web. SvelteKit no deja sumar uno por su cuenta, así que `adaptador.ts` pone delante la entrada `entrada.ts`. Con `vite dev` no hay timbre; se prueba con `bun run build` y `bun run preview`.
- **`static/amigos.js`** es para cualquier página o juego: la conexión, los avisos flotantes y la lista encima del juego (`/amigos/panel` en un marco). Quien no tiene lista no se conecta a nada.
- **Invitar a jugar:** cada juego con salas tiene su fila en `salas.ts`, con la forma exacta de su código. El juego avisa con `amigos.sala({ codigo, gente, caben })` y con `#con-amigos` abre una sala de una vez. El enlace se arma en el servidor; el código de una sala solo sale por una invitación.
- **Reportes** en `/reportes`, solo para quien lleva NiniDev20. Vencen a los 90 días; los borra el cron de `cloudflare.config.ts`.
- Lo que se guarda está dicho en `/privacidad` y en `/cuenta`. Si cambia, cambia allá.

## Agent skills

### Issue tracker

Los tickets viven en GitHub Issues de `ninidev20/ninidev20.dev` (en sesiones cloud de Claude, usar `gh api` REST). See `docs/agents/issue-tracker.md`.

### Triage labels

Las cinco etiquetas por defecto: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: un `CONTEXT.md` y `docs/adr/` en la raíz (se crean cuando hagan falta). See `docs/agents/domain.md`.
