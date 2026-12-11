# Spec · ninidev20.dev v1

> Estado: aprobada para implementar · 2026-12-08
> Dueño: Ricardo Sanjur (NiniDev20)
> Fuente de las decisiones: sesión de arquitectura y definición del 2026-12-08.

## 1. Qué es

La casa de **NiniDev20**: la identidad open source de Ricardo Sanjur y su comunidad. La web cuenta quién es NiniDev20 y qué está construyendo, muestra la prueba de que está vivo (proyectos y bitácora) y lleva a la gente al Discord.

**El mensaje no solo se lee, se siente.** La web es una experiencia cinematográfica guiada por el scroll, con Nini (la mascota robótica morada) como protagonista. Tiene que provocar un «wow» sin volver lenta ninguna computadora.

## 2. Objetivo de la v1

Lo que la portada comunica por encima de todo: **quién es NiniDev20 y qué está construyendo**, con la bitácora como prueba de vida.

Objetivos secundarios: presentar a NiniDev20, mostrar proyectos, atraer a gente que quiera crear (→ Discord) y contar el avance.

## 3. Reglas de contenido

- **Idioma:** español. El inglés llega en una versión posterior; la estructura no debe impedirlo.
- **Transparencia:** la web dice que NiniDev20 es Ricardo Sanjur.
- **No se publican ideas futuras.** Un proyecto aparece en la web el día que su repo se hace público. Nada de «lo que viene», roadmaps de producto ni ideas sin repo.
- **Nada de RSanjur.** NiniDev20 y R. Sanjur son mundos separados: ni RS ID, ni RS Pay, ni enlaces, marca o componentes de `rsanjur-dev`.
- **Nunca se cobra por el código.** La v1 no tiene pagos ni login.
- Sin texto de relleno, cifras inventadas ni lorem ipsum.

## 4. Secciones

| Sección | Contenido v1 |
|---|---|
| **Inicio** | La película (sección 6) con el titular y el Acerca de contado escena por escena. |
| **Proyectos** | Solo proyectos con repo público. En el lanzamiento: una tarjeta, esta web, estado «En obra», con enlace al repo. |
| **Crea con nosotros** | Invitación a la comunidad. Botón principal al Discord. |
| **Bitácora** | Entradas en Markdown, de la más nueva a la más vieja, con feed RSS. |
| **Acerca de** | El texto aprobado (sección 5) y los perfiles (sección 8). |

Fuera de la v1: **Aprender** (vuelve con el primer tutorial real), Laboratorio como página propia, login, pagos, inglés, 3D.

### Bitácora de lanzamiento

Tres entradas iniciales, cuyo texto escribe o aprueba Ricardo:

1. **Nace NiniDev20**: qué es y por qué existe.
2. **Abrimos el Discord**: invitación a la comunidad.
3. **Construyendo esta web**: el proceso de construir esta página.

## 5. Texto de Acerca de (aprobado por Ricardo)

> **Hola, soy Ricardo Sanjur. En internet, NiniDev20.**
>
> Creé NiniDev20 porque quería una comunidad con la que hablar de lo que de verdad me emociona: lo último en IA, el agente que armé anoche, la librería que me ahorró horas de trabajo. Cosas que no siempre puedes contar en la mesa sin que te miren raro.
>
> Creo en un futuro donde todo el software es abierto. Donde lo que se paga es el servicio y la infraestructura, no el programa. Donde nadie se queda fuera por no tener dinero o por tener una computadora lenta, porque tiene a una comunidad al lado que le ayuda a crear.
>
> Aquí construimos herramientas libres y fáciles de usar, aprendemos programando y compartimos lo que sabemos. Sin certificados de por medio: lo que importa es saber hacerlo. Y también nos divertimos: retos de programación, directos, noticias y chistes que solo entiende otro dev.
>
> No importa si llevas años programando o si escribiste tu primera línea ayer. Si te gusta crear, este es tu lugar.
>
> **Ven al Discord. Construyamos esto juntos.**

## 6. La película: guion de escenas de Inicio

El scroll cuenta el Acerca de. Cada escena es una sección a pantalla completa (o casi) cuyo contenido se anima según avanza el scroll.

1. **Despertar.** Pantalla oscura, un cursor que parpadea, se escribe `> nini.wake()`. Nini se enciende: los ojos brillan, el anillo se dibuja, aparecen el destello y los píxeles. Llega el titular.
2. **«¿Con quién hablas de esto?»** Burbujas de chat: Ricardo cuenta algo técnico emocionante (un agente multiagente, una librería que automatiza el 75 % de algo) y los amigos responden «??». Humor que cualquier dev reconoce.
3. **Todo abierto.** Bloques de código con candados que se abren a medida que se baja. «Todo el software, abierto. Lo que se paga es el servicio, no el programa.»
4. **Nadie se queda fuera.** Píxeles morados sueltos que se acercan y se conectan hasta formar una red: la comunidad. «Ni por dinero ni por tener una computadora lenta.»
5. **Construir, aprender, divertirse.** Tres bloques que entran uno por uno.
6. **La prueba.** Proyectos (la tarjeta de esta web) y las últimas entradas de la bitácora.
7. **Final.** Nini mira a la cámara e invita al Discord. Botón grande: «Únete al Discord».

## 7. Nini

- La animación debe ser **lo más fiel posible al logo actual** (`static/brand/nini.png`, 1254×1254). Nini no puede convertirse en otro personaje.
- **Primer entregable:** un **SVG de Nini por capas** con ids estables: cuerpo/casco, visor, ojo izquierdo, ojo derecho, auricular, cresta, anillo orbital, destello y píxeles. Se valida superponiéndolo al PNG a varios tamaños hasta que coincidan. Este SVG se reutilizará para el avatar de VTuber, los stickers de Discord, etc.
- Paleta (medida en el logo real, 2026-12-09): negro `#050110` (fondo y contornos), violetas saturados de `#7020F6` (profundo) a `#D865FB` (brillante, rosado) y blancos con un toque lavanda. La web usa estos colores, no aproximaciones; cualquier texto sobre violeta debe seguir pasando contraste AA.

## 8. Enlaces

- Discord (invitación permanente): https://discord.gg/rSGZqsykDk
- GitHub: https://github.com/ninidev20
- YouTube: https://www.youtube.com/@NiniDev20
- Twitch: https://www.twitch.tv/ninidev20
- Instagram: https://www.instagram.com/ninidev20/
- TikTok: https://www.tiktok.com/@ninidev20
- X: https://x.com/ninidev20
- Reddit: https://www.reddit.com/user/NiniDev20/
- LinkedIn: https://www.linkedin.com/in/ricardo-sanjur-345014455/

## 9. Requisitos técnicos

- **Stack:** SvelteKit + TypeScript, desplegado en Cloudflare Workers (adaptador de Cloudflare). CSS nativo y componentes propios: sin frameworks de UI.
- **Despliegue:** Cloudflare **Workers Builds** conectado a este repo, en la **cuenta de Cloudflare de NiniDev20** (no otra). Push a `main` despliega. **Sin `deploy.yml` y sin secretos en GitHub.** GitHub Actions solo para checks (tests, typecheck, build), sin secretos.
- **Dominio:** `ninidev20.dev` (ya en esa cuenta de Cloudflare).
- **Contenido como archivos:** proyectos y bitácora en Markdown dentro del repo. Añadir una entrada es hacer un commit.
- **RSS:** `/bitacora/rss.xml` (o equivalente) con todas las entradas.
- **Bitácora → Discord:** cada entrada nueva se publica sola en el canal #bitácora mediante un webhook de Discord. Un cron del mismo Worker lee el feed y publica solo lo que aún no publicó, guardando lo ya enviado en KV o D1 para no repetir nunca. La URL del webhook es un **secreto del Worker en Cloudflare**, lo configura el agente y nunca va al repo. Solo se publica lo que ya está en vivo.
- **Sin login, sin pagos, sin base de usuarios** en la v1.

## 10. Experiencia y rendimiento

- **El scroll es del usuario.** Prohibido el scroll-jacking: las animaciones siguen al scroll, nunca lo secuestran ni lo frenan.
- **Mejora progresiva:** animaciones atadas al scroll con CSS nativo (scroll-driven animations / `animation-timeline`) donde exista soporte. Sin soporte, cada escena se ve completa y legible (con un respaldo ligero si hace falta). Todo el contenido existe en el HTML sin JavaScript.
- **Movimiento reducido:** con `prefers-reduced-motion: reduce`, versión tranquila sin animaciones de movimiento.
- **Sin 3D ni WebGL.** Animar solo `transform` y `opacity`. Nada de librerías de animación pesadas.
- **Móvil primero:** la mayoría llegará desde Instagram y TikTok. Verificar en navegador real a **320, 360 y 390 px**, además de escritorio.
- **Presupuesto:** LCP < 2,5 s en 4G móvil; CLS < 0,1; JavaScript del cliente mínimo; imágenes en WebP/AVIF; fuentes con `font-display: swap`.
- **Accesibilidad:** contraste AA, navegación completa con teclado, foco visible, textos alternativos, decoración con `aria-hidden`, `lang="es"`.
- **SEO y compartir:** título y descripción por página; imagen Open Graph de 1200×630 con Nini.

## 11. Criterios de aceptación

- [ ] El SVG por capas de Nini coincide con el PNG al superponerlos.
- [ ] Las 7 escenas funcionan con scroll natural en Chrome, Safari y Firefox; donde no hay scroll-driven animations, todo se lee bien.
- [ ] Con movimiento reducido no hay animaciones de movimiento.
- [ ] Se verificó en navegador real a 320, 360 y 390 px y en escritorio; sin desbordes horizontales.
- [ ] Lighthouse móvil: Performance ≥ 90 y Accesibilidad ≥ 95.
- [ ] Proyectos muestra solo esta web, con estado «En obra» y enlace al repo.
- [ ] La bitácora tiene sus 3 entradas y el RSS es válido.
- [ ] Una entrada nueva aparece en #bitácora de Discord una sola vez, después de estar en vivo.
- [ ] Todos los enlaces de la sección 8 funcionan; el botón de Discord usa la invitación permanente.
- [ ] El sitio despliega con Workers Builds en la cuenta de NiniDev20 y responde en `ninidev20.dev`.
- [ ] No hay secretos en el repo ni en GitHub.

## 12. Pendientes de Ricardo

- Texto final (o aprobación) de las 3 entradas de la bitácora.
- Conectar este repo a Workers Builds: requiere autorizar una vez la app de Cloudflare en GitHub. El agente hace el resto.
- ~~Licencia del repo~~ Decidido por Ricardo el 2026-12-11: AGPL-3.0-or-later para el código (antes MIT); la marca Nini no queda cubierta por la licencia.
