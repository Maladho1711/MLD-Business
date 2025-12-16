import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import Sidebar from "./components/layout/Sidebar";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Transport from "./pages/Transport";
import Dettes from "./pages/Dettes";
import Tontines from "./pages/Tontines";
import Settings from "./pages/Settings";

// Composant pour protéger les routes
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-cyan-400 text-xl">Chargement...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/landing" replace />;
  }

  return <>{children}</>;
};

// Composant principal de l'application
const AppContent = () => {
  const { user } = useAuth();
  // Sidebar toujours ouverte en permanence, mais seulement si l'utilisateur est connecté
  const sidebarOpen = true;

  return (
    <div className="flex bg-gray-900 min-h-screen text-gray-100">
      {user && <Sidebar isOpen={sidebarOpen} setIsOpen={() => { }} />}

      <main className={`flex-1 w-full relative transition-all duration-300 ${user ? 'ml-16 md:ml-64 lg:ml-72' : ''}`}>

        <Routes>
          <Route path="/landing" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/transport"
            element={
              <ProtectedRoute>
                <Transport />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dettes"
            element={
              <ProtectedRoute>
                <Dettes />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tontines"
            element={
              <ProtectedRoute>
                <Tontines />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <Settings />
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>
    </div>
  );
};

function App() {
  return (
    <Router
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true,
      }}
    >
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}

export default App;
