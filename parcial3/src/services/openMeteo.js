const API_URL = "https://api.open-meteo.com/v1";

export async function getPointConditions({ latitude, longitude }) {
  const forecastQuery = new URLSearchParams({
    latitude,
    longitude,
    current: "temperature_2m,relative_humidity_2m",
  });
  const elevationQuery = new URLSearchParams({ latitude, longitude });
  const [forecastResponse, elevationResponse] = await Promise.all([
    fetch(`${API_URL}/forecast?${forecastQuery}`),
    fetch(`${API_URL}/elevation?${elevationQuery}`),
  ]);

  if (!forecastResponse.ok || !elevationResponse.ok) {
    throw new Error("Open-Meteo no respondió correctamente.");
  }

  const [forecast, elevation] = await Promise.all([
    forecastResponse.json(),
    elevationResponse.json(),
  ]);

  return {
    temperatura_c: forecast.current?.temperature_2m,
    humedad_pct: forecast.current?.relative_humidity_2m,
    elevacion_m: elevation.elevation?.[0],
  };
}
