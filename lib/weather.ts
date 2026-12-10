interface WeatherCache {
  key: string;
  fetchedAt: number;
  summary: string | null;
}

const cache = new Map<string, WeatherCache>();
const THREE_HOURS_MS = 3 * 60 * 60 * 1000;

function weatherCodeToVi(code: number): string {
  if (code === 0) return 'trời quang, nắng đẹp';
  if (code <= 3) return 'có mây nhẹ';
  if (code <= 48) return 'có sương mù nhẹ';
  if (code <= 57) return 'có mưa phùn';
  if (code <= 67) return 'có mưa, nhớ mang áo mưa';
  if (code <= 82) return 'có mưa rào';
  if (code >= 95) return 'có dông, cẩn thận khi ra đường';
  return 'thời tiết dịu mát';
}

export async function getWeatherSummary(place = 'Tân An, Đồng Nai', lat = 10.9574, lon = 106.8427): Promise<string | null> {
  const key = `${lat},${lon}`;
  const existing = cache.get(key);
  if (existing && Date.now() - existing.fetchedAt < THREE_HOURS_MS) {
    return existing.summary;
  }

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=Asia%2FHo_Chi_Minh&forecast_days=1`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    clearTimeout(timer);

    if (!res.ok) return existing?.summary ?? null;
    const data = await res.json();
    const minT = Math.round(data?.daily?.temperature_2m_min?.[0]);
    const maxT = Math.round(data?.daily?.temperature_2m_max?.[0]);
    const code = Number(data?.daily?.weathercode?.[0] ?? 1);
    if (Number.isNaN(minT) || Number.isNaN(maxT)) return null;

    const shortPlace = place.split(',')[0].trim();
    const summary = `${shortPlace} hôm nay ${minT}-${maxT}°C, ${weatherCodeToVi(code)}.`;
    cache.set(key, { key, fetchedAt: Date.now(), summary });
    return summary;
  } catch {
    return existing?.summary ?? null;
  }
}
