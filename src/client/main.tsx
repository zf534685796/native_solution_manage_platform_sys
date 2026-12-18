import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("SPA 挂载点 #root 不存在：请在 index.html 中提供 <div id=\"root\"></div>。");
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
