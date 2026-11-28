import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./App.css";

const BOGOTA = [4.711, -74.0721];
const TRACKS_KEY = "challenge9-tracks";
const OPENCAGE_KEY = "challenge9-opencage-key";
const pointIcon = L.divIcon({ className: "location-pin", html: "<span></span>", iconSize: [24, 24], iconAnchor: [12, 12] });

const readTracks = () => {
  try {
    return JSON.parse(localStorage.getItem(TRACKS_KEY) || "[]");
  } catch {
    return [];
  }
};

const distanceBetween = (a, b) => {
  const radians = (value) => (value * Math.PI) / 180;
  const earthRadius = 6371000;
  const dLat = radians(b.lat - a.lat);
  const dLng = radians(b.lng - a.lng);
  const arc = Math.sin(dLat / 2) ** 2 + Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(dLng / 2) ** 2;
  return earthRadius * 2 * Math.atan2(Math.sqrt(arc), Math.sqrt(1 - arc));
};

const formatDistance = (meters) => meters >= 1000 ? `${(meters / 1000).toFixed(2)} km` : `${Math.round(meters)} m`;
const formatDuration = (seconds) => `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
const formatDate = (date) => new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short" }).format(new Date(date));

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.flyTo(center, Math.max(map.getZoom(), 15), { duration: 0.8 });
  }, [center, map]);
  return null;
}

function App() {
  const [page, setPage] = useState("map");
  const [tracks, setTracks] = useState(readTracks);
  const [selectedTrack, setSelectedTrack] = useState(null);
  const [location, setLocation] = useState(null);
  const [route, setRoute] = useState([]);
  const [isTracking, setIsTracking] = useState(false);
  const [trackingStartedAt, setTrackingStartedAt] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [network, setNetwork] = useState({ online: navigator.onLine, type: navigator.connection?.effectiveType || "desconocida" });
  const [battery, setBattery] = useState(null);
  const [isMoving, setIsMoving] = useState(false);
  const [movementNote, setMovementNote] = useState("Sin actividad detectada");
  const [address, setAddress] = useState("");
  const [notice, setNotice] = useState("");
  const [photo, setPhoto] = useState("");
  const [places, setPlaces] = useState([]);
  const [placesQuery, setPlacesQuery] = useState("cafés y restaurantes");
  const [placesLoading, setPlacesLoading] = useState(false);
  const [apiKey, setApiKey] = useState(() => localStorage.getItem(OPENCAGE_KEY) || import.meta.env.VITE_OPENCAGE_API_KEY || "");
  const [showSettings, setShowSettings] = useState(false);
  const watchId = useRef(null);
  const activeTrack = useRef(null);
  const lastMotionAt = useRef(Date.now());
  const lastAlert = useRef(0);
  const fastAlertSent = useRef(false);
  const stopTrackingRef = useRef(null);

  const center = useMemo(() => location ? [location.lat, location.lng] : BOGOTA, [location]);
  const visibleRoute = selectedTrack?.points || route;
  const distance = useMemo(() => visibleRoute.slice(1).reduce((total, point, index) => total + distanceBetween(visibleRoute[index], point), 0), [visibleRoute]);

  const notify = useCallback((title, body) => {
    if ("Notification" in window && Notification.permission === "granted") new Notification(title, { body, icon: "/icon192.png" });
  }, []);

  const saveTrack = useCallback((track) => {
    if (!track || track.points.length === 0) return;
    const completed = { ...track, endedAt: new Date().toISOString(), seconds: Math.max(1, Math.round((Date.now() - new Date(track.startedAt).getTime()) / 1000)) };
    const next = [completed, ...readTracks()].slice(0, 30);
    localStorage.setItem(TRACKS_KEY, JSON.stringify(next));
    setTracks(next);
    setSelectedTrack(completed);
    setNotice("Recorrido guardado en el historial.");
  }, []);

  const stopTracking = useCallback((reason = "Recorrido detenido") => {
    if (watchId.current !== null && navigator.geolocation) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
    setIsTracking(false);
    setTrackingStartedAt(null);
    setMovementNote(reason);
    if (activeTrack.current) saveTrack({ ...activeTrack.current, points: [...activeTrack.current.points] });
    activeTrack.current = null;
  }, [saveTrack]);
  stopTrackingRef.current = stopTracking;

  const addPosition = useCallback((position) => {
    const point = { lat: position.coords.latitude, lng: position.coords.longitude, at: new Date(position.timestamp).toISOString(), speed: position.coords.speed || 0 };
    setLocation(point);
    if (position.coords.speed != null) {
      const moving = position.coords.speed > 0.7;
      setIsMoving(moving);
      setMovementNote(moving ? `En movimiento · ${Math.round(position.coords.speed * 3.6)} km/h` : "Sin movimiento" );
      if (moving) lastMotionAt.current = Date.now();
      if (activeTrack.current && position.coords.speed > 8 && !fastAlertSent.current) {
        notify("Movimiento rápido", "Tu recorrido supera los 29 km/h.");
        fastAlertSent.current = true;
      }
    }
    if (activeTrack.current) {
      const points = activeTrack.current.points;
      if (points.length === 0 || distanceBetween(points[points.length - 1], point) >= 5) {
        activeTrack.current.points = [...points, point];
        setRoute(activeTrack.current.points);
      }
    }
  }, [isTracking, notify]);

  const getLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setNotice("Este navegador no ofrece geolocalización.");
      return;
    }
    setNotice("Buscando tu ubicación…");
    navigator.geolocation.getCurrentPosition(async (position) => {
      addPosition(position);
      setNotice("Ubicación actualizada.");
      if (apiKey) {
        try {
          const { latitude, longitude } = position.coords;
          const response = await fetch(`https://api.opencagedata.com/geocode/v1/json?q=${latitude}+${longitude}&key=${encodeURIComponent(apiKey)}&no_annotations=1`);
          if (!response.ok) throw new Error("OpenCage no respondió correctamente.");
          const data = await response.json();
          setAddress(data.results?.[0]?.formatted || "Dirección no encontrada");
        } catch {
          setAddress("No se pudo consultar la dirección.");
        }
      }
    }, (error) => setNotice(error.code === 1 ? "Permite el acceso a la ubicación para usar el mapa." : "No se pudo obtener la ubicación. Revisa el GPS e inténtalo de nuevo."), { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 });
  }, [addPosition, apiKey]);

  const startTracking = useCallback(async () => {
    if (!navigator.geolocation) {
      setNotice("Este navegador no ofrece geolocalización.");
      return;
    }
    if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
      try {
        const permission = await DeviceMotionEvent.requestPermission();
        if (permission !== "granted") setNotice("El GPS iniciará, pero el sensor de movimiento no tiene permiso.");
      } catch {
        setNotice("El GPS iniciará sin el sensor de movimiento.");
      }
    }
    setSelectedTrack(null);
    setRoute([]);
    fastAlertSent.current = false;
    const startedAt = new Date().toISOString();
    activeTrack.current = { id: crypto.randomUUID(), startedAt, points: [] };
    setTrackingStartedAt(startedAt);
    setElapsed(0);
    setIsTracking(true);
    setNotice("Recorrido iniciado. Mantén la app abierta para registrar puntos.");
    navigator.vibrate?.([100, 60, 100]);
    watchId.current = navigator.geolocation.watchPosition(addPosition, (error) => setNotice(error.code === 1 ? "Se perdió el permiso de ubicación." : "No se pudo actualizar el GPS."), { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 });
  }, [addPosition]);

  useEffect(() => {
    const online = () => setNetwork({ online: true, type: navigator.connection?.effectiveType || "desconocida" });
    const offline = () => {
      setNetwork({ online: false, type: "sin conexión" });
      if (isTracking) notify("Sin conexión", "El GPS sigue registrando el recorrido en este dispositivo.");
    };
    const updateConnection = () => setNetwork({ online: navigator.onLine, type: navigator.connection?.effectiveType || "desconocida" });
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    navigator.connection?.addEventListener?.("change", updateConnection);
    return () => {
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
      navigator.connection?.removeEventListener?.("change", updateConnection);
    };
  }, [isTracking, notify]);

  useEffect(() => {
    let mounted = true;
    let deviceBatteryRef;
    const update = () => {
      if (!deviceBatteryRef) return;
      setBattery({ level: Math.round(deviceBatteryRef.level * 100), charging: deviceBatteryRef.charging });
    };
    if (navigator.getBattery) navigator.getBattery().then((deviceBattery) => {
      if (!mounted) return;
      deviceBatteryRef = deviceBattery;
      update();
      deviceBattery.addEventListener("levelchange", update);
      deviceBattery.addEventListener("chargingchange", update);
    }).catch(() => setBattery(null));
    return () => {
      mounted = false;
      deviceBatteryRef?.removeEventListener("levelchange", update);
      deviceBatteryRef?.removeEventListener("chargingchange", update);
    };
  }, []);

  useEffect(() => {
    if (!isTracking || battery?.level == null || battery.level > 15 || battery.charging) return;
    notify("Batería baja", "El recorrido se guardará y se detendrá para cuidar la batería.");
    stopTrackingRef.current?.("Detenido al llegar al 15 % de batería");
  }, [battery, isTracking, notify]);

  useEffect(() => {
    if (!isTracking) return undefined;
    const timer = window.setInterval(() => {
      if (trackingStartedAt) setElapsed(Math.floor((Date.now() - new Date(trackingStartedAt).getTime()) / 1000));
      if (Date.now() - lastMotionAt.current > 5 * 60 * 1000 && Date.now() - lastAlert.current > 5 * 60 * 1000) {
        notify("¿Todo bien?", "Llevas varios minutos sin movimiento durante el recorrido.");
        lastAlert.current = Date.now();
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isTracking, notify, trackingStartedAt]);

  useEffect(() => {
    const handleMotion = (event) => {
      const { x = 0, y = 0, z = 0 } = event.accelerationIncludingGravity || {};
      const magnitude = Math.sqrt(x * x + y * y + z * z);
      if (Math.abs(magnitude - 9.8) > 1.4) {
        lastMotionAt.current = Date.now();
        setIsMoving(true);
        setMovementNote("Movimiento detectado por el acelerómetro");
      } else if (!location?.speed) {
        setIsMoving(false);
      }
    };
    window.addEventListener("devicemotion", handleMotion);
    return () => window.removeEventListener("devicemotion", handleMotion);
  }, [location]);

  useEffect(() => () => {
    if (watchId.current !== null && navigator.geolocation) navigator.geolocation.clearWatch(watchId.current);
  }, []);

  const findPlaces = async () => {
    if (!location) {
      setNotice("Actualiza tu ubicación antes de buscar lugares cercanos.");
      return;
    }
    if (!apiKey) {
      setShowSettings(true);
      setNotice("Agrega tu clave de OpenCage para buscar lugares cercanos.");
      return;
    }
    setPlacesLoading(true);
    setPlaces([]);
    try {
      const query = `${placesQuery.trim() || "places"} near me`;
      const url = `https://api.opencagedata.com/geocode/v1/json?q=${encodeURIComponent(query)}&proximity=${location.lat}%2C${location.lng}&key=${encodeURIComponent(apiKey)}&limit=5&no_annotations=1`;
      const response = await fetch(url);
      const data = await response.json();
      if (!response.ok || data.status?.code !== 200) throw new Error(data.status?.message || "OpenCage no respondió correctamente.");
      setPlaces((data.results || []).map((place) => ({ ...place, metersAway: distanceBetween(location, { lat: place.geometry.lat, lng: place.geometry.lng }) })).sort((a, b) => a.metersAway - b.metersAway));
      if (!data.results?.length) setNotice("No encontramos resultados. Prueba con otra categoría o consulta.");
    } catch (error) {
      setNotice(error.message || "No se pudieron consultar lugares cercanos.");
    } finally {
      setPlacesLoading(false);
    }
  };

  const saveApiKey = (event) => {
    event.preventDefault();
    localStorage.setItem(OPENCAGE_KEY, apiKey.trim());
    setApiKey(apiKey.trim());
    setShowSettings(false);
    setNotice("Clave de OpenCage guardada en este dispositivo.");
  };

  const enableNotifications = async () => {
    if (!("Notification" in window)) {
      setNotice("Este navegador no admite notificaciones.");
      return;
    }
    const permission = await Notification.requestPermission();
    setNotice(permission === "granted" ? "Alertas inteligentes activadas." : "No se concedió el permiso para notificaciones.");
  };

  const exportTracks = (items = tracks) => {
    if (items.length === 0) {
      setNotice("Aún no hay recorridos para exportar.");
      return;
    }
    const file = new Blob([JSON.stringify(items, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `recorridos-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const applyWatermark = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      const ratio = Math.min(1, 1600 / bitmap.width);
      canvas.width = Math.round(bitmap.width * ratio);
      canvas.height = Math.round(bitmap.height * ratio);
      const context = canvas.getContext("2d");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const size = Math.max(18, Math.round(canvas.width * 0.025));
      const line = location ? `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}` : "Ubicación no disponible";
      const stamp = `${new Date().toLocaleString("es-CO")} · ${line}`;
      context.font = `600 ${size}px system-ui, sans-serif`;
      const height = size * 2.3;
      context.fillStyle = "rgba(13, 31, 49, .72)";
      context.fillRect(0, canvas.height - height, canvas.width, height);
      context.fillStyle = "#ffffff";
      context.fillText(stamp, size, canvas.height - size * 0.75, canvas.width - size * 2);
      setPhoto(canvas.toDataURL("image/jpeg", 0.88));
      setNotice("Foto guardada con fecha y coordenadas superpuestas.");
    } catch {
      setNotice("No se pudo procesar la foto en este dispositivo.");
    }
    event.target.value = "";
  };

  const downloadPhoto = () => {
    const link = document.createElement("a");
    link.href = photo;
    link.download = `foto-${new Date().toISOString().replaceAll(":", "-")}.jpg`;
    link.click();
  };

  const showTrack = (track) => {
    setSelectedTrack(track);
    setLocation(track.points.at(-1) || location);
    setPage("map");
  };

  const deleteTrack = (id) => {
    const next = tracks.filter((track) => track.id !== id);
    localStorage.setItem(TRACKS_KEY, JSON.stringify(next));
    setTracks(next);
    if (selectedTrack?.id === id) setSelectedTrack(null);
  };

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#map" onClick={() => setPage("map")} aria-label="Inicio de Ruta">
          <span className="brand-mark"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.25 7-12a7 7 0 1 0-14 0c0 5.75 7 12 7 12Z"/><circle cx="12" cy="9" r="2.5"/></svg></span>
          <span>ruteo<span className="brand-dot">.</span><small>EXPLORA A TU RITMO</small></span>
        </a>
        <nav className="main-nav" aria-label="Secciones">
          <button className={page === "map" ? "nav-link active" : "nav-link"} onClick={() => { setPage("map"); setSelectedTrack(null); }}>Explorar</button>
          <button className={page === "history" ? "nav-link active" : "nav-link"} onClick={() => setPage("history")}>Mis recorridos <span className="nav-count">{tracks.length}</span></button>
        </nav>
        <div className="topbar-right">
          <span className={network.online ? "network-pill online" : "network-pill offline"}><i />{network.online ? `En línea · ${network.type}` : "Sin conexión"}</span>
          <button className="icon-button" onClick={() => setShowSettings((open) => !open)} aria-label="Abrir configuración" title="Configuración"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"/><path d="m19.4 13.5 1.1.9-1.2 2.1-1.4-.5a7.7 7.7 0 0 1-1.5.9l-.3 1.5h-2.4l-.4-1.5a7.7 7.7 0 0 1-1.7-.2l-1 1.2-2.1-1.2.5-1.5a7.8 7.8 0 0 1-1.1-1.3l-1.5.2-.8-2.3 1.3-.8a8 8 0 0 1 .1-1.7L5.8 8l1.2-2.1 1.5.5a7.5 7.5 0 0 1 1.4-1l.2-1.5h2.4l.4 1.5a7.8 7.8 0 0 1 1.7.2l1-1.2 2.1 1.2-.5 1.5a7.7 7.7 0 0 1 1.1 1.3l1.5-.2.8 2.3-1.3.8a8 8 0 0 1 .1 1.7Z"/></svg></button>
          <div className="avatar">N</div>
        </div>
      </header>

      {showSettings && <section className="settings-panel"><form onSubmit={saveApiKey}><div><span className="eyebrow">SERVICIO DE MAPAS</span><h2>Conecta OpenCage</h2><p>La clave se guarda solo en este dispositivo. Crea una clave gratuita en opencagedata.com.</p></div><label htmlFor="api-key">API key</label><div className="settings-row"><input id="api-key" type="password" value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder="Pega tu clave de OpenCage" autoComplete="off"/><button className="button primary small" type="submit">Guardar clave</button></div></form></section>}

      {page === "map" ? <>
        <section className="welcome-row"><div><span className="eyebrow">TU PRÓXIMA RUTA EMPIEZA AQUÍ</span><h1>Muévete con intención.</h1><p>Tu ubicación, tus recorridos y los lugares que tienes cerca.</p></div><button className="button secondary" onClick={enableNotifications}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg> Activar alertas</button></section>

        <section className="workspace-grid">
          <div className="map-card">
            <div className="map-heading"><div><span className="eyebrow">MAPA EN VIVO</span><h2>{selectedTrack ? "Recorrido guardado" : "Tu zona"}</h2></div><button className="map-control" onClick={getLocation}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/></svg>Mi ubicación</button></div>
            <div className="map-wrap"><MapContainer center={center} zoom={13} scrollWheelZoom className="leaflet-map"><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/><RecenterMap center={center}/>{location && <Marker position={[location.lat, location.lng]} icon={pointIcon} />}{places.map((place) => <CircleMarker key={`${place.geometry.lat}-${place.geometry.lng}`} center={[place.geometry.lat, place.geometry.lng]} radius={7} pathOptions={{ color: "#fff", weight: 3, fillColor: "#e89548", fillOpacity: 1 }}><Popup>{place.formatted}</Popup></CircleMarker>)}{visibleRoute.length > 1 && <Polyline positions={visibleRoute.map((point) => [point.lat, point.lng])} pathOptions={{ color: "#245eea", weight: 5, opacity: 0.82 }}/>}</MapContainer>
              <div className="map-badge"><span className={isTracking ? "pulse-dot active" : "pulse-dot"}/>{isTracking ? "GPS registrando" : location ? "Ubicación actual" : "Esperando ubicación"}</div>
              <div className="map-zoom-note">{location ? `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}` : "Bogotá · Centrado en el mapa"}</div>
            </div>
            {address && <div className="address-line"><span className="mini-icon">⌖</span><span>{address}</span></div>}
          </div>

          <aside className="side-column">
            <section className="panel tracking-panel"><div className="panel-top"><span className="eyebrow">SESIÓN ACTUAL</span><span className={isTracking ? "live-label" : "idle-label"}><i />{isTracking ? "EN VIVO" : "LISTO"}</span></div><h2>{isTracking ? "Vas creando tu ruta" : "¿Salimos?"}</h2><p>{isTracking ? "El GPS está guardando tu recorrido en este dispositivo." : "Inicia el registro cuando estés listo para moverte."}</p><div className="tracking-stats"><div><span>DISTANCIA</span><strong>{formatDistance(distance)}</strong></div><div><span>DURACIÓN</span><strong>{formatDuration(elapsed)}</strong></div></div>{isTracking ? <button className="button danger full" onClick={() => stopTracking("Recorrido detenido manualmente")}>■ &nbsp; Detener recorrido</button> : <button className="button primary full" onClick={startTracking}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 12 7-12 7V5Z"/></svg> Iniciar recorrido</button>}{trackingStartedAt && <p className="started-at">Iniciado {formatDate(trackingStartedAt)}</p>}</section>

            <section className="panel sensor-panel"><div className="panel-heading"><div><span className="eyebrow">SENSORES DEL DISPOSITIVO</span><h2>Todo en orden</h2></div><span className="sensor-radar">⌁</span></div><div className="sensor-list"><div className="sensor-row"><span className="sensor-icon gps">⌖</span><span><b>Ubicación GPS</b><small>{location ? "Señal disponible" : "Pulsa “Mi ubicación”"}</small></span><i className={location ? "sensor-state good" : "sensor-state"}/></div><div className="sensor-row"><span className="sensor-icon motion">↗</span><span><b>Movimiento</b><small>{movementNote}</small></span><i className={isMoving ? "sensor-state good" : "sensor-state"}/></div><div className="sensor-row"><span className="sensor-icon wifi">⌁</span><span><b>Conectividad</b><small>{network.online ? `Red activa · ${network.type}` : "Modo sin conexión"}</small></span><i className={network.online ? "sensor-state good" : "sensor-state warn"}/></div><div className="sensor-row"><span className="sensor-icon battery">▰</span><span><b>Batería</b><small>{battery ? `${battery.level}%${battery.charging ? " · cargando" : ""}` : "Estado no disponible"}</small></span><i className={battery?.level <= 15 ? "sensor-state warn" : "sensor-state good"}/></div></div><p className="sensor-footnote">Los sensores se activan al usar sus funciones. El GPS se detiene automáticamente con batería baja.</p></section>
          </aside>
        </section>

        <section className="bottom-grid"><section className="panel places-panel"><div className="panel-heading"><div><span className="eyebrow">A TU ALREDEDOR</span><h2>Lugares cercanos</h2></div><span className="places-mark">✳</span></div><p>Busca sitios con OpenCage usando tu ubicación como referencia.</p><form className="places-search" onSubmit={(event) => { event.preventDefault(); findPlaces(); }}><input aria-label="Tipo de lugar" value={placesQuery} onChange={(event) => setPlacesQuery(event.target.value)} placeholder="Ej. parques, farmacias…"/><button className="search-button" type="submit" disabled={placesLoading} aria-label="Buscar lugares">{placesLoading ? "…" : "→"}</button></form>{places.length > 0 && <div className="place-results">{places.map((place) => <a className="place-result" key={place.annotations?.geohash || `${place.geometry.lat}-${place.geometry.lng}`} href={`https://www.openstreetmap.org/?mlat=${place.geometry.lat}&mlon=${place.geometry.lng}#map=16/${place.geometry.lat}/${place.geometry.lng}`} target="_blank" rel="noreferrer"><span className="place-pin">⌖</span><span><b>{place.formatted.split(",")[0]}</b><small>{place.formatted}</small></span><span className="place-arrow">{formatDistance(place.metersAway)}</span></a>)}</div>}{!apiKey && <small className="key-hint">Configura tu clave en el botón ⚙ para usar esta búsqueda.</small>}</section>

          <section className="panel camera-panel"><div className="panel-heading"><div><span className="eyebrow">MOMENTOS CON CONTEXTO</span><h2>Foto con ubicación</h2></div><span className="camera-mark">▧</span></div><p>Captura una imagen y añade sus coordenadas y la hora como marca de agua.</p><label className="button secondary full camera-button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3l1.5-2h7L17 7h3v12H4V7Zm8 3a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"/></svg> Tomar una foto<input type="file" accept="image/*" capture="environment" onChange={applyWatermark}/></label>{photo && <div className="photo-preview"><img src={photo} alt="Foto con marca de agua de ubicación"/><button className="button primary small" onClick={downloadPhoto}>Descargar foto</button></div>}</section>
        </section>
        {notice && <div className="toast" role="status"><span>✦</span>{notice}<button onClick={() => setNotice("")} aria-label="Cerrar aviso">×</button></div>}
      </> : <section className="history-page"><div className="history-header"><div><span className="eyebrow">TUS DATOS, EN TU DISPOSITIVO</span><h1>Mis recorridos</h1><p>Tu historial permanece guardado localmente y puedes exportarlo cuando quieras.</p></div><button className="button primary" onClick={() => exportTracks()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 17v3h16v-3"/></svg> Exportar JSON</button></div>
          {tracks.length === 0 ? <div className="empty-state"><div className="empty-icon">⌁</div><h2>Tu primera ruta te espera</h2><p>Cuando termines un recorrido, aparecerá aquí con su ruta, distancia y duración.</p><button className="button primary" onClick={() => setPage("map")}>Ir al mapa</button></div> : <div className="history-list">{tracks.map((track) => { const meters = track.points.slice(1).reduce((sum, point, index) => sum + distanceBetween(track.points[index], point), 0); return <article className="history-card" key={track.id}><div className="history-date"><span className="date-day">{new Date(track.startedAt).getDate()}</span><span>{new Intl.DateTimeFormat("es-CO", { month: "short" }).format(new Date(track.startedAt)).replace(".", "")}</span></div><div className="history-info"><h3>Recorrido · {formatDate(track.startedAt)}</h3><p>{track.points.length} puntos GPS registrados</p></div><div className="history-metric"><small>DISTANCIA</small><strong>{formatDistance(meters)}</strong></div><div className="history-metric"><small>DURACIÓN</small><strong>{formatDuration(track.seconds || 0)}</strong></div><div className="history-actions"><button className="text-button" onClick={() => showTrack(track)}>Ver mapa</button><button className="delete-button" onClick={() => deleteTrack(track.id)} aria-label="Eliminar recorrido">×</button></div></article>; })}</div>}
        </section>}
      <footer className="footer"><span>ruteo<span className="brand-dot">.</span> <small>Tu movimiento, mejor conectado.</small></span><span>GPS · OpenStreetMap · OpenCage</span></footer>
    </main>
  );
}

export default App;
