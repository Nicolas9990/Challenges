import { useState } from "react";
import { IonButton } from "@ionic/react";

export default function AuthScreen({
  configured,
  authMode,
  setAuthMode,
  email,
  setEmail,
  password,
  setPassword,
  authBusy,
  onSubmit,
}) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <main className="auth-screen">
      <section className="auth-card">
        <div className="brand-mark">C<span>•</span></div>
        <p className="eyebrow">CAMPUS · REPORTE CIUDADANO</p>
        <h1>Un campus mejor<br />empieza aquí.</h1>
        <p className="muted">Reporta un punto que necesita atención y ayúdanos a cuidarlo.</p>
        {!configured ? (
          <div className="notice">
            Configura `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` para activar el acceso.
          </div>
        ) : (
          <form onSubmit={onSubmit}>
            <label className="auth-field">
              <span className="auth-field-label">Correo institucional</span>
              <span className="auth-field-control">
                <span className="auth-field-icon" aria-hidden="true">@</span>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nombre@universidad.edu"
                  autoComplete="email"
                  inputMode="email"
                  required
                />
              </span>
              <small className="auth-field-hint">Usa el correo asociado a tu campus.</small>
            </label>
            <label className="auth-field">
              <span className="auth-field-label">Contraseña</span>
              <span className="auth-field-control">
                <span className="auth-field-icon lock-icon" aria-hidden="true">⌑</span>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={authMode === "login" ? "Tu contraseña" : "Crea una de mínimo 6 caracteres"}
                  autoComplete={authMode === "login" ? "current-password" : "new-password"}
                  minLength={6}
                  required
                />
                <button
                  className="password-toggle"
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  {showPassword ? "Ocultar" : "Mostrar"}
                </button>
              </span>
              {authMode === "register" && <small className="auth-field-hint">Al menos 6 caracteres.</small>}
            </label>
            <IonButton expand="block" className="primary-button" type="submit" disabled={authBusy}>
              {authMode === "login" ? "Ingresar" : "Crear cuenta"}
            </IonButton>
            <button
              className="text-button"
              type="button"
              onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}
            >
              {authMode === "login" ? "¿Primera vez? Crear cuenta" : "Ya tengo una cuenta"}
            </button>
          </form>
        )}
        <div className="auth-foot">Ubicación responsable · Comunidad universitaria</div>
      </section>
      <div className="auth-art">
        <div className="sun" />
        <div className="art-card">Cuidar el campus<br /><strong>es tarea de todos.</strong></div>
      </div>
    </main>
  );
}
