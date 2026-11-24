"use server";

import { serverEnv } from "@/env/server";

// Country names from the lookup services, mapped to the names used elsewhere
// in the app (see COUNTRY_OPTIONS) so the Location column reads consistently.
const COUNTRY_NAME_OVERRIDES: Record<string, string> = {
  "Democratic Republic of the Congo": "DRC",
  "DR Congo": "DRC",
  "Congo-Brazzaville": "Republic of the Congo",
  "Congo Republic": "Republic of the Congo",
};

function townAndCountry(town: string | undefined, country: string | undefined): string | null {
  const countryName = country && (COUNTRY_NAME_OVERRIDES[country] ?? country);
  return [town, countryName].filter(Boolean).join(", ") || null;
}

// GeoNames returns the genuinely nearest populated place (1,000+ people), which
// is what the checklist wants out in the bush.
async function nearestTownFromGeoNames(lat: string, lon: string): Promise<string | null> {
  const username = serverEnv.GEONAMES_USERNAME;
  if (!username) return null;

  const url = new URL("https://secure.geonames.org/findNearbyPlaceNameJSON");
  url.search = new URLSearchParams({ lat, lng: lon, cities: "cities1000", maxRows: "1", username }).toString();

  const response = await fetch(url, { signal: AbortSignal.timeout(8000), cache: "no-store" });
  if (!response.ok) return null;

  const { geonames } = (await response.json()) as { geonames?: { name?: string; countryName?: string }[] };
  const place = geonames?.[0];
  return place ? townAndCountry(place.name, place.countryName) : null;
}

type NominatimAddress = Partial<
  Record<"city" | "town" | "village" | "hamlet" | "municipality" | "county" | "state" | "country", string>
>;

// Fallback: OpenStreetMap names the area the point is in, which is exact in
// towns but only a district out in the bush.
async function areaFromNominatim(lat: string, lon: string): Promise<string | null> {
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.search = new URLSearchParams({
    format: "jsonv2",
    lat,
    lon,
    zoom: "10",
    addressdetails: "1",
    "accept-language": "en",
  }).toString();

  const response = await fetch(url, {
    // Nominatim's usage policy requires an identifying User-Agent.
    headers: { "User-Agent": `TWP-Operations-Dashboard (${serverEnv.NEXT_PUBLIC_APP_URL})` },
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (!response.ok) return null;

  const { address } = (await response.json()) as { address?: NominatimAddress };
  if (!address) return null;

  const town =
    address.city ?? address.town ?? address.village ?? address.hamlet ??
    address.municipality ?? address.county ?? address.state;
  return townAndCountry(town, address.country);
}

// Turns the checklist device's position into "Town, Country". Coordinates are
// rounded to ~1 km before leaving the server (town level is all we keep) and
// are never stored. Returns null on any failure so the form can fall back to
// the manual country picker.
export async function lookupTown(latitude: number, longitude: number): Promise<string | null> {
  if (
    !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 || Math.abs(longitude) > 180
  ) {
    return null;
  }

  const lat = latitude.toFixed(2);
  const lon = longitude.toFixed(2);

  const fromGeoNames = await nearestTownFromGeoNames(lat, lon).catch(() => null);
  if (fromGeoNames) return fromGeoNames;
  return areaFromNominatim(lat, lon).catch(() => null);
}
