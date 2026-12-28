# Las monedas de los juegos

Un juego puede vender cosas con monedas propias. Hoy lo usa Pumzaka y está **apagado**: `abierta: false` y nadie cobra todavía.

## Cómo está armado

- **El catálogo** (`src/lib/cuenta/catalogo.ts`, `monedero`): cómo se llama la moneda, los paquetes, lo que se compra con ellas y quién cobra.
- **La caja** (`src/lib/cuenta/caja.ts`): saldos y compras, en la D1 de las cuentas. El saldo no se guarda: es lo que entró menos lo que se gastó.
- **Quién cobra** (`src/lib/cuenta/cobros.ts`): abre la página de pago y lee sus avisos firmados. Es el mismo que cobra los juegos enteros ([pagos.md](pagos.md)).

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

## El pase de temporada

Treinta días con un premio fijo cada uno, más diez libres para todo el mundo. Vive en `pases`, dentro del `monedero`, y está **apagado**: `desde` va vacío.

- **El calendario entero se ve antes de pagar.** Nada se sortea y ningún premio cambia la pelea.
- **Los días los cuenta el servidor**, desde la medianoche de Panamá. Cambiar la hora del aparato no adelanta nada.
- **No entrar un día no hace perder nada.** Los premios se acumulan, y quien compra el pase tarde recibe también los de los días que ya pasaron.
- **Al terminar** ya no se vende ni se recoge lo libre, pero quien lo compró recoge todo lo suyo cuando quiera. Por eso una temporada vieja no se borra del catálogo.
- **Se devuelve** en 7 días, mientras no se haya recogido un premio pagado. Si se reembolsa el dinero, se van el pase, sus premios y sus monedas; lo libre se queda.

| En el catálogo | Qué es |
|---|---|
| `['pinta-21', 'espray-8']` | El premio de quien tiene el pase y el libre de ese día |
| `50` | Monedas. No cuentan como pago y no dan para el siguiente pase |
| `pinta-21` | La clase de cosa y su número dentro del juego. No se cambia nunca |

Para encenderlo: `desde: '2027-02-05'` (el primer día) y su arte en la base. Hace falta que las monedas ya se vendan. Otra temporada es otra entrada al final de `pases`, con otro `id` que empiece por `pase-`.

## Lo que falta para vender

Elegir quién cobra. Tebex está listo en `cobros.ts` y apagado; encenderlo está en [pagos.md](pagos.md). Mientras `cobra` esté vacío nada se puede pagar, aunque alguien ponga `abierta: true`.

1. Los pasos de [pagos.md](pagos.md) hasta el secreto: sirven a la vez para los juegos enteros y para las monedas.
2. En el catálogo, `cobra: 'tebex'` y, en cada paquete, su `ident` y su número. Después de pagar se vuelve a `https://ninidev20.dev/pumzaka/?monedas`.
3. El arte en la base (abajo).
4. `abierta: true`, y una compra de prueba que entre, se entregue y se reembolse.

Comprar monedas es una compra final, salvo cuando la ley exija devolver el dinero: así lo dice la tienda y no se promete ningún plazo. Si toca, el reembolso en dinero lo hace una persona en la página de quien cobra; la caja se entera por el aviso.

## El arte que no va en un repositorio

La tabla `arte (juego, id, datos)` guarda dibujos empacados. La fila `libre` la recibe todo el mundo; las que llevan el id de una cosa, solo quien la compró. En Pumzaka la arma `herramientas/empacar.ts`, que deja un `arte.sql` para correr sobre `ninidev20-cuentas`.

**Qué protege:** el dibujo limpio no está en el código abierto ni se le manda a quien no lo compró; antes de comprar se ve con la palabra «MUESTRA» encima.

**Qué no:** quien compra lo tiene en su navegador y puede sacarlo, y cualquiera puede pintar lo que quiera en su propia copia del juego. En la web no hay manera de evitarlo. Lo que protege de verdad ahí es la licencia del arte.
