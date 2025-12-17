'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  Timestamp,
} from 'firebase/firestore';
import { startOfToday, startOfWeek, endOfWeek, format, isToday } from 'date-fns';
import { PlusCircle, Flame, Clock, Dumbbell, Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';
import { db } from '@/lib/firebase';
import type { Workout } from '@/lib/types';
import { getExerciseType } from '@/lib/constants';
import { WorkoutForm } from '@/components/workout-form';
import { Skeleton } from '@/components/ui/skeleton';

export default function DashboardPage() {
  const { user } = useAuth();
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const fetchWorkouts = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const today = startOfToday();
      const weekStart = startOfWeek(today, { weekStartsOn: 1 }); // Monday

      const q = query(
        collection(db, 'workouts'),
        where('userId', '==', user.uid),
        where('date', '>=', Timestamp.fromDate(weekStart)),
        orderBy('date', 'desc')
      );

      const querySnapshot = await getDocs(q);
      const fetchedWorkouts = querySnapshot.docs.map(
        (doc) => ({ id: doc.id, ...doc.data() } as Workout)
      );
      setWorkouts(fetchedWorkouts);
    } catch (error) {
      console.error('Error fetching workouts:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchWorkouts();
  }, [fetchWorkouts]);

  const { todaySummary, weeklyDuration, recentWorkouts } = useMemo(() => {
    const todayWorkouts = workouts.filter((w) => isToday(w.date.toDate()));
    const todaySummary = todayWorkouts.reduce(
      (acc, curr) => {
        acc.duration += curr.duration;
        acc.calories += curr.caloriesBurned;
        return acc;
      },
      { duration: 0, calories: 0 }
    );

    const weeklyDuration = workouts.reduce((acc, curr) => acc + curr.duration, 0);

    const recentWorkouts = workouts.slice(0, 5);

    return { todaySummary, weeklyDuration, recentWorkouts };
  }, [workouts]);

  return (
    <>
      <div className="container py-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">Dashboard</h1>
            <p className="text-muted-foreground">
              Here is a summary of your recent activities.
            </p>
          </div>
          <Button onClick={() => setIsFormOpen(true)}>
            <PlusCircle className="mr-2 h-4 w-4" /> Log New Workout
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Today's Duration</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                 <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold">{todaySummary.duration} min</div>
              )}
               <p className="text-xs text-muted-foreground">Total time spent working out today.</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Today's Calories</CardTitle>
              <Flame className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                 <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold">{todaySummary.calories.toLocaleString()} kcal</div>
              )}
              <p className="text-xs text-muted-foreground">Total calories burned today.</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">This Week's Duration</CardTitle>
              <Dumbbell className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold">{Math.floor(weeklyDuration / 60)}h {weeklyDuration % 60}m</div>
              )}
              <p className="text-xs text-muted-foreground">Total activity since Monday.</p>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8">
          <Card>
            <CardHeader>
              <CardTitle className="font-headline">Recent Workouts</CardTitle>
              <CardDescription>Your last 5 activities.</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
                </div>
              ) : recentWorkouts.length > 0 ? (
                <ul className="space-y-4">
                  {recentWorkouts.map((workout) => {
                    const exercise = getExerciseType(workout.exerciseType);
                    const Icon = exercise?.icon || Dumbbell;
                    return (
                      <li key={workout.id} className="flex items-center space-x-4 rounded-lg border p-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/20 text-accent-foreground">
                            <Icon className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold">{exercise?.name || 'Workout'}</p>
                          <p className="text-sm text-muted-foreground">
                            {workout.duration} min &bull; {workout.caloriesBurned} kcal
                          </p>
                        </div>
                        <div className="text-right text-sm text-muted-foreground">
                            {format(workout.date.toDate(), 'MMM d')}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No recent workouts found.</p>
                  <p className="text-sm">Log your first workout to get started!</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      <WorkoutForm open={isFormOpen} onOpenChange={setIsFormOpen} onFormSubmit={fetchWorkouts} />
    </>
  );
}
