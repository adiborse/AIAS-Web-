import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

if (window.location.hostname === "127.0.0.1") {
  window.location.replace(`http://localhost:${window.location.port}${window.location.pathname}${window.location.search}`);
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
