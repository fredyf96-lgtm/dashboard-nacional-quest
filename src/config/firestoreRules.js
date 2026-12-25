import { FIRESTORE_COLLECTION } from '../useCloudSync';

export const FIRESTORE_RULES_SNIPPET = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() {
      return request.auth != null
        && request.auth.token.firebase.sign_in_provider != 'anonymous';
    }

    match /${FIRESTORE_COLLECTION}/{docId} {
      allow read: if true;
      allow write: if isAdmin();
    }
  }
}`;
