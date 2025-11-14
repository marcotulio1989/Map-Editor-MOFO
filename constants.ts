
import type { Biome } from './types';

export const BIOMES: Biome[] = [
    { name: 'Grass',    color: 'rgba(34, 197, 94, 1)' },
    { name: 'Dirt',    color: 'rgba(152, 94, 33, 1)' },
    { name: 'Sand',    color: 'rgba(234, 179, 8, 1)' },
    { name: 'Snow',     color: 'rgba(255, 255, 255, 1)' },
    { name: 'Water',     color: 'rgba(59, 130, 246, 1)' }, // Adjusted for better contrast
    { name: 'Rock',    color: 'rgba(107, 114, 128, 1)' }, // bg-gray-500
    { name: 'Swamp',  color: 'rgba(52, 101, 36, 1)' },
    { name: 'Mountain', color: 'rgba(75, 85, 99, 1)' } // bg-gray-600
];

export const LOWER_SIDE_INDICES = [3, 4];
