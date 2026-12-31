# Quién cobra

La cuenta NiniDev20 vende sus juegos, y venderá ninarios, con una sola capa de pagos. Cobraba **Polar**, y **la venta está en pausa** desde el 27 de diciembre de 2026: Noctara queda en demo y sus botones dicen «Juego completo: muy pronto». **Tebex está conectado y apagado:** solo puede pagar por ahí una cuenta anotada como probadora.

**Pausar y volver a vender:** es `pronto: true` en la venta del catálogo. Quitarlo vuelve a prender a quien diga `cobra`, y en el repo de Noctara va `PRONTO = false` en `src/interfaz/Pagina.svelte` (la página de precio). En pausa siguen funcionando las compras hechas, las que quedaron a medias, los reembolsos y la prueba con Tebex. Poner `abierta: false` no es una pausa: regala el juego completo.

**Heliara, Zadkira y Villamona** solo se venden con Tebex, a 4.99 USD y de un solo pago. Su venta está en el catálogo con su número de paquete y en pausa: la página dice «Juego completo: muy pronto» y nadie puede pagar, salvo un probador.

**Precios y términos:** `/terminos`, en español y en inglés, para los cuatro juegos. El precio y el «muy pronto» salen del catálogo. Noctara tiene además `/noctara/precio` y `/noctara/terminos`: si cambian las condiciones, cambian en los dos lados.

## Cómo está armado

| Archivo (`src/lib/cuenta/`) | Qué hace |
|---|---|
| `cobros.ts` | Lo que toda empresa de pagos tiene que saber hacer: abrir una página de pago y leer sus avisos firmados |
| `tebex.ts` | Tebex del lado del servidor: comprueba la firma y traduce el aviso |
| `cesta.ts` | Tebex del lado del navegador: arma la cesta y lleva a pagar. Aquí va la ficha pública de la tienda |
| `ventas.ts` | Juegos enteros: abre el pago, anota la orden y la cierra si se devuelve |
| `caja.ts` | Ninarios, la moneda de la cuenta ([ninarios.md](ninarios.md)) |
| `cuentas.ts` | Las compras hechas con Polar, por su clave de licencia |

El camino con Tebex: `POST /cuenta/api/pagar` → `/cuenta/pagar` arma la cesta marcada con la cuenta → la persona paga en Tebex → Tebex avisa a `/cuenta/api/aviso-tebex` → el juego aparece en la cuenta.

- **Solo un aviso firmado entrega algo.** Volver de pagar no abre nada por sí mismo: la página espera a que llegue el aviso.
- **Una sola clave secreta, `TEBEX_AVISOS`.** La cesta se arma en el navegador con la ficha pública, como permite su Headless API. Así no se guarda la llave privada, que da acceso completo a la tienda.
- **Cambiar de empresa** es cambiar `cobra` en el catálogo. Lo ya comprado no se toca.

| Si pasa esto | Se hace esto |
|---|---|
| El aviso llega repetido, tarde o al revés | Cada orden cuenta una vez, y lo devuelto no revive |
| Reembolso o disputa perdida | Se cierra el juego de ese pago, o se quitan sus ninarios |
| Disputa abierta | Nada, hasta que se resuelva |
| Pagan dos copias de un juego, o uno que ya tenían | La cesta sale siempre con una y la página no deja comprar lo que ya es tuyo. Si aun así pasa, se entrega una vez, queda en `ordenes.sobran` y sale en los registros como «pago de más» |
| El pago no trae cuenta, o esa cuenta no existe | Queda en `ordenes` sin dueño y sale en los registros como «pago sin dueño» |
| El modo de prueba de Tebex se queda encendido | Lo pagado así solo le llega a un probador |

## Encender Tebex

1. **En Tebex:** la cuenta, el proyecto y un paquete por cada cosa que se vende, en USD y de un solo cobro. En la descripción, que se entrega en la cuenta de ninidev20.dev y que se compra desde ahí.
2. **En el código:** la ficha pública en `TIENDA` (`cesta.ts`), y en el catálogo el número del paquete, en `pago` y en `producto`. No son secretos.
3. **El secreto:** en Tebex, Developers > Webhooks > Endpoints, agregar `https://ninidev20.dev/cuenta/api/aviso-tebex` con `payment.completed`, `payment.refunded`, `payment.dispute.lost` y `payment.dispute.closed`. Se toca «Validate»: la dirección contesta aunque todavía no haya secreto, y no acepta nada más sin firma. El secreto que muestra se pega en Cloudflare (Worker `ninidev20-dev`) como `TEBEX_AVISOS`, y **enseguida** se declara en `env` de `cloudflare.config.ts` con `bindings.secret()`. Declararlo antes de que exista hace fallar el despliegue.
4. **Probar sin dinero:** encender Test Mode en Tebex (funciona antes de que aprueben el proyecto), anotar una cuenta de prueba que no tenga el juego y entrar a `/cuenta?comprar=noctara&con=tebex`. Comprar, ver que el juego se abre, reembolsar y ver que se cierra. En pausa solo entra ese probador, y solo si pide `con=tebex`: con Polar no hay ensayo. Quien ya tiene el juego, comprado o por invitación, no ve el pago en la página; para ensayar hace falta un juego que esa cuenta no tenga.
5. **Pedir la revisión** del proyecto en Tebex, sin nada de prueba dentro.
6. **Cambiar:** apagar Test Mode y poner `cobra: 'tebex'`. Revisar las páginas de cada juego que hablan de la clave de compra.

**Sumar un juego que solo cobra Tebex** (Heliara, Zadkira, Villamona):

1. Crear su paquete en Tebex y poner el número (se lee en la Headless API pública) en `conTebex('…')`, en el catálogo. Desde ahí la biblioteca dice el precio y «muy pronto», y el juego, «Juego completo: muy pronto».
2. Ensayar la compra y el reembolso, como en el paso 4, con `/cuenta?comprar=<id>&con=tebex`.
3. Vender: quitarle `pronto`. En Villamona va además `VENTA_EN_VIVO` en su `vite.config.ts`, que publica su página de venta.

```sql
-- Anotar un probador, y quitarlo al terminar
INSERT INTO probadores SELECT id FROM cuentas WHERE correo = 'correo-de-prueba';
DELETE FROM probadores;
-- Pagos de más, para devolverlos. Tebex solo devuelve el pago completo: si eran dos copias en uno, el juego se cierra
-- y hay que volver a comprarlo una sola vez
SELECT * FROM ordenes WHERE sobran > 0 AND devuelta IS NULL;
-- Pagos sin dueño, y dárselo a quien escribió con su recibo
SELECT * FROM ordenes WHERE cuenta = '' AND devuelta IS NULL;
UPDATE ordenes SET cuenta = (SELECT id FROM cuentas WHERE correo = 'su-correo') WHERE ref = 'tebex:tbx-…:77' AND cuenta = '';
```

Volver a Polar es poner `cobra: 'polar'`.

## Invitados

Para abrirle un juego completo a alguien sin que lo pague: familia, quien prueba, prensa. Se anota su correo en la tabla `invitados`, desde la consola de la base en Cloudflare. **Los correos no van en este repo.** Vale para cualquier juego que mire `cuenta.juegos` en `/cuenta/api/yo`, y sirve aunque la persona todavía no tenga cuenta: se le abre cuando entre con ese correo.

```sql
-- Invitar a alguien a un juego, y quitarlo
INSERT OR IGNORE INTO invitados (correo, juego) VALUES ('su-correo', 'zadkira');
DELETE FROM invitados WHERE correo = 'su-correo' AND juego = 'zadkira';
-- Quién está invitado
SELECT * FROM invitados;
```

Una invitación no cuenta como compra: no sale en `ordenes` y quitarla no borra lo que la persona avanzó.

## Echar para atrás

Revertir el cambio que trajo esta capa deja todo como estaba: las tablas nuevas (`ordenes`, `probadores`, `invitados`, `retiradas`) no tocan las de antes y se pueden quedar. Si ya hubo ventas con Tebex, no se revierte: se vuelve a poner `cobra: 'polar'`, para no perder lo comprado.

## Jubilar Polar

Las compras viejas viven en la tabla `compras` y se confirman con Polar una vez al día. **Antes de cerrar la cuenta de Polar** va `REVISAR_POLAR = false` en el catálogo y se publica: cerrada, contestaría que ninguna clave existe y la gente perdería lo que pagó. Desde ahí esas compras son para siempre, y nadie puede mudarlas de cuenta con su clave.

Conviene esperar a que pasen los plazos de reembolso y de disputa de la última venta. Si algo se quitó por error, está en `retiradas`:

```sql
INSERT OR IGNORE INTO compras (clave, juego, cuenta, creada, revisada) SELECT clave, juego, cuenta, cuando, cuando FROM retiradas;
```

## Comprobado con la tienda de verdad

El 29 de diciembre de 2026, con Noctara y el modo de prueba: el aviso trae la cuenta donde se esperaba, el pago de prueba se reconoce como tal, y el juego se abre con la partida intacta. La devolución desde el panel también: la orden queda devuelta, el juego vuelve a demo y la partida sigue. Después se le devolvió Noctara a la cuenta de prueba. **Falta la misma prueba con Heliara.**
