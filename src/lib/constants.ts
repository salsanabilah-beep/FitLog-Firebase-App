import { Dumbbell, Bike, Footprints, HeartPulse, type LucideIcon } from 'lucide-react';

export type ExerciseType = {
  id: string;
  name: string;
  icon: LucideIcon;
};

export const EXERCISE_TYPES: ExerciseType[] = [
  { id: 'weightlifting', name: 'Weight Lifting', icon: Dumbbell },
  { id: 'cycling', name: 'Cycling', icon: Bike },
  { id: 'running', name: 'Running', icon: Footprints },
  { id: 'cardio', name: 'Cardio', icon: HeartPulse },
];

export const getExerciseType = (id: string): ExerciseType | undefined => {
    return EXERCISE_TYPES.find(e => e.id === id);
}
