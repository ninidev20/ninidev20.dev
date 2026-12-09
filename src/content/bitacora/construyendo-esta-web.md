---
titulo: Construyendo esta web
fecha: 2026-12-09
resumen: Cómo decidimos la infraestructura de NiniDev20 y por qué terminó siendo mucho más simple de lo que pensaba.
---

Antes de escribir una línea de código de esta web, me senté a decidir la infraestructura. Venía de proyectos con decenas de repos, organizaciones de GitHub y secretos repartidos por todos lados, y tenía miedo de repetir ese espagueti.

La conclusión fue que casi nada de eso hacía falta:

- **Sin organizaciones por ahora.** Todo vive en la cuenta de NiniDev20. Una organización tiene sentido cuando hay piezas compartidas de las que dependen muchas apps; todavía no es el caso.
- **Despliegue sin secretos.** Cloudflare se conecta directamente al repo y publica cada cambio que llega a `main`. GitHub Actions solo revisa que todo compile y que los tests pasen.
- **Todo en abierto.** El código está en [GitHub](https://github.com/ninidev20/ninidev20.dev), igual que la especificación y los tickets con los que se construye, paso a paso.

La web está hecha con SvelteKit y TypeScript y corre en Cloudflare Workers. Lo que viene es lo más divertido: que la página cuente su historia mientras haces scroll, con Nini como protagonista, sin volver lenta ninguna computadora.

Si quieres ver cómo avanza, o proponer algo, el repositorio está abierto.
