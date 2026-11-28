import { useEffect, useState } from "react";
import { IonApp, IonContent, IonLoading, IonPage, IonToast } from "@ionic/react";
import AuthScreen from "./components/AuthScreen";
import Dashboard from "./components/Dashboard";
import { supabase } from "./lib/supabase";
import "@ionic/react/css/core.css";
import "@ionic/react/css/normalize.css";
import "@ionic/react/css/structure.css";
import "@ionic/react/css/typography.css";
import "leaflet/dist/leaflet.css";
import "./App.css";

export default function App() {
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(!supabase);
  const [authMode, setAuthMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!supabase) return undefined;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
    });
    return () => authListener.subscription.unsubscribe();
  }, []);

  const submitAuth = async (event) => {
    event.preventDefault();
    if (!supabase) return;
    setAuthBusy(true);
    try {
      const credentials = { email, password };
      const result = authMode === "login"
        ? await supabase.auth.signInWithPassword(credentials)
        : await supabase.auth.signUp(credentials);
      if (result.error) setToast(result.error.message);
      else if (authMode === "register" && !result.data.session) {
        setToast("Cuenta creada. Revisa tu correo para confirmar el registro.");
      }
    } catch (error) {
      setToast(`No se pudo completar el acceso: ${error.message}`);
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <IonApp>
      <IonPage>
        <IonContent fullscreen>
          {session ? (
            <Dashboard session={session} onToast={setToast} onSignOut={() => supabase.auth.signOut()} />
          ) : authReady ? (
            <AuthScreen
              configured={Boolean(supabase)}
              authMode={authMode}
              setAuthMode={setAuthMode}
              email={email}
              setEmail={setEmail}
              password={password}
              setPassword={setPassword}
              authBusy={authBusy}
              onSubmit={submitAuth}
            />
          ) : null}
          <IonLoading isOpen={!authReady || authBusy} message={authBusy ? "Conectando…" : "Cargando sesión…"} />
          <IonToast
            isOpen={Boolean(toast)}
            message={toast}
            duration={3500}
            onDidDismiss={() => setToast("")}
          />
        </IonContent>
      </IonPage>
    </IonApp>
  );
}
