# ninidev20.dev

La web de **NiniDev20**, la identidad open source de Ricardo Sanjur y su comunidad. Lo que hay que construir está en [`docs/SPEC.md`](docs/SPEC.md): léela antes de trabajar.

## Reglas del proyecto

- **NiniDev20 es un mundo aparte de R. Sanjur.** No uses RS ID, RS Pay, paquetes `@rsanjur-dev/*` ni nada de la organización `rsanjur-dev`.
- **Despliegue con Cloudflare Workers Builds** en la cuenta de Cloudflare de NiniDev20. Push a `main` despliega. No hay `deploy.yml`.
- **Sin secretos en el repo ni en GitHub.** Los secretos del Worker (por ejemplo, el webhook de Discord) viven en Cloudflare y los configura el agente, nunca Ricardo.
- GitHub Actions solo corre checks (tests, typecheck, build), sin secretos.
- No publiques ideas de proyectos futuros en la web: un proyecto aparece cuando su repo es público.
- Antes de decir «listo»: tests, check, build y navegador real a 320, 360 y 390 px. Di qué se verificó y qué no.
- Copia en español (idioma de la v1).

## La cuenta (`/cuenta`)

Una sola cuenta para todos los juegos: `src/lib/cuenta/`. Guarda en la D1 `ninidev20-cuentas`, que solo toca este Worker; las tablas se crean solas.

- **Sumar un juego:** su ficha en `catalogo.ts`. El juego lee `GET /cuenta/api/yo` y guarda su partida con `POST /cuenta/api/partida`; si la partida trae `logros` (ids de la ficha), salen en la biblioteca.
- **Encender una venta:** los pasos están arriba de `catalogo.ts`. No hace falta ningún secreto.
- Las llaves quedan amarradas al dominio `ninidev20.dev`: si cambia, nadie puede entrar.
- Lo que se guarda está dicho en la página («Qué guardamos») y en la privacidad de cada juego. Si cambia, cambia allá.

## Agent skills

### Issue tracker

Los tickets viven en GitHub Issues de `ninidev20/ninidev20.dev` (en sesiones cloud de Claude, usar `gh api` REST). See `docs/agents/issue-tracker.md`.

### Triage labels

Las cinco etiquetas por defecto: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: un `CONTEXT.md` y `docs/adr/` en la raíz (se crean cuando hagan falta). See `docs/agents/domain.md`.
