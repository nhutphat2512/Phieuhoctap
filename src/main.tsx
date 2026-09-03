import { installGlobalSafeJson } from "./utils/safeJson";
// Install global protection against circular JSON errors (e.g. Firestore internal WebChannel Y2/Ka)
installGlobalSafeJson();

import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { setupGlobalHaptics } from "./utils/haptics";
import { ErrorBoundary } from "./components/ErrorBoundary";

// Initialize tactile haptic vibration feedback for mobile buttons & interactions
setupGlobalHaptics();

// Unregister any legacy PWA Service Worker if present
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (const registration of registrations) {
      registration.unregister();
    }
  }).catch(() => {});
}

const container = document.getElementById("root");
if (!container) {
  throw new Error("Failed to find root element");
}

const root = createRoot(container);
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
