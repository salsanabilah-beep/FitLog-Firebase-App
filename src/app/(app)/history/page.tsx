'use client';

import { useState, useEffect, useCallback } from 'react';
import { collection, query, where, orderBy, getDocs, deleteDoc, doc, Timestamp } from 'firebase/firestore';
import { format } from 'date-fns';
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/use-auth';
import { db } from '@/lib/firebase';
import type { Workout } from '@/lib/types';
import { getExerciseType } from '@/lib/constants';
import { WorkoutForm } from '@/components/workout-form';
import { DeleteWorkoutDialog } from '@/components/delete-workout-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';

export default function HistoryPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);

  const fetchWorkouts = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const q = query(
        collection(db, 'users', user.uid, 'workouts'),
        orderBy('date', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const fetchedWorkouts = querySnapshot.docs.map(
        (doc) => ({ id: doc.id, ...doc.data() } as Workout)
      );
      setWorkouts(fetchedWorkouts);
    } catch (error) {
      console.error('Error fetching workouts:', error);
      toast({ variant: 'destructive', title: 'Error', description: 'Could not fetch workout history.' });
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    fetchWorkouts();
  }, [fetchWorkouts]);

  const handleFormSubmit = () => {
    // Instead of just refetching, we reload the page.
    window.location.reload();
  };

  const handleEdit = (workout: Workout) => {
    setSelectedWorkout(workout);
    setIsFormOpen(true);
  };
  
  const handleDelete = (workout: Workout) => {
    setSelectedWorkout(workout);
    setIsAlertOpen(true);
  };

  const confirmDelete = async () => {
    if (!selectedWorkout || !user) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'workouts', selectedWorkout.id));
      toast({ title: 'Success', description: 'Workout deleted.' });
      fetchWorkouts();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to delete workout.' });
    } finally {
      setIsAlertOpen(false);
      setSelectedWorkout(null);
    }
  };

  return (
    <>
      <div className="container py-8">
        <h1 className="text-3xl font-bold tracking-tight font-headline mb-2">Workout History</h1>
        <p className="text-muted-foreground mb-6">A complete log of all your activities.</p>
        
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Duration</TableHead>
                <TableHead className="text-right">Calories</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-5 w-16 ml-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-5 w-16 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : workouts.length > 0 ? (
                workouts.map((workout) => {
                  const exercise = getExerciseType(workout.exerciseType);
                  return (
                    <TableRow key={workout.id}>
                      <TableCell className="font-medium">{exercise?.name || 'Workout'}</TableCell>
                      <TableCell>{format(workout.date.toDate(), 'MMMM d, yyyy')}</TableCell>
                      <TableCell className="text-right">{workout.duration} min</TableCell>
                      <TableCell className="text-right">{workout.caloriesBurned.toLocaleString()} kcal</TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleEdit(workout)} className="cursor-pointer">
                              <Pencil className="mr-2 h-4 w-4" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDelete(workout)} className="text-destructive cursor-pointer">
                              <Trash2 className="mr-2 h-4 w-4" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    No workouts found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
      <WorkoutForm 
        open={isFormOpen} 
        onOpenChange={setIsFormOpen} 
        onFormSubmit={handleFormSubmit}
        workoutToEdit={selectedWorkout}
      />
      <DeleteWorkoutDialog
        open={isAlertOpen}
        onOpenChange={setIsAlertOpen}
        onConfirm={confirmDelete}
      />
    </>
  );
}
