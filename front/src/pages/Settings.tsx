import React, { useState, useRef, useEffect } from "react";
import Sidebar from "../components/layout/Sidebar";
import { motion } from "framer-motion";
import {
  UserIcon,
  ShieldCheckIcon,
  BellIcon,
  GlobeAltIcon,
  CreditCardIcon,
  DocumentTextIcon,
  TrashIcon,
  PencilIcon,
  CheckIcon,
  XMarkIcon,
  CameraIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "../contexts/AuthContext";
import { profileAPI } from "../services/api";
import defaultProfileImage from "../assets/Maladho Barry.jpg";

interface SettingsProps {
}

const Settings: React.FC<SettingsProps> = () => {
  const { user, token, refreshUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<string>("profile");
  const [notifications, setNotifications] = useState({
    email: true,
    sms: false,
    push: true,
  });
  const [currency, setCurrency] = useState("GNF");
  const [language, setLanguage] = useState("fr");
  const [theme, setTheme] = useState("dark");
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [profilePicture, setProfilePicture] = useState<string | null>(user?.profilePicture || null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Mettre à jour les valeurs quand l'utilisateur change
  useEffect(() => {
    if (user) {
      setFullName(user.fullName || "");
      setProfilePicture(user.profilePicture || null);
    }
  }, [user]);

  const tabs = [
    { id: "profile", label: "Profil", icon: UserIcon },
    { id: "security", label: "Sécurité", icon: ShieldCheckIcon },
    { id: "notifications", label: "Notifications", icon: BellIcon },
    { id: "preferences", label: "Préférences", icon: GlobeAltIcon },
    { id: "billing", label: "Facturation", icon: CreditCardIcon },
    { id: "data", label: "Données", icon: DocumentTextIcon },
  ];

  return (
    <div className="flex min-h-screen w-full bg-gray-900 text-gray-100">
      <main className="flex-1 w-full">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-4 sm:mb-6 mt-16 sm:mt-12 lg:mt-0 text-center"
        >
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold mb-1 text-cyan-400">Paramètres</h1>
          <p className="text-sm sm:text-base text-gray-400">Configuration de l'application, utilisateurs et préférences</p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
          {/* Sidebar Navigation */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="lg:col-span-1"
          >
            <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-gray-700">
              <nav className="space-y-2">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
    return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${activeTab === tab.id
                          ? "bg-cyan-500/20 text-cyan-400 border border-cyan-400/50"
                          : "text-gray-400 hover:bg-gray-700/50"
                        }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="font-medium">{tab.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </motion.div>

          {/* Content Area */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="lg:col-span-3"
          >
            <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl sm:rounded-2xl p-4 sm:p-6 border border-gray-700">
              {/* Profile Tab */}
              {activeTab === "profile" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-6"
                >
                  <h2 className="text-2xl font-bold text-cyan-400 mb-6">Profil Utilisateur</h2>

                  <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 mb-6">
                    <div className="relative group">
                      <div className="w-32 h-32 rounded-full overflow-hidden bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 border-4 border-cyan-400/50">
                        {profilePicture ? (
                          <img 
                            src={profilePicture} 
                            alt={user?.fullName || user?.username || "Profil"} 
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <img 
                            src={defaultProfileImage} 
                            alt={user?.fullName || user?.username || "Profil"} 
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                        className="absolute bottom-0 right-0 w-10 h-10 bg-cyan-500 hover:bg-cyan-600 text-gray-900 rounded-full flex items-center justify-center shadow-lg transition-all duration-200 hover:scale-110 disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Changer la photo"
                      >
                        {isUploading ? (
                          <div className="w-5 h-5 border-2 border-gray-900 border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                          <CameraIcon className="w-5 h-5" />
                        )}
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;

                          // Vérifier la taille (max 5MB)
                          if (file.size > 5 * 1024 * 1024) {
                            alert("L'image est trop grande. Taille maximale : 5MB");
                            return;
                          }

                          setIsUploading(true);
                          try {
                            // Convertir l'image en base64
                            const reader = new FileReader();
                            reader.onloadend = async () => {
                              const base64String = reader.result as string;
                              setProfilePicture(base64String);
                              setIsUploading(false);
                            };
                            reader.readAsDataURL(file);
                          } catch (error) {
                            console.error("Erreur lors de l'upload:", error);
                            alert("Erreur lors de l'upload de l'image");
                            setIsUploading(false);
                          }
                        }}
                      />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-400 mb-2">
                        Cliquez sur l'icône caméra pour changer votre photo de profil
                      </p>
                      <p className="text-xs text-gray-500">
                        Formats acceptés : JPG, PNG, GIF (max 5MB)
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Nom complet</label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 outline-none focus:border-cyan-400 text-gray-200"
                        placeholder="Votre nom complet"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Email</label>
                      <input
                        type="email"
                        value={user?.email || ""}
                        disabled
                        className="w-full rounded-lg bg-gray-700/30 border border-gray-600 px-3 py-2 outline-none text-gray-400 cursor-not-allowed"
                      />
                      <p className="text-xs text-gray-500 mt-1">L'email ne peut pas être modifié</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Nom d'utilisateur</label>
                      <input
                        type="text"
                        value={user?.username || ""}
                        disabled
                        className="w-full rounded-lg bg-gray-700/30 border border-gray-600 px-3 py-2 outline-none text-gray-400 cursor-not-allowed"
                      />
                      <p className="text-xs text-gray-500 mt-1">Le nom d'utilisateur ne peut pas être modifié</p>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={async () => {
                        if (!token) return;
                        setIsSaving(true);
                        try {
                          await profileAPI.update({
                            fullName: fullName || undefined,
                            profilePicture: profilePicture
                          });
                          // Recharger les données utilisateur
                          await refreshUser();
                          alert("Profil mis à jour avec succès !");
                        } catch (error) {
                          console.error("Erreur lors de la sauvegarde:", error);
                          alert("Erreur lors de la sauvegarde du profil");
                        } finally {
                          setIsSaving(false);
                        }
                      }}
                      disabled={isSaving}
                      className="px-6 py-2 bg-cyan-500 text-gray-900 rounded-lg font-semibold hover:bg-cyan-600 transition flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isSaving ? (
                        <>
                          <div className="w-5 h-5 border-2 border-gray-900 border-t-transparent rounded-full animate-spin"></div>
                          Enregistrement...
                        </>
                      ) : (
                        <>
                          <CheckIcon className="w-5 h-5" />
                          Enregistrer les modifications
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => {
                        setFullName(user?.fullName || "");
                        setProfilePicture(user?.profilePicture || null);
                      }}
                      className="px-6 py-2 bg-gray-700 text-gray-200 rounded-lg font-semibold hover:bg-gray-600 transition"
                    >
                      Annuler
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Security Tab */}
              {activeTab === "security" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-6"
                >
                  <h2 className="text-2xl font-bold text-cyan-400 mb-6">Sécurité</h2>

                  <div className="space-y-4">
                    <div className="bg-gray-700/30 rounded-lg p-4">
                      <h3 className="font-semibold text-gray-200 mb-2">Changer le mot de passe</h3>
                      <div className="space-y-3">
                        <input
                          type="password"
                          placeholder="Mot de passe actuel"
                          className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 outline-none focus:border-cyan-400"
                        />
                        <input
                          type="password"
                          placeholder="Nouveau mot de passe"
                          className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 outline-none focus:border-cyan-400"
                        />
                        <input
                          type="password"
                          placeholder="Confirmer le nouveau mot de passe"
                          className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 outline-none focus:border-cyan-400"
                        />
                        <button className="px-4 py-2 bg-cyan-500 text-gray-900 rounded-lg font-semibold hover:bg-cyan-600 transition">
                          Mettre à jour le mot de passe
                        </button>
                      </div>
                    </div>

                    <div className="bg-gray-700/30 rounded-lg p-4">
                      <h3 className="font-semibold text-gray-200 mb-2">Authentification à deux facteurs</h3>
                      <p className="text-sm text-gray-400 mb-4">
                        Ajoutez une couche de sécurité supplémentaire à votre compte
                      </p>
                      <button className="px-4 py-2 bg-cyan-500 text-gray-900 rounded-lg font-semibold hover:bg-cyan-600 transition">
                        Activer 2FA
                      </button>
                    </div>

                    <div className="bg-gray-700/30 rounded-lg p-4">
                      <h3 className="font-semibold text-gray-200 mb-2">Sessions actives</h3>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between p-3 bg-gray-800 rounded-lg">
                          <div>
                            <p className="font-medium">Chrome sur Windows</p>
                            <p className="text-sm text-gray-400">Dernière activité: Il y a 2 heures</p>
                          </div>
                          <button className="text-red-400 hover:text-red-300">
                            <XMarkIcon className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Notifications Tab */}
              {activeTab === "notifications" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-6"
                >
                  <h2 className="text-2xl font-bold text-cyan-400 mb-6">Notifications</h2>

                  <div className="space-y-4">
                    {[
                      { key: "email", label: "Notifications par email", desc: "Recevez des notifications importantes par email" },
                      { key: "sms", label: "Notifications SMS", desc: "Recevez des alertes par SMS" },
                      { key: "push", label: "Notifications push", desc: "Recevez des notifications dans l'application" },
                    ].map((item) => (
                      <div key={item.key} className="flex items-center justify-between p-4 bg-gray-700/30 rounded-lg">
                        <div>
                          <p className="font-medium text-gray-200">{item.label}</p>
                          <p className="text-sm text-gray-400">{item.desc}</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={notifications[item.key as keyof typeof notifications]}
                            onChange={(e) =>
                              setNotifications({ ...notifications, [item.key]: e.target.checked })
                            }
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></div>
                        </label>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Preferences Tab */}
              {activeTab === "preferences" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-6"
                >
                  <h2 className="text-2xl font-bold text-cyan-400 mb-6">Préférences</h2>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Devise</label>
                      <select
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value)}
                        className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 outline-none focus:border-cyan-400"
                      >
                        <option value="GNF">GNF - Franc Guinéen</option>
                        <option value="USD">USD - Dollar US</option>
                        <option value="EUR">EUR - Euro</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Langue</label>
                      <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 outline-none focus:border-cyan-400"
                      >
                        <option value="fr">Français</option>
                        <option value="en">English</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Thème</label>
                      <select
                        value={theme}
                        onChange={(e) => setTheme(e.target.value)}
                        className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 outline-none focus:border-cyan-400"
                      >
                        <option value="dark">Sombre</option>
                        <option value="light">Clair</option>
                        <option value="auto">Automatique</option>
                      </select>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Billing Tab */}
              {activeTab === "billing" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-6"
                >
                  <h2 className="text-2xl font-bold text-cyan-400 mb-6">Facturation</h2>

                  <div className="space-y-4">
                    <div className="bg-gray-700/30 rounded-lg p-4">
                      <h3 className="font-semibold text-gray-200 mb-2">Plan actuel</h3>
                      <p className="text-2xl font-bold text-cyan-400 mb-1">Gratuit</p>
                      <p className="text-sm text-gray-400">Accès à toutes les fonctionnalités de base</p>
                    </div>

                    <div className="bg-gray-700/30 rounded-lg p-4">
                      <h3 className="font-semibold text-gray-200 mb-4">Méthodes de paiement</h3>
                      <button className="px-4 py-2 bg-cyan-500 text-gray-900 rounded-lg font-semibold hover:bg-cyan-600 transition">
                        Ajouter une carte
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Data Tab */}
              {activeTab === "data" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-6"
                >
                  <h2 className="text-2xl font-bold text-cyan-400 mb-6">Données</h2>

                  <div className="space-y-4">
                    <div className="bg-gray-700/30 rounded-lg p-4">
                      <h3 className="font-semibold text-gray-200 mb-2">Exporter les données</h3>
                      <p className="text-sm text-gray-400 mb-4">
                        Téléchargez une copie de toutes vos données au format JSON
                      </p>
                      <button className="px-4 py-2 bg-cyan-500 text-gray-900 rounded-lg font-semibold hover:bg-cyan-600 transition">
                        Exporter
                      </button>
                    </div>

                    <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4">
                      <h3 className="font-semibold text-red-400 mb-2">Zone de danger</h3>
                      <p className="text-sm text-gray-400 mb-4">
                        Supprimer définitivement votre compte et toutes vos données
                      </p>
                      <button className="px-4 py-2 bg-red-500 text-white rounded-lg font-semibold hover:bg-red-600 transition flex items-center gap-2">
                        <TrashIcon className="w-5 h-5" />
                        Supprimer le compte
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>
        </div>
      </main>
        </div>
    );
};

export default Settings;
