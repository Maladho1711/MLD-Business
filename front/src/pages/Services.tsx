import React from "react";

const Services: React.FC = () => {
    return (
        <div className="p-6">
            <h2 className="text-2xl font-bold mb-4 text-gray-800">Services</h2>
            <p className="text-gray-600">Liste des services internes et intégrations.</p>

            <section className="mt-6">
                <h3 className="text-lg font-semibold">Intégrations</h3>
                <p className="text-sm text-gray-500 mt-2">Connecteurs, webhooks et tâches planifiées.</p>
            </section>
        </div>
    );
};

export default Services;
