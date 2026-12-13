import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthForm } from "./AuthForm";
export function App() {
  return (
    <BrowserRouter>
      <main>
        <div className="panel">
          <div className="brand">Eventora</div>
          <Routes>
            <Route path="/login" element={<AuthForm />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </div>
      </main>
    </BrowserRouter>
  );
}
