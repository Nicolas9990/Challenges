# Ruteo · Challenge 9

Aplicación React para consultar el mapa, registrar recorridos y aprovechar los sensores disponibles en el navegador del dispositivo.

## Ejecutar

```bash
npm install
npm run dev
```

La geolocalización y la cámara necesitan un contexto seguro (`localhost` o HTTPS) y autorización del usuario. El navegador o el dispositivo puede no exponer todos los sensores; en ese caso, la app muestra su estado como no disponible.

## Funciones

- Mapa interactivo con OpenStreetMap y ubicación actual.
- Registro GPS en vivo, distancia, duración y detección de movimiento.
- Avisos cuando se pierde la conexión, hay varios minutos sin movimiento o se detecta velocidad alta.
- Parada y guardado automático al llegar al 15 % de batería (si el navegador expone Battery Status API).
- Historial local de hasta 30 recorridos y exportación a JSON.
- Foto tomada desde el dispositivo con fecha y coordenadas marcadas; se puede descargar.
- Búsqueda de lugares cercanos y consulta de dirección mediante OpenCage.

## OpenCage

1. Crea una clave en [opencagedata.com](https://opencagedata.com/).
2. Pulsa el engranaje en la app, pega la clave y guárdala. La app la mantiene en el almacenamiento local de ese navegador.
3. Consulta tu ubicación y busca categorías como `parques`, `cafés` o `farmacias`.

También puedes definir `VITE_OPENCAGE_API_KEY` en un archivo `.env.local` antes de iniciar Vite. Las llamadas al servicio se hacen desde el cliente; para una entrega pública, restringe la clave por dominio desde OpenCage.

## Datos y permisos

Los recorridos se guardan en `localStorage` y no se envían a un servidor. El mapa usa teselas públicas de OpenStreetMap. La búsqueda de lugares y direcciones envía la consulta, las coordenadas y la clave a OpenCage cuando el usuario la solicita. Los permisos de ubicación, movimiento, cámara y notificaciones se solicitan al usar cada función.
