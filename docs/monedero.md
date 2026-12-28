# Las monedas de los juegos

Un juego puede vender cosas con monedas propias. Hoy lo usa Pumzaka y está **apagado**: `abierta: false` y nadie cobra todavía.

## Cómo está armado

- **El catálogo** (`src/lib/cuenta/catalogo.ts`, `monedero`): cómo se llama la moneda, los paquetes, lo que se compra con ellas y quién cobra.
- **La caja** (`src/lib/cuenta/caja.ts`): saldos y compras, en la D1 de las cuentas. El saldo no se guarda: es lo que entró menos lo que se gastó.
- **Quién cobra** (`src/lib/cuenta/cobros.ts`): abre la página de pago y lee sus avisos firmados. Cambiar de empresa es escribir otro `Cobro` y ponerlo en el juego; ni los saldos ni la tienda se tocan.

Reglas que cuida la caja:

| Si pasa esto | Se hace esto |
|---|---|
| El aviso llega dos veces, o al revés | Cada orden cuenta una vez |
| Dos toques a la vez | Mirar el saldo y gastar es una sola orden de la base |
| Se devuelve el dinero de monedas ya gastadas | Lo último que se compró regresa a la tienda, hasta que el saldo no deba |
| Alguien se arrepiente de una compra | La devuelve con un botón en 7 días y vuelven sus monedas; tres veces en 90 días |
| Alguien paga demasiado | Tope de 50 USD en 30 días por cuenta |
| Se borra la cuenta | Se va todo menos el pago, que queda sin dueño |

Las monedas no se sacan, no se regalan y no pasan de una cuenta a otra. Siempre se dice al lado cuánto es en dólares, los precios caben justos en los paquetes, y nada sale al azar.

## Lo que falta para vender

Quién cobra. El hueco está en `cobros.ts` y hoy está vacío, así que nada se puede pagar aunque alguien ponga `abierta: true`.

1. Escribir su `Cobro` y ponerlo en `COBROS`: `abrir` da la página de pago marcada con la cuenta, y `leer` comprueba la firma del aviso y lo traduce. Sus pruebas tienen que rechazar una firma ajena, un cuerpo cambiado y un aviso viejo.
2. En el catálogo, su nombre en `cobra` y, en cada paquete, el producto y el enlace de pago. Después de pagar se vuelve a `https://ninidev20.dev/pumzaka/?monedas`.
3. Sus avisos van a `https://ninidev20.dev/cuenta/api/aviso-<nombre>`: pagos y devoluciones.
4. El secreto de esos avisos, primero en Cloudflare y **después** en `env` de `cloudflare.config.ts` con `bindings.secret()`. Al revés, el despliegue falla.
5. El arte en la base (abajo).
6. `abierta: true`, y una compra de prueba que entre, se entregue y se reembolse.

Comprar monedas es una compra final, salvo cuando la ley exija devolver el dinero: así lo dice la tienda y no se promete ningún plazo. Si toca, el reembolso en dinero lo hace una persona en la página de quien cobra; la caja se entera por el aviso.

## El arte que no va en un repositorio

La tabla `arte (juego, id, datos)` guarda dibujos empacados. La fila `libre` la recibe todo el mundo; las que llevan el id de una cosa, solo quien la compró. En Pumzaka la arma `herramientas/empacar.ts`, que deja un `arte.sql` para correr sobre `ninidev20-cuentas`.

**Qué protege:** el dibujo limpio no está en el código abierto ni se le manda a quien no lo compró; antes de comprar se ve con la palabra «MUESTRA» encima.

**Qué no:** quien compra lo tiene en su navegador y puede sacarlo, y cualquiera puede pintar lo que quiera en su propia copia del juego. En la web no hay manera de evitarlo. Lo que protege de verdad ahí es la licencia del arte.
