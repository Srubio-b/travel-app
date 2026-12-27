# AGENTS.md — L&A Viajes y Aventuras

## Propósito de la Aplicación

Plataforma web para la agencia de turismo "L&A Viajes y Aventuras" que resuelve dos problemas de negocio:

1. Baja presencia en redes sociales y motores de búsqueda (se requiere fuerte SEO).
2. Falta de un catálogo digital claro y atractivo de planes turísticos (nacionales e internacionales).

La conversión NO se realiza en línea (no hay pagos ni checkout). El objetivo es que el visitante contacte
al negocio vía WhatsApp. La plataforma debe soportar además:

- Panel de administrador con autenticación para gestionar (crear, editar, eliminar) destinos, paquetes y planes.
- Panel de cliente autenticado con un "recap" histórico de viajes realizados.
- Sistema de referidos automatizado vía WhatsApp mediante links únicos por cliente (fase próxima).
- Chatbot con IA para automatizar la atención por WhatsApp (fase futura, no en el MVP).

## Roles del Sistema

- **Visitante público**: explora catálogo, filtra por nacional/internacional, contacta vía WhatsApp.
- **Cliente registrado**: inicia sesión y ve su panel personal con historial de viajes.
- **Administrador**: inicia sesión y gestiona todo el contenido del sitio (CRUD completo).

## Stack Tecnológico Oficial

| Capa          | Tecnología                                       | Hosting        |
| ------------- | ------------------------------------------------ | -------------- |
| Frontend      | Next.js 16.5.3 (App Router, TypeScript strict)   | Vercel         |
| Backend       | Next.js API Routes + Server Actions (full-stack) | Vercel         |
| Base de datos | Supabase PostgreSQL                              | Supabase Cloud |
| Autenticación | Supabase Auth (roles: admin, cliente)            | Supabase Cloud |
| Estilos       | Tailwind CSS v4                                  | —              |
| i18n          | next-intl (es/en)                                | —              |
| Paquetería    | pnpm                                             | —              |

### Decisiones clave

- **Full-stack Next.js**: TypeScript de punta a punta, sin backend separado. Server Actions reemplazan API Routes para mutaciones.
- **Clean Architecture**: `domain/`, `application/`, `infrastructure/` separados para facilitar futura extracción.
- **Supabase SSR**: `@supabase/ssr` con `createServerClient` para Server Components y `createBrowserClient` para clientes.
- **Proyecto Supabase**: `yqrqebfflyhqmonjaiwg`

## Funcionalidad Implementada ✅

### Catálogo Público y Experiencia Editorial

- Landing pages de paquetes con SEO dinámico, JSON-LD (Product, TravelAgency, LocalBusiness) y OpenGraph dinámico
- Páginas de destino con hero editorial y paquetes relacionados
- Guías editoriales de viaje (`/guias` y `/guias/[slug]`) con lectura estimada y paquetes relacionados
- Páginas legales (`/legal/privacidad`, `/legal/terminos`) y vista de reserva (`/reservar/[code]`)
- Filtro por nacional/internacional, destino, etiquetas y búsqueda
- Sitemap dinámico con hreflang (incluyendo paquetes, destinos y guías)
- Transiciones suaves con View Transitions (`220ms`) y coreografía de entrada con GSAP (`PageEntrance`, `RevealOnScroll`, `SmoothScrollProvider`)
- Botón de contacto WhatsApp por paquete con tracking en `/api/analytics/whatsapp`
- 404 personalizada + SkipLink de accesibilidad

### Autenticación y Roles

- Registro, login y recuperación/cambio de contraseña con Supabase Auth
- Proxy/Middleware de Next.js 16 (`proxy.ts`) para protección de rutas (admin, cliente, público) e i18n
- Row Level Security (RLS) en Supabase
- Server Actions con `requireAdmin()` + `createAdminClient()` para operaciones seguras

### Panel de Administración

- Dashboard inicial y sidebar con navegación y resaltado de ruta activa
- CRUD completo de **Destinos** (crear, listar con búsqueda ILIKE, editar, soft-delete)
- CRUD completo de **Paquetes** (galería de imágenes, multi-destino, itinerario día a día, salidas programadas, publish/draft toggle, soft-delete)
- CRUD completo de **Guías**, **Proveedores**, **Reservas** (con abonos manuales/Wompi) y **Viajes de clientes**
- Módulo de **Analítica** de clics hacia WhatsApp
- Componentes compartidos: AdminTable, AdminFormLayout, ImageUploader, ConfirmDialog

### Panel de Cliente

- Página de perfil con formulario y avatar

### i18n

- Traducciones completas es/en para todo el admin, auth y catálogo

## Fuera de alcance del MVP

- Automatización de referidos vía WhatsApp Business Cloud API + n8n
- Chatbot con IA para atención en WhatsApp
- Pagos en línea
- Autenticación social (Google, GitHub)

## Buenas Prácticas

1. **TypeScript strict** en todo el proyecto
2. **Clean Architecture + SOLID**: dominio puro, casos de uso, infraestructura
3. **Mobile-first responsive** (>30% tráfico móvil esperado)
4. **SEO técnico**: metadatos dinámicos, schema.org, sitemap.xml, Core Web Vitals
5. **RLS en Supabase**: separar datos admin/cliente por políticas de seguridad
6. **Soft-delete** con `deleted_at` para entidades del admin
7. **Server Actions seguras**: siempre `requireAdmin()` antes de cualquier operación
8. **CSS Tokens**: usar `--color-*` variables, no colores hardcodeados de Tailwind
9. **i18n**: `getTranslations()` en Server Components, labels props en Client Components
10. **Conventional commits**: `feat(scope): descripción`

## Estructura del Repositorio

```
travel-app/
├── app/
│   ├── [locale]/           # Rutas i18n
│   │   ├── admin/          # Panel admin (analitica/, destinos/, guias/, paquetes/, proveedores/, reservas/, viajes/)
│   │   ├── auth/           # Login, Register, Forgot/Reset Password
│   │   ├── destinos/       # Catálogo público de destinos y [slug]
│   │   ├── guias/          # Guías editoriales de viaje y [slug]
│   │   ├── legal/          # Privacidad y términos
│   │   ├── mi-cuenta/      # Perfil e historial de viajes del cliente
│   │   ├── paquetes/       # Catálogo público de paquetes y [slug]
│   │   └── reservar/       # Seguimiento y pago de reservas ([code])
│   ├── actions/            # Server Actions (admin/, auth.ts)
│   └── api/                # Route Handlers (analytics/, bookings/, payments/, webhooks/)
├── components/
│   ├── admin/              # Admin CRUD components (destinos/, guias/, paquetes/, proveedores/, reservas/, viajes/, ui/)
│   ├── booking/            # Componentes de reserva y checkout
│   ├── catalog/            # Público: PackageCard, PackageFilter, PackageGallery, etc.
│   ├── destinations/       # Catálogo y hero de destinos
│   ├── home/               # Hero editorial, marquee, globo 3D, stack, FAQ
│   ├── layout/             # Header, Footer, AdminSidebar, UserMenu, PublicLayout
│   ├── shared/             # Logo, PageEntrance, RevealOnScroll, SmoothScrollProvider, etc.
│   └── transitions/        # PageTransition (View Transitions)
├── lib/
│   ├── auth/               # Auth utilities
│   ├── config/             # Site, editorial-photos, images, tags
│   ├── payments/           # Cálculos, fulfillment, Wompi y recibos
│   ├── supabase/           # Clientes SSR, admin, storage, queries
│   ├── utils/              # Slugify, formatters
│   └── validation/         # Esquemas Zod
├── messages/               # next-intl translations (es.json, en.json)
├── proxy.ts                # Middleware de Next.js 16 (i18n + protección /admin)
├── supabase/migrations/    # Migraciones SQL
└── types/                  # TypeScript types globales
```

## Convenciones de Código

### Server Actions (admin)

```typescript
export async function createAlgo(formData: FormData) {
  const { user } = await requireAdmin(); // 1. Verificar rol admin
  const adminDb = createAdminClient(); // 2. Cliente con service_role
  // ... validar, insertar, revalidar
  revalidatePath("/admin/algo");
  return { success: true };
}
```

### Componentes Client con i18n

```typescript
// Server Component pasa labels como props
<DestinoMultiSelect
  placeholder={t('admin.paquetes.destinos.placeholder')}
  selectedLabel={t('admin.paquetes.destinos.selected', { count: selected.length })}
/>

// Client Component recibe labels como props (NO usa getTranslations directo)
```

## PRs Existentes (GitHub)

| PR                                                                      | Branch                                        | Estado                                      |
| ----------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------- |
| [#1](https://github.com/Srubio-b/travel-app/pull/1) feat/admin-infra    | `feat/admin-infra` → `master`                 | Mergeado en `master`                        |
| [#2](https://github.com/Srubio-b/travel-app/pull/2) feat/admin-destinos | `feat/admin-destinos` → `feat/admin-infra`    | Cerrado; contenido ya integrado en `master` |
| [#3](https://github.com/Srubio-b/travel-app/pull/3) feat/admin-paquetes | `feat/admin-paquetes` → `feat/admin-destinos` | Cerrado; contenido ya integrado en `master` |

## Comandos de verificación

| Comando                             | Uso                               |
| ----------------------------------- | --------------------------------- |
| `pnpm lint`                         | ESLint (debe quedar en 0 errores) |
| `pnpm typecheck`                    | `tsc --noEmit`                    |
| `pnpm build`                        | Build de producción               |
| `pnpm format` / `pnpm format:check` | Prettier                          |

## Notas para Agentes de IA

- Leer este archivo al inicio de cada sesión de desarrollo.
- Las skills de IA están en `.agents/skills/` (local, no en el repo). Instalar con `npx skills add <skill>`.
- No implementar pagos, auth social ni chatbot WhatsApp en esta fase MVP.
- Antes de modificar Server Actions del admin, verificar que llamen a `requireAdmin()`.
- Los componentes Client que muestran texto i18n deben recibir labels como props desde el Server Component padre.
- Priorizar SEO y velocidad de carga como requisitos no funcionales de primer nivel.

## Enlaces Útiles

- **GitHub**: https://github.com/Srubio-b/travel-app
- **Supabase**: https://supabase.com/dashboard/project/yqrqebfflyhqmonjaiwg
- **Vercel**: Pendiente de deploy

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
