const GIPHY_SEARCH_URL = "https://api.giphy.com/v1/gifs/search";
const RESULTS_PER_PAGE = 24;
const MAX_OFFSET = 4999;

function getApiKey() {
  const apiKey = import.meta.env.VITE_GIPHY_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("Falta configurar VITE_GIPHY_API_KEY.");
  }
  return apiKey;
}

function getHttpError(response, payload) {
  const status = payload?.meta?.status || response.status;
  if (status === 401 || status === 403) {
    return new Error("GIPHY rechazó la API key. Revisa que sea válida y esté activa.");
  }
  if (status === 429) {
    return new Error("Se alcanzó el límite de consultas. Espera un momento y vuelve a intentarlo.");
  }
  if (status >= 500) {
    return new Error("GIPHY tiene un problema temporal. Inténtalo más tarde.");
  }
  return new Error(payload?.meta?.msg || `La solicitud falló con el estado ${response.status}.`);
}

export async function searchGifs({ query, offset = 0, signal }) {
  const params = new URLSearchParams({
    api_key: getApiKey(),
    q: query,
    limit: String(RESULTS_PER_PAGE),
    offset: String(Math.min(offset, MAX_OFFSET)),
    rating: "g",
    lang: "es",
  });

  let response;
  try {
    response = await fetch(`${GIPHY_SEARCH_URL}?${params.toString()}`, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("No fue posible conectar con GIPHY. Revisa tu conexión e inténtalo de nuevo.");
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("GIPHY respondió con un formato que no pudimos leer.");
  }

  if (!response.ok || (payload.meta?.status && payload.meta.status >= 400)) {
    throw getHttpError(response, payload);
  }

  return {
    gifs: Array.isArray(payload.data) ? payload.data : [],
    totalCount: Number(payload.pagination?.total_count || 0),
    limit: Number(payload.pagination?.count || RESULTS_PER_PAGE),
  };
}
