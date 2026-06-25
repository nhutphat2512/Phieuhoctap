import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Register PWA Service Worker
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => {
        console.log("PWA ServiceWorker registered successfully with scope: ", registration.scope);
      })
      .catch((error) => {
        console.error("PWA ServiceWorker registration failed: ", error);
      });
  });
}

const container = document.getElementById("root");
if (!container) {
  throw new Error("Failed to find root element");
}

const root = createRoot(container);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
