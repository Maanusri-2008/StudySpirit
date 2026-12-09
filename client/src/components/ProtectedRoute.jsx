import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import Spinner from "./Spinner.jsx";

export default function ProtectedRoute({ children }) {
  const { token, isLoading, sessionError } = useAuth();

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-6 text-navy">
        <p className="flex items-center gap-3" role="status">
          <Spinner /> Checking your StudySprint session...
        </p>
      </main>
    );
  }

  if (!token) return <Navigate to="/login" replace />;

  return (
    <>
      {sessionError && (
        <div className="bg-amber-50 px-6 py-3 text-center text-sm text-amber-900" role="alert">
          {sessionError}
        </div>
      )}
      {children}
    </>
  );
}
