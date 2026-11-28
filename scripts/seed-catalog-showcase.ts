#!/usr/bin/env tsx
/**
 * Seeds a complete, editable showcase catalog in Supabase for L&A Viajes y Aventuras:
 *   - 10 active destinations (5 Colombia + 5 International) with Culture, Gastronomy,
 *     Must-See Highlights, Best Season, SEO meta, card image, and arrival hero image.
 *   - 10 published travel packages (5 domestic + 5 international) with day-by-day
 *     itineraries, flights flag, experience tags, departure cities, validity dates,
 *     and 3 gallery photos each.
 *   - 2 published SEO travel guides linked to top destinations.
 *
 * Safe to run repeatedly (idempotent upserts by slug). Preserves existing Guatapé
 * custom images if already uploaded from Admin.
 *
 * Run with:
 *   npx tsx --env-file=.env.local scripts/seed-catalog-showcase.ts
 */

import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("[seed-showcase] Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient<Database>(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const BUCKET = "package-images";

type PhotoSpec = {
  unsplashIds: string[];
  alt: string;
};

type DestinationSeed = {
  name: string;
  slug: string;
  country: string;
  region: string;
  description: string;
  meta_title: string;
  meta_description: string;
  cardPhoto: PhotoSpec;
  heroPhoto: PhotoSpec;
  preserveExistingImages?: boolean;
};

type PackageSeed = {
  title: string;
  slug: string;
  description: string;
  price: number;
  duration_days: number;
  is_national: boolean;
  includes_flights: boolean;
  tags: string[];
  departure_city: string;
  season_label: string;
  valid_from: string;
  valid_until: string;
  min_travelers: number;
  what_includes: string;
  what_excludes: string;
  meta_title: string;
  meta_description: string;
  destination_slugs: string[];
  itinerary: { day: number; title: string; description: string }[];
  photos: PhotoSpec[];
};

type GuideSeed = {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  destination_slug: string;
  reading_time_min: number;
  meta_title: string;
  meta_description: string;
  coverPhoto: PhotoSpec;
};

const DESTINATION_SEEDS: DestinationSeed[] = [
  {
    name: "Cartagena",
    slug: "cartagena",
    country: "Colombia",
    region: "Bolívar · Caribe",
    meta_title: "Viajes a Cartagena de Indias | Cultura, Islas y Planes",
    meta_description:
      "Descubre la Ciudad Amurallada, Islas del Rosario y gastronomía caribeña en Cartagena con planes a tu medida.",
    description:
      "Joya colonial del Caribe colombiano donde las murallas del siglo XVI se encuentran con aguas cálidas, música champeta y atardeceres inolvidables frente al mar.\n\n## Cultura y arquitectura\nCaminar por el Centro Histórico, San Diego y Getsemaní es recorrer balcones floridos, plazas animadas con artistas callejeros y fortalezas declaradas Patrimonio de la Humanidad.\n\n## Gastronomía típica\nArroz con coco, pargo rojo frito con patacones, ceviche de camarón cartagenero, arepa de huevo y limonada de coco frente al mar.\n\n## Imperdibles\nNavegar a las Islas del Rosario y Barú, recorrer el Castillo San Felipe de Barajas, caminar por las murallas al atardecer y disfrutar la vida nocturna de Getsemaní.\n\n## Mejor época para viajar\nDe diciembre a abril ofrece clima seco y brisa suave; entre julio y octubre hay excelentes tarifas de temporada media.",
    cardPhoto: {
      unsplashIds: ["1553913861-c0fddf2619ee", "1518509562904-e7ef99cdcc86"],
      alt: "Calles coloniales llenas de color y balcones floridos en Cartagena",
    },
    heroPhoto: {
      unsplashIds: ["1470252649378-9c29740c9fa8", "1507525428034-b723cf961d3e"],
      alt: "Atardecer dorado sobre el mar Caribe en Cartagena de Indias",
    },
  },
  {
    name: "San Andrés",
    slug: "san-andres",
    country: "Colombia",
    region: "Archipiélago · Caribe",
    meta_title: "Viajes a San Andrés Islas | Mar de los Siete Colores",
    meta_description:
      "Explora el mar de siete colores, Johnny Cay, El Acuario y planes todo incluido en San Andrés.",
    description:
      "La isla favorita del Caribe colombiano cautiva con su famoso mar de los siete colores, arrecifes llenos de vida marina y ritmo isleño relajado.\n\n## Cultura raizal\nSan Andrés conserva la herencia raizal anglocaribeña reflejada en su idioma creole, sus iglesias de madera históricas y el sonido alegre del calipso y el reggae.\n\n## Gastronomía típica\nRondón isleño (guiso de pescado, caracol, yuca y plátano en leche de coco), crab soup, bolitas de caracol y pan de coco artesanal.\n\n## Imperdibles\nVuelta a la isla en mulita de golf, pasadía en Johnny Cay y Haynes Cay (El Acuario), snorkel en La Piscinita y atardeceres en West View.\n\n## Mejor época para viajar\nTodo el año goza de aguas cálidas (28 °C promedio). De enero a mayo y julio a agosto son ideales para actividades acuáticas.",
    cardPhoto: {
      unsplashIds: ["1540541338287-41700207dee6", "1506929562872-bb421503ef21"],
      alt: "Vista aérea de las aguas turquesas de San Andrés Islas",
    },
    heroPhoto: {
      unsplashIds: ["1502680390469-be75c86b636f", "1507525428034-b723cf961d3e"],
      alt: "Olas turquesas cristalinas bajo el sol caribeño en San Andrés",
    },
  },
  {
    name: "Guatapé",
    slug: "guatape",
    country: "Colombia",
    region: "Antioquia",
    meta_title: "Guatapé y Piedra del Peñol | Turismo en Antioquia",
    meta_description:
      "Conoce el pueblo más colorido de Colombia, sube la Piedra del Peñol y navega por el embalse de Guatapé.",
    description:
      "A menos de dos horas de Medellín, Guatapé combina montañas andinas verdes, un inmenso embalse esmeralda y fachadas decoradas con zócalos pintados a mano.\n\n## Cultura de los zócalos\nCada casa narra historias familiares, oficios y tradiciones paisas a través de coloridos zócalos en altorrelieve que convierten la Plazoleta en una galería al aire libre.\n\n## Gastronomía típica\nBandeja paisa tradicional, trucha arcoíris al ajillo frente al malecón, mazamorra con bocadillo, arepa de chócolo y café de origen antioqueño.\n\n## Imperdibles\nSubir los 702 escalones de La Piedra del Peñol, paseo en lancha o catamarán por el embalse, caminar por la Calle del Recuerdo y sobrevolar en helicóptero.\n\n## Mejor época para viajar\nClima primaveral todo el año (18 °C a 24 °C). Los días entre semana ofrecen vistas despejadas y menor afluencia.",
    cardPhoto: {
      unsplashIds: ["1501785888041-af3ef285b470", "1506905925346-21bda4d32df4"],
      alt: "Paisaje montañoso y embalse esmeralda en Antioquia",
    },
    heroPhoto: {
      unsplashIds: ["1506905925346-21bda4d32df4", "1501785888041-af3ef285b470"],
      alt: "Mirador panorámico entre montañas andinas y lagos",
    },
    preserveExistingImages: true,
  },
  {
    name: "Santa Marta y Tayrona",
    slug: "santa-marta-tayrona",
    country: "Colombia",
    region: "Magdalena · Sierra Nevada",
    meta_title: "Santa Marta y Parque Tayrona | Playas y Sierra Nevada",
    meta_description:
      "Combina selva húmeda, playas vírgenes en Cabo San Juan y atardeceres en Santa Marta y Minca.",
    description:
      "El punto mágico donde la montaña costera más alta del mundo —la Sierra Nevada de Santa Marta— se hunde directamente en las bahías del mar Caribe.\n\n## Cultura y herencia ancestral\nHogar de comunidades indígenas Arhuacas, Koguis y Wiwas que custodian la Sierra Nevada, junto con el centro histórico más antiguo de Colombia.\n\n## Gastronomía típica\nCayeye (mote de guineo verde con queso costeño y hogao), pescado en leche de coco en Taganga, chicharrón de corvina y jugos de corozo.\n\n## Imperdibles\nCaminata por el Parque Nacional Tayrona hasta Cabo San Juan, Playa Cristal, atardecer cafetero en Minca y caminata a cascadas en Pozos Azules.\n\n## Mejor época para viajar\nDe diciembre a abril y junio a agosto ofrece senderos secos y mar tranquilo (verificar cierres anuales de oxigenación del parque).",
    cardPhoto: {
      unsplashIds: ["1518509562904-e7ef99cdcc86", "1506929562872-bb421503ef21"],
      alt: "Bahía tropical rodeada de vegetación verde en la costa Caribe",
    },
    heroPhoto: {
      unsplashIds: ["1544551763-46a013bb70d5", "1469854523086-cc02fe5d8800"],
      alt: "Aguas cristalinas y selva tropical en el Caribe colombiano",
    },
  },
  {
    name: "Eje Cafetero",
    slug: "eje-cafetero",
    country: "Colombia",
    region: "Quindío · Risaralda",
    meta_title: "Eje Cafetero, Salento y Valle del Cocora | Planes Colombia",
    meta_description:
      "Recorre el Valle del Cocora entre palmas de cera, fincas cafeteras tradicionales, Filandia y Termales de Santa Rosa.",
    description:
      "Paisaje Cultural Cafetero declarado Patrimonio de la Humanidad: montañas tapizadas de cafetales, pueblos de balcones coloridos y el majestuoso Valle del Cocora.\n\n## Cultura arriera y cafetera\nHospitalidad paisa en su máxima expresión entre fincas cafeteras familiares, jeeps Willys cargados de tradición y artesanías en guadua y cestería en Filandia.\n\n## Gastronomía típica\nTrucha gratinada con patacón gigante en Salento, sancocho montañero, calentado con chorizo santarrosano, fiambre en hoja de plátano y café especial filtrado.\n\n## Imperdibles\nCaminata por el Valle del Cocora con palmas de cera, tour del proceso del café, visita a Filandia y relajación en Termales Santa Rosa de Cabal.\n\n## Mejor época para viajar\nDestino disfrutable todo el año; los meses de enero a marzo y julio a agosto tienen mañanas muy luminosas para fotografía.",
    cardPhoto: {
      unsplashIds: ["1447933601403-0c6688de566e", "1501785888041-af3ef285b470"],
      alt: "Café colombiano artesanal y montañas del Paisaje Cultural Cafetero",
    },
    heroPhoto: {
      unsplashIds: ["1501785888041-af3ef285b470", "1506905925346-21bda4d32df4"],
      alt: "Amanecer sobre las montañas verdes del Eje Cafetero",
    },
  },
  {
    name: "Cancún y Riviera Maya",
    slug: "cancun",
    country: "México",
    region: "Quintana Roo",
    meta_title: "Viajes a Cancún y Riviera Maya desde Colombia",
    meta_description:
      "Playas turquesas, hoteles todo incluido, cenotes sagrados y Chichén Itzá desde Colombia.",
    description:
      "El destino internacional estrella para viajeros colombianos: arena blanca coralina, hoteles frente al mar, cenotes cristalinos y vestigios mayas milenarios.\n\n## Cultura maya viva\nDescubre la astronomía e ingeniería maya en Chichén Itzá y Tulum frente al mar, combinadas con espectáculos nocturnos contemporáneos y parques ecoarqueológicos.\n\n## Gastronomía típica\nTacos al pastor y de cochinita pibil, ceviche estilo maya con chiltomate, guacamole fresco, marquesitas y aguas frescas tropicales.\n\n## Imperdibles\nExcursión a Chichén Itzá, nado en cenotes sagrados, catamarán a Isla Mujeres, parques Xcaret / Xel-Há y recorrido por Playa del Carmen.\n\n## Mejor época para viajar\nDe noviembre a abril ofrece baja humedad y días soleados; mayo y octubre destacan por tarifas promocionales todo incluido.",
    cardPhoto: {
      unsplashIds: ["1507525428034-b723cf961d3e", "1520250497591-112f2f40a3f4"],
      alt: "Playa caribeña de arena blanca y palmeras en Cancún",
    },
    heroPhoto: {
      unsplashIds: ["1471922694854-ff1b63b20054", "1540541338287-41700207dee6"],
      alt: "Atardecer en la zona hotelera frente al mar en Cancún",
    },
  },
  {
    name: "Punta Cana",
    slug: "punta-cana",
    country: "República Dominicana",
    region: "La Altagracia",
    meta_title: "Viajes a Punta Cana Todo Incluido desde Colombia",
    meta_description:
      "Resorts todo incluido en Playa Bávaro, excursión a Isla Saona y descanso total en Punta Cana.",
    description:
      "Sinónimo mundial de descanso sin preocupaciones: kilómetros de cocoteros sobre Playa Bávaro, resorts todo incluido de clase mundial y hospitalidad dominicana.\n\n## Cultura caribeña dominicana\nRitmos de merengue y bachata que acompañan tardes frente al mar, artesanías en larimar y ámbar azul, y calidez local en cada excursión.\n\n## Gastronomía típica\nMangú tradicional, la bandera dominicana (arroz, habichuelas y carne guisada), pescado con coco de Samaná, yuca al mojo y café caribeño.\n\n## Imperdibles\nCatamarán a Isla Saona con piscina natural de estrellas de mar, snorkel en arrecife Bávaro, buggies por playas vírgenes y show Coco Bongo.\n\n## Mejor época para viajar\nDe diciembre a abril goza de brisa fresca y cielo despejado; todo el año mantiene temperatura de mar cálida y agradable.",
    cardPhoto: {
      unsplashIds: ["1573843981267-be1999ff37cd", "1520250497591-112f2f40a3f4"],
      alt: "Resorts y aguas cristalinas bajo palmeras en Punta Cana",
    },
    heroPhoto: {
      unsplashIds: ["1519046904884-53103b34b206", "1506929562872-bb421503ef21"],
      alt: "Costa de arena blanca y mar turquesa en Playa Bávaro, Punta Cana",
    },
  },
  {
    name: "Ciudad de Panamá",
    slug: "ciudad-de-panama",
    country: "Panamá",
    region: "Istmo · Canal de Panamá",
    meta_title: "Paquetes a Ciudad de Panamá | Canal, Compras y Playa",
    meta_description:
      "Combina el Canal de Panamá, Casco Antiguo, compras en centros comerciales y playas del Pacífico.",
    description:
      "Metrópoli cosmopolita a solo 90 minutos de vuelo desde Colombia donde rascacielos modernos miran hacia el Canal de Panamá, el Casco Antiguo y playas cercanas.\n\n## Cultura entre dos océanos\nMezcla vibrante de arquitectura colonial restaurada en el Casco Viejo, tradiciones afroantillanas, pollera panameña y vida urbana contemporánea.\n\n## Gastronomía típica\nSancocho panameño de gallina, arroz con pollo, ceviche de corvina del Mercado de Mariscos, carimañolas, hojaldras y café Geisha de Boquete.\n\n## Imperdibles\nEsclusas de Miraflores en el Canal de Panamá, paseo por el Casco Antiguo y Cinta Costera, isla Taboga o San Blas y tarde de compras en Multiplaza o Albrook.\n\n## Mejor época para viajar\nDe diciembre a abril es temporada seca ideal para ciudad y playas; todo el año funciona perfecto para escapadas de 4 a 5 días.",
    cardPhoto: {
      unsplashIds: ["1519501025264-65ba15a82390", "1477959858617-67f85cf4f1df"],
      alt: "Horizonte moderno y bahía iluminada en Ciudad de Panamá",
    },
    heroPhoto: {
      unsplashIds: ["1477959858617-67f85cf4f1df", "1519501025264-65ba15a82390"],
      alt: "Vista panorámica de rascacielos frente al océano en Panamá",
    },
  },
  {
    name: "Cusco y Machu Picchu",
    slug: "cusco-machu-picchu",
    country: "Perú",
    region: "Andes · Valle Sagrado",
    meta_title: "Viajes a Cusco y Machu Picchu desde Colombia",
    meta_description:
      "Recorre la capital del Imperio Inca, Valle Sagrado, Montaña de 7 Colores y Machu Picchu.",
    description:
      "Capital histórica de los Andes donde muros incas perfectos sostienen templos coloniales, abriendo la puerta al Valle Sagrado y la maravilla de Machu Picchu.\n\n## Cultura inca y andina\nTradición textil quechua viva en Chinchero, mercados artesanales en Pisac, ceremonias andinas y arquitectura sagrada en Ollantaytambo y Sacsayhuamán.\n\n## Gastronomía típica\nLomo saltado, trucha andina fresca, quinoto con quesos locales, choclo con queso del Valle Sagrado, chicha morada y cocina peruana contemporánea.\n\n## Imperdibles\nTren panorámico hacia Aguas Calientes y amanecer en Machu Picchu, Salinas de Maras y Moray, Valle Sagrado y Montaña Vinicunca.\n\n## Mejor época para viajar\nDe abril a octubre es temporada seca con cielos azules andinos; noviembre a marzo ofrece paisajes intensamente verdes.",
    cardPhoto: {
      unsplashIds: ["1526392060635-9d6019884377", "1587595431973-160d0d94add1"],
      alt: "Ciudadela inca de Machu Picchu rodeada de montañas andinas",
    },
    heroPhoto: {
      unsplashIds: ["1587595431973-160d0d94add1", "1526392060635-9d6019884377"],
      alt: "Panorama de terrazas incas y picos andinos en Cusco, Perú",
    },
  },
  {
    name: "Madrid y Barcelona",
    slug: "madrid-barcelona",
    country: "España",
    region: "Europa · Península Ibérica",
    meta_title: "Viajes a Madrid y Barcelona desde Colombia | Europa",
    meta_description:
      "Descubre el Museo del Prado, Gran Vía, Toledo, Sagrada Familia y playas del Mediterráneo desde Colombia.",
    description:
      "La puerta de entrada preferida por los colombianos a Europa: arte universal, bulevares históricos, trenes de alta velocidad y la arquitectura irrepetible de Gaudí.\n\n## Cultura y patrimonio\nMuseos de talla mundial como El Prado y Reina Sofía en Madrid se equilibran con el Barrio Gótico y el modernismo catalán de Antoni Gaudí en Barcelona.\n\n## Gastronomía típica\nTapas madrileñas y bocadillo de calamares, jamón ibérico, paella frente al Mediterráneo, pan tumaca, churros con chocolate y mercados como San Miguel y La Boquería.\n\n## Imperdibles\nPalacio Real y Parque del Retiro en Madrid, excursión medieval a Toledo, Basílica de la Sagrada Familia, Park Güell y Las Ramblas.\n\n## Mejor época para viajar\nPrimavera (abril–junio) y otoño (septiembre–octubre) ofrecen clima templado ideal para caminar sin calor extremo.",
    cardPhoto: {
      unsplashIds: ["1539037116277-4db20889f2d4", "1583422409516-2895a77efded"],
      alt: "Arquitectura clásica e histórica en Madrid, España",
    },
    heroPhoto: {
      unsplashIds: ["1583422409516-2895a77efded", "1539037116277-4db20889f2d4"],
      alt: "Vista panorámica mediterránea y urbanismo icónico de Barcelona",
    },
  },
];

const PACKAGE_SEEDS: PackageSeed[] = [
  {
    title: "Cartagena de Vacaciones",
    slug: "cartagena-de-vacaciones",
    description:
      "Escapada completa de 4 días a Cartagena de Indias combinando hotel frente a la playa en Bocagrande o zona norte, tour panorámico por el Centro Histórico y día completo en Islas del Rosario.",
    price: 1850000,
    duration_days: 4,
    is_national: true,
    includes_flights: true,
    tags: ["playa", "cultura", "parejas"],
    departure_city: "Bogotá / Medellín",
    season_label: "Temporada media",
    valid_from: "2026-11-01",
    valid_until: "2027-03-31",
    min_travelers: 2,
    what_includes:
      "Tiquetes aéreos ida y regreso con artículo personal; Traslados aeropuerto–hotel–aeropuerto; 3 noches de alojamiento en hotel 4 estrellas; Desayunos diarios; Pasadía en lancha a Islas del Rosario con almuerzo típico; Tarjeta de asistencia médica.",
    what_excludes:
      "Impuesto de muelle y coral en Cartagena; Cenas y consumos no especificados; Equipaje de bodega adicional; Gastos personales.",
    meta_title: "Paquete Cartagena 4 Días con Vuelos e Islas del Rosario",
    meta_description:
      "Plan a Cartagena desde $1.850.000 COP con vuelos, hotel, desayunos y pasadía a Islas del Rosario. Cotiza por WhatsApp.",
    destination_slugs: ["cartagena"],
    itinerary: [
      {
        day: 1,
        title: "Llegada a Cartagena y tarde en Bocagrande",
        description:
          "Recepción en el aeropuerto Rafael Núñez, traslado al hotel, check-in y tarde libre para disfrutar de la playa o caminar por la Ciudad Amurallada al atardecer.",
      },
      {
        day: 2,
        title: "Pasadía a las Islas del Rosario y mar cristalino",
        description:
          "Salida en lancha rápida hacia aguas turquesas de Islas del Rosario y playa tranquila con tiempo para snorkel, baño de mar y almuerzo típico isleño.",
      },
      {
        day: 3,
        title: "Recorrido cultural por Getsemaní y Castillo San Felipe",
        description:
          "Mañana guiada por las murallas, plazas históricas y el bohemio barrio Getsemaní, con tarde libre para compras o cena romántica.",
      },
      {
        day: 4,
        title: "Desayuno frente al mar y vuelo de regreso",
        description:
          "Últimas horas libres según horario de vuelo y traslado coordinado hacia el aeropuerto.",
      },
    ],
    photos: [
      {
        unsplashIds: ["1488085061387-422e29b40080", "1553913861-c0fddf2619ee"],
        alt: "Vista caribeña del paquete Cartagena de Vacaciones",
      },
      {
        unsplashIds: ["1519046904884-53103b34b206", "1507525428034-b723cf961d3e"],
        alt: "Playa y sombrillas frente al mar en Cartagena",
      },
      {
        unsplashIds: ["1553913861-c0fddf2619ee", "1470252649378-9c29740c9fa8"],
        alt: "Arquitectura colonial en el Centro Histórico de Cartagena",
      },
    ],
  },
  {
    title: "San Andrés Todo Incluido",
    slug: "san-andres-todo-incluido",
    description:
      "Cinco días en el mar de los siete colores con alojamiento todo incluido frente a la playa, comidas ilimitadas, snacks, bebidas y paseo marítimo por Johnny Cay y El Acuario.",
    price: 2450000,
    duration_days: 5,
    is_national: true,
    includes_flights: true,
    tags: ["playa", "todo-incluido", "familia"],
    departure_city: "Bogotá / Medellín / Cali",
    season_label: "Tarifa especial",
    valid_from: "2026-11-01",
    valid_until: "2027-04-15",
    min_travelers: 2,
    what_includes:
      "Vuelos ida y regreso; Traslados en la isla; 4 noches en hotel Todo Incluido (desayunos, almuerzos, cenas, snacks y licores nacionales); Tour en lancha a Johnny Cay y El Acuario; Seguro hotelero y asistencia médica.",
    what_excludes:
      "Tarjeta de turismo de entrada a San Andrés ($137.000 aprox. en aeropuerto); Impuesto ecológico Johnny Cay; Deportes náuticos motorizados.",
    meta_title: "Plan San Andrés Todo Incluido 5 Días con Vuelos",
    meta_description:
      "Viaja a San Andrés 5 días todo incluido desde $2.450.000 COP con vuelos y tour a Johnny Cay.",
    destination_slugs: ["san-andres"],
    itinerary: [
      {
        day: 1,
        title: "Bienvenida al mar de siete colores",
        description:
          "Vuelo hacia San Andrés, recepción en aeropuerto Gustavo Rojas Pinilla, traslado al resort e inicio del plan de alimentación y bebidas ilimitadas.",
      },
      {
        day: 2,
        title: "Excursión a Johnny Cay y El Acuario",
        description:
          "Navegación hacia los cayos más emblemáticos del archipiélago para nadar entre peces de colores y disfrutar playas de arena coralina.",
      },
      {
        day: 3,
        title: "Vuelta a la isla y West View",
        description:
          "Día sugerido para recorrer San Luis, La Piscinita y el Hoyo Soplador en mulita de golf o chiva isleña.",
      },
      {
        day: 4,
        title: "Descanso todo incluido frente al Caribe",
        description:
          "Jornada de playa, piscina, actividades recreativas del resort y tarde de compras libres de impuesto.",
      },
      {
        day: 5,
        title: "Último baño caribeño y retorno",
        description:
          "Desayuno en el hotel y traslado puntual al aeropuerto para tomar el vuelo de regreso.",
      },
    ],
    photos: [
      {
        unsplashIds: ["1506929562872-bb421503ef21", "1540541338287-41700207dee6"],
        alt: "Playa de arena blanca y mar turquesa en San Andrés",
      },
      {
        unsplashIds: ["1507525428034-b723cf961d3e", "1502680390469-be75c86b636f"],
        alt: "Palmeras y costa caribeña en San Andrés Islas",
      },
      {
        unsplashIds: ["1540541338287-41700207dee6", "1520250497591-112f2f40a3f4"],
        alt: "Aguas cristalinas ideales para snorkel en San Andrés",
      },
    ],
  },
  {
    title: "Escapada Guatapé y Antioquia",
    slug: "guatape-medellin-escapada",
    description:
      "Tres días mágicos recorriendo la Piedra del Peñol, el malecón y zócalos de Guatapé, navegación por el embalse y lo mejor de Medellín y sus miradores.",
    price: 980000,
    duration_days: 3,
    is_national: true,
    includes_flights: false,
    tags: ["naturaleza", "cultura", "familia"],
    departure_city: "Medellín (o vuelo opcional)",
    season_label: "Disponible todo el año",
    valid_from: "2026-11-01",
    valid_until: "2027-06-30",
    min_travelers: 2,
    what_includes:
      "Transporte turístico privado desde Medellín; 2 noches de hotel boutique en Guatapé o El Poblado; Desayunos típicos; Paseo en barco por el embalse con guía; City tour Medellín + Comuna 13; Asistencia médica.",
    what_excludes:
      "Tiquetes aéreos hacia Medellín (cotizables aparte); Ascenso a la Piedra del Peñol ($25.000 aprox. en taquilla); Almuerzos y cenas.",
    meta_title: "Plan Guatapé y Piedra del Peñol 3 Días desde Medellín",
    meta_description:
      "Escapada a Guatapé, Piedra del Peñol y Medellín 3 días desde $980.000 COP. Hotel, barco por el embalse y city tour.",
    destination_slugs: ["guatape"],
    itinerary: [
      {
        day: 1,
        title: "Ruta al Oriente Antioqueño y Plazoleta de Zócalos",
        description:
          "Salida panorámica pasando por Marinilla y el Nuevo Peñol, caminata por las calles llenas de zócalos de Guatapé y tarde libre junto al malecón.",
      },
      {
        day: 2,
        title: "Piedra del Peñol y navegación por el embalse",
        description:
          "Visita en la mañana a la imponente Piedra del Peñol para admirar la vista 360° de las islas, seguida de paseo en embarcación y almuerzo frente al agua.",
      },
      {
        day: 3,
        title: "Medellín, Pueblito Paisa y Comuna 13",
        description:
          "Regreso a Medellín con recorrido cultural por grafitis, escaleras eléctricas de la Comuna 13 y Metrocable antes del cierre.",
      },
    ],
    photos: [
      {
        unsplashIds: ["1501785888041-af3ef285b470", "1506905925346-21bda4d32df4"],
        alt: "Embalse y colinas verdes en Guatapé Antioquia",
      },
      {
        unsplashIds: ["1506905925346-21bda4d32df4", "1469854523086-cc02fe5d8800"],
        alt: "Paisaje montañoso andino en Antioquia",
      },
      {
        unsplashIds: ["1447933601403-0c6688de566e", "1501785888041-af3ef285b470"],
        alt: "Café especial antioqueño para acompañar la mañana en Guatapé",
      },
    ],
  },
  {
    title: "Santa Marta y Tayrona Natural",
    slug: "santa-marta-tayrona-aventura",
    description:
      "Cuatro días combinando las playas caribeñas de El Rodadero o Bello Horizonte con caminata guiada al Parque Nacional Tayrona (sector Arrecifes y Cabo San Juan) y visita a Minca.",
    price: 1690000,
    duration_days: 4,
    is_national: true,
    includes_flights: true,
    tags: ["aventura", "naturaleza", "playa"],
    departure_city: "Bogotá / Medellín",
    season_label: "Temporada seca y media",
    valid_from: "2026-11-15",
    valid_until: "2027-04-30",
    min_travelers: 2,
    what_includes:
      "Tiquetes aéreos ida y regreso; Traslados aeropuerto–hotel–aeropuerto; 3 noches en hotel 4 estrellas; Desayunos diarios; Ingreso y caminata guiada al Parque Tayrona (Cabo San Juan); Tour cafetero y cascadas en Minca; Póliza de viaje.",
    what_excludes:
      "Almuerzos dentro del parque; Cabalgatas o lancha opcional de regreso en Tayrona; Gastos personales.",
    meta_title: "Paquete Santa Marta y Parque Tayrona 4 Días con Vuelos",
    meta_description:
      "Explora Cabo San Juan en el Parque Tayrona, Minca y Santa Marta en 4 días desde $1.690.000 COP.",
    destination_slugs: ["santa-marta-tayrona"],
    itinerary: [
      {
        day: 1,
        title: "Llegada a Santa Marta y atardecer en la bahía",
        description:
          "Recepción en el aeropuerto Simón Bolívar, traslado al hotel y tarde libre para caminar por el malecón o descansar en la playa.",
      },
      {
        day: 2,
        title: "Expedición al Parque Nacional Tayrona y Cabo San Juan",
        description:
          "Traslado temprano hacia Zaino y senderismo ecológico entre selva húmeda, Cañaveral, Arrecifes y baño en La Piscina y Cabo San Juan.",
      },
      {
        day: 3,
        title: "Sierra Nevada: café orgánico y cascadas en Minca",
        description:
          "Ascenso a las montañas frescas de Minca para conocer una finca cafetera de altura, degustación y baño refrescante en cascada natural.",
      },
      {
        day: 4,
        title: "Mañana libre y regreso",
        description: "Desayuno en el hotel y traslado al aeropuerto según itinerario aéreo.",
      },
    ],
    photos: [
      {
        unsplashIds: ["1518509562904-e7ef99cdcc86", "1506929562872-bb421503ef21"],
        alt: "Playa rodeada de selva verde en el Parque Tayrona",
      },
      {
        unsplashIds: ["1544551763-46a013bb70d5", "1507525428034-b723cf961d3e"],
        alt: "Aguas cristalinas del Caribe en Santa Marta",
      },
      {
        unsplashIds: ["1447933601403-0c6688de566e", "1501785888041-af3ef285b470"],
        alt: "Cultivo de café en las montañas de Minca, Sierra Nevada",
      },
    ],
  },
  {
    title: "Eje Cafetero, Salento y Cocora",
    slug: "eje-cafetero-salento-cocora",
    description:
      "Cuatro días en el corazón del Paisaje Cultural Cafetero alojado en hotel campestre o finca tradicional, con caminata por el Valle del Cocora, Salento, Filandia y Termales Santa Rosa.",
    price: 1520000,
    duration_days: 4,
    is_national: true,
    includes_flights: false,
    tags: ["naturaleza", "familia", "cultura"],
    departure_city: "Armenia / Pereira (o Bogotá)",
    season_label: "Todo el año",
    valid_from: "2026-11-01",
    valid_until: "2027-06-30",
    min_travelers: 2,
    what_includes:
      "3 noches en finca hotel campestre; Desayunos y cenas diarias; Tour Valle del Cocora y Salento en Willys; Experiencia interactiva del café con catación; Ingreso nocturno a Termales Santa Rosa de Cabal; Visita a Filandia; Asistencia médica.",
    what_excludes:
      "Transporte terrestre o aéreo hasta Armenia/Pereira (cotizable desde tu ciudad); Almuerzos; Gastos no especificados.",
    meta_title: "Plan Eje Cafetero 4 Días | Valle del Cocora, Salento y Termales",
    meta_description:
      "Vive el Eje Cafetero en finca hotel desde $1.520.000 COP con Valle del Cocora, Filandia, tour del café y termales.",
    destination_slugs: ["eje-cafetero"],
    itinerary: [
      {
        day: 1,
        title: "Llegada a finca cafetera y bienvenida arriera",
        description:
          "Recepción en el hotel campestre rodeado de cafetales, tarde de piscina o descanso entre jardines y cena típica.",
      },
      {
        day: 2,
        title: "Valle del Cocora, palmas de cera y Salento",
        description:
          "Recorrido en Jeep Willys hacia el Valle del Cocora, caminata panorámica entre las palmas más altas del mundo y tarde por la Calle Real de Salento.",
      },
      {
        day: 3,
        title: "Tour del café de origen y Termales Santa Rosa",
        description:
          "Mañana entre cafetales aprendiendo siembra, tostión y cata; al final de la tarde, relajación bajo cascadas termales en Santa Rosa de Cabal.",
      },
      {
        day: 4,
        title: "Mirador Encanto en Filandia y despedida",
        description:
          "Visita al colorido pueblo de Filandia y sus artesanías en cestería antes del regreso a tu ciudad.",
      },
    ],
    photos: [
      {
        unsplashIds: ["1501785888041-af3ef285b470", "1506905925346-21bda4d32df4"],
        alt: "Paisaje de montañas verdes en el Valle del Cocora",
      },
      {
        unsplashIds: ["1447933601403-0c6688de566e", "1469854523086-cc02fe5d8800"],
        alt: "Experiencia cafetera artesanal en finca del Quindío",
      },
      {
        unsplashIds: ["1469854523086-cc02fe5d8800", "1501785888041-af3ef285b470"],
        alt: "Rutas panorámicas por pueblos del Paisaje Cultural Cafetero",
      },
    ],
  },
  {
    title: "Cancún y Riviera Maya Internacional",
    slug: "cancun-internacional",
    description:
      "Seis días frente al Caribe mexicano con tiquetes aéreos desde Colombia, 5 noches en resort Todo Incluido y excursión combinada a Chichén Itzá y cenote sagrado.",
    price: 4200000,
    duration_days: 6,
    is_national: false,
    includes_flights: true,
    tags: ["todo-incluido", "playa", "cultura"],
    departure_city: "Bogotá / Medellín",
    season_label: "Tarifa promocional",
    valid_from: "2026-11-01",
    valid_until: "2027-05-15",
    min_travelers: 2,
    what_includes:
      "Vuelos internacionales ida y regreso; Traslados aeropuerto–resort–aeropuerto; 5 noches en resort 4–5 estrellas Todo Incluido; Restaurantes de especialidades, bebidas y shows nocturnos; Tour a Chichén Itzá con cenote y almuerzo buffet; Asistencia internacional.",
    what_excludes:
      "Impuesto de saneamiento ambiental hotelero en México (~$4 USD/noche); Entradas a parques adicionales (Xcaret); Propinas.",
    meta_title: "Paquete Cancún Todo Incluido 6 Días desde Colombia",
    meta_description:
      "Viaja a Cancún 6 días todo incluido con vuelos y tour a Chichén Itzá desde $4.200.000 COP. Cotiza ahora.",
    destination_slugs: ["cancun"],
    itinerary: [
      {
        day: 1,
        title: "Vuelo a Cancún y llegada al resort",
        description:
          "Llegada al aeropuerto internacional de Cancún, recepción y traslado directo a tu hotel frente al mar para comenzar la experiencia todo incluido.",
      },
      {
        day: 2,
        title: "Día de sol y mar turquesa en Zona Hotelera",
        description:
          "Desayuno frente al mar, actividades náuticas no motorizadas, piscina y cena en restaurante de especialidades mexicanas.",
      },
      {
        day: 3,
        title: "Chichén Itzá, Cenote y Valladolid",
        description:
          "Excursión guiada de día completo a una de las Siete Maravillas del Mundo Moderno con baño refrescante en cenote maya y almuerzo yucateco.",
      },
      {
        day: 4,
        title: "Opcional Isla Mujeres o Quinta Avenida",
        description:
          "Jornada libre ideal para navegar en catamarán hacia Isla Mujeres o visitar Playa del Carmen.",
      },
      {
        day: 5,
        title: "Descanso caribeño y espectáculo nocturno",
        description:
          "Último día completo disfrutando bares, playa privada y entretenimiento en vivo del resort.",
      },
      {
        day: 6,
        title: "Check-out y vuelo de regreso a Colombia",
        description: "Traslado programado hacia el aeropuerto internacional de Cancún.",
      },
    ],
    photos: [
      {
        unsplashIds: ["1520250497591-112f2f40a3f4", "1507525428034-b723cf961d3e"],
        alt: "Piscina de resort frente al mar Caribe en Cancún",
      },
      {
        unsplashIds: ["1471922694854-ff1b63b20054", "1540541338287-41700207dee6"],
        alt: "Atardecer tropical sobre la playa de Cancún",
      },
      {
        unsplashIds: ["1540541338287-41700207dee6", "1519046904884-53103b34b206"],
        alt: "Aguas turquesas de la Riviera Maya vistas desde la costa",
      },
    ],
  },
  {
    title: "Punta Cana Todo Incluido Caribe",
    slug: "punta-cana-todo-incluido",
    description:
      "Cinco días de relajación total en Playa Bávaro, República Dominicana, con tiquetes aéreos, resort todo incluido de primera categoría y navegación en catamarán a Isla Saona.",
    price: 4450000,
    duration_days: 5,
    is_national: false,
    includes_flights: true,
    tags: ["todo-incluido", "playa", "parejas", "familia"],
    departure_city: "Bogotá / Medellín",
    season_label: "Temporada sol y playa",
    valid_from: "2026-11-01",
    valid_until: "2027-05-30",
    min_travelers: 2,
    what_includes:
      "Vuelos ida y regreso; Traslados privados aeropuerto–hotel–aeropuerto; 4 noches en resort Todo Incluido en Playa Bávaro; Excursión de día completo a Isla Saona en catamarán + piscina natural con almuerzo; Seguro internacional.",
    what_excludes:
      "Buggies o entradas a Coco Bongo opcionales; Propinas y servicios de spa; Gastos personales.",
    meta_title: "Paquete Punta Cana Todo Incluido 5 Días desde Colombia",
    meta_description:
      "Resorts en Playa Bávaro con vuelos y tour a Isla Saona desde $4.450.000 COP. Cotiza tu fecha por WhatsApp.",
    destination_slugs: ["punta-cana"],
    itinerary: [
      {
        day: 1,
        title: "Llegada a Punta Cana y bienvenida tropical",
        description:
          "Recepción en el aeropuerto de Punta Cana, traslado al resort frente a Playa Bávaro y tarde de piscina y playa.",
      },
      {
        day: 2,
        title: "Catamarán a Isla Saona y piscina natural",
        description:
          "Navegación por el mar Caribe hacia las playas vírgenes de Isla Saona con parada en banco de arena poco profundo y almuerzo dominicano.",
      },
      {
        day: 3,
        title: "Bienestar y gastronomía todo incluido",
        description:
          "Día completo para disfrutar restaurantes temáticos, coctelería ilimitada y actividades en el mar.",
      },
      {
        day: 4,
        title: "Aventura opcional o descanso en Playa Bávaro",
        description:
          "Tiempo libre para snorkel, spa caribeño o paseo en buggies por Macao antes de la cena de despedida.",
      },
      {
        day: 5,
        title: "Desayuno y regreso a Colombia",
        description: "Mañana tranquila frente al océano y traslado al aeropuerto.",
      },
    ],
    photos: [
      {
        unsplashIds: ["1573843981267-be1999ff37cd", "1520250497591-112f2f40a3f4"],
        alt: "Resort de playa rodeado de palmeras en Punta Cana",
      },
      {
        unsplashIds: ["1519046904884-53103b34b206", "1507525428034-b723cf961d3e"],
        alt: "Arena blanca en Playa Bávaro, Punta Cana",
      },
      {
        unsplashIds: ["1506929562872-bb421503ef21", "1540541338287-41700207dee6"],
        alt: "Excursión en catamarán hacia Isla Saona",
      },
    ],
  },
  {
    title: "Panamá: Canal, Ciudad y Compras",
    slug: "panama-canal-y-playa",
    description:
      "Escapada internacional de 4 días combinando el Canal de Panamá, recorrido histórico por el Casco Antiguo, traslados de compras en centros comerciales y opción de día de playa.",
    price: 2650000,
    duration_days: 4,
    is_national: false,
    includes_flights: true,
    tags: ["cultura", "familia", "parejas"],
    departure_city: "Bogotá / Medellín / Cali",
    season_label: "Escapada corta",
    valid_from: "2026-11-01",
    valid_until: "2027-06-30",
    min_travelers: 2,
    what_includes:
      "Vuelos ida y regreso a Ciudad de Panamá; Traslados aeropuerto–hotel–aeropuerto; 3 noches de hotel 4 estrellas con desayuno; City tour + Esclusas de Miraflores (Canal de Panamá) y Casco Antiguo; Traslado de compras a Albrook Mall o Multiplaza; Asistencia médica.",
    what_excludes:
      "Ticket de ingreso IMAX en Esclusas de Miraflores si aplica tarifa local diferenciada; Almuerzos y cenas; Equipaje extra de compras.",
    meta_title: "Plan Ciudad de Panamá 4 Días | Canal, Casco Antiguo y Compras",
    meta_description:
      "Viaja a Panamá 4 días desde $2.650.000 COP con vuelos, hotel céntrico, tour al Canal y compras.",
    destination_slugs: ["ciudad-de-panama"],
    itinerary: [
      {
        day: 1,
        title: "Llegada a Ciudad de Panamá y Cinta Costera",
        description:
          "Vuelo corto de 90 minutos, traslado al hotel moderno en zona bancaria o Balboa y tarde libre frente a la bahía.",
      },
      {
        day: 2,
        title: "Canal de Panamá, Calzada de Amador y Casco Viejo",
        description:
          "Visita guiada a las Esclusas de Miraflores para ver el paso de los buques, paseo panorámico por Amador y caminata colonial en el Casco Antiguo.",
      },
      {
        day: 3,
        title: "Día de compras o escapada a Isla Taboga",
        description:
          "Jornada para aprovechar centros comerciales con marcas internacionales o tomar ferry opcional hacia las playas tranquilas de Taboga.",
      },
      {
        day: 4,
        title: "Desayuno y retorno a Colombia",
        description:
          "Últimas horas para compras de último minuto y traslado hacia el aeropuerto de Tocumen.",
      },
    ],
    photos: [
      {
        unsplashIds: ["1519501025264-65ba15a82390", "1477959858617-67f85cf4f1df"],
        alt: "Skyline urbano y bahía de Ciudad de Panamá",
      },
      {
        unsplashIds: ["1477959858617-67f85cf4f1df", "1519501025264-65ba15a82390"],
        alt: "Panorámica nocturna de la Ciudad de Panamá",
      },
      {
        unsplashIds: ["1553913861-c0fddf2619ee", "1488085061387-422e29b40080"],
        alt: "Arquitectura colorida del Casco Antiguo panameño",
      },
    ],
  },
  {
    title: "Perú Mágico: Cusco y Machu Picchu",
    slug: "peru-cusco-machu-picchu",
    description:
      "Expedición cultural de 5 días por la capital inca: city tour en Cusco y Sacsayhuamán, Valle Sagrado completo con almuerzo buffet y tren panorámico hacia Machu Picchu.",
    price: 4950000,
    duration_days: 5,
    is_national: false,
    includes_flights: true,
    tags: ["cultura", "aventura", "naturaleza"],
    departure_city: "Bogotá / Medellín",
    season_label: "Temporada andina",
    valid_from: "2026-11-01",
    valid_until: "2027-07-31",
    min_travelers: 2,
    what_includes:
      "Vuelos internacionales con conexión a Cusco; Traslados privados; 4 noches de alojamiento (Cusco y Valle Sagrado/Aguas Calientes); Desayunos diarios; Boleto de tren Expedition/Voyager ida y regreso + entrada oficial a Machu Picchu con guía; Tour Valle Sagrado y Cusco imperial; Seguro internacional.",
    what_excludes:
      "Ascenso a Huayna Picchu (cupo limitado opcional); Almuerzos o cenas no indicados; Tour adicional a Montaña de 7 Colores.",
    meta_title: "Paquete Cusco y Machu Picchu 5 Días desde Colombia",
    meta_description:
      "Conoce Cusco, Valle Sagrado y Machu Picchu en 5 días con vuelos, tren y entradas incluidas desde $4.950.000 COP.",
    destination_slugs: ["cusco-machu-picchu"],
    itinerary: [
      {
        day: 1,
        title: "Llegada a Cusco y aclimatación tranquila",
        description:
          "Recepción en aeropuerto Alejandro Velasco Astete, traslado al hotel con mate de coca de bienvenida y tarde suave por la Plaza de Armas.",
      },
      {
        day: 2,
        title: "Cusco Imperial y fortalezas incas",
        description:
          "Visita al Templo del Sol (Qoricancha) y al circuito arqueológico de Sacsayhuamán, Qenqo, Puka Pukara y Tambomachay.",
      },
      {
        day: 3,
        title: "Valle Sagrado de los Incas y tren a Aguas Calientes",
        description:
          "Recorrido por Pisac y Ollantaytambo con almuerzo buffet andino; en la tarde, abordaje del tren panorámico rumbo al pueblo de Machu Picchu.",
      },
      {
        day: 4,
        title: "Maravilla del Mundo: Santuario de Machu Picchu",
        description:
          "Bus de ascenso temprano y recorrido guiado de 2.5 horas por las terrazas, templos y miradores de la ciudadela antes de regresar a Cusco en tren.",
      },
      {
        day: 5,
        title: "Desayuno andino y regreso",
        description: "Tiempo libre para mercado artesanal de San Pedro y traslado al aeropuerto.",
      },
    ],
    photos: [
      {
        unsplashIds: ["1526392060635-9d6019884377", "1587595431973-160d0d94add1"],
        alt: "Ciudadela de Machu Picchu entre montañas andinas",
      },
      {
        unsplashIds: ["1587595431973-160d0d94add1", "1506905925346-21bda4d32df4"],
        alt: "Terrazas arqueológicas incas en los Andes del Perú",
      },
      {
        unsplashIds: ["1506905925346-21bda4d32df4", "1526392060635-9d6019884377"],
        alt: "Paisaje montañoso del Valle Sagrado en Cusco",
      },
    ],
  },
  {
    title: "Europa Esencial: Madrid y Barcelona",
    slug: "europa-madrid-barcelona",
    description:
      "Circuito europeo de 8 días diseñado para viajeros desde Colombia, combinando Madrid clásico, tren de alta velocidad AVE y Barcelona mediterránea con visitas guiadas clave.",
    price: 8900000,
    duration_days: 8,
    is_national: false,
    includes_flights: true,
    tags: ["cultura", "parejas", "familia"],
    departure_city: "Bogotá / Medellín",
    season_label: "Primavera / Otoño",
    valid_from: "2026-11-01",
    valid_until: "2027-08-31",
    min_travelers: 2,
    what_includes:
      "Vuelos transatlánticos ida y regreso; Traslados en Madrid y Barcelona; 6 noches de hotel 4 estrellas con desayuno europeo; Billete de tren AVE de alta velocidad Madrid–Barcelona; Visita panorámica en ambas ciudades + entrada prioritaria Sagrada Familia; Tarjeta médica Schengen.",
    what_excludes:
      "Tasa turística municipal en Barcelona (€3–5/noche); Excursión opcional a Toledo o Montserrat; Almuerzos y cenas.",
    meta_title: "Viaje a Madrid y Barcelona 8 Días desde Colombia | AVE Incluido",
    meta_description:
      "Descubre España en 8 días con vuelos desde Colombia, hoteles 4★, tren AVE y Sagrada Familia desde $8.900.000 COP.",
    destination_slugs: ["madrid-barcelona"],
    itinerary: [
      {
        day: 1,
        title: "Vuelo nocturno Colombia – Madrid",
        description:
          "Salida en vuelo directo transatlántico rumbo al aeropuerto Adolfo Suárez Madrid-Barajas (noche a bordo).",
      },
      {
        day: 2,
        title: "Llegada a Madrid y Gran Vía",
        description:
          "Recepción y traslado al hotel céntrico. Tarde libre para recorrer Puerta del Sol, Plaza Mayor y tapear en el Mercado de San Miguel.",
      },
      {
        day: 3,
        title: "Madrid monumental y Barrio de las Letras",
        description:
          "Tour panorámico por el Paseo del Prado, Cibeles, Parque del Retiro y alrededores del Palacio Real.",
      },
      {
        day: 4,
        title: "Día libre u opcional Toledo medieval",
        description:
          "Tiempo para visitar el Museo del Prado o realizar excursión de medio día a la ciudad amurallada de Toledo.",
      },
      {
        day: 5,
        title: "Tren AVE de alta velocidad a Barcelona",
        description:
          "Viaje en menos de 3 horas en tren de alta velocidad hacia Barcelona y tarde caminando por Paseo de Gracia y Las Ramblas.",
      },
      {
        day: 6,
        title: "Barcelona de Gaudí y Sagrada Familia",
        description:
          "Visita panorámica a Montjuïc, Barrio Gótico e ingreso con acceso prioritario al interior de la Basílica de la Sagrada Familia.",
      },
      {
        day: 7,
        title: "Barceloneta, Park Güell y compras",
        description:
          "Último día completo disfrutando el puerto olímpico, playas urbanas y gastronomía catalana.",
      },
      {
        day: 8,
        title: "Regreso a Colombia",
        description:
          "Desayuno y traslado hacia el aeropuerto de Barcelona-El Prat para vuelo de vuelta.",
      },
    ],
    photos: [
      {
        unsplashIds: ["1539037116277-4db20889f2d4", "1583422409516-2895a77efded"],
        alt: "Plaza e historia monumental en Madrid, España",
      },
      {
        unsplashIds: ["1583422409516-2895a77efded", "1539037116277-4db20889f2d4"],
        alt: "Arquitectura modernista y vista aérea de Barcelona",
      },
      {
        unsplashIds: ["1469854523086-cc02fe5d8800", "1488085061387-422e29b40080"],
        alt: "Ruta europea conectando Madrid y Barcelona en alta velocidad",
      },
    ],
  },
];

const GUIDE_SEEDS: GuideSeed[] = [
  {
    title: "Cuánto cuesta viajar a San Andrés desde Colombia: guía práctica",
    slug: "cuanto-cuesta-viajar-a-san-andres",
    excerpt:
      "Presupuesto real, tarjeta de turismo, diferencia entre hotel solo desayuno y todo incluido, y consejos para aprovechar el mar de siete colores.",
    destination_slug: "san-andres",
    reading_time_min: 5,
    meta_title: "Cuánto cuesta viajar a San Andrés en 2026 | Guía Colombia",
    meta_description:
      "Calcula tu presupuesto real para viajar a San Andrés Islas desde Colombia: vuelos, tarjeta de turismo, hoteles y tours.",
    coverPhoto: {
      unsplashIds: ["1540541338287-41700207dee6", "1506929562872-bb421503ef21"],
      alt: "Aguas turquesas de San Andrés Islas para planear presupuesto",
    },
    content: `Planear un viaje a San Andrés desde ciudades como Bogotá, Medellín o Cali es mucho más económico cuando conoces qué rubros conviene dejar reservados con anticipación.

## ¿Todo incluido o solo desayuno?
- Si viajas en familia o quieres controlar el presupuesto desde el primer día, un plan Todo Incluido evita sorpresas en almuerzos, snacks y bebidas frente a la playa.
- Si prefieres recorrer restaurantes isleños en San Luis y El Cove, un hotel con desayuno te da libertad total para probar el rondón y el pescado fresco local.

## Gastos obligatorios que debes contemplar
- Tarjeta de turismo OCCRE: se paga en efectivo en el aeropuerto de salida antes de abordar rumbo a la isla.
- Impuestos ecológicos de ingreso en cayos protegidos como Johnny Cay y El Acuario.
- Transporte interno o alquiler compartido de mulita de golf si planeas dar la vuelta completa a la isla.

## Cómo conseguir mejores tarifas en tiquetes y hotel
Reserva con al menos 30 a 45 días de anticipación evitando puentes festivos de última hora, y pregúntanos por bloqueos semanales con equipaje incluido para asegurar el menor valor por persona.`,
  },
  {
    title: "Requisitos y tips clave para viajar a Cancún desde Colombia",
    slug: "requisitos-viajar-a-cancun-desde-colombia",
    excerpt:
      "Documentación migratoria recomendada, qué llevar impreso al llegar a México, moneda y cómo elegir tu zona hotelera en Riviera Maya.",
    destination_slug: "cancun",
    reading_time_min: 6,
    meta_title: "Requisitos para viajar a Cancún desde Colombia | Consejos 2026",
    meta_description:
      "Todo lo que necesitas llevar impreso y preparado para pasar migración sin contratiempos al viajar a Cancún desde Colombia.",
    coverPhoto: {
      unsplashIds: ["1471922694854-ff1b63b20054", "1507525428034-b723cf961d3e"],
      alt: "Playa turquesa al atardecer en Cancún, México",
    },
    content: `México sigue siendo uno de los destinos favoritos de los colombianos por su oferta todo incluido y conectividad directa. Preparar tu carpeta de viaje antes de volar hace que tu ingreso sea ágil y tranquilo.

## Carpeta de documentos recomendada para migración
- Pasaporte vigente con mínimo 6 meses de vigencia a la fecha de regreso.
- Preregistro migratorio mexicano diligenciado en línea antes del viaje y tiquete aéreo de regreso confirmado.
- Vouchers impresos de reserva de hotel con dirección exacta, traslados y confirmación de paquete turístico.
- Soportes financieros básicos (extractos recientes o tarjeta de crédito activa acorde a los días de estadía).

## Zona Hotelera de Cancún vs. Riviera Maya
- La Zona Hotelera de Cancún concentra hoteles frente a aguas turquesas vibrantes y cercanía al aeropuerto (20–30 minutos) e Isla Mujeres.
- Riviera Maya (Playa del Carmen y Tulum) ofrece resorts extensos rodeados de selva tropical y cercanía directa a parques ecoarqueológicos y cenotes.

## Dinero y temporada ideal
Lleva pesos mexicanos o dólares en denominaciones bajas para propinas y recuerdos, y reserva tus excursiones principales con nosotros antes de viajar para pagar en pesos colombianos.`,
  },
];

async function downloadFirstValidImage(spec: PhotoSpec, width: number): Promise<ArrayBuffer> {
  for (const unsplashId of spec.unsplashIds) {
    const url = `https://images.unsplash.com/photo-${unsplashId}?w=${width}&q=80&fm=webp`;
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const buf = await res.arrayBuffer();
      if (buf.byteLength > 8000) {
        return buf;
      }
    } catch {
      // Try next fallback photo
    }
  }
  throw new Error(`No downloadable image found for alt="${spec.alt}"`);
}

async function uploadWebp(path: string, bytes: ArrayBuffer): Promise<void> {
  const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, {
    upsert: true,
    contentType: "image/webp",
    cacheControl: "31536000",
  });
  if (error) {
    throw new Error(`Storage upload failed (${path}): ${error.message}`);
  }
}

async function seedDestinations(): Promise<Map<string, string>> {
  console.log("[seed-showcase] Seeding 10 destinations...");
  const slugToId = new Map<string, string>();

  for (const seed of DESTINATION_SEEDS) {
    const { data: existing } = await supabase
      .from("destinations")
      .select("id, image_url, hero_image_url")
      .eq("slug", seed.slug)
      .is("deleted_at", null)
      .maybeSingle();

    let id = existing?.id;

    if (!id) {
      const { data: inserted, error: insErr } = await supabase
        .from("destinations")
        .insert({
          name: seed.name,
          slug: seed.slug,
          country: seed.country,
          region: seed.region,
          description: seed.description,
          meta_title: seed.meta_title,
          meta_description: seed.meta_description,
          is_active: true,
        })
        .select("id")
        .single();

      if (insErr || !inserted) {
        throw new Error(`Insert destination "${seed.slug}" failed: ${insErr?.message}`);
      }
      id = inserted.id;
    }

    const keepExisting =
      seed.preserveExistingImages && existing?.image_url && existing?.hero_image_url;

    let imageUrl = existing?.image_url ?? null;
    let heroImageUrl = existing?.hero_image_url ?? null;

    if (!keepExisting) {
      const cardPath = `destinations/${id}.webp`;
      const heroPath = `destinations/${id}-hero.webp`;

      const [cardBytes, heroBytes] = await Promise.all([
        downloadFirstValidImage(seed.cardPhoto, 1200),
        downloadFirstValidImage(seed.heroPhoto, 1600),
      ]);

      await Promise.all([uploadWebp(cardPath, cardBytes), uploadWebp(heroPath, heroBytes)]);
      imageUrl = cardPath;
      heroImageUrl = heroPath;
    }

    const { error: updErr } = await supabase
      .from("destinations")
      .update({
        name: seed.name,
        country: seed.country,
        region: seed.region,
        description: seed.description,
        meta_title: seed.meta_title,
        meta_description: seed.meta_description,
        image_url: imageUrl,
        hero_image_url: heroImageUrl,
        is_active: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (updErr) {
      throw new Error(`Update destination "${seed.slug}" failed: ${updErr.message}`);
    }

    slugToId.set(seed.slug, id);
    console.log(`[seed-showcase]  ✓ Destination: ${seed.name} (${seed.country})`);
  }

  return slugToId;
}

async function seedPackages(destIds: Map<string, string>): Promise<void> {
  console.log("[seed-showcase] Seeding 10 travel packages...");
  const nowIso = new Date().toISOString();

  for (const seed of PACKAGE_SEEDS) {
    const { data: existing } = await supabase
      .from("travel_packages")
      .select("id, published_at")
      .eq("slug", seed.slug)
      .is("deleted_at", null)
      .maybeSingle();

    const payload = {
      title: seed.title,
      slug: seed.slug,
      description: seed.description,
      price: seed.price,
      duration_days: seed.duration_days,
      is_national: seed.is_national,
      includes_flights: seed.includes_flights,
      tags: seed.tags,
      departure_city: seed.departure_city,
      season_label: seed.season_label,
      valid_from: seed.valid_from,
      valid_until: seed.valid_until,
      min_travelers: seed.min_travelers,
      what_includes: seed.what_includes,
      what_excludes: seed.what_excludes,
      meta_title: seed.meta_title,
      meta_description: seed.meta_description,
      itinerary: seed.itinerary,
      is_active: true,
      published_at: existing?.published_at ?? nowIso,
      updated_at: nowIso,
    };

    let pkgId = existing?.id;

    if (pkgId) {
      const { error } = await supabase.from("travel_packages").update(payload).eq("id", pkgId);
      if (error) throw new Error(`Update package "${seed.slug}" failed: ${error.message}`);
    } else {
      const { data: inserted, error } = await supabase
        .from("travel_packages")
        .insert(payload)
        .select("id")
        .single();
      if (error || !inserted) {
        throw new Error(`Insert package "${seed.slug}" failed: ${error?.message}`);
      }
      pkgId = inserted.id;
    }

    await supabase.from("package_destinations").delete().eq("package_id", pkgId);
    const destLinks = seed.destination_slugs
      .map((slug, idx) => {
        const destinationId = destIds.get(slug);
        return destinationId
          ? { package_id: pkgId!, destination_id: destinationId, display_order: idx }
          : null;
      })
      .filter((row): row is NonNullable<typeof row> => row !== null);

    if (destLinks.length > 0) {
      const { error: pdErr } = await supabase.from("package_destinations").insert(destLinks);
      if (pdErr) throw new Error(`Link destinations for "${seed.slug}" failed: ${pdErr.message}`);
    }

    await supabase.from("package_images").delete().eq("package_id", pkgId);
    const imageRows: {
      package_id: string;
      url: string;
      alt_text: string;
      display_order: number;
      is_primary: boolean;
    }[] = [];

    for (let i = 0; i < seed.photos.length; i++) {
      const photo = seed.photos[i];
      const order = i + 1;
      const path = `packages/${pkgId}/${order}.webp`;
      const bytes = await downloadFirstValidImage(photo, 1200);
      await uploadWebp(path, bytes);
      imageRows.push({
        package_id: pkgId,
        url: path,
        alt_text: photo.alt,
        display_order: order,
        is_primary: order === 1,
      });
    }

    const { error: piErr } = await supabase.from("package_images").insert(imageRows);
    if (piErr) throw new Error(`Insert package_images for "${seed.slug}" failed: ${piErr.message}`);

    console.log(`[seed-showcase]  ✓ Package: ${seed.title} (${imageRows.length} photos)`);
  }
}

async function seedGuides(destIds: Map<string, string>): Promise<void> {
  console.log("[seed-showcase] Seeding 2 SEO travel guides...");
  const nowIso = new Date().toISOString();

  for (const seed of GUIDE_SEEDS) {
    const { data: existing } = await supabase
      .from("travel_guides")
      .select("id, published_at")
      .eq("slug", seed.slug)
      .is("deleted_at", null)
      .maybeSingle();

    let guideId = existing?.id;

    if (!guideId) {
      const { data: inserted, error } = await supabase
        .from("travel_guides")
        .insert({
          title: seed.title,
          slug: seed.slug,
          excerpt: seed.excerpt,
          content: seed.content,
          destination_id: destIds.get(seed.destination_slug) ?? null,
          reading_time_min: seed.reading_time_min,
          meta_title: seed.meta_title,
          meta_description: seed.meta_description,
          is_active: true,
          published_at: nowIso,
        })
        .select("id")
        .single();

      if (error || !inserted) {
        throw new Error(`Insert guide "${seed.slug}" failed: ${error?.message}`);
      }
      guideId = inserted.id;
    }

    const coverPath = `guides/${guideId}.webp`;
    const coverBytes = await downloadFirstValidImage(seed.coverPhoto, 1400);
    await uploadWebp(coverPath, coverBytes);

    const { error: updErr } = await supabase
      .from("travel_guides")
      .update({
        title: seed.title,
        excerpt: seed.excerpt,
        content: seed.content,
        cover_image_url: coverPath,
        destination_id: destIds.get(seed.destination_slug) ?? null,
        reading_time_min: seed.reading_time_min,
        meta_title: seed.meta_title,
        meta_description: seed.meta_description,
        is_active: true,
        published_at: existing?.published_at ?? nowIso,
        updated_at: nowIso,
      })
      .eq("id", guideId);

    if (updErr) throw new Error(`Update guide "${seed.slug}" failed: ${updErr.message}`);
    console.log(`[seed-showcase]  ✓ Guide: ${seed.title}`);
  }
}

async function main() {
  const destIds = await seedDestinations();
  await seedPackages(destIds);
  await seedGuides(destIds);
  console.log("[seed-showcase] Completed successfully!");
}

main().catch((err) => {
  console.error("[seed-showcase] Failed:", err);
  process.exit(1);
});
