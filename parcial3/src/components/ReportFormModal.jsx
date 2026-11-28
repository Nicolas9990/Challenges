import { IonModal } from "@ionic/react";

const CATEGORIES = [
  { name: "Obstáculo", description: "Sendero bloqueado, inundación u otro paso obstruido", mark: "01" },
  { name: "Infraestructura", description: "Luminaria, mobiliario o instalación dañada", mark: "02" },
  { name: "Otro", description: "Una situación diferente que requiere atención", mark: "03" },
];

function StepHeading({ number, title, detail, complete = false }) {
  return (
    <div className={`step-label ${complete ? "is-complete" : ""}`}>
      <span>{complete ? "✓" : number}</span>
      <div><strong>{title}</strong><small>{detail}</small></div>
      <i className="step-status">{complete ? "Listo" : "Pendiente"}</i>
    </div>
  );
}

function InlineSpinner() {
  return <span className="inline-spinner" aria-hidden="true" />;
}

export default function ReportFormModal({
  isOpen,
  onClose,
  onSubmit,
  onLocate,
  position,
  weather,
  locating,
  locationError,
  sample,
  capturing,
  sensorError,
  onCaptureMotion,
  category,
  setCategory,
  description,
  setDescription,
  saving,
  formError,
}) {
  const locationReady = Boolean(position && Number.isFinite(weather?.temperatura_c) && Number.isFinite(weather?.humedad_pct));

  return (
    <IonModal isOpen={isOpen} onDidDismiss={onClose} className="report-modal">
      <div className="modal-shell">
        <div className="modal-head">
          <div>
            <p className="eyebrow">NUEVA INCIDENCIA</p>
            <h2>Cuéntanos qué necesita atención</h2>
            <p className="modal-subtitle">Completa estos pasos para enviar tu reporte.</p>
          </div>
          <button className="close-button" onClick={onClose} aria-label="Cerrar formulario">×</button>
        </div>
        <form onSubmit={onSubmit} noValidate>
          <section className="step-block">
            <StepHeading number="01" title="Ubicación y clima" detail="Datos del sitio donde ocurre" complete={locationReady} />
            <div className={`context-box ${locationReady ? "context-ready" : ""}`}>
              <div className="context-row">
                <span className="context-icon">◎</span>
                <span className="context-copy">
                  <strong>{position ? "Ubicación capturada" : "Ubicación pendiente"}</strong>
                  <small>{position ? `${position[0].toFixed(5)}, ${position[1].toFixed(5)}` : "Necesitamos tu posición para ubicar el reporte"}</small>
                </span>
              </div>
              <div className="context-row">
                <span className="context-icon sun-icon">☀</span>
                <span className="context-copy">
                  <strong>{weather ? `${weather.temperatura_c} °C · ${weather.humedad_pct}% humedad` : "Clima pendiente"}</strong>
                  <small>{weather ? `Elevación ${weather.elevacion_m ?? "—"} m · Open-Meteo` : "Se consulta junto con la ubicación"}</small>
                </span>
              </div>
              <button type="button" className="inline-action" onClick={onLocate} disabled={locating}>
                {locating ? <><InlineSpinner /> Actualizando punto…</> : locationReady ? "Actualizar ubicación y clima" : "Capturar mi ubicación"}
              </button>
              {locationError && <p className="inline-error" role="alert">{locationError}</p>}
            </div>
          </section>

          <section className="step-block">
            <StepHeading number="02" title="Movimiento del dispositivo" detail="Mide durante 3 segundos" complete={Boolean(sample && !capturing)} />
            <div className={`sensor-box ${sample && !capturing ? "sensor-ready" : ""}`}>
              <div className="sensor-readings">
                {["x", "y", "z"].map((axis) => (
                  <div className="axis" key={axis}>
                    <small>EJE {axis.toUpperCase()}</small>
                    <strong>{sample ? sample[axis].toFixed(2) : "— —"}</strong>
                    <small>m/s²</small>
                  </div>
                ))}
              </div>
              <button type="button" className="capture-button" onClick={onCaptureMotion} disabled={capturing || !position}>
                {capturing ? <><InlineSpinner /> Midiendo… mueve el teléfono</> : sample ? "Volver a medir" : "Iniciar medición · 3 s"}
              </button>
              {!position && <small className="helper-text">Primero captura la ubicación.</small>}
              {sensorError && <p className="inline-error" role="alert">{sensorError}</p>}
            </div>
          </section>

          <section className="step-block description-step">
            <StepHeading number="03" title="Describe el hallazgo" detail="Elige una categoría y agrega contexto" complete={Boolean(category && description.trim())} />
            <div className="form-label">Categoría <span>Selecciona una opción</span></div>
            <div className="category-options" role="group" aria-label="Categoría del reporte">
              {CATEGORIES.map((option) => (
                <button
                  type="button"
                  key={option.name}
                  className={`category-option ${category === option.name ? "selected" : ""}`}
                  aria-pressed={category === option.name}
                  onClick={() => setCategory(option.name)}
                >
                  <span className="category-mark">{option.mark}</span>
                  <span className="category-copy"><strong>{option.name}</strong><small>{option.description}</small></span>
                  <span className="category-check" aria-hidden="true">✓</span>
                </button>
              ))}
            </div>
            <label className="form-label description-label" htmlFor="report-description">Descripción <span>Máximo 240 caracteres</span></label>
            <textarea
              id="report-description"
              className="description-input"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Ej. El sendero junto al bloque B está bloqueado por una rama caída…"
              maxLength={240}
              rows={3}
            />
            <div className="character-count">{description.length}/240</div>
          </section>

          {formError && <div className="form-error" role="alert">{formError}</div>}
          <div className="modal-actions">
            <button type="button" className="cancel-button" onClick={onClose} disabled={saving}>Cancelar</button>
            <button type="submit" className="save-button" disabled={saving || capturing}>
              {saving ? <><InlineSpinner /> Guardando reporte…</> : <>Enviar reporte <span aria-hidden="true">→</span></>}
            </button>
          </div>
        </form>
      </div>
    </IonModal>
  );
}
