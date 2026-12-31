<!-- Los ninarios de la cuenta: cuántos hay y, cuando se vendan, los paquetes. -->
<script lang="ts">
	import type { VistaMoneda } from './caja.ts';

	interface Props {
		saldo: number;
		moneda: VistaMoneda;
		/** Un probador, antes de que se vendan. */
		ensaya: boolean;
		ocupado: boolean;
		pagar: (paquete: string) => void;
	}
	let { saldo, moneda, ensaya, ocupado, pagar }: Props = $props();
	const dolares = (centavos: number) => `$${(centavos / 100).toFixed(2)}`;
</script>

<section aria-labelledby="ninarios">
	<h2 id="ninarios">Tus {moneda.moneda[1]}</h2>
	<p class="saldo"><b>{saldo}</b> {moneda.moneda[saldo === 1 ? 0 : 1]}</p>
	<p>Sirven en todos los juegos de NiniDev20 que tengan tienda.</p>
	{#if moneda.abierta || ensaya}
		<ul>
			{#each moneda.paquetes as p (p.id)}
				<li><button class="boton" disabled={ocupado} onclick={() => pagar(p.id)} aria-label="Comprar {p.monedas} {moneda.moneda[1]} por {dolares(p.centavos)}"><b>{p.monedas}</b> <span>{dolares(p.centavos)}</span></button></li>
			{/each}
		</ul>
		<p class="chico">Precios en dólares. El impuesto de tu país, si hay, sale antes de pagar. No se cambian por dinero ni pasan a otra cuenta. La compra es final, salvo lo que exija la ley. <a href="/terminos#ninarios">Términos</a></p>
	{/if}
</section>

<style>
	.saldo b {
		color: var(--menta);
		font-size: 1.6rem;
		font-variant-numeric: tabular-nums;
	}
	ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
		gap: 0.6rem;
		margin: 0 0 1rem;
		padding: 0;
		list-style: none;
	}
	li .boton {
		width: 100%;
		gap: 0.5rem;
		font: inherit;
		cursor: pointer;
		font-variant-numeric: tabular-nums;
	}
	.chico {
		font-size: 0.95rem;
	}
</style>
