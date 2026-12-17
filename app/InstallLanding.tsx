"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, RefreshCw, Smartphone } from "lucide-react";

type ReleaseState = {
  available: boolean;
  version?: string | null;
  publishedAt?: string | null;
};

export default function InstallLanding() {
  const [release, setRelease] = useState<ReleaseState | null>(null);
  const [checking, setChecking] = useState(true);
  const [checkFailed, setCheckFailed] = useState(false);

  const checkRelease = useCallback(async () => {
    setChecking(true);
    setCheckFailed(false);
    try {
      const response = await fetch("/api/app-download?check=1", {
        cache: "no-store"
      });
      if (!response.ok) throw new Error("Nie udało się sprawdzić wydania.");
      const data = await response.json();
      setRelease({
        available: Boolean(data.available),
        version: data.version ?? null,
        publishedAt: data.publishedAt ?? null
      });
    } catch {
      setRelease(null);
      setCheckFailed(true);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void checkRelease();
  }, [checkRelease]);

  const canInstall = Boolean(release?.available);

  return (
    <main className="cf-install-page">
      <section className="cf-install-content" aria-labelledby="cf-install-title">
        <div className="cf-install-icon">
          <img src="/api/site-assets/app-icon" alt="Ikona CookForever" />
        </div>

        <h1 id="cf-install-title">CookForever 🥦</h1>
        <p className="cf-install-description">
          Twoja kulinarna przestrzeń. Wszystko, czego potrzebujesz, w jednej aplikacji.
        </p>

        {canInstall ? (
          <a className="cf-install-button" href="/api/app-download">
            <Download size={19} />
            <span>Pobierz aplikację</span>
          </a>
        ) : (
          <button
            className="cf-install-button"
            type="button"
            onClick={checkRelease}
            disabled={checking}
          >
            {checking ? <Smartphone size={19} /> : <RefreshCw size={19} />}
            <span>{checking ? "Sprawdzanie wydania…" : "Sprawdź ponownie"}</span>
          </button>
        )}

        {!checking && canInstall && release?.version && (
          <span className="cf-install-version">Wersja {release.version}</span>
        )}
        {!checking && !canInstall && (
          <span className="cf-install-status" role="status">
            {checkFailed
              ? "Nie udało się sprawdzić dostępności instalatora. Spróbuj ponownie."
              : "Pierwszy instalator Android nie został jeszcze opublikowany. Pobieranie pojawi się tutaj po udostępnieniu podpisanego pliku APK."}
          </span>
        )}
      </section>
    </main>
  );
}
