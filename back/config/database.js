import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    // Vérifier si MONGODB_URI est défini
    if (!process.env.MONGODB_URI) {
      console.error('❌ Erreur: MONGODB_URI n\'est pas défini dans les variables d\'environnement');
      console.error('📝 Veuillez créer un fichier .env dans le dossier back/ avec:');
      console.error('   MONGODB_URI=votre_uri_mongodb');
      process.exit(1);
    }

    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000, // Timeout après 10 secondes
    });

    console.log(`✅ MongoDB Connecté: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ Erreur de connexion MongoDB: ${error.message}`);
    
    // Messages d'aide selon le type d'erreur
    if (error.message.includes('IP whitelist') || error.message.includes('whitelist')) {
      console.error('\n🔒 Problème de whitelist IP détecté!');
      console.error('📋 Pour résoudre ce problème:');
      console.error('   1. Connectez-vous à MongoDB Atlas: https://cloud.mongodb.com/');
      console.error('   2. Allez dans "Network Access" (Accès réseau)');
      console.error('   3. Cliquez sur "Add IP Address" (Ajouter une adresse IP)');
      console.error('   4. Ajoutez votre IP actuelle ou cliquez sur "Allow Access from Anywhere" (0.0.0.0/0)');
      console.error('   5. Attendez quelques minutes que les changements prennent effet');
      console.error('\n📖 Documentation: https://www.mongodb.com/docs/atlas/security-whitelist/');
    } else if (error.message.includes('authentication failed') || error.message.includes('bad auth')) {
      console.error('\n🔐 Problème d\'authentification détecté!');
      console.error('📋 Vérifiez vos identifiants MongoDB dans le fichier .env');
    } else if (error.message.includes('timeout') || error.message.includes('ECONNREFUSED')) {
      console.error('\n⏱️  Problème de connexion réseau détecté!');
      console.error('📋 Vérifiez votre connexion internet et que MongoDB Atlas est accessible');
    }
    
    console.error('\n💡 Vérifiez aussi que:');
    console.error('   - Le fichier .env existe dans le dossier back/');
    console.error('   - La variable MONGODB_URI est correctement définie');
    console.error('   - Votre connexion internet fonctionne');
    
    process.exit(1);
  }
};

export default connectDB;

