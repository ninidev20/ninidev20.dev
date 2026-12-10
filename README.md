# ninidev20.dev

La web de **NiniDev20**: un laboratorio open source para experimentar, construir y compartir.

- Qué se construye y por qué: [`docs/SPEC.md`](docs/SPEC.md)
- Tickets: [Issues](https://github.com/ninidev20/ninidev20.dev/issues)
- Comunidad: [Discord](https://discord.gg/rSGZqsykDk)

## Desarrollo

```sh
npm install
npm run dev      # servidor local
npm test         # tests
npm run check    # tipos
npm run build    # build para Cloudflare Workers
```

Hecho con SvelteKit y TypeScript. Se despliega en Cloudflare Workers con Workers Builds: cada push a `main` publica la web.

## Licencia

El código está bajo licencia [MIT](LICENSE). El nombre y la marca NiniDev20 (logo e identidad visual) no están incluidos en esa licencia.
