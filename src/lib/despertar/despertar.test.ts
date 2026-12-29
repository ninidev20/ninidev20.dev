import { render } from "svelte/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("$app/state", () => ({
  page: { url: new URL("https://ninidev20.dev/") },
}));

import { desplazamiento, retrasos, UMBRAL } from "./movimiento";
import Tarjetas from "./Tarjetas.svelte";
import EidosVivo from "#lib/vitrinas/eidos/EidosVivo.svelte";
import KinetraVivo from "#lib/vitrinas/kinetra/KinetraVivo.svelte";
import { ATLAS } from "#lib/vitrinas/kinetra/demo.ts";
import { calcularPose } from "#lib/vitrinas/kinetra/motor/pose.ts";
import { DIRECCIONES } from "#lib/vitrinas/kinetra/motor/direcciones.ts";
import type { Movimientos, Rig } from "#lib/vitrinas/kinetra/motor/tipos.ts";
import rig from "#lib/vitrinas/kinetra/motor/rig.json";
import movimientos from "#lib/vitrinas/kinetra/motor/movimientos.json";
import Portada from "../../routes/+page.svelte";
import Juegos from "../../routes/recreo/+page.svelte";
import portadaFuente from "../../routes/+page.svelte?raw";
import movimientoFuente from "./movimiento.ts?raw";
import { experiencias } from "#lib/destinos.ts";
import { vienePronto } from "#lib/juegos.ts";

const portada = render(Portada).body;
const juegos = render(Juegos).body;
/** «Myria por dentro» y «Dentro de Myria» salen solo cuando Myria se juega; en «Próximamente», nada de eso. */
const conMyria = !vienePronto("myria");

describe("movimiento: piezas puras", () => {
  it("escalona la cascada con el paso del guion", () => {
    expect(retrasos(3, 42)).toEqual([0, 42, 84]);
    expect(retrasos(0, 42)).toEqual([]);
  });

  it("FLIP: mide cuánto se movió una tarjeta, o nada si no se movió", () => {
    expect(
      desplazamiento({ left: 400, top: 10 }, { left: 0, top: 10 }),
    ).toEqual({ x: 400, y: 0 });
    expect(desplazamiento({ left: 5, top: 5 }, { left: 5, top: 5 })).toBeNull();
  });

  it("se dispara con ~20 % de la pieza a la vista y sin librerías de animación", () => {
    expect(UMBRAL).toBeCloseTo(0.2, 1);
    expect(movimientoFuente).not.toMatch(
      /from ['"]animejs|gsap|addEventListener\(['"]scroll/,
    );
  });
});

describe("vitrinas: el primer render ya trae su póster", () => {
  it("Myria: juego real, con su imagen en diferido y el video después", () => {
    expect(
      /<img src="\/juegos\/clips\/myria-partidas\.webp"[^>]*loading="lazy"/.test(portada),
    ).toBe(conMyria);
  });

  it("Eidos: la página «Bruma» ya armada, con el editor alrededor", () => {
    const { body } = render(EidosVivo);
    for (const t of [
      "Computadora",
      "Celular",
      "Exportar",
      "Café entre nubes.",
      "BOQUETE, PANAMÁ",
      "Explorar cafés",
      "Tostado aquí",
    ]) {
      expect(body, t).toContain(t);
    }
    for (const h of ["Sección", "Texto", "Imagen", "Botón", "Columnas"])
      expect(body).toMatch(new RegExp(`<b[^>]*>${h}</b>`));
    expect(body).toMatch(
      /src="\/vitrinas\/eidos\/bruma\.webp"[^>]*loading="lazy"/,
    );
  });

  it("Kinetra: el editor con los pósters del zorro y las ocho direcciones", () => {
    const { body } = render(KinetraVivo);
    expect(body).toMatch(
      /src="\/vitrinas\/kinetra\/poster\.webp"[^>]*loading="lazy"/,
    );
    expect(body.match(/data-direccion="/g)).toHaveLength(8);
    expect(body.match(/data-cuadro="/g)).toHaveLength(8);
    expect(body).toContain("Montaje");
  });

  it("Kinetra: el rig real da una pose en las ocho direcciones y todas sus piezas están en el atlas", () => {
    for (const estado of ["quieto", "caminar", "correr"] as const) {
      for (const d of DIRECCIONES) {
        const pose = calcularPose(
          rig as unknown as Rig,
          movimientos as unknown as Movimientos,
          estado,
          d,
          3,
        );
        expect(pose.piezas.length, `${estado} ${d}`).toBeGreaterThanOrEqual(6);
        for (const p of pose.piezas)
          expect(ATLAS[p.textura], p.textura).toBeDefined();
      }
    }
  });
});

describe("tarjetas de juegos", () => {
  it("sin filtro se ven las tres, con su partida real y la imagen en diferido", () => {
    const { body } = render(Tarjetas, { props: { lista: experiencias } });
    expect(body).not.toMatch(/\shidden[=\s>]/);
    for (const e of experiencias)
      expect(body).toContain(`href="${e.accion.href}"`);
    expect(body.match(/loading="lazy"/g)).toHaveLength(3);
    expect(body).toContain('width="640" height="320"');
  });

  it("con filtro esconde las que no tocan, sin cambiar el orden", () => {
    const { body } = render(Tarjetas, {
      props: { lista: experiencias, visibles: new Set(["vuelta-al-faro"]) },
    });
    expect(body.match(/\shidden[=\s>]/g)).toHaveLength(2);
    expect(body.indexOf("Construye")).toBeLessThan(
      body.indexOf("Vuelta al Faro"),
    );
  });
});

describe("portada «Despertar» sin JavaScript", () => {
  it("el título y las dos acciones están en el HTML", () => {
    expect(portada).toMatch(
      /<h1[^>]*>Vamos al recreo\.<br[^>]*><em[^>]*>Y a crear cosas\.<\/em><\/h1>/,
    );
    expect(portada).toContain('href="/essia/"');
    expect(portada).toContain('href="/recreo/"');
  });

  it("cada capítulo enlaza su destino real", () => {
    for (const href of ["/eidos/", "/essia/", "/noctara/"]) {
      expect(portada, href).toContain(`href="${href}"`);
    }
    for (const href of ["/myria/mundos", ...experiencias.map((e) => e.accion.href)])
      expect(portada.includes(`href="${href}"`), href).toBe(conMyria);
  });

  it("primero la bienvenida, después quién es Nini, los juegos, Myria, las herramientas y la comunidad", () => {
    const orden = [
      'id="titulo"',
      'id="quien-es"',
      'id="destacado"',
      'id="juegos"',
      ...(conMyria ? ['id="myria"'] : []),
      'id="crear"',
      'id="comunidad"',
    ].map((id) => portada.indexOf(id));
    expect(orden.every((n) => n > 0)).toBe(true);
    expect([...orden].sort((a, b) => a - b)).toEqual(orden);
  });

  it("nada pesado en el primer render: imágenes en diferido, sin video, iframe ni 3D", () => {
    expect(portada).not.toMatch(/<video|<iframe|three|\.glb/);
    const imagenes = portada.match(/<img [^>]*>/g) ?? [];
    for (const img of imagenes.filter((i) => i.includes("/vitrinas/")))
      expect(img).toContain('loading="lazy"');
  });
});

describe("/recreo/ sin JavaScript", () => {
  it("con Myria abierta muestra las tres fichas y el recuento, sin un filtro roto", () => {
    expect(juegos).toMatch(/<h1[^>]*>Recreo<em[^>]*>, la magia de divertirse\.<\/em><\/h1>/);
    expect(/<div class="filtros[^"]*"[^>]*hidden/.test(juegos)).toBe(conMyria);
    expect(juegos.includes("3 experiencias")).toBe(conMyria);
    for (const e of experiencias)
      expect(juegos.includes(`href="${e.accion.href}"`)).toBe(conMyria);
    expect(juegos).not.toMatch(/data-tarjeta[^>]*\shidden[=\s>]/);
  });

  it("el filtro dice Todos, Creatividad, Estrategia y Carreras", () => {
    for (const t of ["Todos", "Creatividad", "Estrategia", "Carreras"])
      expect(juegos.includes(`>${t}</button>`), t).toBe(conMyria);
  });
});

describe("efectos de la portada", () => {
  it("anime.js y los efectos se bajan aparte, después de pintar", async () => {
    const { readFileSync } = await import("node:fs");
    const pagina = readFileSync("src/routes/+page.svelte", "utf8");
    expect(pagina).toContain("import('#lib/despertar/efectos.ts')");
    expect(pagina).not.toMatch(/^\s*import .*(animejs|efectos)/m);
    expect(pagina).toContain("prefers-reduced-motion");
  });
});

describe("ronda 5: héroe vivo, demos que se tocan", () => {
  it("cada demo trae su línea de código y un control real", () => {
    expect(portada).toMatch(/Cambiar color/);
  });

  it("Eidos no arranca en blanco", () => {
    const eidos = render(EidosVivo).body;
    expect(eidos).toMatch(/Bruma/);
    expect(eidos).toMatch(/data-bloque/);
  });

  it("una sola curva de movimiento para toda la portada", () => {
    expect(portadaFuente).toMatch(/--curva-nini: cubic-bezier\(0\.16, ?1, ?0\.3, ?1\)/);
  });
});
