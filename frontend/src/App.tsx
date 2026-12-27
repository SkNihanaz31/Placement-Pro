
import { useState } from "react";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";

function App() {
  const [page, setPage] = useState("home");

  if (page === "login") {
    return (
      <Login
        onCreateAccount={() => setPage("register")}
        onLoginSuccess={() => setPage("dashboard")}
      />
    );
  }

  if (page === "register") {
    return (
      <Register
        onBackToLogin={() => setPage("login")}
      />
    );
  }

  if (page === "dashboard") {
    return (
      <Dashboard
        onLogout={() => setPage("login")}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center">
      <div className="bg-white p-10 rounded-2xl shadow-lg text-center">
        <h1 className="text-4xl font-bold text-blue-700">
          Placement Pro
        </h1>

        <p className="mt-4 text-gray-600">
          AI Placement & Career Preparation Assistant
        </p>

        <button
          onClick={() => setPage("login")}
          className="mt-6 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg"
        >
          Get Started
        </button>
      </div>
    </div>
  );
}

export default App;
