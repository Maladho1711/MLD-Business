import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Sidebar from "./components/layout/Sidebar";
import Dashboard from "./pages/Dashboard";
import Finance from "./pages/Finance";
import Transport from "./pages/Transport";
import Settings from "./pages/Settings";

function App() {
  return (
    <Router>
      <div className="flex bg-gray-900 min-h-screen text-gray-100">
        <Sidebar />

        <main className="flex-1 ml-64 p-6">
          <Routes>
            <Route path="/" element={<Finance />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/finance" element={<Finance />} />
            <Route path="/transport" element={<Transport />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
