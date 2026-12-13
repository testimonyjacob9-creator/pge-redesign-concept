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

## 6. Brevo (contact emails)
The contact form posts to a Netlify Function (`netlify/functions/contact.js`). It saves each enquiry (visible in
Admin, Enquiries) and sends two emails through Brevo: a notification to your inbox and an acknowledgement to the sender.

Add these in Netlify, Site configuration, Environment variables (mark the key as a secret). Never put them in the code:
- `BREVO_API_KEY`: Brevo API key (SMTP and API, API keys). Create a new key; never share it in chat or commit it.
- `BREVO_SENDER_EMAIL`: a sender address verified in Brevo (ideally on a domain with SPF and DKIM set up).
- `BREVO_SENDER_NAME`: optional display name.
- `CONTACT_TO_EMAIL`: fallback inbox if none is set in Admin, Site settings.

Redeploy after changing environment variables. The inbox can also be changed any time in Admin, Site settings.

## 7. Before real visitors use the form
Test only with your own addresses until the client has approved: the confirmation wording, the privacy notice
(naming Brevo, Netlify and Google Firebase), data retention, and using the firm's own verified sender address.

## 7. Apply form builder
Admin, **Apply form** lets an administrator add, reorder and remove the questions on the public Apply page
(short answer, paragraph, email, phone, number, date, dropdown, multiple choice, tick boxes, single tick box),
mark each as required, and edit the consent wording and button text. Name and Email are always included.
The form is stored in `settings/applyForm`; answers are saved on each enquiry and shown in Admin, Enquiries.
After pulling this change, deploy the updated rules once: `firebase deploy --only firestore:rules`.
