import React, { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";

function isAppInstalled() {
  return window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
}

export default function InstallAppPrompt() {
  const [installEvent, setInstallEvent] = useState(null);
  const [isIos, setIsIos] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [showIosSteps, setShowIosSteps] = useState(false);

  useEffect(() => {
    const userAgent = window.navigator.userAgent.toLowerCase();
    setIsIos(/iphone|ipad|ipod/.test(userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    setIsInstalled(isAppInstalled());

    const handleInstallPrompt = (event) => {
      event.preventDefault();
      setInstallEvent(event);
    };
    const handleInstalled = () => {
      setIsInstalled(true);
      setInstallEvent(null);
    };

    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const installApp = async () => {
    if (!installEvent) {
      setShowIosSteps(true);
      return;
    }

    try {
      await installEvent.prompt();
      const { outcome } = await installEvent.userChoice;
      if (outcome === "accepted") setIsDismissed(true);
      setInstallEvent(null);
    } catch {
      setShowIosSteps(true);
    }
  };

  if (isInstalled || isDismissed || (!installEvent && !isIos)) return null;

  return (
    <aside className="install-app-prompt" aria-label="Instalar aplicación">
      <span className="install-app-icon"><Download size={18} /></span>
      <div className="install-app-copy">
        <strong>Instala Salón Armenia</strong>
        {showIosSteps ? (
          <p>
            Toca <Share size={13} aria-label="Compartir" /> Compartir y luego “Agregar a pantalla de inicio”.
          </p>
        ) : (
          <p>Accede más rápido desde la pantalla de inicio de tu celular.</p>
        )}
      </div>
      {!showIosSteps && (
        <button type="button" className="install-app-action" onClick={installApp}>
          {installEvent ? "Instalar" : "Cómo instalar"}
        </button>
      )}
      <button
        type="button"
        className="install-app-dismiss"
        onClick={() => setIsDismissed(true)}
        aria-label="Cerrar aviso de instalación"
      >
        <X size={15} />
      </button>
    </aside>
  );
}
