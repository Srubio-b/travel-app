---
name: L&A Viajes y Aventuras
description: Atlas Contemporáneo — plataforma de viajes contemporánea con paleta Coastal Deep & Sunlit Mineral, Bricolage Grotesque + Manrope y conversión directa vía WhatsApp.
colors:
  primary: "oklch(0.43 0.085 190)"
  primary-deep: "oklch(0.34 0.075 190)"
  primary-subtle: "oklch(0.94 0.025 188)"
  primary-foreground: "oklch(0.99 0.004 180)"
  accent: "oklch(0.65 0.145 55)"
  accent-subtle: "oklch(0.96 0.03 65)"
  accent-foreground: "oklch(0.28 0.07 45)"
  bg: "oklch(0.98 0.004 180)"
  fg: "oklch(0.19 0.02 205)"
  surface: "oklch(1 0 0)"
  surface-subtle: "oklch(0.95 0.008 180)"
  border: "oklch(0.89 0.01 185)"
  muted: "oklch(0.47 0.015 200)"
  muted-foreground: "oklch(0.44 0.015 200)"
  destructive: "oklch(0.55 0.19 25)"
  success: "oklch(0.47 0.14 152)"
typography:
  display:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 5.5vw, 4.75rem)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.875rem, 3.5vw, 3rem)"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.7
  label:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
rounded:
  input: "12px"
  button: "12px"
  card: "16px"
  spotlight: "24px"
  pill: "9999px"
---

# Design System: L&A Viajes y Aventuras — Atlas Contemporáneo

## Overview

**Creative North Star: "Atlas Contemporáneo"**

Plataforma de viajes moderna inspirada en la claridad de productos digitales líderes en hospitalidad y turismo contemporáneo: fotografía inmersiva, arquitectura de búsqueda directa en portada, jerarquía asimétrica en catálogo y destinos, y conversión cálida vía WhatsApp sin fricción.

## Colors — Coastal Deep & Sunlit Mineral

Todos los contrastes cumplen WCAG AA (≥ 4.5:1 texto normal, ≥ 3:1 texto grande) en modo claro y oscuro.

### Light Mode (`:root`)

- **Primary (Deep Ocean Teal):** `oklch(0.43 0.085 190)` — acciones principales, enlaces activos, iconografía de marca.
- **Primary Deep:** `oklch(0.34 0.075 190)` — estados hover/pressed.
- **Primary Subtle:** `oklch(0.94 0.025 188)` — chips de alcance nacional, badges de sección, fondos de iconos.
- **Accent (Golden-Hour Amber):** `oklch(0.65 0.145 55)` / **Subtle:** `oklch(0.96 0.03 65)` — badges internacionales y destacados.
- **Background (`--bg`):** `oklch(0.98 0.004 180)` — alabastro mineral luminoso.
- **Foreground (`--fg`):** `oklch(0.19 0.02 205)` — tinta oceánica profunda.
- **Surface (`--surface`):** `oklch(1 0 0)` — tarjetas, sidebar de cotización, barra de búsqueda.
- **Surface Subtle (`--surface-subtle`):** `oklch(0.95 0.008 180)` — bandas de contraste y segmentos inactivos.
- **Border (`--border`):** `oklch(0.89 0.01 185)` — divisores finos de 1px.

### Dark Mode (`.dark`)

- **Background:** `oklch(0.14 0.014 205)` — pizarra oceánica nocturna.
- **Foreground:** `oklch(0.94 0.006 180)`
- **Surface:** `oklch(0.19 0.016 205)` / **Surface Subtle:** `oklch(0.23 0.018 205)`
- **Primary:** `oklch(0.69 0.115 186)` — verde mar luminoso.
- **Accent:** `oklch(0.75 0.135 60)`

## Typography

- **Display & Headings:** `Bricolage Grotesque` (weights 500–800) — geométrica con carácter contemporáneo y amigable.
- **Editorial Accent:** `Instrument Serif` (regular & italic) — acentos poéticos de hospitalidad boutique en titulares, marquee y fichas de destino.
- **Body & UI:** `Manrope` (weights 400–700) — limpia, de alta legibilidad en cifras (`tabular-nums` en precios COP) y controles de búsqueda.

## Shapes & Elevation

- **Cards:** `rounded-2xl` (16px) con borde 1px (`border-border`), transición sutil de borde en hover (`hover:border-primary/45`).
- **Spotlights & Conversion Panels:** `rounded-3xl` (24px).
- **Inputs, Selects & Action Buttons:** `rounded-xl` (12px).
- **Chips, Badges & Nav Pills:** `rounded-full`.
- **Glassmorphism:** Reservado exclusivamente al header sticky (`bg-bg/85 backdrop-blur-md`), la barra buscadora del hero y la barra inferior móvil de conversión.

## Key Component Inventory

- **`components/shared/Icons.tsx`**: Set uniforme de iconos SVG (`strokeWidth={1.75}`).
- **`components/shared/Logo.tsx`**: Emblema brújula-horizonte + wordmark `Bricolage Grotesque`.
- **`components/layout/Header.tsx` & `HeaderClient.tsx` & `MobileMenu.tsx`**: Navegación sticky con estado activo, selector ES/EN segmentado, theme toggle circular y drawer móvil montado en `document.body` vía `createPortal`.
- **`components/shared/SmoothScrollProvider.tsx`, `MagneticButton.tsx`, `TiltCard.tsx`**: Scroll inercial (`Lenis` + `GSAP ScrollTrigger`) con barra de progreso superior, botones magnéticos y tarjetas con micro-inclinación 3D en desktop (`pointer: fine`).
- **`components/home/EditorialHero.tsx`, `EditorialMarquee.tsx`, `RetreatStackShowcase.tsx` & `InteractiveGlobeShowcase.tsx`**: Hero 100svh con fotografía editorial estática de alta resolución y parallax, header flotante transparente que transiciona al hacer scroll, cinta editorial infinita, tarjetas apiladas (`sticky stacking`) estilo lookbook `#retreats` y **Globo 3D WebGL (`cobe`)** con arcos desde Colombia y marcadores clicables conectado en vivo a los destinos reales.
- **`components/layout/Footer.tsx`**: Cierre institucional sobrio con enlaces legales y aviso ESCNNA.
- **`components/catalog/PackageCard.tsx`, `PackageFilter.tsx`, `PackageGrid.tsx`, `PackageGallery.tsx`**: Tarjetas de catálogo modernas, barra multi-filtro sincronizada con URL (`tipo`, `destino`, `q`, `sort`), y galería mosaico con lightbox accesible por teclado.
- **`components/destinations/DestinationCardLink.tsx` & `DestinationHero.tsx`**: Tarjetas full-bleed con transición de inmersión (`DestinationTravelProvider`) y hero 2.5D parallax.
- **`app/[locale]/auth/*` & `app/[locale]/mi-cuenta/*`**: Pantallas de autenticación split-screen y perfil de cliente integrado con `PublicLayout`.

## Motion & Accessibility

- Todas las animaciones (GSAP, `ken-burns`, View Transitions y video ambiental) respetan `@media (prefers-reduced-motion: reduce)`.
- Touch targets ≥ 40–44px en controles interactivos, `:focus-visible` de 2px en `--primary`, `SkipLink` preservado y `::selection` / `caret-color` tematizados.
