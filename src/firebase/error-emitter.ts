import { EventEmitter } from 'events';

// This is a global event emitter to handle app-wide errors, like Firestore permission errors.
// We use this to display a custom error overlay in development.
export const errorEmitter = new EventEmitter();
