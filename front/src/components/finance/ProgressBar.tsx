import React from 'react';

interface ProgressBarProps {
    current: number;
    target: number;
    color?: string; // couleur optionnelle
    showLabel?: boolean; // afficher le % optionnellement
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
    current,
    target,
    color = '#3B82F6', // bleu par défaut
    showLabel = false,
}) => {
    const percentage = Math.min(Math.round((current / target) * 100), 100);

    return (
        <div className="w-full">
            <div className="h-3 w-full bg-gray-700 rounded-full overflow-hidden">
                <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${percentage}%`, backgroundColor: color }}
                />
            </div>
            {showLabel && (
                <span className="text-sm text-gray-300 mt-1 block">
                    {percentage}%
                </span>
            )}
        </div>
    );
};
