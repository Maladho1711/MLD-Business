import { NavLink } from "react-router-dom";

const linkClass = (isActive: boolean) =>
  `flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition
  ${isActive ? "bg-cyan-700 text-cyan-200" : "text-gray-400 hover:bg-gray-800"}`;

const Sidebar: React.FC = () => {
  return (
    <aside className="bg-gray-900 border-r border-gray-800 w-64 h-screen fixed top-0 left-0 flex flex-col">
      {/* HEADER */}
      <div className="px-6 py-4 border-b border-gray-800">
        <h1 className="text-2xl font-bold text-cyan-400">MLD Business</h1>
      </div>

      {/* NAV */}
      <nav className="flex-1 overflow-y-auto px-2 py-4">
        <ul className="space-y-2">
          <li>
            <NavLink to="/dashboard" className={({ isActive }) => linkClass(isActive)}>
              📊 Tableau de bord
            </NavLink>
          </li>
          <li>
            <NavLink to="/finance" className={({ isActive }) => linkClass(isActive)}>
              💰 Finance
            </NavLink>
          </li>
          <li>
            <NavLink to="/transport" className={({ isActive }) => linkClass(isActive)}>
              🚚 Transport
            </NavLink>
          </li>
          <li>
            <NavLink to="/settings" className={({ isActive }) => linkClass(isActive)}>
              ⚙️ Paramètres
            </NavLink>
          </li>
        </ul>
      </nav>

      {/* FOOTER */}
      <div className="border-t border-gray-800 px-6 py-3 text-xs text-gray-500">
        v1.0.0
      </div>
    </aside>
  );
};

export default Sidebar;
