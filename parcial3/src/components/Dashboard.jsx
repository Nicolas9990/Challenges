import { useCallback, useEffect, useRef, useState } from "react";
import ReportFormModal from "./ReportFormModal";
import ReportMap from "./ReportMap";
import { getDeviceLocation, subscribeToAccelerometer } from "../services/device";
import { getPointConditions } from "../services/openMeteo";
import { createReport, fetchReports } from "../services/reports";

export default function Dashboard({ session, onToast, onSignOut }) {
  const [reports, setReports] = useState([]);
  const [position, setPosition] = useState(null);
  const [weather, setWeather] = useState(null);
  const [refreshingReports, setRefreshingReports] = useState(false);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [sample, setSample] = useState(null);
  const [capturing, setCapturing] = useState(false);
  const [formError, setFormError] = useState("");
  const [locationError, setLocationError] = useState("");
  const [sensorError, setSensorError] = useState("");
  const sensorHandle = useRef(null);
  const latestSample = useRef(null);

  const loadReports = useCallback(async () => {
    setRefreshingReports(true);
    try {
      setReports(await fetchReports());
    } catch (error) {
      onToast(`No se pudieron cargar los reportes: ${error.message}`);
    } finally {
      setRefreshingReports(false);
    }
  }, [onToast]);

  useEffect(() => { loadReports(); }, [loadReports]);
  useEffect(() => () => { sensorHandle.current?.remove(); }, []);

  const locate = async ({ notify = true } = {}) => {
    setLocating(true);
    setLocationError("");
    setWeather(null);
    try {
      const coords = await getDeviceLocation();
      setPosition([coords.latitude, coords.longitude]);
      const conditions = await getPointConditions(coords);
      if (!Number.isFinite(conditions.temperatura_c) || !Number.isFinite(conditions.humedad_pct)) {
        throw new Error("La respuesta del clima está incompleta. Intenta actualizar el punto.");
      }
      setWeather(conditions);
      if (notify) onToast("Ubicación y condiciones del punto actualizadas.");
    } catch (error) {
      const message = error?.message?.toLowerCase().includes("denied")
        ? "Permite el acceso a la ubicación para continuar."
        : `No se pudo obtener ubicación y clima: ${error.message}`;
      setLocationError(message);
      if (notify && !modalOpen) onToast(message);
    } finally {
      setLocating(false);
    }
  };

  const captureMotion = async () => {
    if (!position) {
      setSensorError("Primero captura la ubicación del reporte.");
      return;
    }
    setSensorError("");
    setCapturing(true);
    setSample(null);
    latestSample.current = null;
    try {
      sensorHandle.current = await subscribeToAccelerometer((reading) => {
        latestSample.current = reading;
        setSample(reading);
      });
      window.setTimeout(async () => {
        await sensorHandle.current?.remove();
        sensorHandle.current = null;
        setCapturing(false);
        if (!latestSample.current) {
          setSensorError("No llegaron lecturas. Verifica los permisos y prueba en un teléfono compatible.");
        }
      }, 3000);
    } catch (error) {
      setCapturing(false);
      setSensorError(`No se pudo iniciar el acelerómetro: ${error.message}`);
    }
  };

  const saveReport = async (event) => {
    event.preventDefault();
    setFormError("");
    const hasWeather = Number.isFinite(weather?.temperatura_c)
      && Number.isFinite(weather?.humedad_pct);
    if (!position) {
      setFormError("Captura tu ubicación para comenzar el reporte.");
      return;
    }
    if (!hasWeather) {
      setFormError("No tenemos el clima de este punto. Actualiza la ubicación e inténtalo de nuevo.");
      return;
    }
    if (!sample) {
      setFormError("Captura el movimiento del dispositivo durante 3 segundos antes de guardar.");
      return;
    }
    if (!category || !description.trim()) {
      setFormError("Selecciona una categoría y escribe una descripción para continuar.");
      return;
    }

    setSaving(true);
    try {
      const report = await createReport({
        user_id: session.user.id,
        categoria: category,
        descripcion: description.trim(),
        latitud: position[0],
        longitud: position[1],
        accel_x: sample.x,
        accel_y: sample.y,
        accel_z: sample.z,
        temperatura_c: weather.temperatura_c,
        humedad_pct: weather.humedad_pct,
        elevacion_m: weather.elevacion_m,
      });
      setReports((currentReports) => [report, ...currentReports]);
      setModalOpen(false);
      setCategory("");
      setDescription("");
      setSample(null);
      setFormError("");
      onToast("Reporte guardado correctamente.");
    } catch (error) {
      setFormError(`No se pudo guardar. ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const openReportForm = () => {
    setModalOpen(true);
    setFormError("");
    setLocationError("");
    setSensorError("");
    if (!position) locate();
  };

  const displayName = session.user.email?.split("@")[0] ?? "Usuario";

  return (
    <>
      <div className="dashboard">
        <header className="topbar">
          <a className="wordmark" href="#inicio">
            <span className="brand-mark small">C<span>•</span></span> campus<span className="wordmark-light">cuida</span>
          </a>
          <div className="profile">
            <span className="avatar">{displayName.slice(0, 1).toUpperCase()}</span>
            <span>{displayName}</span>
            <button onClick={onSignOut}>Salir</button>
          </div>
        </header>
        <main className="main-layout">
          <section className="intro">
            <div><p className="eyebrow">CENTRO DE REPORTES</p><h1>Hola, {displayName}.</h1><p>¿Qué necesita atención hoy en el campus?</p></div>
            <span className="status-pill"><i /> Comunidad activa</span>
          </section>
          <ReportMap
            reports={reports}
            position={position}
            onLocate={() => locate({ notify: false })}
            onRefresh={loadReports}
            locating={locating}
            refreshing={refreshingReports}
          />
          <section className="bottom-row">
            <div className="weather-card">
              <div className="weather-icon">☀</div>
              <div>
                <p className="eyebrow">CONDICIONES DEL PUNTO</p>
                <h3>{weather ? `${weather.temperatura_c}°` : "—°"} <small>{weather ? `${weather.humedad_pct}% humedad` : "Ubícate en el mapa"}</small></h3>
                <p>{weather ? `Elevación ${weather.elevacion_m ?? "—"} m · Open-Meteo` : "Consulta el clima al tocar Ubicarme"}</p>
              </div>
            </div>
            <button className="create-card" onClick={openReportForm}>
              <span className="plus">＋</span>
              <span><small>¿Viste algo que reportar?</small><strong>Crear un reporte</strong></span>
              <span className="arrow">↗</span>
            </button>
          </section>
          <footer className="page-foot">Cada reporte ayuda a construir un campus más seguro y accesible.</footer>
        </main>
      </div>
      <ReportFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={saveReport}
        onLocate={() => locate({ notify: false })}
        position={position}
        weather={weather}
        locating={locating}
        locationError={locationError}
        sample={sample}
        capturing={capturing}
        sensorError={sensorError}
        onCaptureMotion={captureMotion}
        category={category}
        setCategory={setCategory}
        description={description}
        setDescription={setDescription}
        saving={saving}
        formError={formError}
      />
    </>
  );
}
