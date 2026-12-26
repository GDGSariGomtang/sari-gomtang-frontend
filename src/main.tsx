import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import ServerApp from "./ServerApp";
import "@fontsource/ibm-plex-sans-kr/400.css";
import "@fontsource/ibm-plex-sans-kr/700.css";
import "./styles.css";
import "./polish.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {import.meta.env.VITE_API_MODE === "server" ? <ServerApp /> : <App />}
  </StrictMode>,
);
