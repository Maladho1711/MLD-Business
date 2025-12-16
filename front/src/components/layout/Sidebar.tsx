import { useState, useEffect, useRef } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  ArrowRightOnRectangleIcon,
  ChartBarIcon,
  TruckIcon,
  CreditCardIcon,
  UserGroupIcon,
  Cog6ToothIcon,
  UserCircleIcon,
} from "@heroicons/react/24/outline";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../../contexts/AuthContext";
import defaultProfileImage from "../../assets/Maladho Barry.jpg";
import mldBusinessLogo from "../../assets/mldbusiness.png";

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, setIsOpen }) => {
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1024);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Détection automatique desktop/mobile
  useEffect(() => {
    const handleResize = () => {
      const desktop = window.innerWidth >= 1024;
      setIsDesktop(desktop);
    };

    // Vérifier au montage si on est sur desktop
    const desktop = window.innerWidth >= 1024;
    setIsDesktop(desktop);

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Gestion du swipe pour fermer sur mobile
  const minSwipeDistance = 50;

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    // Désactivé - sidebar toujours visible
  };

  // Sidebar toujours visible - pas de fermeture

  const sidebarAnimation = {
    open: { x: 0, opacity: 1 },
    closed: { x: "-100%", opacity: 0 },
  };

const linkClass = (isActive: boolean) =>
    `flex items-center justify-center md:justify-start gap-0 md:gap-3 px-2 md:px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200 group relative
    ${isActive
      ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-500/20"
      : "text-gray-300 hover:bg-gray-800/50 hover:text-white"
    }`;

  const menuItems = [
    { to: "/", icon: ChartBarIcon, label: "Tableau de bord" },
    { to: "/transport", icon: TruckIcon, label: "Transport" },
    { to: "/dettes", icon: CreditCardIcon, label: "Dettes" },
    { to: "/tontines", icon: UserGroupIcon, label: "Tontines" },
    { to: "/settings", icon: Cog6ToothIcon, label: "Paramètres" },
  ];

  return (
    <>

      {/* SIDEBAR */}
      <motion.aside
        ref={sidebarRef}
        variants={sidebarAnimation}
        animate="open"
        transition={{ type: "spring", damping: 25, stiffness: 200 }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        className="
          bg-gradient-to-b from-gray-900 via-gray-900 to-gray-800 
          border-r border-gray-800/50 w-16 md:w-64 lg:w-72 h-screen
          fixed top-0 left-0 z-50 flex flex-col shadow-2xl
          transition-all duration-300
          !translate-x-0
        "
      >
        {/* HEADER FIXE */}
        <div className="px-2 md:px-6 py-4 md:py-5 border-b border-gray-800/50 flex items-center justify-center md:justify-between flex-shrink-0 bg-gray-900/50 backdrop-blur-sm">
          <div className="flex items-center gap-0 md:gap-3">
            <div className="w-10 h-10 md:w-16 md:h-16 rounded-xl overflow-hidden bg-gradient-to-br from-blue-500/20 to-blue-600/10 flex items-center justify-center shadow-lg shadow-blue-500/20 border border-blue-500/30">
              <img
                src={mldBusinessLogo}
                alt="MLD Business Logo"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="hidden md:block">
              <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-blue-300 bg-clip-text text-transparent">
                MLD Business
              </h1>
              <p className="text-xs text-gray-500">Gestion financière</p>
            </div>
          </div>
      </div>

        {/* CORPS SCROLLABLE */}
        <div className="flex-1 overflow-y-auto px-1 md:px-3 py-4 scrollbar-thin scrollbar-thumb-gray-700/50 scrollbar-track-transparent hover:scrollbar-thumb-gray-700">
          <nav>
            <ul className="space-y-1.5">
              {menuItems.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      className={({ isActive }) => linkClass(isActive)}
                      title={item.label}
                    >
                      {({ isActive }) => (
                        <>
                          <Icon className="w-5 h-5 md:w-5 md:h-5 flex-shrink-0" />
                          <span className="hidden md:inline truncate">{item.label}</span>
                          {isActive && (
                              <motion.div
                              className="absolute right-1 md:right-2 w-1.5 h-1.5 rounded-full bg-blue-400"
                              layoutId="activeIndicator"
                              transition={{ type: "spring", stiffness: 500, damping: 30 }}
                            />
                          )}
                          {/* Tooltip sur mobile */}
                          <span className="md:hidden absolute left-full ml-2 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                            {item.label}
                          </span>
                        </>
                      )}
            </NavLink>
          </li>
                );
              })}
        </ul>
      </nav>
        </div>

        {/* FOOTER FIXE */}
        <div className="border-t border-gray-800/50 px-2 md:px-4 py-4 flex-shrink-0 bg-gray-900/50 backdrop-blur-sm">
          {/* Section utilisateur */}
          {user && (
            <div className="mb-3 px-2 md:px-3 py-2.5 rounded-lg bg-gray-800/50 border border-gray-700/50">
              <div className="flex items-center justify-center md:justify-start gap-0 md:gap-3 mb-2">
                <div className="relative w-10 h-10 md:w-12 md:h-12 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/20 border-2 border-blue-400/50 flex-shrink-0">
                  {user.profilePicture ? (
                    <img 
                      src={user.profilePicture} 
                      alt={user.username || "Profil"} 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img 
                      src={defaultProfileImage} 
                      alt={user.username || "Profil"} 
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="hidden md:block flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">
                    {user.fullName || user.username || user.email?.split("@")[0] || "Utilisateur"}
                  </p>
                  <p className="text-xs text-gray-400 truncate" title={user.email}>
                    {user.email}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Version */}
          <div className="hidden md:flex items-center justify-between mb-3 px-3">
            <div className="text-xs text-gray-500">Version 1.0.0</div>
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" title="En ligne" />
          </div>

          {/* Bouton déconnexion */}
          <motion.button
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="
              w-full flex items-center justify-center gap-0 md:gap-2 px-2 md:px-4 py-2.5 text-sm font-medium
              text-red-400 hover:text-red-300 hover:bg-red-500/10 
              rounded-lg transition-all duration-200 border border-red-500/20 hover:border-red-500/40
              group relative
            "
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            title="Déconnexion"
          >
            <ArrowRightOnRectangleIcon className="w-5 h-5" />
            <span className="hidden md:inline">Déconnexion</span>
            {/* Tooltip sur mobile */}
            <span className="md:hidden absolute left-full ml-2 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
              Déconnexion
            </span>
          </motion.button>
      </div>
      </motion.aside>
    </>
  );
};

export default Sidebar;
