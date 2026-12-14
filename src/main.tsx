
  import { createRoot } from "react-dom/client";
  import App from "./app/App.tsx";
  import "./styles/index.css";
  import { startTranslation } from "./app/lib/i18n";

  startTranslation();
  createRoot(document.getElementById("root")!).render(<App />);
  