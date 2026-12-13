import { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthForm } from "./AuthForm";
import { Button } from "./ui";
export function App() {
  const [token, setToken] = useState("");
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
                  <AuthForm key="register" register onLogin={setToken} />
                )
              }
            />
            <Route
              path="/login"
              element={
                token ? (
                  <Navigate to="/account" replace />
                ) : (
                  <AuthForm onLogin={setToken} />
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
                    <Button onClick={() => setToken("")}>Log out</Button>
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
