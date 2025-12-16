import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  ChartBarIcon, 
  TruckIcon, 
  CreditCardIcon, 
  UserGroupIcon,
  ArrowRightIcon,
  CheckIcon
} from '@heroicons/react/24/outline';
import mldBusinessLogo from '../assets/mldbusiness.png';

const Landing: React.FC = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: TruckIcon,
      title: 'Gestion du Transport',
      description: 'Suivez vos motos, calculez les revenus, gérez les pannes et analysez la rentabilité en temps réel.',
      color: 'from-cyan-400 to-cyan-600'
    },
    {
      icon: ChartBarIcon,
      title: 'Tableau de Bord',
      description: 'Vue d\'ensemble complète de vos finances avec des statistiques détaillées et des analyses.',
      color: 'from-blue-400 to-blue-600'
    },
    {
      icon: CreditCardIcon,
      title: 'Gestion des Dettes',
      description: 'Suivez et gérez toutes vos dettes avec des rappels automatiques et un suivi détaillé.',
      color: 'from-purple-400 to-purple-600'
    },
    {
      icon: UserGroupIcon,
      title: 'Tontines',
      description: 'Organisez et gérez vos tontines avec un système de suivi complet et transparent.',
      color: 'from-green-400 to-green-600'
    }
  ];

  const benefits = [
    'Suivi en temps réel de vos revenus',
    'Calcul automatique du ROI et de la rentabilité',
    'Gestion complète des pannes et réparations',
    'Tableau de bord intuitif et moderne',
    'Sécurisé et accessible partout'
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-gray-100">
      {/* Header */}
      <header className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl overflow-hidden bg-gradient-to-br from-cyan-500/20 to-cyan-600/10 flex items-center justify-center shadow-lg shadow-cyan-500/20 border border-cyan-500/30">
              <img
                src={mldBusinessLogo}
                alt="MLD Business Logo"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-cyan-400 to-cyan-300 bg-clip-text text-transparent">
                MLD Business
              </h1>
              <p className="text-xs text-gray-400">Gestion financière intelligente</p>
            </div>
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate('/login')}
            className="bg-gradient-to-r from-cyan-400 to-cyan-500 text-gray-900 px-6 py-3 rounded-xl font-bold hover:from-cyan-500 hover:to-cyan-600 transition-all shadow-lg shadow-cyan-500/20 flex items-center gap-2"
          >
            Se connecter
            <ArrowRightIcon className="w-5 h-5" />
          </motion.button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mb-8"
          >
            <div className="flex items-center justify-center gap-4 mb-6">
              <div className="w-24 h-24 rounded-2xl overflow-hidden bg-gradient-to-br from-cyan-500/20 to-cyan-600/10 flex items-center justify-center shadow-lg shadow-cyan-500/20 border border-cyan-500/30">
                <img
                  src={mldBusinessLogo}
                  alt="MLD Business Logo"
                  className="w-full h-full object-cover"
                />
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold bg-gradient-to-r from-cyan-400 via-cyan-300 to-cyan-500 bg-clip-text text-transparent">
                MLD Business
              </h1>
            </div>
            <p className="text-xl sm:text-2xl text-gray-300 mb-4">
              Votre plateforme de gestion financière complète
            </p>
            <p className="text-lg text-gray-400 mb-8">
              Gérez vos transports, dettes, tontines et finances en un seul endroit avec des outils puissants et intuitifs.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <motion.button
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => navigate('/login')}
              className="bg-gradient-to-r from-cyan-400 to-cyan-500 text-gray-900 px-8 py-4 rounded-xl text-lg font-bold hover:from-cyan-500 hover:to-cyan-600 transition-all shadow-xl shadow-cyan-500/30 flex items-center justify-center gap-2"
            >
              Créer un compte
              <ArrowRightIcon className="w-6 h-6" />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => navigate('/login')}
              className="bg-gray-800/50 border-2 border-cyan-400/50 text-cyan-400 px-8 py-4 rounded-xl text-lg font-bold hover:bg-gray-800/80 hover:border-cyan-400 transition-all"
            >
              Se connecter
            </motion.button>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl sm:text-4xl font-bold mb-4 bg-gradient-to-r from-cyan-400 to-cyan-300 bg-clip-text text-transparent">
            Fonctionnalités Principales
          </h2>
          <p className="text-gray-400 text-lg">
            Tout ce dont vous avez besoin pour gérer votre entreprise efficacement
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                whileHover={{ y: -8, scale: 1.02 }}
                className="bg-gradient-to-br from-gray-800/80 to-gray-900/80 rounded-2xl p-6 border border-gray-700/50 backdrop-blur-xl shadow-xl hover:border-cyan-400/50 transition-all"
              >
                <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-4 shadow-lg`}>
                  <Icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-bold mb-2 text-gray-200">{feature.title}</h3>
                <p className="text-gray-400 text-sm">{feature.description}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Benefits Section */}
      <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="max-w-4xl mx-auto bg-gradient-to-br from-gray-800/80 to-gray-900/80 rounded-3xl p-8 sm:p-12 border border-gray-700/50 backdrop-blur-xl shadow-2xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl sm:text-4xl font-bold mb-4 bg-gradient-to-r from-cyan-400 to-cyan-300 bg-clip-text text-transparent">
              Pourquoi choisir MLD Business ?
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {benefits.map((benefit, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="flex items-center gap-3 p-4 bg-gray-800/50 rounded-xl border border-gray-700/30"
              >
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center flex-shrink-0">
                  <CheckIcon className="w-5 h-5 text-white" />
                </div>
                <p className="text-gray-300 font-medium">{benefit}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto bg-gradient-to-br from-cyan-500/10 to-cyan-600/5 rounded-3xl p-12 border border-cyan-500/30 backdrop-blur-xl"
        >
          <h2 className="text-3xl sm:text-4xl font-bold mb-4 bg-gradient-to-r from-cyan-400 to-cyan-300 bg-clip-text text-transparent">
            Prêt à commencer ?
          </h2>
          <p className="text-gray-300 text-lg mb-8">
            Rejoignez MLD Business dès aujourd'hui et transformez la gestion de votre entreprise
          </p>
          <motion.button
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate('/login')}
            className="bg-gradient-to-r from-cyan-400 to-cyan-500 text-gray-900 px-10 py-4 rounded-xl text-lg font-bold hover:from-cyan-500 hover:to-cyan-600 transition-all shadow-xl shadow-cyan-500/30 flex items-center justify-center gap-2 mx-auto"
          >
            Créer mon compte gratuitement
            <ArrowRightIcon className="w-6 h-6" />
          </motion.button>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 border-t border-gray-800/50">
        <div className="text-center text-gray-400">
          <p>&copy; 2025 MLD Business. Tous droits réservés.</p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;

