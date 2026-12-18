// Efectos de la portada que solo salen con JavaScript, hechos con anime.js: letras que caen en
// cascada, vitrinas que pasan por la pantalla en 3D, costuras que se dibujan al bajar con los
// píxeles de Nini corriendo encima, y todo lo que mueve la cámara de Myria (scroll, mouse e
// inclinación del celular).
//
// Se baja después del primer render (la portada ya se lee completa sin él) y no hace nada con
// movimiento reducido. Lo que ya está a la vista cuando carga no se esconde: solo prepara lo de
// más abajo.
import {
  animate,
  createAnimatable,
  createDrawable,
  createMotionPath,
  onScroll,
  scrambleText,
  splitText,
  stagger,
  utils,
} from "animejs";
import { avancePista, rampa } from "#lib/vitrinas/pista.ts";
import { interaccionMyria } from "#lib/vitrinas/myria/interaccion.ts";

type Limpieza = () => void;

/** Colores de los píxeles de las órbitas de Nini. */
const PIXELES = ["#f1c75b", "#4fd1c5", "#ff8a7a"];
const SVG = "http://www.w3.org/2000/svg";

export function encenderEfectos(raiz: HTMLElement): Limpieza {
  const limpiar: Limpieza[] = [];
  const debajo = (el: Element) =>
    el.getBoundingClientRect().top > innerHeight * 0.92;

  // 1. Títulos: cada letra sube desde su renglón, en cascada, cuando el título entra.
  for (const h2 of raiz.querySelectorAll<HTMLElement>(".capitulo h2")) {
    if (!debajo(h2)) continue;
    const partes = splitText(h2, { chars: { wrap: "clip" } });
    const anim = animate(partes.chars, {
      y: ["105%", "0%"],
      rotate: [8, 0],
      duration: 760,
      delay: stagger(16),
      ease: "outExpo",
      autoplay: false,
    });
    // Se juega una sola vez y entera: si bajas rápido, el título no queda a medio salir.
    const vigia = new IntersectionObserver(
      ([e]) => e.isIntersecting && (vigia.disconnect(), anim.play()),
      { rootMargin: "0px 0px -60px 0px" },
    );
    vigia.observe(h2);
    limpiar.push(() => (vigia.disconnect(), anim.revert(), partes.revert()));
  }

  // 2. Rótulos de capítulo: el texto se descifra como código al entrar.
  // Se revuelve una sola vez al entrar y siempre termina en su texto original, aunque
  // bajes rápido y el rótulo salga de la pantalla a medio revolver.
  const rotulos = new IntersectionObserver(
    (entradas) => {
      for (const e of entradas) {
        if (!e.isIntersecting) continue;
        rotulos.unobserve(e.target);
        const m = e.target as HTMLElement;
        const original = m.innerHTML;
        const anim = animate(m, {
          innerHTML: scrambleText({ chars: "A-Z0-9/·" }),
          duration: 900,
          onComplete: () => (m.innerHTML = original),
        });
        limpiar.push(() => (anim.cancel(), (m.innerHTML = original)));
      }
    },
    { rootMargin: "0px 0px -40px 0px" },
  );
  for (const m of raiz.querySelectorAll<HTMLElement>(".capitulo .marbete")) {
    if (debajo(m)) rotulos.observe(m);
  }
  limpiar.push(() => rotulos.disconnect());

  // 3. Vitrinas: llegan inclinadas desde el fondo y se enderezan justo cuando quedan fijas en
  // el centro, como si pasaran por la pantalla. Van atadas al scroll, así que también al subir.
  const fijos = [...raiz.querySelectorAll<HTMLElement>("[data-pista] > .fijo")];
  for (const f of fijos) f.parentElement!.classList.add("en-3d");
  let pendiente = 0;
  const inclinar = () => {
    pendiente = 0;
    for (const f of fijos) {
      const e = rampa(avancePista(f).llegada, 0, 0.9);
      f.style.transform =
        e >= 1
          ? ""
          : `translateY(${(1 - e) * 4}rem) rotateX(${(1 - e) * 26}deg) scale(${0.86 + e * 0.14})`;
    }
  };
  const alBajar = () => (pendiente ||= requestAnimationFrame(inclinar));
  addEventListener("scroll", alBajar, { passive: true });
  inclinar();
  limpiar.push(() => {
    removeEventListener("scroll", alBajar);
    cancelAnimationFrame(pendiente);
    for (const f of fijos) {
      f.style.transform = "";
      f.parentElement!.classList.remove("en-3d");
    }
  });

  // 4. Costuras entre capítulos: una línea que se dibuja con el scroll y tres píxeles que la
  // recorren. Se arman aquí (son puro adorno) y se rehacen si cambia el ancho.
  const capas: SVGSVGElement[] = [];
  const anims: { revert(): unknown }[] = [];
  function coser() {
    for (const a of anims.splice(0)) a.revert();
    for (const c of capas.splice(0)) c.remove();
    const ancho = raiz.clientWidth;
    const top0 = raiz.getBoundingClientRect().top + scrollY;
    for (const seccion of raiz.querySelectorAll<HTMLElement>(".capitulo")) {
      const svg = document.createElementNS(SVG, "svg");
      svg.setAttribute("class", "costura");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("viewBox", `0 0 ${ancho} 80`);
      svg.style.top = `${seccion.getBoundingClientRect().top + scrollY - top0 - 40}px`;
      const onda = Math.min(34, ancho / 30);
      const d = `M0 40 C ${ancho * 0.18} ${40 - onda}, ${ancho * 0.32} ${40 + onda}, ${ancho * 0.5} 40 S ${ancho * 0.82} ${40 - onda}, ${ancho} 40`;
      const camino = document.createElementNS(SVG, "path");
      camino.setAttribute("d", d);
      svg.appendChild(camino);
      const pixeles = PIXELES.map((color) => {
        const r = document.createElementNS(SVG, "rect");
        r.setAttribute("x", "-4");
        r.setAttribute("y", "-4");
        r.setAttribute("width", "8");
        r.setAttribute("height", "8");
        r.setAttribute("rx", "2");
        r.setAttribute("fill", color);
        svg.appendChild(r);
        return r;
      });
      raiz.appendChild(svg);
      capas.push(svg);
      const alBajar = () =>
        onScroll({
          target: seccion,
          enter: "bottom top",
          leave: "top top+=10%",
          sync: 0.5,
        });
      anims.push(
        animate(createDrawable(camino), {
          draw: ["0 0", "0 1"],
          ease: "linear",
          autoplay: alBajar(),
        }),
      );
      pixeles.forEach((p, i) =>
        anims.push(
          animate(p, {
            ...createMotionPath(camino),
            ease: "inOutSine",
            delay: i * 120,
            duration: 1000 - i * 120,
            autoplay: alBajar(),
          }),
        ),
      );
    }
  }
  coser();
  let anchoAntes = raiz.clientWidth;
  const alCambiar = () => {
    if (raiz.clientWidth === anchoAntes) return;
    anchoAntes = raiz.clientWidth;
    coser();
  };
  addEventListener("resize", alCambiar);
  limpiar.push(() => {
    removeEventListener("resize", alCambiar);
    for (const a of anims) a.revert();
    for (const c of capas) c.remove();
  });

  // 6. Nini: se aleja hacia el fondo cuando bajas, como si entraras al mundo.
  const nini = raiz.querySelector<HTMLElement>(".heroe-arte");
  if (nini) {
    const anim = animate(nini, {
      translateY: ["0rem", "5rem"],
      scale: [1, 0.78],
      opacity: [1, 0.35],
      ease: "linear",
      autoplay: onScroll({
        target: nini,
        enter: "top top",
        leave: "bottom top",
        sync: 0.3,
      }),
    });
    limpiar.push(() => anim.revert());
  }

  // 7. Mouse e inclinación del celular: mueven la cámara de Myria, Nini y las tarjetas.
  // Nini sigue al mouse con la propiedad `translate` (el scroll ya usa `transform`).
  let nx = 0,
    ny = 0,
    tx = 0,
    ty = 0,
    cuadro = 0;
  const seguir = () => {
    nx += (tx - nx) * 0.12;
    ny += (ty - ny) * 0.12;
    if (nini) nini.style.translate = `${nx.toFixed(2)}px ${ny.toFixed(2)}px`;
    cuadro =
      Math.abs(tx - nx) + Math.abs(ty - ny) > 0.1
        ? requestAnimationFrame(seguir)
        : 0;
  };
  const mirar = (x: number, y: number) => {
    interaccionMyria.mirarX = utils.clamp(x, -1, 1);
    interaccionMyria.mirarY = utils.clamp(y, -1, 1);
    tx = x * 14;
    ty = y * 10;
    if (nini && !cuadro) cuadro = requestAnimationFrame(seguir);
  };
  const alMover = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    mirar((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  };
  const alInclinar = (e: DeviceOrientationEvent) => {
    if (e.gamma == null || e.beta == null) return;
    mirar(e.gamma / 30, (e.beta - 45) / 30);
  };
  addEventListener("pointermove", alMover, { passive: true });
  addEventListener("deviceorientation", alInclinar, { passive: true });
  limpiar.push(() => {
    removeEventListener("pointermove", alMover);
    removeEventListener("deviceorientation", alInclinar);
    cancelAnimationFrame(cuadro);
    cuadro = 0;
    if (nini) nini.style.translate = "";
    interaccionMyria.mirarX = interaccionMyria.mirarY = 0;
  });

  // 8. Tarjetas de juegos: se inclinan hacia el mouse, como una carta en la mano.
  for (const t of raiz.querySelectorAll<HTMLElement>(".tarjeta")) {
    const giro = createAnimatable(t, {
      rotateX: 500,
      rotateY: 500,
      ease: "out(3)",
    });
    const mover = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = t.getBoundingClientRect();
      giro.rotateY(((e.clientX - r.left) / r.width - 0.5) * 14);
      giro.rotateX(-((e.clientY - r.top) / r.height - 0.5) * 12);
    };
    const salir = () => giro.rotateX(0).rotateY(0);
    t.addEventListener("pointermove", mover);
    t.addEventListener("pointerleave", salir);
    limpiar.push(() => {
      t.removeEventListener("pointermove", mover);
      t.removeEventListener("pointerleave", salir);
      giro.revert();
    });
  }

  return () => {
    for (const l of limpiar.reverse()) l();
  };
}
