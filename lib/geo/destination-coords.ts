const SLUG_COORDINATES: Record<string, [number, number]> = {
  // Colombia
  cartagena: [10.391, -75.4794],
  "cartagena-de-indias": [10.391, -75.4794],
  "san-andres": [12.5847, -81.7006],
  "isla-san-andres": [12.5847, -81.7006],
  guatape: [6.2324, -75.1591],
  medellin: [6.2442, -75.5812],
  "santa-marta": [11.2408, -74.199],
  tayrona: [11.3114, -74.0793],
  "eje-cafetero": [4.8133, -75.6961],
  salento: [4.6373, -75.5707],
  bogota: [4.711, -74.0721],
  cali: [3.4516, -76.532],
  leticia: [-4.2153, -69.9406],
  amazonas: [-4.2153, -69.9406],
  "villa-de-leyva": [5.6365, -73.5271],
  barichara: [6.6358, -73.2233],
  // International
  cancun: [21.1619, -86.8515],
  "riviera-maya": [20.6296, -87.0739],
  "punta-cana": [18.5601, -68.3725],
  madrid: [40.4168, -3.7038],
  barcelona: [41.3874, 2.1686],
  paris: [48.8566, 2.3522],
  roma: [41.9028, 12.4964],
  miami: [25.7617, -80.1918],
  orlando: [28.5383, -81.3792],
  "nueva-york": [40.7128, -74.006],
  "ciudad-de-mexico": [19.4326, -99.1332],
  "machu-picchu": [-13.1631, -72.545],
  cusco: [-13.5319, -71.9675],
  "buenos-aires": [-34.6037, -58.3816],
  panama: [8.9824, -79.5199],
  aruba: [12.5211, -69.9683],
  curazao: [12.1696, -68.99],
  tokio: [35.6762, 139.6503],
  estambul: [41.0082, 28.9784],
  dubai: [25.2048, 55.2708],
};

const COUNTRY_COORDINATES: Record<string, [number, number]> = {
  colombia: [4.711, -74.0721],
  mexico: [20.6296, -87.0739],
  méxico: [20.6296, -87.0739],
  "republica dominicana": [18.7357, -70.1627],
  "república dominicana": [18.7357, -70.1627],
  espana: [40.4168, -3.7038],
  españa: [40.4168, -3.7038],
  francia: [48.8566, 2.3522],
  italia: [41.9028, 12.4964],
  "estados unidos": [28.5383, -81.3792],
  peru: [-13.5319, -71.9675],
  perú: [-13.5319, -71.9675],
  argentina: [-34.6037, -58.3816],
  panama: [8.9824, -79.5199],
  panamá: [8.9824, -79.5199],
  turquia: [41.0082, 28.9784],
  turquía: [41.0082, 28.9784],
  japon: [35.6762, 139.6503],
  japón: [35.6762, 139.6503],
};

export const BOGOTA_COORDS: [number, number] = [4.711, -74.0721];

function normalizeKey(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export function getDestinationCoordinates(
  slug: string,
  name: string,
  country: string,
): [number, number] {
  const normSlug = normalizeKey(slug);
  if (SLUG_COORDINATES[normSlug]) return SLUG_COORDINATES[normSlug];

  const normName = normalizeKey(name);
  for (const [key, coords] of Object.entries(SLUG_COORDINATES)) {
    if (normSlug.includes(key) || normName.includes(key.replace(/-/g, " "))) {
      return coords;
    }
  }

  const normCountry = normalizeKey(country);
  if (COUNTRY_COORDINATES[normCountry]) return COUNTRY_COORDINATES[normCountry];

  return BOGOTA_COORDS;
}

export function latLngToGlobeAngles(lat: number, lng: number): { phi: number; theta: number } {
  return {
    phi: Math.PI - ((lng * Math.PI) / 180 - Math.PI / 2),
    theta: (lat * Math.PI) / 180,
  };
}

/**
 * Projects [lat, lng] to normalized 2D canvas space [0..1, 0..1] using cobe v2's
 * exact spherical rotation math, plus visibility check for the front hemisphere.
 */
export function projectGlobeMarker(
  coords: [number, number],
  phi: number,
  theta: number,
  markerElevation = 0.04,
): { x: number; y: number; visible: boolean } {
  const latRad = (coords[0] * Math.PI) / 180;
  const lngRad = (coords[1] * Math.PI) / 180 - Math.PI;
  const radius = 0.8 + markerElevation;

  const cosLat = Math.cos(latRad);
  const px = -cosLat * Math.cos(lngRad) * radius;
  const py = Math.sin(latRad) * radius;
  const pz = cosLat * Math.sin(lngRad) * radius;

  const cosTheta = Math.cos(theta);
  const sinTheta = Math.sin(theta);
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);

  const c = cosPhi * px + sinPhi * pz;
  const s = sinPhi * sinTheta * px + cosTheta * py - cosPhi * sinTheta * pz;
  const z = -sinPhi * cosTheta * px + sinTheta * py + cosPhi * cosTheta * pz;

  const visible = z >= 0 || c * c + s * s >= 0.64;

  return {
    x: (c + 1) / 2,
    y: (-s + 1) / 2,
    visible,
  };
}
