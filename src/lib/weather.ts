import type { Locale } from "@/lib/i18n";

export type WeatherCity = {
  name: string;
  latitude: number;
  longitude: number;
};

export const CITIES: WeatherCity[] = [
  { name: "Kathmandu", latitude: 27.7172, longitude: 85.324 },
  { name: "Berlin", latitude: 52.52, longitude: 13.405 },
  { name: "Pokhara", latitude: 28.2096, longitude: 83.9856 },
  { name: "Frankfurt", latitude: 50.1109, longitude: 8.6821 },
  { name: "London", latitude: 51.5074, longitude: -0.1278 },
  { name: "Dubai", latitude: 25.2048, longitude: 55.2708 },
  { name: "Sydney", latitude: -33.8688, longitude: 151.2093 },
  { name: "New York", latitude: 40.7128, longitude: -74.006 },
];

export type WeatherDay = {
  date: string;
  code: number;
  max: number;
  min: number;
  precipitation: number;
};

export type Weather = {
  city: string;
  temperature: number;
  code: number;
  max: number;
  min: number;
  humidity: number;
  wind: number;
  days: WeatherDay[];
};

const descriptions: Record<number, string> = {
  0: "Clear",
  1: "Mostly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Fog",
  51: "Drizzle",
  53: "Drizzle",
  55: "Drizzle",
  61: "Rain",
  63: "Rain",
  65: "Heavy rain",
  66: "Freezing rain",
  67: "Freezing rain",
  71: "Snow",
  73: "Snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Showers",
  81: "Showers",
  82: "Heavy showers",
  85: "Snow showers",
  86: "Snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm",
  99: "Thunderstorm",
};

export type WeatherKind =
  | "clear"
  | "partly"
  | "cloudy"
  | "fog"
  | "drizzle"
  | "rain"
  | "snow"
  | "storm";

export function weatherKind(code: number): WeatherKind {
  if (code <= 1) return "clear";
  if (code === 2) return "partly";
  if (code === 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 57) return "drizzle";
  if (code >= 61 && code <= 67) return "rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 80 && code <= 82) return "rain";
  return "storm";
}

export const weatherIcon: Record<WeatherKind, string> = {
  clear: "☀️",
  partly: "🌤️",
  cloudy: "☁️",
  fog: "🌫️",
  drizzle: "🌦️",
  rain: "🌧️",
  snow: "🌨️",
  storm: "⛈️",
};

const labels: Record<WeatherKind, Record<Locale, string>> = {
  clear: { en: "Clear", ne: "सफा", de: "Klar" },
  partly: { en: "Partly cloudy", ne: "आंशिक बदली", de: "Teils bewölkt" },
  cloudy: { en: "Cloudy", ne: "बदली", de: "Bewölkt" },
  fog: { en: "Fog", ne: "कुहिरो", de: "Nebel" },
  drizzle: { en: "Drizzle", ne: "फ्याँफ्याँ पानी", de: "Nieselregen" },
  rain: { en: "Rain", ne: "वर्षा", de: "Regen" },
  snow: { en: "Snow", ne: "हिमपात", de: "Schnee" },
  storm: { en: "Thunderstorm", ne: "चट्याङसहित वर्षा", de: "Gewitter" },
};

export function weatherLabel(code: number, locale: Locale = "en") {
  return labels[weatherKind(code)][locale] ?? descriptions[code] ?? "—";
}

type OpenMeteoRow = {
  current?: {
    temperature_2m?: number;
    weather_code?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
  };
  daily?: {
    time?: string[];
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: number[];
  };
};

/**
 * Open-Meteo needs no API key and is free for this use. Ten-minute fetch caching
 * plus a client refresh keeps the panel live without hammering the provider.
 */
export async function getWeather(): Promise<Weather[] | null> {
  const latitudes = CITIES.map((city) => city.latitude).join(",");
  const longitudes = CITIES.map((city) => city.longitude).join(",");
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${latitudes}&longitude=${longitudes}` +
    "&current=temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
    "&timezone=auto&forecast_days=7";

  try {
    const response = await fetch(url, { next: { revalidate: 600 } });
    if (!response.ok) return null;
    const data = (await response.json()) as OpenMeteoRow | OpenMeteoRow[];
    const rows = (Array.isArray(data) ? data : [data]).slice(0, CITIES.length);

    return rows.map((row, index) => {
      const daily = row.daily ?? {};
      const codes = daily.weather_code ?? [];
      const maxes = daily.temperature_2m_max ?? [];
      const mins = daily.temperature_2m_min ?? [];
      const precipitation = daily.precipitation_probability_max ?? [];
      const days = (daily.time ?? []).map((date, dayIndex) => ({
        date,
        code: codes[dayIndex] ?? row.current?.weather_code ?? 0,
        max: Math.round(maxes[dayIndex] ?? row.current?.temperature_2m ?? 0),
        min: Math.round(mins[dayIndex] ?? row.current?.temperature_2m ?? 0),
        precipitation: Math.round(precipitation[dayIndex] ?? 0),
      }));

      return {
        city: CITIES[index].name,
        temperature: Math.round(row.current?.temperature_2m ?? days[0]?.max ?? 0),
        code: row.current?.weather_code ?? days[0]?.code ?? 0,
        max: days[0]?.max ?? Math.round(row.current?.temperature_2m ?? 0),
        min: days[0]?.min ?? Math.round(row.current?.temperature_2m ?? 0),
        humidity: Math.round(row.current?.relative_humidity_2m ?? 0),
        wind: Math.round(row.current?.wind_speed_10m ?? 0),
        days,
      };
    });
  } catch {
    return null;
  }
}
