"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslation } from "@/i18n/hooks";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { useGoogleLogin } from "@/hooks/useGoogleLogin";

// Minimal types for Google Identity Services (https://accounts.google.com/gsi/client)
interface GoogleCredentialResponse {
  credential: string;
}
interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    ux_mode?: "popup" | "redirect";
    use_fedcm_for_prompt?: boolean;
  }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleAccountsId } };
  }
}

const GSI_SRC = "https://accounts.google.com/gsi/client";

/** Load Google's script once for the whole app. */
function loadGoogleScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject();
  if (window.google?.accounts?.id) return Promise.resolve();

  return new Promise((resolve, reject) => {
    let script = document.querySelector<HTMLScriptElement>(
      `script[src="${GSI_SRC}"]`,
    );
    if (!script) {
      script = document.createElement("script");
      script.src = GSI_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", () => resolve(), { once: true });
    script.addEventListener("error", () => reject(), { once: true });
  });
}

/**
 * Google's official "Continue with Google" button. Hidden until a Google
 * Client ID is set in the dashboard (Site settings).
 */
export function GoogleSignInButton() {
  const { t, i18n } = useTranslation("auth");
  const { data: settings } = useSiteSettings();
  const clientId = settings?.data?.google_client_id || "";
  const googleLogin = useGoogleLogin();
  const containerRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  // Keep the latest mutate without re-rendering Google's button
  const mutateRef = useRef(googleLogin.mutate);
  useEffect(() => {
    mutateRef.current = googleLogin.mutate;
  }, [googleLogin.mutate]);

  useEffect(() => {
    if (!clientId || !containerRef.current) return;
    let cancelled = false;

    loadGoogleScript()
      .then(() => {
        const container = containerRef.current;
        if (cancelled || !container || !window.google) return;

        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => mutateRef.current(response.credential),
          ux_mode: "popup",
        });

        container.innerHTML = "";
        window.google.accounts.id.renderButton(container, {
          type: "standard",
          theme: "outline",
          size: "large",
          shape: "pill",
          text: "continue_with",
          logo_alignment: "center",
          width: Math.min(container.offsetWidth || 320, 400),
          locale: i18n.language === "ar" ? "ar" : "en",
        });
      })
      .catch(() => !cancelled && setFailed(true));

    return () => {
      cancelled = true;
    };
  }, [clientId, i18n.language]);

  if (!clientId) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-[#3A0F0E]/15" />
        <span className="text-xs text-[#8C8C8C]">{t("social.or")}</span>
        <div className="h-px flex-1 bg-[#3A0F0E]/15" />
      </div>

      <div className="relative flex justify-center">
        <div
          ref={containerRef}
          className="w-full flex justify-center min-h-[44px]"
          aria-label={t("social.google")}
        />
        {googleLogin.isPending && (
          <div className="absolute inset-0 flex items-center justify-center rounded-full bg-white/70">
            <div className="w-5 h-5 border-2 border-[#3A0F0E] border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>

      {failed && (
        <p className="text-xs text-center text-red-600">
          {t("social.googleUnavailable")}
        </p>
      )}
    </div>
  );
}
