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

function Placeholder({ name }: { name: string }) {
  return <h1 className="text-xl font-bold">{name}</h1>;
}

export default function App() {
  return (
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
            <Route index element={<Navigate to="/mentees" replace />} />
            <Route path="/mentees" element={<MenteesPage />} />
            <Route path="/mentees/:menteeId" element={<MenteeDetailPage />} />
            <Route path="/shifts/:shiftId/scorecard" element={<ScorecardFormPage />} />
            <Route path="/my-shifts" element={<MyShiftsPage />} />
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
                  <Placeholder name="Users" />
                </RequireAuth>
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
