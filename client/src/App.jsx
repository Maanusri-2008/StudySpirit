import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import SubjectsPage from "./pages/SubjectsPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import RevisionPage from "./pages/RevisionPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import TimerPage from "./pages/TimerPage.jsx";
import Spinner from "./components/Spinner.jsx";

const ProgressPage = lazy(() => import("./pages/ProgressPage.jsx"));

function ProtectedPage({ children }) {
  return (
    <ProtectedRoute>
      <Navbar />
      {children}
    </ProtectedRoute>
  );
}

function HomePage() {
  return <DashboardPage />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<ProtectedPage><HomePage /></ProtectedPage>} />
      <Route path="/subjects" element={<ProtectedPage><SubjectsPage /></ProtectedPage>} />
      <Route path="/revision" element={<ProtectedPage><RevisionPage /></ProtectedPage>} />
      <Route path="/timer" element={<ProtectedPage><TimerPage /></ProtectedPage>} />
      <Route
        path="/progress"
        element={
          <ProtectedPage>
            <Suspense fallback={<main className="progress-shell"><p className="flex items-center gap-3"><Spinner /> Loading progress…</p></main>}>
              <ProgressPage />
            </Suspense>
          </ProtectedPage>
        }
      />
      <Route path="/profile" element={<ProtectedPage><ProfilePage /></ProtectedPage>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
