import { useEffect } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";

const REPORT_ICON = L.divIcon({ className: "report-pin", html: "<span></span>", iconSize: [22, 22], iconAnchor: [11, 11] });
const LOCATION_ICON = L.divIcon({ className: "current-pin", html: "<span></span>", iconSize: [24, 24], iconAnchor: [12, 12] });

function FollowLocation({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.flyTo(position, 17, { duration: 0.7 });
  }, [map, position]);
  return null;
}

function ReportPopup({ report }) {
  return (
    <div className="popup">
      <b>{report.categoria}</b>
      <p>{report.descripcion}</p>
      <small>{new Date(report.created_at).toLocaleString("es-CO")}</small>
      <p>{report.temperatura_c ?? "—"} °C · {report.humedad_pct ?? "—"}% humedad</p>
      <small>Elevación: {report.elevacion_m ?? "—"} m</small>
    </div>
  );
}

function Spinner() {
  return <span className="inline-spinner" aria-hidden="true" />;
}

export default function ReportMap({ reports, position, onLocate, onRefresh, locating, refreshing }) {
  const initialPosition = position ?? [3.4516, -76.532];

  return (
    <section className="map-card">
      <div className="map-heading">
        <div><p className="eyebrow">MAPA DEL CAMPUS</p><h2>Incidencias cerca de ti</h2></div>
        <button className="locate-button" onClick={onLocate} disabled={locating}>
          {locating ? <><Spinner /> Buscando…</> : <>◎ <span>Ubicarme</span></>}
        </button>
      </div>
      <div className="map-wrap">
        <MapContainer center={initialPosition} zoom={15} scrollWheelZoom className="leaflet-map">
          <FollowLocation position={position} />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {position && <Marker position={position} icon={LOCATION_ICON}><Popup>Tu ubicación actual</Popup></Marker>}
          {reports.map((report) => (
            <Marker key={report.id} position={[Number(report.latitud), Number(report.longitud)]} icon={REPORT_ICON}>
              <Popup><ReportPopup report={report} /></Popup>
            </Marker>
          ))}
        </MapContainer>
        <div className="map-legend">
          <span><i className="legend-report" /> Reportes ({reports.length})</span>
          <span><i className="legend-location" /> Tu ubicación</span>
        </div>
      </div>
      <div className="map-footer">
        <span>{refreshing ? "Actualizando reportes…" : "Mostrando reportes guardados en el campus"}</span>
        <button onClick={onRefresh} disabled={refreshing}>
          {refreshing ? <><Spinner /> Cargando</> : "↻ Actualizar"}
        </button>
      </div>
    </section>
  );
}
