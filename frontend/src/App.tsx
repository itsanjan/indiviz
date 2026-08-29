import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import AssetsPage from "./pages/AssetsPage";
import CommunicationMonitorPage from "./pages/CommunicationMonitorPage";
import DashboardListPage from "./pages/DashboardListPage";
import DashboardViewPage from "./pages/DashboardViewPage";
import ProcessViewListPage from "./pages/ProcessViewListPage";
import ProcessViewPage from "./pages/ProcessViewPage";
import SplatViewListPage from "./pages/SplatViewListPage";
import SystemMonitorPage from "./pages/SystemMonitorPage";

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<DashboardListPage />} />
            <Route path="dashboards/:id" element={<DashboardViewPage />} />
            <Route path="process-views" element={<ProcessViewListPage />} />
            <Route path="process-views/:id" element={<ProcessViewPage />} />
            <Route path="3d-view" element={<SplatViewListPage />} />
            <Route path="assets" element={<AssetsPage />} />
            <Route path="admin/system" element={<SystemMonitorPage />} />
            <Route path="admin/communication" element={<CommunicationMonitorPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
