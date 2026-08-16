import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Shell } from "./design-system/Shell";
import { ToastProvider } from "./design-system/Feedback";
import { LandingPage } from "./pages/LandingPage";
import { CreatePage } from "./pages/CreatePage";
import { LibraryPage } from "./pages/LibraryPage";
import { ProposalWorkspacePage } from "./pages/ProposalWorkspacePage";
import { PricingPage } from "./pages/PricingPage";
import { SettingsPage } from "./pages/SettingsPage";

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route element={<Shell />}>
            <Route path="/app" element={<CreatePage />} />
            <Route path="/app/proposals" element={<LibraryPage />} />
            <Route path="/app/proposals/:id" element={<ProposalWorkspacePage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
