import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { Layout } from "./components/Layout";
import { RequireAuth } from "./components/RequireAuth";
import { LoginPage } from "./pages/LoginPage";
import { MenteesPage } from "./pages/MenteesPage";
import { MenteeDetailPage } from "./pages/MenteeDetailPage";
import { ScorecardFormPage } from "./pages/ScorecardFormPage";
import { MyShiftsPage } from "./pages/MyShiftsPage";
import { PropertiesAdminPage } from "./pages/PropertiesAdminPage";
import { TopicsAdminPage } from "./pages/TopicsAdminPage";
import { UsersAdminPage } from "./pages/UsersAdminPage";
import { MenteesAdminPage } from "./pages/MenteesAdminPage";
import { TrainingPage } from "./pages/TrainingPage";
import { DashboardPage } from "./pages/DashboardPage";
import { ThemeProvider } from "./theme/ThemeContext";

export default function App() {
  return (
    <ThemeProvider>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            element={
              <RequireAuth>
                <Layout />
              </RequireAuth>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/mentees" element={<MenteesPage />} />
            <Route path="/mentees/:menteeId" element={<MenteeDetailPage />} />
            <Route path="/shifts/:shiftId/scorecard" element={<ScorecardFormPage />} />
            <Route path="/my-shifts" element={<MyShiftsPage />} />
            <Route path="/training" element={<TrainingPage />} />
            <Route path="/training/:moduleKey" element={<TrainingPage />} />
            <Route
              path="/admin/properties"
              element={
                <RequireAuth role="admin">
                  <PropertiesAdminPage />
                </RequireAuth>
              }
            />
            <Route
              path="/admin/topics"
              element={
                <RequireAuth role="admin">
                  <TopicsAdminPage />
                </RequireAuth>
              }
            />
            <Route
              path="/admin/users"
              element={
                <RequireAuth role="admin">
                  <UsersAdminPage />
                </RequireAuth>
              }
            />
            <Route
              path="/admin/mentees"
              element={
                <RequireAuth role="admin">
                  <MenteesAdminPage />
                </RequireAuth>
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </ThemeProvider>
  );
}
