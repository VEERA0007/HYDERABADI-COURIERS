import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { ErrorBoundary } from "./components/ErrorBoundary.jsx";
import { AuthProvider } from "./contexts/AuthContext.jsx";
import { OfflineIndicator } from "./components/PWAWidgets.jsx";
import "./index.css";
createRoot(document.getElementById("root")).render(
  <ErrorBoundary>
    <AuthProvider>
      <App />
      <OfflineIndicator />
    </AuthProvider>
  </ErrorBoundary>
);
