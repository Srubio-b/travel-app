import { z } from "zod";

const PHONE_REGEX = /^[\d\s+\-()]{7,20}$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const optionalDateSchema = z
  .string()
  .trim()
  .refine((val) => val === "" || ISO_DATE_REGEX.test(val), {
    message: "La fecha debe tener formato AAAA-MM-DD.",
  })
  .transform((val) => (val === "" ? null : val))
  .nullable();

const optionalUuidSchema = z
  .string()
  .trim()
  .refine((val) => val === "" || z.string().uuid().safeParse(val).success, {
    message: "Identificador UUID inválido.",
  })
  .transform((val) => (val === "" ? null : val))
  .nullable();

const optionalMediaUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (val === "") return true;
      if (val.includes("..")) return false;
      if (val.startsWith("https://")) return true;
      return /^[a-zA-Z0-9/_.-]+\.(mp4|webm)$/i.test(val);
    },
    { message: "La URL del video debe iniciar con https:// o ser una ruta MP4/WebM válida." },
  )
  .transform((val) => (val === "" ? null : val))
  .nullable();

export const loginSchema = z.object({
  email: z.string().trim().email("Email inválido."),
  password: z.string().min(1, "La contraseña es requerida."),
});

export const registerSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(120, "El nombre no puede superar 120 caracteres."),
  email: z.string().trim().email("Email inválido."),
  password: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres.")
    .max(128, "La contraseña es demasiado larga."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Email inválido."),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(6, "La contraseña debe tener al menos 6 caracteres.")
      .max(128, "La contraseña es demasiado larga."),
    confirm_password: z.string().min(1, "Confirma tu nueva contraseña."),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Las contraseñas no coinciden.",
    path: ["confirm_password"],
  });

export const profileUpdateSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(120, "El nombre no puede superar 120 caracteres."),
  phone: z
    .string()
    .trim()
    .refine((val) => val === "" || PHONE_REGEX.test(val), {
      message: "Formato de teléfono inválido.",
    })
    .transform((val) => (val === "" ? null : val)),
});

export const destinoSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "El nombre es requerido.")
    .max(120, "El nombre no puede superar 120 caracteres."),
  slug: z.string().trim().optional(),
  description: z
    .string()
    .trim()
    .transform((v) => v || null)
    .nullable(),
  country: z
    .string()
    .trim()
    .min(1, "El país es requerido.")
    .max(80, "El país no puede superar 80 caracteres."),
  region: z
    .string()
    .trim()
    .transform((v) => v || null)
    .nullable(),
  image_url: z
    .string()
    .trim()
    .transform((v) => v || null)
    .nullable(),
  hero_image_url: z
    .string()
    .trim()
    .transform((v) => v || null)
    .nullable(),
  video_url: optionalMediaUrlSchema,
  is_active: z.boolean(),
  meta_title: z
    .string()
    .trim()
    .max(70, "El meta título no puede superar 70 caracteres.")
    .transform((v) => v || null)
    .nullable(),
  meta_description: z
    .string()
    .trim()
    .max(160, "La meta descripción no puede superar 160 caracteres.")
    .transform((v) => v || null)
    .nullable(),
});

export const paqueteImageItemSchema = z.object({
  url: z.string().trim().min(1),
  altText: z
    .string()
    .trim()
    .max(160, "El texto alternativo no puede superar 160 caracteres.")
    .nullable()
    .optional(),
});

export const itineraryDaySchema = z.object({
  day: z.number().int().min(1).max(60),
  title: z
    .string()
    .trim()
    .min(1, "El título del día es requerido.")
    .max(160, "El título del día no puede superar 160 caracteres."),
  description: z
    .string()
    .trim()
    .min(1, "La descripción del día es requerida.")
    .max(1500, "La descripción del día no puede superar 1500 caracteres."),
});

export const paqueteSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "El título es requerido.")
      .max(160, "El título no puede superar 160 caracteres."),
    slug: z.string().trim().optional(),
    description: z.string().trim().min(1, "La descripción es requerida."),
    includes: z
      .string()
      .trim()
      .transform((v) => v || null)
      .nullable(),
    excludes: z
      .string()
      .trim()
      .transform((v) => v || null)
      .nullable(),
    duration_days: z.number().int().min(1, "La duración debe ser al menos 1 día."),
    is_national: z.boolean(),
    includes_flights: z.boolean(),
    tags: z.array(z.string().trim().min(1).max(40)).max(8, "Máximo 8 etiquetas por paquete."),
    price_cop: z.number().min(0, "El precio debe ser un valor válido."),
    is_active: z.boolean(),
    publish_now: z.boolean(),
    meta_title: z
      .string()
      .trim()
      .max(70, "El meta título no puede superar 70 caracteres.")
      .transform((v) => v || null)
      .nullable(),
    meta_description: z
      .string()
      .trim()
      .max(160, "La meta descripción no puede superar 160 caracteres.")
      .transform((v) => v || null)
      .nullable(),
    video_url: optionalMediaUrlSchema,
    provider_id: optionalUuidSchema,
    departure_city: z
      .string()
      .trim()
      .max(120, "La ciudad de salida no puede superar 120 caracteres.")
      .transform((v) => v || null)
      .nullable(),
    season_label: z
      .string()
      .trim()
      .max(120, "La temporada no puede superar 120 caracteres.")
      .transform((v) => v || null)
      .nullable(),
    valid_from: optionalDateSchema,
    valid_until: optionalDateSchema,
    min_travelers: z.number().int().min(1, "Mínimo 1 viajero.").max(50, "Máximo 50 viajeros."),
    itinerary: z.array(itineraryDaySchema).max(30, "Máximo 30 días de itinerario."),
    destination_ids: z.array(z.string().trim().min(1)).min(1, "Selecciona al menos un destino."),
    images: z.array(paqueteImageItemSchema).max(10, "Máximo 10 imágenes por paquete."),
  })
  .refine((data) => !data.valid_from || !data.valid_until || data.valid_until >= data.valid_from, {
    message: "La fecha final de vigencia debe ser igual o posterior a la fecha inicial.",
    path: ["valid_until"],
  });

export const providerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre del proveedor es requerido.")
    .max(160, "El nombre no puede superar 160 caracteres."),
  contact_name: z
    .string()
    .trim()
    .max(120, "El nombre de contacto no puede superar 120 caracteres.")
    .transform((v) => v || null)
    .nullable(),
  contact_email: z
    .string()
    .trim()
    .refine((val) => val === "" || z.string().email().safeParse(val).success, {
      message: "Correo de contacto inválido.",
    })
    .transform((v) => v || null)
    .nullable(),
  contact_phone: z
    .string()
    .trim()
    .refine((val) => val === "" || PHONE_REGEX.test(val), {
      message: "Formato de teléfono inválido.",
    })
    .transform((v) => v || null)
    .nullable(),
  website_url: z
    .string()
    .trim()
    .refine((val) => val === "" || val.startsWith("https://") || val.startsWith("http://"), {
      message: "La URL del sitio web debe iniciar con https:// o http://.",
    })
    .transform((v) => v || null)
    .nullable(),
  commission_pct: z
    .number()
    .min(0, "La comisión debe ser entre 0% y 100%.")
    .max(100, "La comisión debe ser entre 0% y 100%.")
    .nullable(),
  notes: z
    .string()
    .trim()
    .max(2000, "Las notas no pueden superar 2000 caracteres.")
    .transform((v) => v || null)
    .nullable(),
  is_active: z.boolean(),
});

export const clientTripSchema = z
  .object({
    client_id: z.string().trim().uuid("Selecciona un cliente válido."),
    package_id: z.string().trim().uuid("Selecciona un paquete válido."),
    booking_date: z
      .string()
      .trim()
      .refine((val) => ISO_DATE_REGEX.test(val), {
        message: "La fecha de reserva es requerida.",
      }),
    trip_start: z
      .string()
      .trim()
      .refine((val) => ISO_DATE_REGEX.test(val), {
        message: "La fecha de inicio del viaje es requerida.",
      }),
    trip_end: optionalDateSchema,
    status: z.enum(["upcoming", "completed", "cancelled"]),
    notes: z
      .string()
      .trim()
      .max(1000, "Las notas no pueden superar 1000 caracteres.")
      .transform((v) => v || null)
      .nullable(),
  })
  .refine((data) => !data.trip_end || data.trip_end >= data.trip_start, {
    message: "La fecha de regreso debe ser igual o posterior a la fecha de salida.",
    path: ["trip_end"],
  });

export const guideSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "El título es requerido.")
    .max(180, "El título no puede superar 180 caracteres."),
  slug: z.string().trim().optional(),
  excerpt: z
    .string()
    .trim()
    .min(10, "El resumen es requerido (mínimo 10 caracteres).")
    .max(400, "El resumen no puede superar 400 caracteres."),
  content: z
    .string()
    .trim()
    .min(30, "El contenido de la guía es requerido (mínimo 30 caracteres)."),
  cover_image_url: z
    .string()
    .trim()
    .transform((v) => v || null)
    .nullable(),
  destination_id: optionalUuidSchema,
  reading_time_min: z.number().int().min(1, "Mínimo 1 minuto.").max(60, "Máximo 60 minutos."),
  meta_title: z
    .string()
    .trim()
    .max(70, "El meta título no puede superar 70 caracteres.")
    .transform((v) => v || null)
    .nullable(),
  meta_description: z
    .string()
    .trim()
    .max(160, "La meta descripción no puede superar 160 caracteres.")
    .transform((v) => v || null)
    .nullable(),
  is_active: z.boolean(),
  publish_now: z.boolean(),
});

export const whatsappEventSchema = z.object({
  source: z.string().trim().min(1).max(80),
  locale: z.enum(["es", "en"]).default("es"),
  package_id: optionalUuidSchema.optional(),
  package_slug: z
    .string()
    .trim()
    .max(255)
    .transform((v) => v || null)
    .nullable()
    .optional(),
  destination_slug: z
    .string()
    .trim()
    .max(255)
    .transform((v) => v || null)
    .nullable()
    .optional(),
  page_path: z
    .string()
    .trim()
    .max(500)
    .transform((v) => v || null)
    .nullable()
    .optional(),
});

// ── Sprint 4: Bookings, Fixed Departures & Payments ────────

export const bookingCreateSchema = z
  .object({
    package_id: z.string().uuid("Selecciona un paquete válido."),
    departure_id: optionalUuidSchema.optional().default(null),
    user_id: optionalUuidSchema.optional().default(null),
    client_name: z
      .string()
      .trim()
      .min(2, "El nombre del cliente es requerido.")
      .max(160, "El nombre no puede superar 160 caracteres."),
    client_email: z
      .string()
      .trim()
      .email("Correo electrónico inválido.")
      .max(160, "El correo no puede superar 160 caracteres."),
    client_phone: z
      .string()
      .trim()
      .refine((val) => PHONE_REGEX.test(val), {
        message: "Formato de teléfono inválido.",
      }),
    client_document: z
      .string()
      .trim()
      .max(60, "El documento no puede superar 60 caracteres.")
      .transform((v) => v || null)
      .nullable()
      .optional()
      .default(null),
    travelers_count: z.number().int().min(1, "Mínimo 1 viajero.").max(40, "Máximo 40 viajeros."),
    travel_date: optionalDateSchema.optional().default(null),
    total_cop: z.number().int().min(1000, "El monto total debe ser al menos $1.000 COP."),
    deposit_cop: z.number().int().min(1000, "El abono mínimo debe ser al menos $1.000 COP."),
    internal_notes: z
      .string()
      .trim()
      .max(2000, "Las notas internas no pueden superar 2000 caracteres.")
      .transform((v) => v || null)
      .nullable()
      .optional()
      .default(null),
  })
  .refine((data) => data.deposit_cop <= data.total_cop, {
    message: "El abono no puede superar el total de la reserva.",
    path: ["deposit_cop"],
  });

export const bookingUpdateSchema = z
  .object({
    status: z.enum(["pending_deposit", "deposit_paid", "paid_in_full", "cancelled", "refunded"]),
    travelers_count: z.number().int().min(1, "Mínimo 1 viajero.").max(40, "Máximo 40 viajeros."),
    travel_date: optionalDateSchema.optional().default(null),
    total_cop: z.number().int().min(1000, "El monto total debe ser al menos $1.000 COP."),
    deposit_cop: z.number().int().min(1000, "El abono mínimo debe ser al menos $1.000 COP."),
    internal_notes: z
      .string()
      .trim()
      .max(2000, "Las notas internas no pueden superar 2000 caracteres.")
      .transform((v) => v || null)
      .nullable()
      .optional()
      .default(null),
  })
  .refine((data) => data.deposit_cop <= data.total_cop, {
    message: "El abono no puede superar el total de la reserva.",
    path: ["deposit_cop"],
  });

export const manualPaymentSchema = z.object({
  booking_id: z.string().uuid("Reserva inválida."),
  provider: z.enum(["manual_transfer", "manual_cash"]),
  kind: z.enum(["deposit", "balance", "full"]),
  amount_cop: z.number().int().min(1000, "El monto debe ser al menos $1.000 COP."),
  provider_reference: z
    .string()
    .trim()
    .max(120, "La referencia no puede superar 120 caracteres.")
    .transform((v) => v || null)
    .nullable()
    .optional()
    .default(null),
});

export const departureCreateSchema = z
  .object({
    package_id: z.string().uuid("Paquete inválido."),
    departure_date: z
      .string()
      .regex(ISO_DATE_REGEX, "La fecha de salida es requerida (AAAA-MM-DD)."),
    return_date: optionalDateSchema.optional().default(null),
    total_seats: z.number().int().min(1, "Mínimo 1 cupo.").max(200, "Máximo 200 cupos."),
    price_override_cop: z
      .number()
      .int()
      .min(1000, "El precio especial debe ser al menos $1.000 COP.")
      .nullable()
      .optional()
      .default(null),
    notes: z
      .string()
      .trim()
      .max(300, "Las notas no pueden superar 300 caracteres.")
      .transform((v) => v || null)
      .nullable()
      .optional()
      .default(null),
  })
  .refine((data) => !data.return_date || data.return_date >= data.departure_date, {
    message: "La fecha de regreso debe ser igual o posterior a la fecha de salida.",
    path: ["return_date"],
  });

export const directBookingSchema = z.object({
  departure_id: z.string().uuid("Selecciona una salida válida."),
  travelers_count: z
    .number()
    .int()
    .min(1, "Mínimo 1 viajero.")
    .max(20, "Máximo 20 viajeros por reserva directa."),
  client_name: z
    .string()
    .trim()
    .min(2, "Tu nombre completo es requerido.")
    .max(160, "El nombre no puede superar 160 caracteres."),
  client_email: z
    .string()
    .trim()
    .email("Ingresa un correo electrónico válido.")
    .max(160, "El correo no puede superar 160 caracteres."),
  client_phone: z
    .string()
    .trim()
    .refine((val) => PHONE_REGEX.test(val), {
      message: "Ingresa un número de WhatsApp válido (ej. +57 318 370 0886).",
    }),
  client_document: z
    .string()
    .trim()
    .max(60, "El documento no puede superar 60 caracteres.")
    .transform((v) => v || null)
    .nullable()
    .optional()
    .default(null),
});

export const wompiCheckoutRequestSchema = z.object({
  booking_code: z
    .string()
    .trim()
    .min(4)
    .max(40)
    .regex(/^[A-Z0-9-]+$/i, "Código de reserva inválido."),
  kind: z.enum(["deposit", "balance", "full"]),
  locale: z.enum(["es", "en"]).default("es"),
});

export const contactInquirySchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(40),
  email: z.string().trim().email().max(160).optional().or(z.literal("")),
  preferredChannel: z.enum(["whatsapp", "phone", "email"]).default("whatsapp"),
  interest: z.string().trim().max(160).optional().or(z.literal("")),
  message: z.string().trim().min(8).max(1500),
  locale: z.enum(["es", "en"]).default("es"),
  website: z.string().max(0).optional().or(z.literal("")),
});
