// "Sign in with Google" button. Shown only when the backend has GOOGLE_CLIENT_ID set.
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { authApi } from "../../api/services";
import { errorMessage } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { homeFor } from "../../components/layout/Guards";

const SCRIPT = "https://accounts.google.com/gsi/client";

function loadGoogleScript() {
  return new Promise<void>((resolve, reject) => {
    if ((window as any).google?.accounts?.id) return resolve();
    let tag = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT}"]`);
    if (!tag) {
      tag = document.createElement("script");
      tag.src = SCRIPT;
      tag.async = true;
      document.head.appendChild(tag);
    }
    tag.addEventListener("load", () => resolve());
    tag.addEventListener("error", () => {
      tag?.remove();
      reject(new Error("Could not load Google Sign-In. Check your internet connection."));
    });
  });
}

export function GoogleSignIn({ onError }: { onError: (message: string | null) => void }) {
  const { loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const holder = useRef<HTMLDivElement>(null);
  const [clientId, setClientId] = useState<string | null>(null);

  useEffect(() => {
    authApi.config().then((c) => setClientId(c.google_client_id)).catch(() => setClientId(null));
  }, []);

  useEffect(() => {
    if (!clientId) return;
    let active = true;
    loadGoogleScript()
      .then(() => {
        const google = (window as any).google;
        if (!active || !holder.current) return;
        google.accounts.id.initialize({
          client_id: clientId,
          callback: async ({ credential }: { credential: string }) => {
            onError(null);
            try {
              const user = await loginWithGoogle(credential);
              navigate(homeFor(user, (location.state as any)?.from), { replace: true });
            } catch (err) {
              onError(errorMessage(err));
            }
          }
        });
        google.accounts.id.renderButton(holder.current, {
          theme: "outline", size: "large", text: "signin_with",
          width: Math.min(holder.current.offsetWidth || 400, 400)
        });
      })
      .catch((err) => active && onError(errorMessage(err)));
    return () => { active = false; };
  }, [clientId]);

  if (!clientId) return null;
  return <div ref={holder} style={{ marginTop: 14, display: "flex", justifyContent: "center", minHeight: 44 }} />;
}
