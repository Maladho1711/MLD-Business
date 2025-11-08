import React from "react";

const Settings: React.FC = () => {
    return (
        <div className="p-6">
            <h2 className="text-2xl font-bold mb-4 text-gray-800">Paramètres</h2>
            <p className="text-gray-600">Configuration de l'application, utilisateurs et préférences.</p>

            <section className="mt-6">
                <h3 className="text-lg font-semibold">Profil et sécurité</h3>
                <p className="text-sm text-gray-500 mt-2">Gérer les comptes, rôles et accès.</p>
            </section>
        </div>
    );
};

export default Settings;
