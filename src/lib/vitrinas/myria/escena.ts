// Vitrina de Myria para la portada: cuatro islas flotantes con lo que hay en el juego. Isla Umbral
// con las piezas del kit 3D de Arais (arco, árbol, rocas y losas), el tablero del Buscaminas
// cooperativo, la pista de Vuelta al Faro con coches que dan vueltas y una obra de Construye en
// 3 minutos que se levanta bloque a bloque. Usa los colores, la luz de atardecer, los rótulos y las
// piezas del repo de Myria; los archivos del kit están copiados en static/vitrinas/myria.
//
// Se dibuja solo lo necesario: una cámara que gira despacio, sombras de un solo sol y el lienzo a
// 1,5× como máximo. Al pausar no se pide ningún cuadro.
import * as THREE from "three";
import { crearRotulos, type Pieza, type Rotulo } from "./rotulos.ts";
import type { Demo } from "../tipos.ts";
import { interaccionMyria } from "./interaccion.ts";
import { control } from "../control.svelte.ts";
import { avancePista } from "../pista.ts";

const RUTA = "/vitrinas/myria";

/** Luz de Isla Umbral (myria/src/lib/juego/escena.ts). */
const LUZ = {
  sol: {
    color: "#FFE0A3",
    hacia: new THREE.Vector3(0.59503, 0.32557, -0.73481),
    intensidad: 3,
  },
  cielo: { arriba: "#DBD0FF", abajo: "#A78BB2", intensidad: 1.9 },
  relleno: {
    color: "#FFE7C7",
    hacia: new THREE.Vector3(-0.24, 0.48, 0.84).normalize(),
    intensidad: 0.55,
  },
};

/** Materiales de bloque de Myria (paquetes/nucleo/src/bloques.ts). */
const BLOQUE = {
  marfil: "#DED1AD",
  pizarra: "#426B73",
  jade: "#788D6D",
  jadeArriba: "#559C71",
  ambar: "#C99543",
  basalto: "#73678B",
  vidrio: "#38A9AD",
};

/** Colores de los números del Buscaminas (myria/src/lib/partida/juegos/Buscaminas.svelte). */
const TINTA = ["", "#1d4fb8", "#17733a", "#b3261e", "#3f2a96"];
/** Colores de jugador (myria/src/lib/juego/avatar.ts). */
const JUGADORES = [
  "#2E8C86",
  "#E07A5F",
  "#E8B23A",
  "#7B6CD9",
  "#4A9FD8",
  "#C85C9A",
];

type Isla = { grupo: THREE.Group; base: number; fase: number };

/** Una sola isla de cerca, para la miniatura viva de un juego. */
export type Sola = "buscaminas" | "faro" | "construye";

export async function montarMyria(
  lienzo: HTMLElement,
  sola?: Sola,
): Promise<Demo> {
  const canvas = document.createElement("canvas");
  lienzo.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0x000000, 0);

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(34, 1, 0.5, 200);
  // La cámara va en la escena: lo que vuela cerca de ti cuelga de ella.
  escena.add(camara);
  const desechables: { dispose(): void }[] = [];
  const guardar = <T extends { dispose(): void }>(x: T) => (
    desechables.push(x),
    x
  );

  escena.add(
    new THREE.HemisphereLight(
      LUZ.cielo.arriba,
      LUZ.cielo.abajo,
      LUZ.cielo.intensidad,
    ),
  );
  const sol = new THREE.DirectionalLight(LUZ.sol.color, LUZ.sol.intensidad);
  sol.position.copy(LUZ.sol.hacia).multiplyScalar(40);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  const sombra = sol.shadow.camera as THREE.OrthographicCamera;
  sombra.left = sombra.bottom = -20;
  sombra.right = sombra.top = 20;
  sombra.near = 1;
  sombra.far = 90;
  sol.shadow.bias = -0.0008;
  sol.shadow.normalBias = 0.03;
  escena.add(sol);
  const relleno = new THREE.DirectionalLight(
    LUZ.relleno.color,
    LUZ.relleno.intensidad,
  );
  relleno.position.copy(LUZ.relleno.hacia).multiplyScalar(30);
  escena.add(relleno);

  // --- Texturas del kit: color base que se repite por bloque.
  const cargador = new THREE.TextureLoader();
  const textura = async (nombre: string) => {
    const t = await cargador.loadAsync(`${RUTA}/${nombre}`);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return guardar(t);
  };
  const [pasto, tierra, crema, lila] = await Promise.all([
    textura("pasto-superior-albedo-512.webp"),
    textura("tierra-lateral-albedo-512.webp"),
    textura("piedra-crema-albedo-512.webp"),
    textura("piedra-lila-albedo-512.webp"),
  ]);

  const estandar = (color: string, mapa?: THREE.Texture, aspereza = 0.9) =>
    guardar(
      new THREE.MeshStandardMaterial({
        color,
        map: mapa ?? null,
        roughness: aspereza,
      }),
    );
  const matPasto = estandar("#FFFFFF", pasto);
  const matTierra = estandar("#FFFFFF", tierra);
  const matLila = estandar("#FFFFFF", lila);
  const matCrema = estandar("#FFFFFF", crema, 0.8);
  const caja = guardar(new THREE.BoxGeometry(1, 1, 1));

  /** Bloques iguales con un solo dibujo por material (caras: +x, −x, +y, −y, +z, −z). */
  function bloques(
    posiciones: THREE.Vector3[],
    material: THREE.Material | THREE.Material[],
  ) {
    const m = new THREE.InstancedMesh(caja, material, posiciones.length);
    const matriz = new THREE.Matrix4();
    posiciones.forEach((p, i) =>
      m.setMatrixAt(i, matriz.makeTranslation(p.x, p.y, p.z)),
    );
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  /**
   * Isla flotante de bloques: arriba pasto (o la superficie dada), debajo tierra y un cono de
   * basalto lila que se angosta, como las islas de Myria vistas desde lejos.
   */
  function isla(
    radio: number,
    alto: number,
    arriba: THREE.Material[] = [
      matTierra,
      matTierra,
      matPasto,
      matTierra,
      matTierra,
      matTierra,
    ],
  ) {
    const grupo = new THREE.Group();
    const cima: THREE.Vector3[] = [];
    const tierraP: THREE.Vector3[] = [];
    const roca: THREE.Vector3[] = [];
    for (let y = 0; y > -alto; y--) {
      const r =
        radio - (y === 0 ? 0 : Math.pow(-y, 1.25) * (radio / alto) * 1.1);
      if (r < 0.6) break;
      const n = Math.ceil(r);
      for (let x = -n; x <= n; x++)
        for (let z = -n; z <= n; z++) {
          const d = Math.hypot(x, z) + ((x * 7 + z * 13) % 3) * 0.12;
          if (d > r) continue;
          const p = new THREE.Vector3(x, y - 0.5, z);
          if (y === 0) cima.push(p);
          else if (y === -1) tierraP.push(p);
          else roca.push(p);
        }
    }
    grupo.add(bloques(cima, arriba), bloques(tierraP, matTierra));
    if (roca.length) grupo.add(bloques(roca, matLila));
    return grupo;
  }

  const islas: Isla[] = [];
  const colocar = (
    grupo: THREE.Group,
    x: number,
    y: number,
    z: number,
    fase: number,
    nombre: Sola | "umbral",
  ) => {
    // En una miniatura solo entra su isla, al centro.
    if (sola && nombre !== sola) return;
    if (sola) x = y = z = 0;
    grupo.position.set(x, y, z);
    escena.add(grupo);
    islas.push({ grupo, base: y, fase });
  };

  // --- 1. Isla Umbral: arco, árbol, rocas y un camino de losas del kit; un avatar la recorre.
  const umbral = isla(5.2, 5);
  colocar(umbral, -6.5, 0, 1.5, 0, "umbral");
  const avatarUmbral = avatar(JUGADORES[0]);
  umbral.add(avatarUmbral);

  // --- 2. Buscaminas cooperativo: tablero de 6 × 6 que se va destapando.
  const tablero = isla(4.4, 4);
  colocar(tablero, 6.5, 1.4, -4.5, 1.7, "buscaminas");
  const LADO = 6;
  const casillas: THREE.Mesh[] = [];
  const tapada = estandar(BLOQUE.jadeArriba, undefined, 0.85);
  const tapadaClara = estandar("#6DB085", undefined, 0.85);
  const destapada = estandar("#E9DDBF", undefined, 0.9);
  const losa = guardar(new THREE.BoxGeometry(0.96, 0.22, 0.96));
  for (let i = 0; i < LADO * LADO; i++) {
    const x = (i % LADO) - LADO / 2 + 0.5;
    const z = Math.floor(i / LADO) - LADO / 2 + 0.5;
    const m = new THREE.Mesh(losa, (x + z) % 2 === 0 ? tapada : tapadaClara);
    m.position.set(x, 0.11, z);
    m.receiveShadow = m.castShadow = true;
    tablero.add(m);
    casillas.push(m);
  }
  const marcasTablero = crearRotulos();
  tablero.add(marcasTablero.objeto);
  desechables.push(marcasTablero);
  // Minas fijas y orden en que se destapan (como una ronda real: número a número, con banderas).
  const MINAS = new Set([8, 21, 27]);
  const vecinas = (i: number) => {
    let n = 0;
    const cx = i % LADO;
    const cz = Math.floor(i / LADO);
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) {
        const x = cx + dx;
        const z = cz + dz;
        if (
          (dx || dz) &&
          x >= 0 &&
          z >= 0 &&
          x < LADO &&
          z < LADO &&
          MINAS.has(z * LADO + x)
        )
          n++;
      }
    return n;
  };
  const ORDEN = [
    0, 1, 6, 7, 12, 2, 13, 18, 3, 24, 30, 19, 31, 25, 4, 5, 10, 11, 16, 17, 23,
    29, 35, 34, 28, 33, 22, 32, 26, 14, 9, 15, 20,
  ];
  const BANDERAS = [8, 21, 27];
  const avatarBuscaminas = avatar(JUGADORES[2]);
  tablero.add(avatarBuscaminas);
  avatarBuscaminas.scale.setScalar(0.62);

  // --- 3. Vuelta al Faro: pista ovalada con puertas, el faro al centro y coches dando vueltas.
  const pistaIsla = isla(5.6, 5);
  colocar(pistaIsla, 7, -1.2, 6.5, 3.1, "faro");
  const PISTA = { recta: 4, radio: 2.6, ancho: 1.5 };
  const largoPista = 2 * PISTA.recta + 2 * Math.PI * PISTA.radio;
  const puntoPista = (s: number) => {
    let d = ((s % largoPista) + largoPista) % largoPista;
    const R = PISTA.radio;
    const c1 = -PISTA.recta / 2;
    const c2 = PISTA.recta / 2;
    const curva = Math.PI * R;
    if (d < PISTA.recta) return { x: c1 + d, z: R, tx: 1, tz: 0 };
    d -= PISTA.recta;
    if (d < curva) {
      const a = d / R;
      return {
        x: c2 + R * Math.sin(a),
        z: R * Math.cos(a),
        tx: Math.cos(a),
        tz: -Math.sin(a),
      };
    }
    d -= curva;
    if (d < PISTA.recta) return { x: c2 - d, z: -R, tx: -1, tz: 0 };
    d -= PISTA.recta;
    const a = d / R;
    return {
      x: c1 - R * Math.sin(a),
      z: -R * Math.cos(a),
      tx: -Math.cos(a),
      tz: Math.sin(a),
    };
  };
  {
    // Asfalto: tiras cortas a lo largo de la pista, con borde marfil.
    const asfalto = estandar("#3B3946", undefined, 0.95);
    const borde = estandar(BLOQUE.marfil, undefined, 0.8);
    const tramo = guardar(new THREE.BoxGeometry(0.62, 0.1, PISTA.ancho));
    const filo = guardar(new THREE.BoxGeometry(0.62, 0.14, 0.14));
    for (let s = 0; s < largoPista; s += 0.5) {
      const p = puntoPista(s);
      const giro = Math.atan2(-p.tz, p.tx);
      const t = new THREE.Mesh(tramo, asfalto);
      t.position.set(p.x, 0.05, p.z);
      t.rotation.y = giro;
      t.receiveShadow = true;
      pistaIsla.add(t);
      for (const lado of [-1, 1]) {
        const f = new THREE.Mesh(filo, borde);
        f.position.set(
          p.x + (-p.tz * lado * PISTA.ancho) / 2,
          0.07,
          p.z + (p.tx * lado * PISTA.ancho) / 2,
        );
        f.rotation.y = giro;
        pistaIsla.add(f);
      }
    }
    // El faro: torre de marfil y ámbar con la luz encendida.
    const torre = guardar(new THREE.CylinderGeometry(0.42, 0.6, 1, 12));
    const franjas = [BLOQUE.marfil, "#C8553D", BLOQUE.marfil, "#C8553D"];
    franjas.forEach((c, i) => {
      const m = new THREE.Mesh(torre, estandar(c, undefined, 0.7));
      m.scale.set(1 - i * 0.08, 0.9, 1 - i * 0.08);
      m.position.y = 0.45 + i * 0.9;
      m.castShadow = true;
      pistaIsla.add(m);
    });
    const linterna = new THREE.Mesh(
      guardar(new THREE.CylinderGeometry(0.34, 0.34, 0.5, 10)),
      guardar(
        new THREE.MeshStandardMaterial({
          color: "#FFF1C2",
          emissive: "#FFD27A",
          emissiveIntensity: 1.6,
        }),
      ),
    );
    linterna.position.y = 3.85;
    pistaIsla.add(linterna);
    const techo = new THREE.Mesh(
      guardar(new THREE.ConeGeometry(0.45, 0.5, 10)),
      estandar("#2C2638"),
    );
    techo.position.y = 4.35;
    pistaIsla.add(techo);
  }
  const marcasPista = crearRotulos();
  marcasPista.objeto.scale.setScalar(0.36);
  pistaIsla.add(marcasPista.objeto);
  desechables.push(marcasPista);

  // --- 4. Construye en 3 minutos: una casita que se arma bloque a bloque y vuelve a empezar.
  const obraIsla = isla(4.2, 4);
  colocar(obraIsla, -5.5, 2.2, -7.5, 4.6, "construye");
  const obra: { pos: THREE.Vector3; mat: THREE.Material }[] = [];
  {
    const marfil = estandar(BLOQUE.marfil, crema, 0.6);
    const ambar = estandar(BLOQUE.ambar, undefined, 0.5);
    const pizarra = estandar(BLOQUE.pizarra, undefined, 0.85);
    const vidrio = guardar(
      new THREE.MeshStandardMaterial({
        color: BLOQUE.vidrio,
        roughness: 0.2,
        transparent: true,
        opacity: 0.6,
      }),
    );
    // Planta de 4 × 3, dos pisos con ventana y puerta, techo a dos aguas de pizarra.
    for (let y = 0; y < 2; y++)
      for (let x = -2; x <= 1; x++)
        for (let z = -1; z <= 1; z++) {
          const borde = x === -2 || x === 1 || z === -1 || z === 1;
          if (!borde) continue;
          const puerta = y === 0 && x === -1 && z === 1;
          if (puerta) continue;
          const ventana = y === 1 && z === 1 && x === 0;
          obra.push({
            pos: new THREE.Vector3(x + 0.5, y + 0.5, z),
            mat: ventana ? vidrio : y === 0 ? ambar : marfil,
          });
        }
    for (let x = -2; x <= 1; x++)
      for (const [z, y] of [
        [-1, 2],
        [1, 2],
        [0, 3],
      ])
        obra.push({
          pos: new THREE.Vector3(x + 0.5, y + 0.5, z),
          mat: pizarra,
        });
  }
  const bloquesObra = obra.map(({ pos, mat }) => {
    const m = new THREE.Mesh(caja, mat);
    m.position.copy(pos);
    m.castShadow = m.receiveShadow = true;
    m.visible = false;
    obraIsla.add(m);
    return m;
  });
  const avatarObra = avatar(JUGADORES[3]);
  avatarObra.scale.setScalar(0.62);
  avatarObra.position.set(2.2, 0, 1.6);
  avatarObra.rotation.y = 0.9;
  obraIsla.add(avatarObra);

  // --- Piezas del kit (en segundo plano: si tarda, las islas ya se ven).
  if (!sola) void montarKit().catch(() => {});
  async function montarKit() {
    const r = await fetch(`${RUTA}/piezas.glb.gz`);
    if (!r.ok) return;
    const crudo = new Uint8Array(await r.arrayBuffer());
    const bytes =
      crudo[0] === 0x1f && crudo[1] === 0x8b
        ? await new Response(
            new Blob([crudo])
              .stream()
              .pipeThrough(new DecompressionStream("gzip")),
          ).arrayBuffer()
        : crudo.buffer;
    const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
    const gltf = await new GLTFLoader().parseAsync(bytes as ArrayBuffer, "");
    if (cerrada) return;
    const piedras: Record<string, THREE.Material> = {
      "piedra-crema": estandar("#E1CAA4", crema, 0.79),
      "piedra-calida": estandar("#D3BE9B", crema, 0.79),
      "piedra-natural": estandar("#C6B590", crema, 0.9),
    };
    const moldes = new Map<string, THREE.Object3D>();
    for (const pieza of gltf.scene.children) {
      pieza.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const viejo = o.material as THREE.MeshStandardMaterial;
        const piedra = piedras[viejo.name];
        if (piedra) {
          o.material = piedra;
          viejo.dispose();
        } else guardar(viejo);
        guardar(o.geometry);
        o.castShadow = o.receiveShadow = true;
      });
      moldes.set(pieza.name, pieza);
    }
    const poner = (
      nombre: string,
      x: number,
      z: number,
      giro = 0,
      escala = 1,
    ) => {
      const molde = moldes.get(nombre);
      if (!molde) return;
      const o = molde.clone();
      o.position.set(x, 0, z);
      o.rotation.y = giro;
      o.scale.setScalar(escala);
      umbral.add(o);
    };
    poner("arco", 0.6, -1.4, 0.2, 0.8);
    poner("arbol", -2.4, 1.6, 0, 0.7);
    poner("roca-g", 2.8, 1.9, 0.6, 0.8);
    poner("roca-m", -3.2, -1.6, 1.3, 0.8);
    poner("roca-p", 1.9, 3.2, 0.4);
    for (let i = 0; i < 4; i++)
      poner("losa-2x2", 0.6 + i * 0.15, 3 - i * 1.55, 0.1, 0.72);
    // Plantas del kit, de pie como en la isla.
    const [flores, roseta] = await Promise.all([
      textura("flores-marfil.webp"),
      textura("roseta-jade.webp"),
    ]);
    if (cerrada) return;
    const plano = guardar(new THREE.PlaneGeometry(1, 1));
    for (const [mapa, x, z, s] of [
      [flores, -0.9, 2.4, 1.1],
      [roseta, 2.3, -0.8, 1],
      [flores, -3.6, 0.2, 0.9],
      [roseta, 3.6, 0.6, 1],
    ] as const) {
      const m = guardar(
        new THREE.MeshStandardMaterial({
          map: mapa,
          alphaTest: 0.4,
          side: THREE.DoubleSide,
          roughness: 0.9,
        }),
      );
      for (const g of [0, Math.PI / 2]) {
        const p = new THREE.Mesh(plano, m);
        p.scale.set(s * 1.2, s, 1);
        p.position.set(x, s / 2, z);
        p.rotation.y = g + 0.4;
        umbral.add(p);
      }
    }
  }

  // --- Lo que se sale del marco (solo en la vitrina grande): bloques sueltos y una isla chica
  // con un carro que pasan cerca de ti y cruzan el borde de la vitrina sobre la página.
  type Volador = {
    objeto: THREE.Object3D;
    periodo: number;
    fase: number;
    /** Recorrido en el plano de la cámara: x en anchos de lienzo, y en altos de marco. */
    desde: [number, number];
    hasta: [number, number];
    hondo: number;
    giro: number;
  };
  const voladores: Volador[] = [];
  if (!sola) {
    const bloqueSuelto = (material: THREE.Material | THREE.Material[]) => {
      const m = new THREE.Mesh(caja, material);
      m.castShadow = true;
      return m;
    };
    const conPasto = [
      matTierra,
      matTierra,
      matPasto,
      matTierra,
      matTierra,
      matTierra,
    ];
    const ambar = estandar(BLOQUE.ambar, undefined, 0.7);
    const vidrio = guardar(
      new THREE.MeshStandardMaterial({
        color: BLOQUE.vidrio,
        roughness: 0.15,
        metalness: 0.1,
        transparent: true,
        opacity: 0.85,
      }),
    );
    // Isla chica con un carro de Vuelta al Faro encima.
    const islita = isla(1.7, 2);
    const carro = new THREE.Group();
    const parte = (
      an: number,
      al: number,
      fo: number,
      x: number,
      y: number,
      z: number,
      tinte: string,
    ) => {
      const m = new THREE.Mesh(caja, estandar(tinte, undefined, 0.6));
      m.scale.set(an, al, fo);
      m.position.set(x, y, z);
      m.castShadow = true;
      carro.add(m);
    };
    parte(1.1, 0.32, 0.62, 0, 0.34, 0, JUGADORES[1]);
    parte(0.55, 0.28, 0.54, -0.08, 0.64, 0, "#F2E9DA");
    for (const [x, z] of [
      [0.36, 0.33],
      [-0.36, 0.33],
      [0.36, -0.33],
      [-0.36, -0.33],
    ])
      parte(0.26, 0.26, 0.12, x, 0.16, z, "#1B2433");
    islita.add(carro);
    const chico = <T extends THREE.Object3D>(o: T, k: number) => (
      o.scale.setScalar(k),
      o
    );
    voladores.push(
      {
        objeto: chico(bloqueSuelto(conPasto), 0.6),
        periodo: 11,
        fase: 0,
        desde: [-0.7, 1.12],
        hasta: [0.5, -1.12],
        hondo: 10,
        giro: 1.3,
      },
      {
        objeto: chico(bloqueSuelto(ambar), 0.5),
        periodo: 13,
        fase: 0.45,
        desde: [0.8, 1.1],
        hasta: [-0.3, -1.1],
        hondo: 13,
        giro: -1,
      },
      {
        objeto: chico(bloqueSuelto(vidrio), 0.45),
        periodo: 9.5,
        fase: 0.7,
        desde: [-0.15, -1.12],
        hasta: [0.65, 1.12],
        hondo: 9,
        giro: 1.7,
      },
      {
        objeto: chico(islita, 0.55),
        periodo: 28,
        fase: 0.15,
        desde: [0.85, 0.98],
        hasta: [-0.85, 1.04],
        hondo: 24,
        giro: 0.12,
      },
    );
    for (const v of voladores) camara.add(v.objeto);
  }

  function moverVoladores(acercar: number) {
    if (!voladores.length) return;
    const tan = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
    const marco = (camara.userData.marco as number) || 1;
    for (const v of voladores) {
      const k = (t / v.periodo + v.fase) % 1;
      // Con la sección avanzada, lo que vuela pasa todavía más cerca.
      const d = v.hondo * (1 - acercar * 0.35);
      const alto = d * tan;
      const ancho = alto * camara.aspect;
      const x = THREE.MathUtils.lerp(v.desde[0], v.hasta[0], k) * ancho;
      const y =
        (THREE.MathUtils.lerp(v.desde[1], v.hasta[1], k) * alto) / marco;
      v.objeto.position.set(x, y + Math.sin(k * Math.PI) * alto * 0.12, -d);
      v.objeto.rotation.set(t * v.giro * 0.7, t * v.giro, t * v.giro * 0.4);
    }
  }

  // --- Animación.
  let t = 0;
  let antes = 0;
  let cuadro = 0;
  let pausada = true;
  let cerrada = false;
  let avance = 0;
  const mirar = { x: 0, y: 0 };

  // La isla se gira arrastrando (o con el botón de al lado). En celular solo el arrastre de lado:
  // bajar con el dedo sigue moviendo la página.
  let giro = 0;
  let velocidad = 0;
  let meta = 0;
  let pedidosVistos = control.myria.pedidos;
  let arrastre: { id: number; x: number; t: number } | null = null;
  const marcoMyria = lienzo.parentElement;
  const alPresionar = (e: PointerEvent) => {
    if (e.button !== 0) return;
    arrastre = { id: e.pointerId, x: e.clientX, t: performance.now() };
    velocidad = 0;
    marcoMyria?.classList.add("arrastrando");
  };
  const alArrastrar = (e: PointerEvent) => {
    if (!arrastre || e.pointerId !== arrastre.id) return;
    const ahora = performance.now();
    const ancho = marcoMyria?.clientWidth || 600;
    const delta = ((e.clientX - arrastre.x) / ancho) * Math.PI * 1.6;
    giro -= delta;
    meta = giro;
    velocidad = -delta / Math.max(0.008, (ahora - arrastre.t) / 1000);
    arrastre.x = e.clientX;
    arrastre.t = ahora;
  };
  const alSoltar = (e: PointerEvent) => {
    if (!arrastre || e.pointerId !== arrastre.id) return;
    // Si se quedó quieto antes de soltar, casi no sigue girando.
    if (performance.now() - arrastre.t > 90) velocidad *= 0.2;
    arrastre = null;
    marcoMyria?.classList.remove("arrastrando");
  };
  if (!sola && marcoMyria) {
    marcoMyria.addEventListener("pointerdown", alPresionar);
    addEventListener("pointermove", alArrastrar, { passive: true });
    addEventListener("pointerup", alSoltar);
    addEventListener("pointercancel", alSoltar);
  }
  function girarIsla(dt: number) {
    if (control.myria.pedidos !== pedidosVistos) {
      meta += (control.myria.pedidos - pedidosVistos) * (Math.PI / 2);
      pedidosVistos = control.myria.pedidos;
      velocidad = 0;
    }
    if (!arrastre) {
      if (Math.abs(velocidad) > 0.02) {
        // Inercia: la isla sigue girando un poco al soltarla.
        giro += velocidad * dt;
        meta = giro;
        velocidad *= Math.exp(-dt * 3.2);
      } else {
        giro += (meta - giro) * Math.min(1, dt * 5);
      }
    }
    const grados = Math.round(THREE.MathUtils.radToDeg(giro));
    if (grados !== control.myria.giro) control.myria.giro = grados;
  }
  const objetivoCamara = new THREE.Vector3();
  const focoUmbral = new THREE.Vector3(-6.5, 0.6, 1.5);
  let primerCuadro: () => void;
  const listo = new Promise<void>((r) => (primerCuadro = r));

  function ajustar() {
    const { clientWidth: w, clientHeight: h } = lienzo;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setSize(w, h, false);
    camara.aspect = w / h;
    // En vertical la cámara se aleja para que entren las cuatro islas.
    // Una isla sola en un marco angosto (la tarjeta en celular) también se aleja.
    const base = sola === "faro" ? 14.5 : 11.5;
    // Si el lienzo es más alto que el marco (vitrina que desborda), la cámara se aleja en la misma
    // proporción para que las islas sigan llenando el marco.
    const marco = sola ? 1 : h / (lienzo.parentElement?.clientHeight || h);
    camara.userData.marco = marco;
    camara.userData.lejos = sola
      ? base * Math.max(1, 1 / (w / h))
      : (w / h / marco < 1 ? 40 : 35) * marco;
    camara.updateProjectionMatrix();
  }
  const observador = new ResizeObserver(ajustar);
  observador.observe(lienzo);
  ajustar();

  function actualizar(dt: number) {
    t += dt;
    // Cámara en órbita lenta alrededor del archipiélago. En la vitrina grande, al bajar por la
    // sección vuela hacia Isla Umbral, y el mouse o la inclinación del celular la mueven un poco.
    mirar.x += (interaccionMyria.mirarX - mirar.x) * Math.min(1, dt * 4);
    mirar.y += (interaccionMyria.mirarY - mirar.y) * Math.min(1, dt * 4);
    // La cámara llega a Isla Umbral mientras la vitrina está fija en el centro de la pantalla.
    const meta = sola ? 0 : avancePista(lienzo).total;
    avance += (meta - avance) * Math.min(1, dt * 6);
    const entrar = sola ? 0 : THREE.MathUtils.smootherstep(avance, 0.3, 0.85);
    if (!sola) girarIsla(dt);
    const a =
      giro +
      (sola ? 0.9 : 0.55) +
      t * (sola ? 0.1 : 0.06) +
      mirar.x * 0.28 -
      entrar * 0.5;
    const lejos = (camara.userData.lejos ?? 36) * (1 - entrar * 0.62);
    const altura = 0.62 - entrar * 0.3 + mirar.y * 0.12;
    const foco = objetivoCamara.set(0, -0.5, 0).lerp(focoUmbral, entrar);
    camara.position.set(
      foco.x + Math.sin(a) * lejos,
      foco.y + lejos * altura,
      foco.z + Math.cos(a) * lejos,
    );
    camara.lookAt(foco);
    moverVoladores(entrar);
    for (const i of islas)
      i.grupo.position.y = i.base + Math.sin(t * 0.7 + i.fase) * 0.35;

    // Avatar de la Isla Umbral: camina en un óvalo por el camino de losas.
    const ua = t * 0.45;
    avatarUmbral.position.set(
      Math.cos(ua) * 2.3 + 0.3,
      0,
      Math.sin(ua) * 2.6 + 0.4,
    );
    avatarUmbral.rotation.y = -ua + Math.PI;
    avatarUmbral.children[0].position.y =
      0.33 + Math.abs(Math.sin(t * 6)) * 0.04;

    // Buscaminas: una casilla cada 0,45 s, banderas en las minas, y vuelve a empezar.
    const paso = Math.floor(t / 0.45) % (ORDEN.length + 8);
    const rotulos: Rotulo[] = [];
    const piezas: Pieza[] = [];
    casillas.forEach((c, i) => {
      const abierta = ORDEN.indexOf(i) > -1 && ORDEN.indexOf(i) < paso;
      const par = ((i % LADO) + Math.floor(i / LADO)) % 2 === 0;
      c.material = abierta ? destapada : par ? tapada : tapadaClara;
      c.scale.y = abierta ? 0.5 : 1;
      const x = (i % LADO) - LADO / 2 + 0.5;
      const z = Math.floor(i / LADO) - LADO / 2 + 0.5;
      if (abierta) {
        const n = vecinas(i);
        if (n)
          rotulos.push({
            x,
            y: 0.06,
            z,
            texto: String(n),
            color: TINTA[n] ?? "#222",
            tam: 0.82,
          });
      }
    });
    BANDERAS.forEach((i, k) => {
      if (paso > 10 + k * 8) {
        piezas.push({
          tipo: "bandera",
          x: (i % LADO) - LADO / 2 + 0.5,
          y: 0.22,
          z: Math.floor(i / LADO) - LADO / 2 + 0.5,
          color: JUGADORES[k + 1],
          id: `b${k}`,
        });
      }
    });
    marcasTablero.rotulos(rotulos);
    marcasTablero.piezas(piezas);
    const siguiente = ORDEN[Math.min(paso, ORDEN.length - 1)];
    const objetivo = new THREE.Vector3(
      (siguiente % LADO) - LADO / 2 + 0.5,
      0.22,
      Math.floor(siguiente / LADO) - LADO / 2 + 1.1,
    );
    avatarBuscaminas.position.lerp(objetivo, Math.min(1, dt * 3));

    // Vuelta al Faro: tres coches, cada uno a su ritmo, y las puertas de la pista.
    const coches: Pieza[] = [];
    [0, 1, 2].forEach((k) => {
      const s = t * (3.1 - k * 0.35) + k * 5.5;
      const p = puntoPista(s);
      const lado = (k - 1) * 0.42;
      coches.push({
        tipo: "coche",
        x: (p.x + -p.tz * lado) / 0.36,
        y: 0.1 / 0.36,
        z: (p.z + p.tx * lado) / 0.36,
        color: JUGADORES[(k * 2 + 1) % JUGADORES.length],
        giro: Math.atan2(-p.tx, -p.tz),
        id: `c${k}`,
      });
    });
    for (let n = 0; n < 4; n++) {
      const p = puntoPista((n / 4) * largoPista + 1.5);
      coches.push({
        tipo: "puerta",
        x: p.x / 0.36,
        y: 0,
        z: p.z / 0.36,
        giro: Math.atan2(-p.tx, -p.tz),
        ancho: (PISTA.ancho + 0.4) / 0.36,
        color: n === 0 ? "#fbf6e8" : "#d6e4f0",
        tenue: n !== 0,
        id: `p${n}`,
      });
    }
    marcasPista.piezas(coches);

    // Construye: un bloque cada 0,22 s, la casa completa se queda un rato y se vuelve a armar.
    const ciclo = (t % ((bloquesObra.length + 14) * 0.22)) / 0.22;
    bloquesObra.forEach((b, i) => {
      const d = ciclo - i;
      b.visible = d > 0;
      const caida = Math.max(0, 1 - d) ** 2;
      b.position.y = obra[i].pos.y + caida * 2.5;
    });
  }

  function dibujar(ahora: number) {
    if (pausada || cerrada) return;
    const dt = antes ? Math.min(0.05, (ahora - antes) / 1000) : 0.016;
    antes = ahora;
    actualizar(dt);
    renderer.render(escena, camara);
    if (cuadro++ === 0) primerCuadro();
    requestAnimationFrame(dibujar);
  }

  // Primer cuadro aunque todavía esté en pausa, para cambiar el póster sin hueco.
  actualizar(0.016);
  renderer.render(escena, camara);
  cuadro = 1;
  primerCuadro!();
  await listo;

  function avatar(color: string) {
    // Avatar de bloques de Myria (myria/src/lib/juego/avatar.ts), alto de 1,8.
    const g = new THREE.Group();
    const parte = (
      an: number,
      al: number,
      fo: number,
      y: number,
      tinte: string,
      z = 0,
    ) => {
      const m = new THREE.Mesh(caja, estandar(tinte, undefined, 0.8));
      m.scale.set(an, al, fo);
      m.position.set(0, y, z);
      m.castShadow = true;
      g.add(m);
    };
    parte(0.5, 0.68, 0.3, 0.33, "#1F3550");
    parte(0.62, 0.65, 0.36, 1.0, color);
    parte(0.46, 0.46, 0.46, 1.56, "#F2D6B3");
    parte(0.4, 0.1, 0.05, 1.6, "#1B2433", -0.25);
    return g;
  }

  return {
    pausar() {
      pausada = true;
    },
    reanudar() {
      if (!pausada || cerrada) return;
      pausada = false;
      antes = 0;
      requestAnimationFrame(dibujar);
    },
    destruir() {
      cerrada = true;
      pausada = true;
      observador.disconnect();
      marcoMyria?.removeEventListener("pointerdown", alPresionar);
      removeEventListener("pointermove", alArrastrar);
      removeEventListener("pointerup", alSoltar);
      removeEventListener("pointercancel", alSoltar);
      for (const d of desechables) d.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

export default { montar: (lienzo: HTMLElement) => montarMyria(lienzo) };

/** Miniaturas vivas del catálogo de juegos: la isla de cada juego, de cerca. */
export const miniaturas: Record<
  Sola,
  { montar(lienzo: HTMLElement): Promise<Demo> }
> = {
  buscaminas: { montar: (l) => montarMyria(l, "buscaminas") },
  faro: { montar: (l) => montarMyria(l, "faro") },
  construye: { montar: (l) => montarMyria(l, "construye") },
};
