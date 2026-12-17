"use client";

import { useEffect, useState } from "react";
import SiteBrand from "@/components/SiteBrand";
import { Download, Smartphone } from "lucide-react";

type ReleaseState = {
  available: boolean;
  version?: string | null;
  publishedAt?: string | null;
};

export default function InstallLanding() {
  const [release, setRelease] = useState<ReleaseState | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/app-download?check=1", { cache: "no-store" })
      .then(response => response.json())
      .then(data => {
        if (active) setRelease({
          available: Boolean(data.available),
          version: data.version ?? null,
          publishedAt: data.publishedAt ?? null
        });
      })
      .catch(() => {
        if (active) setRelease({ available: false });
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => { active = false; };
  }, []);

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
          <button className="cf-install-button" type="button" disabled>
            <Smartphone size={19} />
            <span>{checking ? "Sprawdzanie aplikacji…" : "Instalator w przygotowaniu"}</span>
          </button>
        )}

        {!checking && canInstall && release?.version && (
          <span className="cf-install-version">Wersja {release.version}</span>
        )}
        {!checking && !canInstall && (
          <span className="cf-install-status">Aplikacja Android będzie dostępna tutaj po opublikowaniu instalatora.</span>
        )}
      </section>

      <footer className="cf-install-footer">
        <SiteBrand href="/" size="small" showText={false} />
        <span>CookForever 🥦</span>
      </footer>
    </main>
  );
}
