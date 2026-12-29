# Los ninarios

La moneda de la cuenta NiniDev20: **una sola para todos los juegos**, decidida por Ricardo el 28 de diciembre de 2026. Se paga con dinero y se gasta en cosas de adorno, en cualquier juego con tienda. Hoy la usa Pumzaka y está **apagada**: `abierta: false` y sin números de paquete.

| Ninarios | Precio |
|---|---|
| 250 | 2.99 USD |
| 500 | 4.99 USD |
| 1000 | 8.99 USD |
| 2500 | 19.99 USD |
| 5500 | 39.99 USD |

Precios confirmados por Ricardo el 29 de diciembre de 2026. Todo lo que se vende cuesta múltiplos de 250.

## Cómo está armado

- **La moneda** (`src/lib/cuenta/catalogo.ts`, `NINARIOS`): cómo se llama, los paquetes y quién cobra.
- **La tienda de cada juego** (`tienda`, en la ficha del juego): lo que se compra con ninarios y sus pases.
- **La caja** (`src/lib/cuenta/caja.ts`): el saldo y lo comprado, en la D1 de las cuentas. El saldo no se guarda: es lo que entró menos lo que se gastó, en todos los juegos juntos.
- **Quién cobra** (`src/lib/cuenta/cobros.ts`): abre la página de pago y lee sus avisos firmados. Es el mismo que cobra los juegos enteros ([pagos.md](pagos.md)).
- **Dónde se compran:** en la tienda del juego, y en `/cuenta` cuando se vendan.

Reglas que cuida la caja:

| Si pasa esto | Se hace esto |
|---|---|
| El aviso llega dos veces, o al revés | Cada orden cuenta una vez |
| Alguien compra el mismo paquete otra vez | Es otra orden y suma: los ninarios sí se compran más de una vez |
| Dos toques a la vez | Mirar el saldo y gastar es una sola orden de la base |
| Se devuelve el dinero de ninarios ya gastados | Lo último que se compró, en el juego que sea, regresa a la tienda hasta que el saldo no deba |
| Alguien se arrepiente de una pintura | La devuelve con un botón en 7 días y vuelven sus ninarios; tres veces en 90 días |
| Alguien paga demasiado | Tope de 50 USD en 30 días por cuenta: el paquete grande cabe una vez al mes |
| Se borra la cuenta | Se va todo menos el pago, que queda sin dueño |

Los ninarios no se sacan, no se regalan y no pasan de una cuenta a otra. Siempre se dice al lado cuánto es en dólares y nada sale al azar. Las condiciones para la gente están en `/terminos#ninarios`.

**Sumar la tienda de otro juego:** `tienda` en su ficha. El juego lee `GET /cuenta/api/monedero?juego=<id>` y usa `canjear`, `devolver` y `recoger`. Para entrar y volver a su tienda, `/cuenta?volver=<id>&tienda`. El `id` de un pase no se repite nunca, ni en otro juego.

## El pase de temporada

Treinta días con un premio fijo cada uno, más diez libres para todo el mundo. Vive en `pases`, dentro de la `tienda` del juego, y está **apagado**: `desde` va vacío.

- **El calendario entero se ve antes de pagar.** Nada se sortea y ningún premio cambia la pelea.
- **Los días los cuenta el servidor**, desde la medianoche de Panamá. Cambiar la hora del aparato no adelanta nada.
- **No entrar un día no hace perder nada.** Los premios se acumulan, y quien compra el pase tarde recibe también los de los días que ya pasaron.
- **Al terminar** ya no se vende ni se recoge lo libre, pero quien lo compró recoge todo lo suyo cuando quiera. Por eso una temporada vieja no se borra del catálogo.
- **Se devuelve** en 7 días, mientras no se haya recogido un premio pagado. Si se reembolsa el dinero, se van el pase, sus premios y sus ninarios; lo libre se queda.

| En el catálogo | Qué es |
|---|---|
| `['pinta-21', 'espray-8']` | El premio de quien tiene el pase y el libre de ese día |
| `50` | Ninarios. No cuentan como pago y no dan para el siguiente pase |
| `pinta-21` | La clase de cosa y su número dentro del juego. No se cambia nunca |

Para encenderlo: `desde: '2027-02-05'` (el primer día) y su arte en la base. Hace falta que los ninarios ya se vendan. El primer día de Carnaval no está decidido. Otra temporada es otra entrada al final de `pases`, con otro `id` que empiece por `pase-`.

## Lo que falta para vender

1. Los cinco paquetes en Tebex, sin límite de compras por persona. Su número va en el tercer dato de cada uno, en `NINARIOS`. No es secreto.
2. **Ensayar sin dinero,** con Test Mode encendido y la cuenta anotada como probadora ([pagos.md](pagos.md)): en `/cuenta?con=tebex` salen los paquetes solo para esa cuenta. Comprar, ver que suben, reembolsar y ver que bajan.
3. El arte en la base (abajo) y la fecha del pase.
4. El sí de Tebex a una moneda compartida entre juegos, y el de Ricardo.
5. `abierta: true`.

Comprar ninarios es una compra final, salvo cuando la ley exija devolver el dinero, y no se promete ningún plazo. Si toca, el reembolso en dinero lo hace una persona en la página de quien cobra; la caja se entera por el aviso.

## El arte que no va en un repositorio

La tabla `arte (juego, id, datos)` guarda dibujos empacados. La fila `libre` la recibe todo el mundo; las que llevan el id de una cosa, solo quien la compró. En Pumzaka la arma `herramientas/empacar.ts`, que deja un `arte.sql` para correr sobre `ninidev20-cuentas`.

**Qué protege:** el dibujo limpio no está en el código abierto ni se le manda a quien no lo compró; antes de comprar se ve con la palabra «MUESTRA» encima.

**Qué no:** quien compra lo tiene en su navegador y puede sacarlo, y cualquiera puede pintar lo que quiera en su propia copia del juego. En la web no hay manera de evitarlo. Lo que protege de verdad ahí es la licencia del arte.
