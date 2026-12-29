<script lang="ts">
	// Precios y términos de los juegos completos y de los ninarios, en español y en inglés. El precio y si ya se vende salen del
	// catálogo. Noctara tiene además su propia página: si cambia algo aquí, revisar que las dos digan lo mismo.
	import Seo from '#lib/Seo.svelte';
	import { catalogo, NINARIOS } from '#lib/cuenta/catalogo.ts';
	import { correo } from '#lib/sitio.ts';

	type Idioma = 'es' | 'en';
	const TRAE: Record<string, Record<Idioma, string>> = {
		noctara: {
			es: 'Olas sin límite, seis zonas, ocho jefes, las ocho razas y partidas de dos. La demo llega a la ola 10 con el Humano.',
			en: 'Unlimited waves, six zones, eight bosses, all eight races and two-player games. The demo ends after wave 10 and has the Human. In Spanish.'
		},
		heliara: {
			es: 'Seis pistas, seis pilotos, seis carros, copas, contrarreloj, eliminación y desafíos. La demo trae Costa Mangle.',
			en: 'Six tracks, six drivers, six cars, cups, time trial, elimination and challenges. The demo has one track. In Spanish and English.'
		},
		zadkira: {
			es: 'Cuatro mapas con su jefe, seis clases, dieciocho armas y tres modos. La demo trae La Plaza y dos clases.',
			en: 'Four maps, each with a boss, six classes, eighteen weapons and three modes. The demo has one map and two classes. In Spanish and English.'
		},
		villamona: {
			es: 'Los cuatro barrios, seis casas, mascotas, vehículos, ocho trabajos y toda la ropa y los muebles. La demo trae la calle del mar y una casa.',
			en: 'Four neighborhoods, six houses, pets, vehicles, eight jobs and all the clothes and furniture. The demo has one street and one house. In Spanish and English.'
		}
	};
	const juegos = catalogo.flatMap((j) => (j.venta && TRAE[j.id] ? [{ ...j, venta: j.venta, trae: TRAE[j.id] }] : []));

	/** Los ninarios y los pases: van aparte porque no son un juego. */
	const N: Record<Idioma, { titulo: string; pronto: string; partes: string[] }> = {
		es: {
			titulo: 'Ninarios y pases',
			pronto: 'Todavía no se venden.',
			partes: [
				'Los ninarios son la moneda de tu cuenta NiniDev20. Se usan para comprar cosas de adorno, como pinturas y pases, en los juegos que tengan tienda. Hoy la prepara Pumzaka. Ninguna cambia la pelea y nada sale al azar: siempre ves qué es y cuánto cuesta antes de comprar.',
				'Quedan en tu cuenta y no vencen. No son dinero: no se cambian por dinero, no se venden, no se regalan y no pasan de una cuenta a otra. Si borras tu cuenta, se pierden.',
				'Comprar ninarios es una compra final, salvo lo que exija la ley de tu país. Una pintura comprada con ninarios la puedes devolver en 7 días y recuperas los ninarios, hasta tres veces en 90 días. Hay un tope de 50 USD en 30 días por cuenta.',
				'Un pase dura 30 días desde su primer día y no se renueva solo. Todos sus premios son fijos y se ven antes de comprarlo. Si entras tarde, recibes también los de los días que ya pasaron. Al terminar ya no se vende, pero quien lo compró recoge los suyos cuando quiera, y son para siempre.'
			]
		},
		en: {
			titulo: 'Ninarios and passes',
			pronto: 'Not on sale yet.',
			partes: [
				'Ninarios are the currency of your NiniDev20 account. You use them to buy cosmetic items, such as skins and passes, in the games that have a shop. Pumzaka will be the first. No item changes the fight and nothing is random: you always see what it is and what it costs before buying.',
				'They stay in your account and do not expire. They are not money: they cannot be exchanged for money, sold, given away or moved to another account. If you delete your account, they are lost.',
				'Buying ninarios is a final purchase, except where the law of your country says otherwise. A skin bought with ninarios can be returned within 7 days for the same ninarios, up to three times in 90 days. There is a limit of 50 USD in 30 days per account.',
				'A pass lasts 30 days from its first day and does not renew by itself. All its rewards are fixed and shown before you buy it. If you join late, you also get the rewards of the days that already passed. When it ends it is no longer sold, but whoever bought it can still claim their rewards, and keeps them.'
			]
		}
	};
	const paquetes = NINARIOS.paquetes.map((p) => `${p.monedas} (${(p.centavos / 100).toFixed(2)} USD)`).join(', ');

	const T: Record<Idioma, { titulo: string; fecha: string; otro: string; entrada: string; juegos: string; pronto: string; partes: [string, string[]][] }> = {
		es: {
			titulo: 'Precios y términos',
			fecha: 'Vigente desde el 29 de diciembre de 2026.',
			otro: 'Read in English',
			entrada: 'Cada juego tiene una demo gratis. El juego completo es un solo pago, sin suscripción, y queda en tu cuenta.',
			juegos: 'Qué trae cada juego completo',
			pronto: 'a la venta muy pronto',
			partes: [
				['Quién vende', [`Los juegos son de Ricardo Sanjur, desarrollador individual en Panamá, publicados con el nombre NiniDev20. Contacto: ${correo}.`, 'El cobro lo hace una empresa de pagos que actúa como vendedor registrado: ella cobra, calcula los impuestos y emite el recibo. Su nombre aparece al pagar. Puede sumarse el impuesto de tu país, y lo ves antes de pagar.']],
				['Qué compras', ['Acceso personal al juego completo, en tu cuenta y desde cualquiera de tus equipos. Cada compra vive en una sola cuenta y abre un solo juego. Sigues con la partida de tu demo.', 'Se juega en el navegador, en computadora o teléfono, sin instalar nada. Hace falta internet y un navegador al día.', 'Las mejoras que reciba el juego van incluidas. Dentro de estos cuatro juegos no se vende nada más.', 'El código es abierto. Comprar no te quita ninguno de los derechos que da la licencia de cada juego.']],
				['Cómo se entrega', ['Entras a tu cuenta con Google, con GitHub o con un PIN que te llega al correo, y compras desde ahí. El juego se abre solo, casi siempre en segundos.', `Guarda el recibo que te llega al correo. Si ya no puedes entrar a tu cuenta, escribe a ${correo} con él y pasamos la compra a otra.`]],
				['La compra es final', [`Salvo lo que exija la ley de tu país. Prueba antes la demo gratis. Si el juego que compraste no te funciona, escribe a ${correo}.`]],
				['Edad', ['Quien paga debe tener al menos 16 años. Si todavía eres menor de edad donde vives, pide que compre tu madre, tu padre o tu tutor.']],
				['Tus datos al comprar', ['La empresa de pagos recibe tus datos de pago y los trata según su propia política. Nosotros no vemos tu tarjeta. Guardamos qué juego compraste y el número del pago, y podemos ver tu correo y tu país para ayudarte y llevar cuentas.']],
				['Cómo jugar en paz', ['No uses los juegos para atacarlos, saturarlos o molestar a otras personas. Podemos bloquear a quien lo haga.']],
				['Lo que puede cambiar', ['Los juegos siguen en desarrollo: habrá ajustes, y pueden fallar o estar fuera de línea algún rato.', 'Si cambiamos estos términos, cambiará la fecha de arriba. Los cambios no te quitan lo que ya compraste.']],
				['Responsabilidad', ['Hasta donde la ley lo permita, nuestra responsabilidad se limita a lo que pagaste por el juego. Se aplica la ley de Panamá, sin quitarte la protección que te dé la de tu país.']]
			]
		},
		en: {
			titulo: 'Pricing and terms',
			fecha: 'In effect since December 29, 2026.',
			otro: 'Leer en español',
			entrada: 'Every game has a free demo. The full game is a one-time payment, not a subscription, and it stays in your account.',
			juegos: 'What each full game includes',
			pronto: 'coming soon',
			partes: [
				['Who sells it', [`The games are made by Ricardo Sanjur, an individual developer in Panama, and published under the name NiniDev20. Contact: ${correo}.`, 'Payments are handled by a payment company acting as merchant of record: it charges you, calculates tax and issues the receipt. Its name is shown at checkout. Your local tax may be added, and you see it before paying.']],
				['What you buy', ['Personal access to the full game, in your account and on any of your devices. Each purchase lives in one account and unlocks one game. You continue from your demo progress.', 'You play in the web browser, on a computer or phone, with nothing to install. You need internet and an up-to-date browser.', 'Improvements made to the game are included. Nothing else is sold inside these four games.', 'The code is open source. Buying does not remove any right that each game’s license gives you.']],
				['Delivery', ['Sign in to your account with Google, GitHub or a PIN sent to your email, and buy from there. The game unlocks by itself, usually within seconds.', `Keep the receipt you get by email. If you can no longer enter your account, write to ${correo} with it and we will move the purchase to another one.`]],
				['Purchases are final', [`Except where the law of your country says otherwise. Try the free demo first. If the game you bought does not work, write to ${correo}.`]],
				['Age', ['The person paying must be at least 16 years old. If you are still a minor where you live, have a parent or guardian buy it.']],
				['Your data when you buy', ['The payment company receives your payment details and handles them under its own policy. We never see your card. We store which game you bought and the payment number, and we can see your email and country to help you and keep accounts.']],
				['Fair play', ['Do not use the games to attack them, overload them or harass others. We may block anyone who does.']],
				['What may change', ['The games are in development: they will be adjusted, and they may fail or be offline at times.', 'If these terms change, the date above will change. Changes do not take away what you already bought.']],
				['Liability', ['As far as the law allows, our liability is limited to what you paid for the game. Panamanian law applies, without removing the protection your own country gives you.']]
			]
		}
	};
</script>

<Seo titulo="Precios y términos · NiniDev20" descripcion="Cuánto cuestan los juegos completos y los ninarios de NiniDev20, qué trae cada uno, cómo se entregan y sus condiciones. In Spanish and English." />

<main class="pagina">
	{#each ['es', 'en'] as const as idioma (idioma)}
		{@const t = T[idioma]}
		<article id={idioma} lang={idioma}>
			<h1>{t.titulo}</h1>
			<p class="fecha">{t.fecha} <a href="#{idioma === 'es' ? 'en' : 'es'}" hreflang={idioma === 'es' ? 'en' : 'es'}>{t.otro}</a></p>
			<p class="entrada">{t.entrada}</p>
			<h2>{t.juegos}</h2>
			<ul>
				{#each juegos as j (j.id)}
					<li><a href={j.jugar} rel="external">{j.nombre}</a>, {j.venta.precio}{j.venta.pronto ? ` (${t.pronto})` : ''}. {j.trae[idioma]}</li>
				{/each}
			</ul>
			<h2 id={idioma === 'es' ? 'ninarios' : 'ninarios-en'}>{N[idioma].titulo}</h2>
			<p>{paquetes}.{NINARIOS.abierta ? '' : ` ${N[idioma].pronto}`}</p>
			{#each N[idioma].partes as p (p)}<p>{p}</p>{/each}
			{#each t.partes as [titulo, parrafos] (titulo)}
				<h2>{titulo}</h2>
				{#each parrafos as p (p)}<p>{p}</p>{/each}
			{/each}
		</article>
	{/each}
</main>

<style>
	article + article {
		margin-top: 4rem;
		padding-top: 3rem;
		border-top: 1px solid var(--superficie);
	}
	article {
		scroll-margin-top: 5rem;
	}
	li + li {
		margin-top: 0.75rem;
	}
	p {
		overflow-wrap: anywhere;
	}
</style>
