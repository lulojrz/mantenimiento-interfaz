import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { GastoProvider } from "./context/GastosContext.jsx";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <GastoProvider>
        <App />
        </GastoProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
