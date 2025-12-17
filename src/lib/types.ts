import type { Timestamp } from 'firebase/firestore';

export interface Workout {
  id: string;
  exerciseType: string;
  duration: number;
  caloriesBurned: number;
  date: Timestamp;
  notes?: string;
  userId?: string;
}
