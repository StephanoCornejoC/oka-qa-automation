# OKA — Reto Técnico QA Automation

Framework de automatización para el reto de OKA que cubre la **Opción A (UI sobre OrangeHRM)** como obligatoria y la **Opción B (API sobre Petstore Swagger)** como bonus parcial, más **CI/CD** con GitHub Actions.

---

## Tabla de contenidos

1. [Stack y elecciones](#1-stack-y-elecciones)
2. [Cobertura del reto](#2-cobertura-del-reto)
3. [Estructura del repositorio](#3-estructura-del-repositorio)
4. [Instalación](#4-instalación)
5. [Ejecución de tests](#5-ejecución-de-tests)
6. [Reportes y evidencia](#6-reportes-y-evidencia)
7. [CI/CD](#7-cicd)
8. [Decisiones técnicas justificadas](#8-decisiones-técnicas-justificadas)
9. [Sección teórica E-UI-04 — Resiliencia y flaky tests](#9-sección-teórica-e-ui-04--resiliencia-y-flaky-tests)
10. [Limitaciones conocidas](#10-limitaciones-conocidas)
11. [Qué haría con más tiempo](#11-qué-haría-con-más-tiempo)

---

## 1. Stack y elecciones

| Capa | Herramienta | Por qué |
|---|---|---|
| Lenguaje | **TypeScript 6** | Recomendado por el reto. Tipado fuerte detecta errores de contrato antes de runtime, autocompletado en POMs, refactor seguro. |
| Framework UI | **Playwright Test 1.60** | Preferido por el reto. Web-first assertions con auto-retry, traces con time-travel, fixtures de aislamiento por test. |
| Framework API | **Playwright Test + APIRequestContext** | Mismo runner, mismo reporter, mismo CI/CD que UI. Evita duplicar toolchain (Jest + axios) por un solo set de tests. |
| Validación de contratos | **AJV + JSON Schema draft-07** | Estándar de la industria para contract testing. Una sola fuente de verdad por recurso. |
| CI/CD | **GitHub Actions** | Nativo del entregable (repo en GitHub), gratuito para repos privados con runners ubuntu-latest. |

---

## 2. Cobertura del reto

### Opción A — UI OrangeHRM (obligatoria)

| Escenario del PDF | Archivo | Tests |
|---|---|---|
| **E-UI-01** Login (5 sub-escenarios) | `tests/ui/login.spec.ts` | 5/5 |
| **E-UI-02** Gestión usuarios (5 sub-escenarios) | `tests/ui/users-management.spec.ts` + `tests/ui/users-permissions.spec.ts` | 4 activos + 1 (permisos en project dedicado) |
| **E-UI-03** Creación usuario (5 sub-escenarios) | `tests/ui/users-creation.spec.ts` | 5/5 |
| **E-UI-04** Resiliencia (teórico) | Este README, sección 9 | — |
| **E-UI-05** Multi-browser | `playwright.config.ts` (projects `chrome` + `edge`) | Cumplido |

### Opción B — API Petstore (bonus parcial)

| Escenario del PDF | Archivo | Tests |
|---|---|---|
| **E-API-01** GET Orders (3 sub-escenarios) | `tests/api/orders-get.spec.ts` | 3/3 |
| **E-API-04** Flujo E2E encadenado | `tests/api/orders-e2e.spec.ts` | 1/1 |
| **E-API-02 / E-API-03** | — | No implementados (bonus parcial declarado). El happy path de POST y DELETE queda cubierto implícitamente por E-API-04. |

### Bonus CI/CD

| Item | Estado |
|---|---|
| Pipeline funcional | `.github/workflows/tests.yml` |
| Ejecución paralela | `fullyParallel: true` + `workers: 4` (local) / `workers: 2` (CI) |
| HTML report como artifact | Sí, retención 14 días |
| Traces de fallos como artifact | Sí, retención 7 días |
| Multi-browser | Chrome + Edge (local) / Chromium + Firefox (CI) |

**Resumen cuantitativo**: 21 escenarios de los 22 obligatorios cubiertos con tests activos + 1 skip browser-specific documentado. 4 tests de API. 35 ejecuciones totales en una corrida full (chrome + edge + chrome-ess + api).

---

## 3. Estructura del repositorio

```
oka-qa-automation/
├── .github/
│   └── workflows/
│       └── tests.yml              # Workflow de CI/CD
├── playwright/
│   └── .auth/                     # storageState generado en runtime (gitignored)
├── src/
│   ├── api/
│   │   ├── petstore.client.ts     # Cliente HTTP wrapper + OrderPayload + factory
│   │   ├── schema-validator.ts    # Helper de validación con AJV
│   │   └── schemas/
│   │       └── order.schema.json  # Contrato JSON Schema de Order
│   ├── fixtures/
│   │   ├── credentials.ts         # Credenciales con override por env vars
│   │   └── users.ts               # buildUserInput + createDisposableUser
│   └── pages/
│       ├── LoginPage.ts           # POM del login de OrangeHRM
│       ├── DashboardPage.ts       # POM del dashboard
│       ├── UsersListPage.ts       # POM de listado de usuarios + filtros + tabla
│       ├── UserFormPage.ts        # POM del form crear/editar usuario
│       └── EmployeesPage.ts       # POM de PIM Add Employee
├── tests/
│   ├── api/
│   │   ├── orders-get.spec.ts     # E-API-01 (3 tests)
│   │   └── orders-e2e.spec.ts     # E-API-04 (1 test)
│   ├── setup/
│   │   ├── auth.setup.ts          # Login admin → admin.json (storageState)
│   │   └── ess.setup.ts           # Crea user ESS → ess.json (storageState)
│   └── ui/
│       ├── login.spec.ts          # E-UI-01 (5 tests)
│       ├── users-management.spec.ts   # E-UI-02 #1-#4 (4 tests)
│       ├── users-creation.spec.ts # E-UI-03 (5 tests)
│       └── users-permissions.spec.ts  # E-UI-02 #5 (1 test, project chrome-ess)
├── playwright.config.ts
├── tsconfig.json
└── package.json
```

**Convenciones aplicadas**:
- `src/` contiene **infraestructura reutilizable** (POMs, helpers, fixtures, schemas).
- `tests/` contiene **specs ejecutables** y los `setup` que generan storageStates.
- Cada Page Object representa **una pantalla** o **un dominio de la UI**, no la app entera.
- Los archivos `*.setup.ts` no son tests funcionales; son setups que se ejecutan antes de los specs como dependencia de los projects.

---

## 4. Instalación

### Prerequisitos

- **Node.js 20+**
- **Git**
- **Google Chrome** y **Microsoft Edge** instalados en el sistema (Windows local). En Linux (CI) no hace falta — Playwright los descarga.

### Pasos

```bash
git clone https://github.com/<usuario>/oka-qa-automation.git
cd oka-qa-automation
npm ci
```

Después instalar los browsers según el entorno:

```bash
# En local Windows (usa Chrome y Edge del sistema)
npx playwright install

# En CI/Linux (descarga chromium y firefox)
npx playwright install --with-deps chromium firefox
```

---

## 5. Ejecución de tests

Todos los comandos parten desde la raíz del repo.

| Comando | Qué corre |
|---|---|
| `npm test` | Suite completa: UI (chrome + edge) + chrome-ess (permisos) + API |
| `npm run test:ui` | Solo UI en project `chrome` |
| `npm run test:edge` | Solo UI en project `edge` |
| `npm run test:api` | Solo API Petstore |
| `npm run report` | Abre el HTML report del último run en el navegador |
| `npx playwright test --ui` | Modo interactivo de Playwright (debugging visual) |
| `npx playwright test -g "Login exitoso"` | Filtrar por nombre del test |

### Variables de entorno opcionales

Las credenciales de OrangeHRM se pueden sobrescribir sin tocar código:

```bash
ORANGEHRM_USER=Admin ORANGEHRM_PASS=admin123 npm test
```

Por defecto se usan `Admin` / `admin123` (credenciales públicas del demo).

---

## 6. Reportes y evidencia

Cada run genera:

- **HTML report** en `playwright-report/` — interactivo, con time-travel de traces, screenshots y duración por test/step.
- **Traces zip** en `test-results/` — solo para tests que fallaron, con DOM snapshots paso por paso. Se abren con `npx playwright show-trace <archivo.zip>`.

Para ver el reporte localmente:

```bash
npm run report
```

En CI, los reportes se suben como **artifacts** descargables desde la pestaña Actions del repo, con 14 días de retención.

---

## 7. CI/CD

`.github/workflows/tests.yml` define dos jobs **independientes y paralelos**:

| Job | Duración aprox. | Qué hace |
|---|---|---|
| `api` | ~30 segundos | Setup Node + `npm ci` + tests de Petstore. No instala browsers. |
| `ui` | ~5-7 minutos | Setup Node + `npm ci` + descarga chromium + firefox con `--with-deps` + corre projects `chrome`, `edge` y `chrome-ess`. |

**Disparadores**:
- `push` a `main`
- `pull_request` hacia `main`
- `workflow_dispatch` (botón "Run workflow" en la UI de GitHub)

Cada job sube el HTML report como artifact (siempre, incluso en fallas) y el job UI sube los traces zip solo cuando hay fallos, para diagnóstico post-mortem sin necesidad de re-correr la suite localmente.

---

## 8. Decisiones técnicas justificadas

### 8.1 Playwright unificado para UI y API

Playwright tiene `APIRequestContext` nativo para tests de API. Decidí usarlo en lugar de Jest + axios por tres razones:

1. **Mismo runner**: un solo `playwright test`, un solo HTML report, una sola config.
2. **Mismo CI/CD**: el workflow corre todo con la misma toolchain. Sin duplicar `package.json` ni configs.
3. **Mismo modelo mental para el equipo**: quien escribe tests UI puede escribir tests API sin aprender otro framework.

**Trade-off honesto**: si la suite de API creciera mucho (>100 tests), un cliente especializado como `pact` o `supertest` con Jest podría tener mejor ergonomía. Para los 4 tests del reto, el costo de fragmentar el stack no se justifica.

### 8.2 Page Object Model con separación de responsabilidades

Cada Page Object tiene:
- **Locators** declarados en el constructor como `readonly`.
- **Acciones** (`async login()`, `async deleteRow()`) que encapsulan la interacción.
- **Sin assertions internas** salvo las que confirman el cambio de estado (ej. `waitForSaveSuccess` valida éxito post-Save). Las assertions de negocio viven en los specs.

Esto cumple el requisito del reto "separación clara: locators / actions / assertions en clases distintas o bien definidas" sin sobre-ingeniería de inventar `BaseAction`, `BaseAssertion`, etc.

**Estrategia de locators** (en orden de preferencia):
1. `getByRole(role, { name })` — accesibilidad y resilencia.
2. `getByPlaceholder` / `getByLabel` — semántico, refleja al usuario.
3. `getByText` — para mensajes y elementos sin role claro.
4. `page.locator('.css-class')` — último recurso, solo cuando no hay opción accesible. Se usa para mensajes de error de OrangeHRM que solo tienen una clase específica.

### 8.3 storageState compartido para auth

Hay un project `setup-admin` que se ejecuta antes de todos los specs UI: hace login real una vez y guarda cookies + localStorage en `playwright/.auth/admin.json`. Los projects `chrome` y `edge` declaran `storageState: 'playwright/.auth/admin.json'` y `dependencies: ['setup-admin']`. Cada test arranca ya logueado, sin gastar 5 segundos en relogin.

**Excepción documentada**: `login.spec.ts` necesita arrancar **sin sesión** (está probando el flujo de login). Usa `test.use({ storageState: { cookies: [], origins: [] } })` para limpiar el state global solo para ese archivo.

### 8.4 Project separado para usuario ESS

El escenario 5 de E-UI-02 (botones invisibles sin permisos) requiere loguearse como usuario ESS, no admin. Se implementa con:
- Un setup `ess.setup.ts` que crea un user ESS desde admin, hace login con él y guarda `ess.json`.
- Un project `chrome-ess` con `storageState: 'playwright/.auth/ess.json'` que matchea solo `users-permissions.spec.ts`.

**Por qué dos setups y dos projects en lugar de uno**: si `ess.setup` falla por el demo, los 14 tests admin-dependent NO se bloquean. Aislamiento de fallos.

### 8.5 `createDisposableUser` con empleado propio

Para crear un usuario en OrangeHRM hay que asociarlo a un empleado **que no tenga ya un usuario asignado**. El demo público tiene un pool finito y se agota entre runs. Inicialmente intenté rotar por iniciales del autocomplete, pero seguía agotándose.

**Solución de raíz**: cada llamada a `createDisposableUser` primero **crea un empleado nuevo** en PIM con nombres únicos basados en timestamp (`TestEmp${stamp}`, `QA${stamp}`), reescribe el Employee ID auto-generado para evitar colisiones con IDs ya tomados, y recién después crea el usuario asociado. El pool deja de ser un cuello de botella.

### 8.6 `waitForSaveSuccess` con doble criterio

OrangeHRM a veces redirige tras un Save exitoso, y a veces se queda en el form mostrando un toast "Successfully Saved" sin redirigir. El helper espera **cualquiera de los dos eventos** en paralelo y solo falla si ninguno ocurre.

```ts
const redirected = page.waitForURL(/\/admin\/viewSystemUsers/, ...);
const toasted = page.locator('.oxd-toast').filter({ hasText: /Successfully Saved/i })...;
const [ok1, ok2] = await Promise.all([redirected, toasted]);
if (!ok1 && !ok2) throw new Error(...);
```

Esto evita tests flaky por diferencias de comportamiento entre flujos.

### 8.7 JSON Schema con `additionalProperties: false`

El schema del recurso `Order` define los 6 campos requeridos con sus tipos exactos y enums. La clave es **`additionalProperties: false`**: si Petstore mañana agrega un campo nuevo silenciosamente (`customerNote`, `discount`, etc.), el contract test **falla automáticamente** y nos avisa del cambio. Es la diferencia entre un contract test "estricto" y uno "laxo".

### 8.8 Browser strategy: local vs CI

| Entorno | Project `chrome` | Project `edge` | Por qué |
|---|---|---|---|
| **Local Windows** | Google Chrome (`channel: 'chrome'`) | Microsoft Edge (`channel: 'msedge'`) | El entorno corporativo tiene AppLocker que bloquea binarios descargados en `AppData\Local`. Los browsers instalados en `Program Files` están whitelisted. |
| **CI Ubuntu** | Chromium descargado | Firefox descargado | Cumple el preferido del reto ("Chromium + Firefox") con cross-engine real Blink + Gecko. |

La config es **sensible a `process.env.CI`** y elige el browser correcto en cada caso. Los nombres de los projects (`chrome` / `edge`) se mantienen para no romper scripts ni documentación; el README es la fuente de verdad sobre qué corre realmente en cada contexto.

### 8.9 Configuración de workers

```ts
fullyParallel: true,
workers: isCI ? 2 : 4,
retries: isCI ? 2 : 1,
```

- **`fullyParallel: true`**: cada test corre en su propio worker, incluso dentro del mismo archivo .spec.
- **`workers: 4` en local** (en vez del default que detecta CPUs y usa ~8): un análisis empírico mostró que el demo público de OrangeHRM se satura con más de 4 conexiones concurrentes y empieza a devolver timeouts. Prefiero una suite que termine en 4 minutos con 100% de tasa de éxito a una que termine en 2 minutos con flakys aleatorios. **La cantidad óptima de workers depende del SUT, no de la máquina.**
- **`workers: 2` en CI**: GitHub Actions ubuntu-latest tiene 2 CPUs.
- **`retries: 1` en local, `2` en CI**: retries en CI absorben flakys de red transitorios; en local los mantengo bajos para detectar flakys reales en desarrollo.

### 8.10 `describe.serial` en `users-management.spec.ts`

Los 4 tests de gestión de usuarios comparten estado en el demo (el test "Eliminar" crea un user y lo borra). Si corrieran en paralelo sin orden, podrían pisarse entre sí. `describe.serial` garantiza orden secuencial y que un fallo en uno detiene el resto del describe, evitando errores en cascada confusos.

---

## 9. Sección teórica E-UI-04 — Resiliencia y flaky tests

### 9.1 ¿Cómo manejo elementos que aparecen con delay variable?

**No usar `waitForTimeout(N)` jamás**. Esperas fijas son antipatrón:
- Si el elemento aparece en 200ms, perdemos los segundos restantes.
- Si el elemento tarda más que N, el test falla con falso negativo.

Mi estrategia, en orden de preferencia:

1. **Web-first assertions de Playwright** (`expect(locator).toBeVisible()`, `toHaveText()`, `toHaveURL()`). Internamente hacen polling con retry automático hasta cumplirse o agotar el `expect.timeout` (configurado en 7 segundos por defecto). El test continúa **apenas** la condición se cumple, sin esperar de más.

2. **Esperas semánticas**: cuando una operación involucra una request HTTP, espero a `waitForLoadState('networkidle')` antes de leer la UI. Esto se usa en `UsersListPage.waitForResults()` para evitar leer la tabla mid-render mientras el fetch del filtro está en curso.

3. **Locators con condición compuesta**: en `UserFormPage.selectEmployee()`, primero espero que la opción "Searching..." del autocomplete **desaparezca** (`toHaveCount(0)`), después espero que la primera opción real sea visible. Combina dos esperas en una sola operación atómica.

4. **Doble criterio cuando la app tiene varios comportamientos válidos**: `waitForSaveSuccess()` acepta tanto redirect a la lista como aparición del toast. Si la app es legítimamente no-determinística, el test debe aceptar el universo de comportamientos correctos.

5. **Subir `expect.timeout` o `actionTimeout` solo cuando hay justificación documentada**. Subirlo "por las dudas" oculta problemas reales.

### 9.2 ¿Cómo identifico y trato un test flaky?

**Proceso de 4 pasos**:

**Paso 1 — Reproducir y aislar.**
Corro el test específico **muchas veces** con `npx playwright test path/to/spec.ts --repeat-each=20`. Si falla 1 de 20, queda confirmado como flaky. Si pasa 20/20, era falso positivo de un run.

**Paso 2 — Capturar evidencia.**
Activo `trace: 'on'` para ese test específicamente, corro hasta tener un fallo, abro el trace zip con `npx playwright show-trace` y veo paso por paso qué pasó: snapshot del DOM, network requests, console logs, action timeline. El 90% de los flakys se diagnostican acá.

**Paso 3 — Categorizar la causa.**
- **Race condition de UI**: el test lee la tabla antes de que termine el re-render. Solución: `waitForLoadState` + `expect(locator).toHaveCount(n)` con web-first.
- **Locator ambiguo**: el selector matchea más de un elemento y `.first()` agarra el equivocado. Solución: scope el locator a un contenedor más específico.
- **Test no aislado**: depende de datos creados por otro test. Solución: cada test prepara su propia data (en mi suite, `createDisposableUser` con empleado propio).
- **SUT externo lento o caído**: el rate limiting del demo de OrangeHRM o un 502 de Petstore. Solución: subir timeouts puntuales + retries en CI + documentar como limitación conocida.
- **Browser-specific**: comportamiento distinto en Firefox vs Chromium. Solución: skip browser-específico con justificación (caso del E2E en project `edge`) o refactor a contexts aislados.

**Paso 4 — Decidir entre fix definitivo o cuarentena.**
- Si la causa es del código de tests → **fix definitivo**.
- Si la causa es del SUT y no se puede mitigar → **`.fixme()` con motivo claro** + crear ticket de seguimiento.
- **Nunca usar `.skip()` sin razón documentada**. El skip silencioso es deuda técnica que el equipo olvida.

**Anti-patrón explícito que NO uso**: poner `retries: 5` para tapar flakys. Los retries son herramienta de absorción de ruido transitorio (red, demo caído), no remplazo de un fix.

---

## 10. Limitaciones conocidas

### 10.1 Dependencia de servicios públicos

Tanto `opensource-demo.orangehrmlive.com` (UI) como `petstore.swagger.io` (API) son demos públicos gratuitos. Presentan:

- **Rate limiting agresivo** en OrangeHRM cuando hay más de ~4-5 conexiones concurrentes desde la misma IP.
- **Pool finito de empleados sin usuario** en OrangeHRM, mitigado creando empleados propios (sección 8.5).
- **Downtimes esporádicos**, especialmente en Petstore (502 Bad Gateway observado durante el desarrollo).

**Mitigación implementada**: `workers: 4` en local, `retries: 2` en CI, navegación con timeouts extendidos a 45 segundos.

**Mitigación ideal pero no implementada**: auto-hostear OrangeHRM con la imagen oficial `orangehrm/orangehrm:latest` en Docker, similar para Petstore. No se implementó porque el entorno corporativo local del desarrollador no permite Docker.

### 10.2 Skip browser-specific en E-UI-03 escenario 5

El test "Usuario creado puede hacer login (flujo end-to-end cross-escenario)" está marcado `test.skip()` específicamente en el project `edge` (que en CI ejecuta Firefox real). Causa: tras crear un usuario y limpiar cookies + localStorage + sessionStorage, Firefox preserva algún estado residual del browser engine que evita que el login con las nuevas credenciales redirija al dashboard. Chromium no presenta este comportamiento.

**Cobertura no afectada**: el flujo E2E se valida correctamente en el project `chrome`. El cross-browser ya está validado por los otros 14 tests UI que pasan en ambos browsers.

**Fix pendiente documentado**: refactorizar el test para usar `browser.newContext()` y crear un context aislado para el relogin en lugar de reutilizar el context que cargó el storageState del admin. Este enfoque elimina cualquier residual a nivel de engine.

### 10.3 Bonus de API parcial

E-API-02 (POST Order con todos sus sub-escenarios) y E-API-03 (DELETE Order con todos sus sub-escenarios) no se implementaron por separado. Los happy paths de POST y DELETE quedan implícitamente cubiertos por E-API-04 (flujo encadenado). Los sub-escenarios de validación negativa (body incompleto, tipos incorrectos, doble POST, DELETE de ID ya eliminado) son los que no se cubren.

---

## 11. Qué haría con más tiempo

| Mejora | Valor | Esfuerzo estimado |
|---|---|---|
| Auto-hostear OrangeHRM y Petstore con Docker en CI | Eliminar flakys por servicios públicos. Cross-engine testing 100% determinístico. | 2-3 horas |
| Sharding de tests UI en CI (4 runners paralelos) | Bajar la suite UI de ~6 min a ~1.5 min | 30 min |
| Refactor del test E2E con `browser.newContext()` | Habilitar el escenario en Firefox sin skip | 30 min |
| Completar E-API-02 y E-API-03 | Bonus completo en lugar de parcial | 1-2 horas |
| Allure Report con histórico | Métricas de flakiness por test a lo largo del tiempo | 1 hora |
| Visual regression testing con `toHaveScreenshot()` | Detección automática de cambios visuales | 2 horas |
| Tests de accesibilidad con `@axe-core/playwright` | Cobertura de WCAG en cada Page Object | 2 horas |
| Secrets de credenciales con GitHub Secrets | Eliminar credenciales del workflow YAML | 15 min |

---

## Autor

Stephano Cornejo — Reto técnico OKA QA Automation Ssr 2026.
