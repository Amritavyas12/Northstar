import { Route, Routes } from "react-router-dom";
import { MarketingLayout } from "@/app/layout/MarketingLayout";
import { ProductLayout } from "@/app/layout/ProductLayout";
import { LandingPage } from "@/pages/marketing/LandingPage";
import { ArchitecturePage } from "@/pages/marketing/ArchitecturePage";
import { PracticeIntelligencePage } from "@/pages/product/PracticeIntelligencePage";
import { BookOfBusinessPage } from "@/pages/product/BookOfBusinessPage";
import { ClientIntelligencePage } from "@/pages/product/ClientIntelligencePage";
import { WhatIfSimulatorPage } from "@/pages/product/WhatIfSimulatorPage";
import { ModelExplorerPage } from "@/pages/product/ModelExplorerPage";
import { AIControlsPage } from "@/pages/product/AIControlsPage";
import { ModelMonitoringPage } from "@/pages/product/ModelMonitoringPage";
import { FeedbackAnalyticsPage } from "@/pages/product/FeedbackAnalyticsPage";

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<MarketingLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/architecture" element={<ArchitecturePage />} />
      </Route>
      <Route element={<ProductLayout />}>
        <Route path="/product/practice-intelligence" element={<PracticeIntelligencePage />} />
        <Route path="/product/book-of-business" element={<BookOfBusinessPage />} />
        <Route path="/product/client-intelligence" element={<ClientIntelligencePage />} />
        <Route path="/product/client-intelligence/:householdId" element={<ClientIntelligencePage />} />
        <Route path="/product/what-if" element={<WhatIfSimulatorPage />} />
        <Route path="/product/model-explorer" element={<ModelExplorerPage />} />
        <Route path="/product/ai-controls" element={<AIControlsPage />} />
        <Route path="/product/model-monitoring" element={<ModelMonitoringPage />} />
        <Route path="/product/feedback-analytics" element={<FeedbackAnalyticsPage />} />
      </Route>
    </Routes>
  );
}
