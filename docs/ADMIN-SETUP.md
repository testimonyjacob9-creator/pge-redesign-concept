# Admin panel setup

The admin panel is at `/admin/`. It reads the Firebase web config from `assets/firebase-config.js`.

## 1. Confirm the deployed version
Open the Netlify deploy log for this site. The latest deploy must match the latest commit on `main` in
`testimonyjacob9-creator/pge-redesign-concept`. If the admin still shows "Firebase not configured",
the site is serving an older build: trigger a new deploy, then hard-refresh the page.

## 2. Firebase project
Project: `newsapp-f60d0` (confirm ownership first).
- Authentication: enable Email/Password sign-in.
- Firestore and Storage: create the databases.

## 3. Deploy security rules
```
firebase use newsapp-f60d0
firebase deploy --only firestore:rules,storage
```

## 4. Create the first admin
1. Authentication, then Add user: email and password.
2. Copy the user's UID.
3. Firestore, create document `users/{UID}` with field `role` (string) set to `admin`.

Only an admin can create other users or change roles, and the rules enforce this.

## 5. Never commit
Service-account keys (`*adminsdk*.json`) must not be added to this repository. They are blocked in `.gitignore`.
