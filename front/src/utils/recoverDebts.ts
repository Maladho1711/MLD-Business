/**
 * Script de récupération des dettes depuis localStorage
 * À exécuter dans la console du navigateur si les données ont été perdues
 */

export const recoverDebtsFromLocalStorage = async () => {
    const token = localStorage.getItem('auth_token');
    if (!token) {
        console.error('❌ Vous devez être connecté pour récupérer les dettes');
        return;
    }

    // Vérifier toutes les sources possibles
    const sources = {
        debts: localStorage.getItem('debts'),
        debts_backup: localStorage.getItem('debts_backup'),
        debts_recovered: localStorage.getItem('debts_recovered')
    };

    let debtsToRecover: any[] = [];
    let sourceName = '';

    for (const [key, value] of Object.entries(sources)) {
        if (value) {
            try {
                const parsed = JSON.parse(value);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    debtsToRecover = parsed;
                    sourceName = key;
                    console.log(`✅ Trouvé ${parsed.length} dettes dans ${key}`);
                    break;
                }
            } catch (e) {
                console.error(`Erreur parsing ${key}:`, e);
            }
        }
    }

    if (debtsToRecover.length === 0) {
        console.log('❌ Aucune donnée à récupérer trouvée dans localStorage');
        console.log('Sources vérifiées:', Object.keys(sources));
        return;
    }

    console.log(`🔄 Récupération de ${debtsToRecover.length} dettes depuis ${sourceName}`);
    console.log('Dettes à récupérer:', debtsToRecover);

    const API_URL = 'http://localhost:5000/api';
    let recoveredCount = 0;
    let errorCount = 0;
    let skippedCount = 0;

    try {
        // Récupérer les dettes existantes
        const existingResponse = await fetch(`${API_URL}/debts`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });
        const existingDebts = await existingResponse.json();

        for (const debt of debtsToRecover) {
            try {
                // Vérifier si la dette existe déjà
                const exists = existingDebts.some((d: any) =>
                    (d.description === debt.description || d.creditorName === debt.creditorName) &&
                    d.amount === debt.amount &&
                    Math.abs(new Date(d.date).getTime() - new Date(debt.date).getTime()) < 86400000 // 1 jour de tolérance
                );

                if (exists) {
                    console.log(`⊘ Dette "${debt.creditorName || debt.description}" déjà existante - ignorée`);
                    skippedCount++;
                    continue;
                }

                const response = await fetch(`${API_URL}/debts`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        description: debt.description || debt.creditorName || '',
                        amount: debt.amount,
                        date: debt.date,
                        creditorName: debt.creditorName,
                        status: debt.status || 'active',
                        remainingAmount: debt.remainingAmount || debt.amount,
                        paidDate: debt.paidDate,
                        paymentHistory: debt.paymentHistory || [],
                        priority: debt.priority || 'medium'
                    })
                });

                if (response.ok) {
                    const savedDebt = await response.json();
                    console.log(`✓ Dette "${debt.creditorName || debt.description}" récupérée (ID: ${savedDebt._id})`);
                    recoveredCount++;
                } else {
                    const error = await response.json();
                    console.error(`✗ Erreur pour "${debt.creditorName || debt.description}":`, error);
                    errorCount++;
                }
            } catch (error) {
                console.error(`✗ Erreur lors de la récupération de "${debt.creditorName || debt.description}":`, error);
                errorCount++;
            }
        }

        console.log('\n📊 Résumé de la récupération:');
        console.log(`✅ ${recoveredCount} dettes récupérées`);
        console.log(`⊘ ${skippedCount} dettes déjà existantes (ignorées)`);
        console.log(`❌ ${errorCount} erreurs`);
        console.log(`\n🔄 Rechargez la page pour voir les dettes récupérées`);

        // Sauvegarder les données récupérées dans debts_recovered pour référence
        localStorage.setItem('debts_recovered', JSON.stringify(debtsToRecover));
    } catch (error) {
        console.error('❌ Erreur lors de la récupération:', error);
    }
};

// Fonction pour vérifier les données disponibles
export const checkAvailableDebts = () => {
    console.log('🔍 Vérification des données disponibles dans localStorage...\n');

    const sources = {
        debts: localStorage.getItem('debts'),
        debts_backup: localStorage.getItem('debts_backup'),
        debts_recovered: localStorage.getItem('debts_recovered')
    };

    let found = false;
    for (const [key, value] of Object.entries(sources)) {
        if (value) {
            try {
                const parsed = JSON.parse(value);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    console.log(`✅ ${key}: ${parsed.length} dettes trouvées`);
                    console.log('   Exemple:', parsed[0]);
                    found = true;
                }
            } catch (e) {
                console.log(`❌ ${key}: Erreur de parsing`);
            }
        } else {
            console.log(`⊘ ${key}: Aucune donnée`);
        }
    }

    if (!found) {
        console.log('\n❌ Aucune donnée de dette trouvée dans localStorage');
    } else {
        console.log('\n💡 Pour récupérer les dettes, exécutez: recoverDebtsFromLocalStorage()');
    }
};

