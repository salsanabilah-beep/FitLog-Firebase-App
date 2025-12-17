'use client';

import { useEffect } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';

// This is a workaround to get the Next.js error overlay to show up for
// uncaught exceptions.
function throwError(error: Error) {
  // We need to use a timeout to ensure the error is thrown in a separate
  // call stack, otherwise React will catch it and re-render.
  setTimeout(() => {
    throw error;
  });
}

export function FirebaseErrorListener() {
  useEffect(() => {
    const handlePermissionError = (error: Error) => {
      console.error(
        'Caught a Firestore permission error. This will be displayed in the Next.js error overlay.'
      );
      throwError(error);
    };

    errorEmitter.on('permission-error', handlePermissionError);

    return () => {
      errorEmitter.off('permission-error', handlePermissionError);
    };
  }, []);

  return null;
}
