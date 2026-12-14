type City = { name: string; latitude: number; longitude: number };

const cities: City[] = [
  { name: "Kathmandu", latitude: 27.7172, longitude: 85.324 },
  { name: "Berlin", latitude: 52.52, longitude: 13.405 },
];

export type Weather = { city: string; temperature: number; max: number; min: number; code: number };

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
  71: "Snow",
  73: "Snow",
  75: "Heavy snow",
  80: "Showers",
  81: "Showers",
  82: "Heavy showers",
  95: "Thunderstorm",
  96: "Thunderstorm",
  99: "Thunderstorm",
};

export function weatherLabel(code: number) {
  return descriptions[code] ?? "—";
}

/**
 * Open-Meteo needs no API key. Cached for 30 minutes; failures are non-fatal so
 * the calendar never depends on a third party being up.
 */
export async function getWeather(): Promise<Weather[] | null> {
  const latitudes = cities.map((city) => city.latitude).join(",");
  const longitudes = cities.map((city) => city.longitude).join(",");
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitudes}&longitude=${longitudes}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`;

  try {
    const response = await fetch(url, { next: { revalidate: 1800 } });
    if (!response.ok) return null;
    const data = (await response.json()) as
      | { current: { temperature_2m: number; weather_code: number }; daily: { temperature_2m_max: number[]; temperature_2m_min: number[] } }
      | Array<{ current: { temperature_2m: number; weather_code: number }; daily: { temperature_2m_max: number[]; temperature_2m_min: number[] } }>;

    const rows = Array.isArray(data) ? data : [data];

    return rows.slice(0, cities.length).map((row, index) => ({
      city: cities[index].name,
      temperature: Math.round(row.current.temperature_2m),
      max: Math.round(row.daily.temperature_2m_max[0] ?? row.current.temperature_2m),
      min: Math.round(row.daily.temperature_2m_min[0] ?? row.current.temperature_2m),
      code: row.current.weather_code,
    }));
  } catch {
    return null;
  }
}
