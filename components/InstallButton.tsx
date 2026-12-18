"use client";

import { useEffect, useState } from "react";
import Icon from "@/components/ui/Icon";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/** Shows an "Install app" button when the browser offers install. */
export default function InstallButton() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    function onPrompt(e: Event) {
      e.preventDefault();
      setPromptEvent(e as BeforeInstallPromptEvent);
    }
    function onInstalled() {
      setInstalled(true);
      setPromptEvent(null);
    }
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) setInstalled(true);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed || !promptEvent) return null;

  return (
    <button
      type="button"
      onClick={async () => {
        const event = promptEvent;
        setPromptEvent(null);
        try {
          await event.prompt();
          await event.userChoice;
        } catch {
          // The user closed the install prompt. Nothing else to do.
        }
      }}
      className="flex w-full items-center gap-2.5 rounded-xl border border-violet-400/25 bg-violet-500/10 px-3 py-2.5 text-sm font-medium text-violet-200 transition hover:bg-violet-500/20 focus-visible:outline-2 focus-visible:outline-violet-400"
    >
      <Icon name="install" className="h-4 w-4" />
      Install app
    </button>
  );
}
