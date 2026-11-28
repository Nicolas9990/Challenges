# Gifario · Challenge 10

Buscador responsive de GIFs conectado a GIPHY. React usa `fetch` desde un servicio compartido y un hook cancela las solicitudes anteriores cuando cambia la búsqueda o se desmonta la vista.

## Iniciar

1. Crea una cuenta y una app en [GIPHY Developers](https://developers.giphy.com/).
2. Copia `.env.example` como `.env.local`.
3. Pega tu API key en `VITE_GIPHY_API_KEY`.
4. Instala dependencias e inicia Vite:

   ```bash
   npm install
   npm run dev
   ```

Reinicia Vite después de cambiar `.env.local`. No publiques `.env.local`; el archivo ya está excluido de Git.

## Incluye

- Búsqueda por palabra o frase en el endpoint Search de GIPHY.
- Resultados paginados con carga incremental.
- Rating `g`, idioma español y URL de búsqueda correctamente codificada.
- Estados de carga, sin resultados, clave faltante, error HTTP, límite de solicitudes y pérdida de conexión.
- Cancelación de la solicitud previa al iniciar otra búsqueda.
- Diseño adaptable a móvil y escritorio.

La API key de GIPHY se usa desde el cliente, como requiere el endpoint Search. No se incluyó ninguna clave en el repositorio; la búsqueda funcionará después de configurar `.env.local`.
