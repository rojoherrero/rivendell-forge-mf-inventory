import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MaterialsPage } from "../pages/MaterialsPage";

if (import.meta.env.MODE === "standalone") {
  void import("./standalone.css");
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 10_000, refetchOnWindowFocus: false },
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <main className="mx-auto max-w-6xl p-8">
          <MaterialsPage />
        </main>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
