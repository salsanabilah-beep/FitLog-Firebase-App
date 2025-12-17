'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { addDoc, collection, doc, serverTimestamp, Timestamp, updateDoc } from 'firebase/firestore';
import { CalendarIcon, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { db } from '@/lib/firebase';
import { cn } from '@/lib/utils';
import { EXERCISE_TYPES } from '@/lib/constants';
import type { Workout } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';

const formSchema = z.object({
  exerciseType: z.string().min(1, { message: 'Please select an exercise type.' }),
  duration: z.coerce.number().min(1, { message: 'Duration must be at least 1 minute.' }),
  caloriesBurned: z.coerce.number().min(0, { message: 'Calories must be a positive number.' }),
  date: z.date(),
  notes: z.string().optional(),
});

type WorkoutFormProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFormSubmit: () => void;
  workoutToEdit?: Workout | null;
};

export function WorkoutForm({ open, onOpenChange, onFormSubmit, workoutToEdit }: WorkoutFormProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: workoutToEdit
      ? {
          ...workoutToEdit,
          date: workoutToEdit.date.toDate(),
        }
      : {
          exerciseType: '',
          duration: 0,
          caloriesBurned: 0,
          date: new Date(),
          notes: '',
        },
  });
  
  const isEditing = !!workoutToEdit;
  
  useEffect(() => {
    if (open) {
      form.reset(
        workoutToEdit
          ? { ...workoutToEdit, date: workoutToEdit.date.toDate() }
          : {
              exerciseType: '',
              duration: 0,
              caloriesBurned: 0,
              date: new Date(),
              notes: '',
            }
      );
    }
  }, [open, workoutToEdit, form]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!user) {
      toast({ variant: 'destructive', title: 'Error', description: 'You must be logged in.' });
      return;
    }
    setIsLoading(true);

    const workoutData = {
      ...values,
      date: Timestamp.fromDate(values.date),
    };

    if (isEditing && workoutToEdit) {
        try {
            const workoutRef = doc(db, 'users', user.uid, 'workouts', workoutToEdit.id);
            await updateDoc(workoutRef, workoutData);
            toast({ title: 'Success!', description: 'Workout updated successfully.' });
            onFormSubmit();
            onOpenChange(false);
        } catch (serverError: any) {
            const permissionError = new FirestorePermissionError({
            path: `/users/${user.uid}/workouts/${workoutToEdit.id}`,
            operation: 'update',
            requestResourceData: workoutData,
            } satisfies SecurityRuleContext);
            errorEmitter.emit('permission-error', permissionError);
        } finally {
            setIsLoading(false);
        }
    } else {
      try {
        const newWorkout = {
          ...workoutData,
          userId: user.uid,
          createdAt: serverTimestamp(),
        };
        const collectionRef = collection(db, 'users', user.uid, 'workouts');
        addDoc(collectionRef, newWorkout).catch(async (serverError) => {
          const permissionError = new FirestorePermissionError({
            path: `/users/${user.uid}/workouts`,
            operation: 'create',
            requestResourceData: newWorkout,
          } satisfies SecurityRuleContext);
          errorEmitter.emit('permission-error', permissionError);
        });
        toast({ title: 'Success!', description: 'New workout logged.' });
        onFormSubmit();
        onOpenChange(false);
      } catch (error) {
          console.error("Error saving workout: ", error);
          toast({ variant: 'destructive', title: 'Error', description: 'Failed to save workout.' });
      } finally {
          setIsLoading(false);
      }
    }
  }

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    if (e.target.value === '0') {
      e.target.value = '';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="font-headline">{isEditing ? 'Edit Workout' : 'Log New Workout'}</DialogTitle>
          <DialogDescription>
            {isEditing ? 'Update the details of your workout.' : 'Fill in the details of your recent activity.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="exerciseType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Exercise Type</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select an exercise" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {EXERCISE_TYPES.map((type) => {
                        const Icon = type.icon;
                        return (
                           <SelectItem key={type.id} value={type.id}>
                                <div className="flex items-center gap-2">
                                    <Icon className="h-4 w-4 text-muted-foreground" />
                                    <span>{type.name}</span>
                                </div>
                            </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="duration"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Duration (min)</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="30" {...field} onFocus={handleFocus} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="caloriesBurned"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Calories Burned</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="250" {...field} onFocus={handleFocus} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Date of Activity</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={'outline'}
                          className={cn(
                            'w-full pl-3 text-left font-normal',
                            !field.value && 'text-muted-foreground'
                          )}
                        >
                          {field.value ? format(field.value, 'PPP') : <span>Pick a date</span>}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        disabled={(date) => date > new Date() || date < new Date('1900-01-01')}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Felt great, pushed my limits..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" disabled={isLoading} className="w-full sm:w-auto">
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isEditing ? 'Save Changes' : 'Log Workout'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
