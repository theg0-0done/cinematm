import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Site font, bundled with the app (an external font stylesheet would block the page when it is slow)
import "@fontsource-variable/outfit";
import "./styles/index.css";
import App from "./App.jsx";
import { BrowserRouter } from "react-router-dom";
import { CinemaProvider } from "./context/CinemaContext.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <CinemaProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </CinemaProvider>
  </StrictMode>
);
