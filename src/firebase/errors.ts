export type SecurityRuleContext = {
    path: string;
    operation: 'get' | 'list' | 'create' | 'update' | 'delete';
    requestResourceData?: any;
  };
  
  export class FirestorePermissionError extends Error {
    public readonly context: SecurityRuleContext;
  
    constructor(context: SecurityRuleContext) {
      const message = `FirestoreError: Missing or insufficient permissions: The following request was denied by Firestore Security Rules:
  {
    "auth": "[[See Auth tab in the emulator]]",
    "method": "${context.operation}",
    "path": "/databases/(default)/documents${context.path}"
    ${context.requestResourceData ? `,"resource": ${JSON.stringify(
      {
        "__name__": `projects/${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}/databases/(default)/documents/${context.path}`,
        "data": context.requestResourceData,
      }, null, 2)}` : ''}
  }`;
  
      super(message);
      this.name = 'FirestorePermissionError';
      this.context = context;
  
      // This is to ensure the stack trace is correct
      if (Error.captureStackTrace) {
        Error.captureStackTrace(this, FirestorePermissionError);
      }
    }
  }
  