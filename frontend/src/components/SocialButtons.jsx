import { useEffect, useRef, useState } from "react";
import { API } from "../config.js";
import { GoogleIcon, FacebookIcon } from "./Icons.jsx";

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
  const googlePopup = useRef(null);
  const googlePopupMonitor = useRef(null);
  const onLoginRef = useRef(onLogin);
  const onErrorRef = useRef(onError);
  const rememberRef = useRef(remember);
  const [facebookReady, setFacebookReady] = useState(false);
  const [facebookLoading, setFacebookLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const facebookAppId = import.meta.env.VITE_FACEBOOK_APP_ID;
  const facebookVersion = import.meta.env.VITE_FACEBOOK_GRAPH_API_VERSION || "v23.0";

  useEffect(() => {
    onLoginRef.current = onLogin;
    onErrorRef.current = onError;
    rememberRef.current = remember;
  }, [onError, onLogin, remember]);

  useEffect(() => {
    let active = true;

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
  }, [facebookAppId, facebookVersion]);

  useEffect(() => {
    async function handleGoogleMessage(event) {
      const backendOrigin = new URL(API, window.location.origin).origin;
      if (event.origin !== backendOrigin || event.source !== googlePopup.current) return;
      if (event.data?.type !== "google-auth-result") return;

      if (googlePopupMonitor.current) {
        window.clearInterval(googlePopupMonitor.current);
        googlePopupMonitor.current = null;
      }
      const popup = googlePopup.current;
      googlePopup.current = null;
      if (popup && !popup.closed) popup.close();
      setGoogleLoading(false);

      if (typeof event.data.token !== "string" || !event.data.token) {
        onErrorRef.current(event.data.message || "Google sign-in could not be completed.");
        return;
      }

      try {
        const response = await fetch(`${API}/me`, {
          headers: { Authorization: `Bearer ${event.data.token}` },
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Google sign-in failed.");
        onLoginRef.current(event.data.token, data.user, rememberRef.current);
      } catch (error) {
        onErrorRef.current(error instanceof TypeError
          ? "Cannot reach the server. Is the backend running?"
          : error.message);
      }
    }

    window.addEventListener("message", handleGoogleMessage);
    return () => {
      window.removeEventListener("message", handleGoogleMessage);
      if (googlePopupMonitor.current) window.clearInterval(googlePopupMonitor.current);
      if (googlePopup.current && !googlePopup.current.closed) googlePopup.current.close();
    };
  }, []);

  function handleGoogleLogin() {
    if (googlePopup.current && !googlePopup.current.closed) return;

    const popup = window.open(`${API}/google`, "google-sign-in", "popup,width=500,height=650");
    if (!popup) {
      onErrorRef.current("Allow pop-ups to sign in with Google.");
      return;
    }

    googlePopup.current = popup;
    setGoogleLoading(true);
    googlePopupMonitor.current = window.setInterval(() => {
      if (!popup.closed) return;
      window.clearInterval(googlePopupMonitor.current);
      googlePopupMonitor.current = null;
      googlePopup.current = null;
      setGoogleLoading(false);
      onErrorRef.current("Google sign-in was cancelled.");
    }, 500);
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
        <button type="button" className="social" onClick={handleGoogleLogin} disabled={googleLoading}>
          <GoogleIcon /> {googleLoading ? "Connecting..." : "Google"}
        </button>
        <button type="button" className="social" onClick={handleFacebookLogin} disabled={facebookLoading}>
          <FacebookIcon /> {facebookLoading ? "Connecting..." : "Facebook"}
        </button>
      </div>
    </>
  );
}
