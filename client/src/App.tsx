import { useSession } from "./useSession";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthForm } from "./AuthForm";
import { Button } from "./ui";
export function App() {
  const { token, login, logout, notice } = useSession();
  return (
    <BrowserRouter>
      <main>
        <div className="panel">
          <div className="brand">Eventora</div>
          <Routes>
            <Route
              path="/register"
              element={
                token ? (
                  <Navigate to="/account" replace />
                ) : (
                  <AuthForm key="register" register onLogin={login} />
                )
              }
            />
            <Route
              path="/login"
              element={
                token ? (
                  <Navigate to="/account" replace />
                ) : (
                  <AuthForm notice={notice} onLogin={login} />
                )
              }
            />
            <Route
              path="/account"
              element={
                token ? (
                  <section>
                    <h1>Your account</h1>
                    <p>You?re signed in to Eventora.</p>
                    <Button onClick={logout}>Log out</Button>
                  </section>
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </div>
      </main>
    </BrowserRouter>
  );
}
