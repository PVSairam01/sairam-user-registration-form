import { useEffect, useRef, useState } from "react";
import { API } from "../config.js";
import { GoogleIcon, FacebookIcon } from "./Icons.jsx";

const GOOGLE_SCRIPT_ID = "google-identity-services";
const FACEBOOK_SCRIPT_ID = "facebook-javascript-sdk";

function loadScript(id, src) {
  const existingScript = document.getElementById(id);
  if (existingScript?.dataset.loaded === "true") return Promise.resolve();

  return new Promise((resolve, reject) => {
    const script = existingScript || document.createElement("script");
    script.id = id;
    script.src = src;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      script.dataset.loaded = "true";
      resolve();
    };
    script.onerror = () => reject(new Error("Could not load the sign-in provider."));
    if (!existingScript) document.head.appendChild(script);
  });
}

export default function SocialButtons({ onLogin, onError, remember = false }) {
  const googleButton = useRef(null);
  const onLoginRef = useRef(onLogin);
  const onErrorRef = useRef(onError);
  const rememberRef = useRef(remember);
  const [facebookReady, setFacebookReady] = useState(false);
  const [facebookLoading, setFacebookLoading] = useState(false);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const facebookAppId = import.meta.env.VITE_FACEBOOK_APP_ID;
  const facebookVersion = import.meta.env.VITE_FACEBOOK_GRAPH_API_VERSION || "v23.0";

  useEffect(() => {
    onLoginRef.current = onLogin;
    onErrorRef.current = onError;
    rememberRef.current = remember;
  }, [onError, onLogin, remember]);

  useEffect(() => {
    let active = true;

    if (googleClientId && googleButton.current) {
      loadScript(GOOGLE_SCRIPT_ID, "https://accounts.google.com/gsi/client")
        .then(() => {
          if (!active || !window.google?.accounts?.id || !googleButton.current) return;

          window.google.accounts.id.initialize({
            client_id: googleClientId,
            callback: async ({ credential }) => {
              try {
                const response = await fetch(`${API}/google`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ credential }),
                });
                const data = await response.json();
                if (!response.ok) throw new Error(data.message || "Google sign-in failed.");
                onLoginRef.current(data.token, data.user, rememberRef.current);
              } catch (error) {
                onErrorRef.current(error instanceof TypeError
                  ? "Cannot reach the server. Is the backend running?"
                  : error.message);
              }
            },
          });
          window.google.accounts.id.renderButton(googleButton.current, {
            theme: "outline",
            size: "large",
            text: "continue_with",
            shape: "rectangular",
            width: Math.max(120, Math.floor(googleButton.current.getBoundingClientRect().width)),
          });
        })
        .catch((error) => {
          if (active) onErrorRef.current(error.message);
        });
    }

    if (facebookAppId) {
      loadScript(FACEBOOK_SCRIPT_ID, "https://connect.facebook.net/en_US/sdk.js")
        .then(() => {
          if (!active || !window.FB) return;
          window.FB.init({
            appId: facebookAppId,
            cookie: true,
            xfbml: false,
            version: facebookVersion,
          });
          setFacebookReady(true);
        })
        .catch((error) => {
          if (active) onErrorRef.current(error.message);
        });
    }

    return () => {
      active = false;
    };
  }, [facebookAppId, facebookVersion, googleClientId]);

  function showProviderSetupError(provider) {
    onErrorRef.current(`${provider} sign-in is not configured. Add its client ID to the frontend .env file.`);
  }

  function handleFacebookLogin() {
    if (!facebookAppId) {
      showProviderSetupError("Facebook");
      return;
    }
    if (!facebookReady) {
      onErrorRef.current("Facebook sign-in is still loading. Please try again.");
      return;
    }

    setFacebookLoading(true);
    window.FB.login(async (result) => {
      const accessToken = result.authResponse?.accessToken;
      if (!accessToken) {
        setFacebookLoading(false);
        onErrorRef.current("Facebook sign-in was cancelled or permission was not granted.");
        return;
      }

      try {
        const response = await fetch(`${API}/facebook`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accessToken }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Facebook sign-in failed.");
        onLoginRef.current(data.token, data.user, rememberRef.current);
      } catch (error) {
        onErrorRef.current(error instanceof TypeError
          ? "Cannot reach the server. Is the backend running?"
          : error.message);
      } finally {
        setFacebookLoading(false);
      }
    }, { scope: "email" });
  }

  return (
    <>
      <div className="divider"><span>Or continue with</span></div>
      <div className="social-row">
        {googleClientId
          ? <div className="google-signin-container" ref={googleButton} />
          : <button type="button" className="social" onClick={() => showProviderSetupError("Google")}><GoogleIcon /> Google</button>}
        <button type="button" className="social" onClick={handleFacebookLogin} disabled={facebookLoading}>
          <FacebookIcon /> {facebookLoading ? "Connecting..." : "Facebook"}
        </button>
      </div>
    </>
  );
}
