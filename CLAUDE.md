@AGENTS.md

# Roihin — project rules

E-commerce for customizable stone jewelry (bracelets, necklaces): public landing/storefront
where customers freely customize a product on a 3D model, plus an admin back-office for
product/inventory/order/shipping management.

References for conventions (read these, don't copy blindly — adapt to this project):
- `D:\work\lumyook\renew-mothercharger\mc-backend` — dynamic-form pattern, BFF proxy pattern, i18n setup
- `D:\work\my-project\l-corner-manage` — Prisma schema conventions, RBAC, storage driver, page folder structure

## Tech stack

- Next.js 16 App Router, React 19, TypeScript 5 strict (no `any`)
- PostgreSQL + Prisma 7 (`@prisma/adapter-pg`)
- NextAuth v4.24.15 (pinned — npm's `latest` dist-tag; v5 has been `beta`-only for years and
  was deliberately not used here) — Credentials (staff) + OAuth (customers: Google, Facebook,
  Line — all three ship as built-in `next-auth/providers/*` in v4, verified against the
  installed package; no custom provider config needed)
- Tailwind v4 + shadcn/ui (Base UI primitives) — components under `src/components/ui/` are
  generated via `npx shadcn add`, never hand-edited
- react-hook-form + zod for all forms
- @tanstack/react-query for shop data fetching; zustand for 3D configurator + cart client state
- react-three-fiber + @react-three/drei for the 3D configurator
- next-intl for UI strings
- Vitest for integration tests (order/payment/pricing-critical paths)

## Folder structure

```
src/
├── app/
│   ├── (shop)/[locale]/            # public storefront
│   │   ├── page.tsx                 # landing page
│   │   ├── customize/[productSlug]/ # 3D configurator
│   │   ├── cart/
│   │   └── checkout/
│   ├── (admin)/[locale]/admin/      # staff back-office, RBAC-protected
│   │   │                           # (`/admin` URL prefix — kept distinct from customer-
│   │   │                           # facing paths like a future customer login/dashboard)
│   │   ├── login/
│   │   ├── dashboard/
│   │   ├── orders/{list,[id]}/
│   │   ├── products/{list,add,edit/[id]}/
│   │   ├── inventory/
│   │   └── settings/{roles,users,promotions}/
│   └── api/
│       ├── auth/[...nextauth]/
│       ├── orders/[id]/
│       ├── products/[id]/
│       ├── shipments/[id]/
│       ├── payments/{intents,webhooks}/
│       └── media/upload/
├── components/
│   ├── ui/                          # shadcn primitives — do not hand-edit
│   ├── form/
│   │   ├── fields/                  # one wrapper component per field type (see Forms below)
│   │   └── field-registry.tsx
│   ├── three/                       # 3D configurator scene + controls
│   │   └── controls/{ColorSwatchPicker,SizeSlider,BeadSelector}.tsx
│   └── pages/<entity>/{list,form,detail,other}/   # admin CRUD, per-entity (see Pages below)
├── lib/
│   ├── prisma.ts
│   ├── permissions.ts               # RBAC guards: requirePermission, requireLive checks
│   ├── storage/{types.ts,local-driver.ts,r2-driver.ts}
│   ├── orders/create-order.ts       # business logic, kept out of route handlers
│   ├── pricing/calculate-price.ts   # base price + option deltas
│   ├── i18n/content.ts              # getLocalizedField + fallback chain
│   └── payments/{driver per provider, reconcile.ts}
├── stores/                          # zustand: useConfiguratorStore, useCartStore
├── hooks/                           # useEntityList, useEntityForm, usePagination, useDebounce, useDisclosure
├── i18n/{routing.ts, navigation.ts, request.ts, locales.ts}
└── types/, constants/
messages/{th,en,zh}/{common,shop,admin,configurator}.json
```

## Reuse existing components/hooks before writing new ones

Before adding a new input, form, or piece of data-fetching logic, check whether an existing
shared component/hook already covers it.

- **Never a raw HTML `<input>`/`<select>`/`<textarea>` anywhere in the app, full stop.** Always
  go through the styled `@/components/ui/*` wrapper (shadcn) at minimum.
- **Any input that's part of a submitted, validated entity form goes through the full
  dynamic-form pipeline** — `useEntityForm` (or a local `useForm` for one-off dialogs) +
  `DynamicFormFields` + `field-registry.tsx`, configured via a `FieldConfig[]` in that entity's
  `form/config.ts` (or `other/config.ts` for nested dialogs). The same `FieldConfig[]` also
  drives the zod schema (`buildDynamicSchema`) — one source of truth for both UI and validation.
  This covers every entity form so far: Products, OptionGroups, Options, checkout shipping
  address.
- **Live-bound controls that aren't part of a submitted form** — list-page search boxes, the
  cart quantity stepper, the order status picker — use the `@/components/ui/*` component
  directly (`Input`, `Select`, ...) bound to local state or a store, **not** wrapped in
  `FieldConfig`/`DynamicFormFields`. There's no `react-hook-form` control to plug in for these
  (no schema, no submit), so forcing them through the entity-form pipeline would be pure
  ceremony. Confirmed this is the actual l-corner-manage convention too — their page-level hooks
  return a separate `filters: { search, ... }` bucket distinct from `form: { control, ... }`,
  meaning search/filter inputs were never routed through their dynamic-form system either.
- List pages use `useEntityList` (fetch + pagination + debounced search + filters) rather than
  a hand-rolled `useEffect` fetch.
- If nothing existing fits, extend the shared component/hook rather than building a
  parallel one-off.

### Field wrapper contract

Every field wrapper in `components/form/fields/` takes the same prop shape and resolves its
own label/placeholder/error text via `useTranslations()` — callers pass a translation key, not
literal text:

```ts
interface FieldProps {
  name: string
  control: Control
  label: string      // translation key
  error?: string
  disabled?: boolean
  required?: boolean
}
```

`field-registry.tsx` maps `FieldConfig.type` → wrapper component. Adding a new field type means
adding one file + one registry entry — never touching existing forms.

3D configurator controls (`components/three/controls/*`) follow the same "one component, one
concern, consistent props" rule but bind to `useConfiguratorStore` (zustand), not
`react-hook-form` — they're real-time, not submit-based.

### Base UI gotchas (shadcn components are Base UI-backed here, not Radix)

Two non-obvious ones hit so far, both easy to reintroduce if you copy a pattern from
Radix-era shadcn docs/muscle memory:

- **`<Select>` needs an `items` prop or `<SelectValue>` shows the raw value, not the label.**
  Base UI's `Select.Value` only renders a matched item's label when the `Root` was given
  `items={[{ value, label }]}` — without it, selecting "Pending payment" displays literally
  `pending_payment`. Both call sites (`components/form/fields/SelectField.tsx` and
  `orders/detail/index.tsx`'s status picker) pass `items` for exactly this reason — don't drop it
  when adding a new `<Select>`.
- **Composing `<Button>` with a link needs `nativeButton={false}`.** Base UI's `Button` assumes
  it's rendering a real `<button>` by default; passing `render={<Link .../>}` without
  `nativeButton={false}` logs a console warning about lost native button semantics. There's no
  `asChild` prop here (that's a Radix/Slot idiom) — composition is via the `render` prop
  everywhere in this component set (see `dialog.tsx`'s close button for another example).

### Page-level hooks: group the return value, don't return it flat

Confirmed against l-corner-manage's actual `list/helper.tsx` files (10+ of them, all identical
shape): a page-level helper hook composes the flat primitives (`useEntityList`, `useEntityForm`,
`useDisclosure`, etc.) but re-buckets them into **namespaced sub-objects** before returning —
never one flat object with everything at the top level. Their convention: `table` (list data +
loading), `filters`, `pagination`, `actions` (create/edit/delete callbacks), `dialog`
(open/editing-item/close), `form` (react-hook-form bindings). For entities managing more than one
dialog (e.g. `products/other/helper.ts`'s `useProductOptionGroups`, which manages both an
OptionGroup dialog and an Option dialog), extend the same idea per-entity:
`groupActions`/`groupDialog`, `optionActions`/`optionDialog`, etc. — grouped by concern, not by
which `useState` call produced it.

## Page folder structure (admin)

Each entity lives under `src/components/pages/<entity>/`, split by view — omit subfolders that
don't apply:

- `list/` — list page (`index.tsx`), its data hook (`helper.tsx`), list-only components
- `form/` — dynamic-form `config.ts` (`FieldConfig[]` + zod schema) always lives here, even
  though the form itself now renders as a dialog (see below) — `list/index.tsx` imports it
- `detail/` — dedicated detail/view route, if the entity has one
- `other/` — the create/edit dialog itself (`<entity>-form-dialog.tsx`), plus anything else:
  standalone modals, secondary dialogs

**CRUD forms default to dialogs, not route pages.** Every entity (Products' own base fields,
Inventory, Roles, Users, Promotions, Shipments) opens its create/edit form as a dialog from
`list/index.tsx` — built on `useEntityFormDialog` (`src/hooks/useEntityFormDialog.ts`) +
`EntityFormDialog` (`src/components/ui/entity-form-dialog.tsx`), which compose the existing
`useEntityForm` + `EntityDialog` + `DynamicFormFields` rather than hand-rolling submit state per
dialog. There are no more standalone `/admin/<entity>/add` or `/edit/[id]` routes for these.
**Exception**: Products' manage page (`/admin/products/edit/[id]`) stays a real route — it hosts
`OptionGroupsManager`/`ProductMediaManager`, both inherently multi-section and already
dialog-composed for their own sub-items, so only the product's *base fields* (name/price/etc.)
get a dialog there too ("แก้ไขข้อมูลพื้นฐาน"), not the whole page.

## i18n (two layers — must stay flexible to add a language without code changes)

1. **UI strings** — next-intl, `[locale]` segment wraps both `(shop)` and `(admin)`. Supported
   locales are read from `src/i18n/locales.ts`, which derives them from
   `NEXT_PUBLIC_LOCALES` (comma-separated env var) — nowhere else hardcodes a locale list.
   Adding a language = add `messages/<locale>/*.json` + update the env var, no logic changes.
2. **Content translated by admins** (product names/descriptions, stone/bead/charm labels) — 
   stored as JSONB `*_i18n` columns (e.g. `name_i18n: { th: "...", en: "..." }`), never a
   column-per-language. Always read through `lib/i18n/content.ts`'s `getLocalizedField(field,
   locale, fallback)`, which falls back: requested locale → default locale → first available
   value. Never read an `*_i18n` field directly.
3. Admin forms for i18n content use a field type (`i18nText`) whose wrapper renders one tab per
   configured locale dynamically — never hardcoded `th`/`en` inputs.

## Database connection & env vars

Local dev Postgres runs via `docker-compose.yml` (`postgres:latest`, port `5436` — chosen to not
clash with other local projects, e.g. l-corner-manage's `5435`).

**After every `prisma migrate dev`, check that the client actually regenerated** — confirmed
twice now (once on the initial migration, once on adding `Order.shippingAddress`) that
`migrate dev` doesn't reliably trigger client generation in this environment, leaving
`src/generated/prisma` stale (new fields missing, `tsc` fails on code that uses them). Run
`npx prisma generate` explicitly if that happens — it's pure codegen, safe to run any time.

Only one env var form exists: `DB_HOST` / `DB_PORT` / `DB_DATABASE` / `DB_USERNAME` /
`DB_PASSWORD` (mirroring l-corner-manage's discrete fields). No separate `DATABASE_URL` var —
both consumers build the connection themselves from these fields:
- `src/lib/prisma.ts` passes them as a config object to `@prisma/adapter-pg`'s `pg.Pool` at
  app runtime.
- `prisma.config.ts` (Prisma CLI config for `migrate`/`db push`/`studio`) composes them into a
  connection string itself (`buildDatabaseUrl()`) rather than reading a pre-built
  `DATABASE_URL` — one source of truth, nothing to keep in sync manually.

### Demo / seed login (`prisma/seed.ts`, run via `npx prisma db seed`)

- **Admin (staff) login**, at `/admin/login`: `admin@roihin.local` / `password123`. Safe to write
  down here — this password is already hardcoded in plaintext in `prisma/seed.ts`, which is
  committed to the repo, so nothing new is exposed by also stating it in this file. Local dev
  only; never reuse this password for a real deployment.
- No demo **customer** account is seeded — customers self-register at `/register` (email +
  password) or via LINE OAuth (see Authentication below; Google/Facebook are currently disabled,
  `ENABLED_OAUTH_PROVIDERS` in `src/constants/auth-providers.ts`).

## Authentication — one NextAuth instance, discriminated by `principal`

Staff (Credentials) and customers (Google/Facebook/Line OAuth) share **one** NextAuth v4
config/route (`src/lib/auth.ts`, `src/app/api/auth/[...nextauth]/route.ts`) — this is
deliberate, not a shortcut. Two separate instances at two different paths was tried and reverted:
**verified against NextAuth v4's own source** (`parseUrl`/`parseProviders` in the installed
package) that both the OAuth `redirect_uri` sent to providers and the internal error-redirect
target are derived from a single global `NEXTAUTH_URL`-parsed basePath, not from whichever route
actually handled the request. A second instance at `/api/customer-auth` would silently send
`redirect_uri=.../api/auth/callback/...` (the *other* instance's path) to Google/Facebook/Line —
breaking OAuth even with valid credentials. This is a hard v4 constraint, confirmed via the
official docs too (custom basePath = set `NEXTAUTH_URL` to the full path, globally, one value for
the whole process) — not something worth re-attempting without switching to v5.

- One `authOptions` with `CredentialsProvider` (staff, authorizes against `StaffUser` + bcrypt)
  and `GoogleProvider`/`FacebookProvider`/`LineProvider` (customers) — all three OAuth providers
  ship built-in as `next-auth/providers/*` in v4.
- `signIn` callback: `credentials` provider → already validated in `authorize()`, just returns
  true. OAuth providers → links/creates a `Customer` + `CustomerAccount` row (matched by
  `provider` + `providerAccountId`, falling back to email match for a new provider on an existing
  customer) and remaps `user.id` to the `Customer.id`.
- `jwt` callback sets `token.principal = "staff" | "customer"` based on which provider signed in,
  and only populates `token.permissions` for `"staff"`.
- **Because staff and customers now share one session cookie**, `src/proxy.ts`'s `/admin/*` guard
  and `src/lib/permissions.ts`'s `hasPermission()` both check `principal === "staff"` explicitly —
  never just "a token exists" — so a customer session can never pass as staff.
- `pages.signIn`/`pages.error` point at the customer-facing `/login` — the staff login form calls
  `signIn("credentials", { redirect: false })` and handles errors inline in JS, so it never hits
  NextAuth's redirect-based error page; only the OAuth flows do.
- `next-auth`'s `Session`/`JWT`/`User` TypeScript augmentation in `src/types/next-auth.d.ts`
  includes `principal` and optional `permissions` — optional because a customer session never has
  the latter.

### Testing customer-gated flows without real OAuth credentials

No real Google/Facebook/Line app credentials exist yet (deferred — see `.env.example`), so a
customer login can't be driven through a real browser OAuth handshake. Verified checkout this way
instead, which is legitimate (same signing mechanism the app already trusts, not a bypass):
1. Upsert a test `Customer` row directly via Prisma.
2. Mint a session JWT with `next-auth/jwt`'s `encode({ token: { id, principal: "customer", ... },
   secret: process.env.NEXTAUTH_SECRET })` — this produces byte-for-byte what the real `jwt`
   callback would have produced after a real OAuth login.
3. Set it as the `next-auth.session-token` cookie in the test browser context (Playwright's
   `context.addCookies()` — `document.cookie` can't do this, the cookie is `httpOnly`).

Gotcha hit while doing this: a standalone script that does `dotenv.config()` then a static
`import { prisma } from "../src/lib/prisma"` loads the env **after** `prisma.ts` already read
`process.env.DB_HOST` etc. at module-eval time (ES module imports are hoisted ahead of the
importing module's own top-level code) — causing `ECONNREFUSED` since the adapter got built with
empty values. Fix: `await import(...)` the prisma-dependent modules dynamically, after the
`dotenv.config()` call, not a static `import`.

## Data model (core entities — flesh out in `prisma/schema.prisma`)

- `Product` — base price, base 3D model (`.glb`) reference, `name_i18n`, `description_i18n`
- `OptionGroup` / `Option` — e.g. "stone type", each `Option` has a price delta, a mesh/material
  reference, and links to `InventoryItem` for stock
- `InventoryItem` — stock per raw material (stone/bead/charm); checked at add-to-cart time, not
  just checkout
- `Order` / `OrderItem` — `OrderItem.customization` (JSON, validated against
  `lib/configurator/schema.ts`) + a rendered snapshot image for admin QC before production
- `OrderStatus` enum enforced at DB level AND app level (defense in depth) — include a
  `pending_review` step before `in_production` given these are handmade/made-to-order
- `Shipment` — courier, tracking number, `ShipmentStatus`
- `Promotion` — discount codes, tied into cart/checkout pricing
- `User` — customer accounts (Google/Facebook/Line OAuth) separate from staff `Role`/
  `UserRole` (permission strings `"resource.action"`, RBAC per l-corner-manage's pattern)
- `SavedDesign` — optional: let a logged-in customer save/reorder a configuration

## Product types — one `Product` table + enum, not separate models per type

`Product.type` is a real Postgres enum (`ProductType { SIMPLE VARIANT CONFIGURATOR }`), a
create-time-only decision surfaced as a 3-card picker in `ProductManageDialog`
(`src/components/pages/products/other/product-manage-dialog.tsx`):

- `SIMPLE` — finished product, no options at all.
- `VARIANT` — has `OptionGroup`s (size/color/etc.), each `Option` may carry an `imageUrl` (a photo
  of that variant).
- `CONFIGURATOR` — has `OptionGroup`s where each `Option` may carry a `modelUrl` (a standalone
  `.glb`), rendered in the 3D configurator in place of the procedural placeholder mesh (see
  `src/components/three/option-model.tsx`).

This was deliberately checked against `l-corner-manage`'s `Product`/`ProductType` model (it faces
the same "different kinds of things, one product concept" question — วัตถุดิบ/ภาชนะ vs. finished
goods) before building it, not designed in isolation:

- l-corner-manage itself consolidated *toward* one `Product` table with a discriminator (removed a
  separate `RawMaterial` model, removed `ProductUnit`) — confirming a single table + discriminator
  is the right shape here too, not a smell to fix.
- Their discriminator is a FK to a `ProductType` *lookup table* (customizable label/icon/sort per
  shop) rather than a real enum — a deliberate trade-off for their multi-tenant needs, and one that
  already caused a real production bug (a stringly-typed value drifted out of sync). Roihin has no
  per-shop customization requirement, so it uses a real Postgres `enum` instead — same
  discriminator pattern, no lookup-table indirection, and the DB itself rejects an invalid value.
- Their actual rule for *when* to split a "product-like" concept into a genuinely separate
  page/model (their `settings/ingredients-and-containers/` vs. `products/`) is how different the
  fields/workflow are (no price/category, feeds a recipe instead of being sold directly) — not how
  many types exist. `SIMPLE`/`VARIANT`/`CONFIGURATOR` share identical base fields and differ only
  in whether `OptionGroupsManager` renders and what media field an `Option` gets, so one
  type-conditional form clears their own bar for "keep it one form."

**If a future need looks like real raw-material/component tracking** (bulk-purchased loose stones/
findings, distinct from the sellable `Option` catalog, with no direct selling price) — *that* is
the signal to split into an l-corner-manage-style separate admin page over a shared table, not
another `ProductType` value.

## Pricing

Single pricing function (`lib/pricing/calculate-price.ts`): `total = product.basePrice +
sum(selectedOption.priceDelta)`. Never compute price ad-hoc in a component or route handler —
always call this function so cart, checkout, and admin order view can't disagree.

## Payments & webhooks

PromptPay QR (and card, if added later) via a driver-per-provider pattern under
`lib/payments/`. Webhook handlers must be idempotent — dedupe on the provider's event/transaction
id before creating or mutating an `Order`, since providers can redeliver the same webhook.

## 3D configurator notes

Verified end-to-end in a real browser (Playwright): renders, reacts to option selection, and
canvas snapshot capture all work in this Next 16 + Turbopack + App Router stack.

- `next.config.ts` needs `transpilePackages: ["three"]` — three.js ships ESM-only and Next
  doesn't transpile it by default (per react-three-fiber's own install docs); without it the
  build fails.
- `react-three-fiber`/`drei` components must be client components, dynamically imported via
  `next/dynamic` with `ssr: false` (`components/three/ConfiguratorCanvas.tsx` does this).
- **Lighting**: this three.js version (0.185) defaults to physically-correct light units — the
  "classic" small intensities (`ambientLight intensity={0.6}`, `directionalLight intensity={1}`)
  render the scene almost black. Needed `ambientLight intensity={1.5}` + two
  `directionalLight`s at `intensity={3}`/`{1.5}` from opposite sides to actually see the model.
  If a future revisit still looks too dark/bright, check this first before assuming a scene-graph
  bug.
- **Canvas snapshot**: `<Canvas gl={{ preserveDrawingBuffer: true }}>` is required or
  `canvas.toDataURL()` can return a blank image — the WebGL buffer clears before you can read it
  otherwise. Confirmed via `onCreated={(state) => onCanvasReady?.(state.gl.domElement)}` passing
  the real canvas element up to the page, which then calls `.toDataURL("image/png")` — this is
  the mechanism to reuse for the add-to-cart order snapshot once checkout exists.
- **Current renderer is a procedural placeholder, not real `.glb` loading yet**:
  `components/three/BraceletScene.tsx` renders a ring of instanced bead spheres colored via
  `lib/color.ts`'s `stringToColor()` (deterministic hash of the selected `Option.meshRef`/id) —
  chosen because no real designer-provided `.glb` with per-option mesh/material variants exists
  yet, and stone/bead bracelets are a genuinely reasonable case for a fully parametric render
  rather than mesh-swapping. When real `.glb` assets with named mesh slots exist, swap this for
  drei's `useGLTF(modelUrl)` + toggling visibility/material by `meshRef` — the `Option.meshRef`
  field and upload pipeline are already in place for that.
- Provide a static-image fallback for devices that can't/shouldn't run WebGL smoothly (low-end
  mobile is the majority of this market's traffic) — `ConfiguratorCanvas` checks
  `isWebglSupported()` and falls back to the product's `coverImageUrl`.
- `.glb` assets served from CDN with long-lived cache headers (once on R2 — see Storage below).
- On add-to-cart, snapshot the canvas and store it with the order for admin QC (mechanism proven,
  not yet wired to an actual `Order` since cart/checkout don't exist yet).

## Storage

Pluggable `StorageDriver` interface (`src/lib/storage/types.ts`) with `LocalStorageDriver`
(saves to `public/uploads`, dev only) and `R2StorageDriver` (Cloudflare R2 via
`@aws-sdk/client-s3` — R2 is S3-API-compatible) implementations, selected by
`getStorageDriver()` reading the `STORAGE_DRIVER` env var (`local` | `r2`, see
`src/constants/storage-drivers.ts`). Used for product images and `.glb` assets alike, both
uploaded through `POST /api/media/upload`.

**Validation lives in the upload route, not the drivers**, and never trusts the original
filename: images are validated by MIME type (`image/png|jpeg|webp`), `.glb` by extension (browsers
don't reliably set a MIME type for it — often just `application/octet-stream`), with separate
size caps (5MB images / 20MB models). The stored key is always a fresh `randomUUID()` + an
allow-listed extension — the client's original filename never touches the filesystem/object key,
so there's no path-traversal surface to sanitize in the first place.

The `image`/`file` dynamic-form field types (`components/form/fields/FileField.tsx`) upload
immediately on file selection and store the returned URL string as the field's value — same
shape as a plain text field to the rest of the form/schema.

## SEO & compliance

- Shop pages (`(shop)/[locale]/**`) need per-page metadata, OG tags, and JSON-LD `Product`
  structured data — this is the one genuinely public-facing surface in the project (unlike the
  two reference projects, which are internal-only), so don't skip it.
- Customer data (address, phone) handling must follow PDPA — define retention/consent before
  building the checkout form, not after.
- Order/shipping status notifications go out via LINE OA in addition to email, given the market.

## Naming & lint

- **Components `kebab-case.tsx` — no exceptions, including files that export a component named
  in PascalCase** (the file name and the exported identifier are independent; only the file name
  is kebab-case). Verified against mc-backend's actual `dynamic-form/` directory
  (`dynamic-form-modal.tsx`, `field-registry.tsx` — kebab-case throughout, even though
  `dynamic-form-modal.tsx` exports a `DynamicFormModal` component) — confirms this project's own
  stated rule, not a new one. Caught and fixed a real drift from this rule
  (2026-08-01): `DynamicFormFields.tsx`, `TextField.tsx`/`NumberField.tsx`/etc. under
  `form/fields/`, `OptionDialog.tsx`/`OptionGroupDialog.tsx`/`OptionGroupsManager.tsx`,
  `BraceletScene.tsx`/`ConfiguratorCanvas.tsx` had all drifted to PascalCase filenames — renamed
  to kebab-case, only import *paths* changed, exported identifiers stayed PascalCase. Exception:
  `components/ui/*` stays exactly as `npx shadcn add` generates it (already kebab-case) — don't
  rename those regardless.
- Helper hook files (`.../helper.ts`) are `.ts`, never `.tsx` — none of them return JSX (the
  page's `index.tsx` does that), so `.tsx` was also a drift caught in the same pass
  (`products/list`, `products/form`, `orders/list` had wrongly been `.tsx`).
- hooks `camelCase.ts`, services `camelCase.service.ts`, types `PascalCase`, constants
  `UPPER_SNAKE_CASE`.
- ESLint = `eslint-config-next` (core-web-vitals + typescript), flat config.
- `tsconfig` strict: true — no `any`.
- `react-hooks/set-state-in-effect` is downgraded to `warn` in `eslint.config.mjs` — the
  fetch-on-mount idiom used by `useEntityList`/similar hooks synchronously sets loading/error
  state at the top of an effect by design (mirrors l-corner-manage's identical override); it's
  not a bug the rule needs to block on.
- **Fixed/unique-key values never as raw string literals.** Anything with a known, fixed set
  of keys (permission strings, OAuth provider names, storage driver names, etc.) gets a single
  `const X = { ... } as const` object in `src/constants/*.ts` (+ derived type), imported
  everywhere it's used. DB-level fixed sets (order/shipment status) use Prisma `enum` blocks
  instead — that's the DB-level equivalent, nothing extra needed there. Mirrors the
  `ROLE`/`ADMIN_ROLES` pattern in `mc-backend/src/constants/roles.ts`.

## Git workflow

Confirmed against a real push + PR (`feature/product-manage-dialog` → `develop`,
[#1](https://github.com/WorapongWonglamduan/roihin/pull/1)) — this is the actual process, not
just a stated convention:

- `main` — production.
- `develop` — integration branch; feature branches (`feature/<name>`/`fix/<name>`) branch off
  `develop` and PR back into it.
- `develop` → `main` is its own PR when ready to ship.
- Write PR titles/descriptions in Thai.
- `develop` didn't exist on `origin` until the first PR needed it as a base — earlier
  "`Merge X into develop`" commits in the log were local merges, never pushed. Both `develop`
  and each feature/fix branch now need `git push -u origin <branch>` before `gh pr create` can
  target them; a feature branch merged locally-only won't have a PR to point to.
- One commit per feature/fix branch (`feat: ...`/`fix: ...`, imperative summary + a body
  explaining *why*, not what — see recent log for the established tone), left for GitHub to
  squash/merge into `develop` via the PR rather than merging locally first.
- `gh pr create --base develop --head <branch> --title "..." --body "..."` — title and body in
  Thai; body follows the Summary + Test plan shape (see PR #1).
