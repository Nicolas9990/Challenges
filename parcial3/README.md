# Campus Cuida · Parcial 3

Aplicación móvil con React, Ionic, Capacitor, Leaflet y Supabase para reportar incidencias del campus. Cada reporte guarda ubicación, acelerómetro, temperatura, humedad y elevación.

## Estructura del proyecto

```text
parcial3/
├── src/
│   ├── components/   # Pantallas y componentes visuales
│   ├── lib/          # Cliente de Supabase
│   ├── services/     # Ubicación/sensores, clima y acceso a reportes
│   ├── App.jsx       # Sesión y composición de pantallas
│   └── main.jsx      # Entrada de React
├── supabase/         # Esquema de base de datos y políticas RLS
├── public/           # Íconos y recursos estáticos
└── package.json      # Dependencias y comandos de este parcial
```

El desarrollo de este ejercicio queda aislado en esta carpeta para mantener separados los otros parciales del repositorio.

## Configuración

1. Crea un proyecto en Supabase y abre **SQL Editor**.
2. Ejecuta [`supabase/schema.sql`](supabase/schema.sql). La tabla activa RLS: las personas autenticadas pueden consultar el mapa común y solo crear reportes asociados a su propio `user_id`.
3. Copia `.env.example` a `.env.local` y agrega la URL del proyecto y su publishable key. No uses la `service_role` key en la app.
4. Instala y ejecuta la aplicación:

```sh
npm install
npm run dev
```

## App nativa con Capacitor

La geolocalización y el acelerómetro usan plugins de Capacitor. Para generar las plataformas nativas por primera vez:

```sh
npx cap add android
# En macOS también se puede usar:
npx cap add ios
npm run build
npm run cap:sync
npm run cap:open:android
```

En iOS, agrega en `Info.plist` las descripciones `NSLocationWhenInUseUsageDescription` y `NSMotionUsageDescription`. En Android, verifica el permiso de ubicación en el manifiesto y solicita permiso en tiempo de ejecución. Usa HTTPS y un dispositivo con sensores para probar ubicación y acelerómetro; el navegador de escritorio puede no ofrecerlos.

## Uso

- Regístrate o inicia sesión con Supabase Auth.
- Toca **Ubicarme** para centrar el mapa y consultar Open-Meteo para el clima y la elevación del punto. Al volver a tocarlo, se consultan de nuevo.
- Toca **Crear un reporte**, captura movimiento durante tres segundos, elige categoría y describe el hallazgo. El botón de guardar solo persiste el reporte cuando los datos requeridos están disponibles.
- Los reportes se recuperan de Supabase y aparecen como marcadores con detalle de fecha, categoría, descripción, temperatura, humedad y elevación.

## Variables de entorno

| Variable | Valor |
| --- | --- |
| `VITE_SUPABASE_URL` | URL del proyecto Supabase |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable key del proyecto |
