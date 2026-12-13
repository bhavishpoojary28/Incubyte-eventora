import { useSession } from "./useSession";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthForm } from "./AuthForm";
import { Brand } from "./ui";
import { Dashboard } from "./Dashboard";
export function App() {
  const { token, admin, login, logout, notice, expire } = useSession();
  return (
    <BrowserRouter>
      {token ? (
        <Routes>
          {admin && (
            <Route
              path="/admin"
              element={
                <Dashboard key="admin" {...{ token, admin, logout, expire }} />
              }
            />
          )}
          <Route
            path="/bookings"
            element={
              <Dashboard key="history" {...{ token, admin, logout, expire }} />
            }
          />
          <Route
            path="/account"
            element={<Dashboard {...{ token, admin, logout, expire }} />}
          />
          <Route path="*" element={<Navigate to="/account" replace />} />
        </Routes>
      ) : (
        <main className="auth">
          <div className="panel">
            <Brand />
            <Routes>
              <Route
                path="/register"
                element={<AuthForm key="register" register onLogin={login} />}
              />
              <Route
                path="/login"
                element={<AuthForm notice={notice} onLogin={login} />}
              />
              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
          </div>
          <aside className="poster" aria-hidden="true">
            <img src="/tickets.svg" alt="" />
            <h2>Be there live.</h2>
            <p>Discover local gigs, festivals and unforgettable nights.</p>
          </aside>
        </main>
      )}
    </BrowserRouter>
  );
}
