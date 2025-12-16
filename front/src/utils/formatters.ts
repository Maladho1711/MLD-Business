/**
 * Formate un nombre en monnaie GNF (Franc Guinéen)
 * @param value Le montant à formater
 * @returns Une chaîne formatée (ex: 1 000 000 GNF)
 */
export const formatCurrency = (value: number): string => {
    return new Intl.NumberFormat('fr-GN', {
        style: 'currency',
        currency: 'GNF',
        maximumFractionDigits: 0
    }).format(value);
};
/**
 * Calcule le pourcentage d'avancement, plafonné à 100%
 * @param current Valeur actuelle
 * @param target Valeur cible
 * @returns Le pourcentage d'avancement (0-100)
 */
export const calculateProgress = (current: number, target: number): number => {
    return Math.min(Math.round((current / target) * 100), 100);
};

/**
 * Formate une date en format français
 * @param date La date à formater (string ISO ou objet Date)
 * @returns Une chaîne formatée (ex: 10/11/2025)
 */
export const formatDate = (date: string | Date): string => {
    return new Date(date).toLocaleDateString('fr-FR');
};

/**
 * Formate un montant en format compact pour l'affichage
 * @param value Le montant à formater
 * @returns Une chaîne formatée (ex: 1M, 100K)
 */
export const formatCompactNumber = (value: number): string => {
    return new Intl.NumberFormat('fr-FR', {
        notation: 'compact',
        maximumFractionDigits: 1,
    }).format(value);
};

/**
 * Calcule la différence en jours entre deux dates
 * @param date1 Première date
 * @param date2 Deuxième date (par défaut: date actuelle)
 * @returns Le nombre de jours de différence
 */
export const getDaysDifference = (date1: string | Date, date2: string | Date = new Date()): number => {
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    const diffTime = Math.abs(d2.getTime() - d1.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

/**
 * Vérifie si une date est dépassée
 * @param date La date à vérifier
 * @returns true si la date est dans le passé
 */
export const isOverdue = (date: string | Date): boolean => {
    return new Date(date) < new Date();
};