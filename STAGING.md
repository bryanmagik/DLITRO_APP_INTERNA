# Flujo seguro de DLITRO

## Ambientes

| Ambiente | Supabase | Uso |
| --- | --- | --- |
| Produccion | DLITRO ULTIMATE (`uwymxjmyasnlmkitzvej`) | Operacion real. Nunca se toca sin confirmacion explicita. |
| Staging | Branch `staging` (`vbvyodvwvbsypzriortb`), tipo preview | Desarrollo, migraciones, RLS y QA. Sin datos reales. |

- Copia de trabajo unica: `C:\dev\DLITRO`, rama `staging/security-hardening`.
- Las carpetas antiguas en OneDrive (`PROYECTOS\DLITRO` y `PROYECTOS\DLITRO-STAGING`) son copias congeladas de agosto: no usarlas.

## Uso cotidiano

```powershell
cd C:\dev\DLITRO
git pull
npm run verify:staging-env
npm run dev:staging
```

`dev:staging` y `build:staging` ejecutan primero una barrera de seguridad. El proceso se detiene si la URL, el project ref o `supabase/config.toml` no corresponden exactamente a la branch de staging, si aparece la referencia de produccion o si se declara una variable privilegiada como `service_role`.

## Branch de staging

Es una branch **preview**: se pausa sola tras un tiempo sin uso (despierta con la primera consulta) y puede borrarse.

La branch **no se arma sola** a partir de produccion: el historial de migraciones de produccion no es reproducible (29 de 42 tablas se crearon fuera de migraciones). Por eso, al crearla, queda en `MIGRATIONS_FAILED` y vacia, y hay que cargarla con las migraciones del repo:

```powershell
cd C:\dev\DLITRO
npx supabase@latest login
npx supabase@latest link --project-ref vbvyodvwvbsypzriortb
Get-Content supabase\.temp\project-ref   # debe decir vbvyodvwvbsypzriortb
npx supabase@latest db push --linked --dry-run
npx supabase@latest db push --linked
```

Si la branch se borra y se recrea, tendra un **ref nuevo**: actualizar `.env.staging`, `.env.staging.example`, `supabase/config.toml`, `scripts/verify-staging-env.mjs`, `scripts/verify-production-env.mjs`, `scripts/test-authorization-rls-v1.ps1`, `CLAUDE.md`, este archivo y `docs/estado-actual.md`.

**Nunca** ejecutar `db push` vinculado a produccion.

## Archivos de entorno

- `.env.staging` y `.env.production` contienen los valores locales y estan ignorados por Git.
- `.env.staging.example` y `.env.production.example` documentan solo variables publicas y se pueden versionar.
- El frontend admite exclusivamente `VITE_SUPABASE_PUBLISHABLE_KEY`; nunca agregar `service_role`, secret keys ni claves privadas a variables `VITE_*`.
- Para ejecutar Vite usar siempre el modo staging (`npm run dev:staging` o `npm run build:staging`), porque un `npm run dev` simple carga `.env`, no `.env.staging`.

## Comprobaciones Git

```powershell
git branch --show-current
git status --short
git check-ignore -v .env.staging .env.production
git ls-files -- .env .env.staging .env.production
```

El ultimo comando no debe listar ningun archivo.
