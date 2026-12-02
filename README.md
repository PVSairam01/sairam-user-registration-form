# Full Stack Sign In / Sign Up (React + Node + MongoDB)

## Run it
1. Start MongoDB (install "MongoDB Community Server" + "MongoDB Compass").
2. Terminal 1:  cd backend  ->  npm install  ->  npm run dev
3. Terminal 2:  cd frontend ->  npm install  ->  npm run dev
4. Open http://localhost:5173
5. In Compass connect to mongodb://127.0.0.1:27017 and open  authdb -> users

## Google sign-in
1. Copy `backend/.env.example` to `backend/.env` and set `GOOGLE_CLIENT_ID`,
   `GOOGLE_CLIENT_SECRET`, and a random `GOOGLE_OAUTH_SESSION_SECRET`.
2. In the Google OAuth web client, keep `http://localhost:5173` as an authorized
   JavaScript origin and add this authorized redirect URI:
   `http://localhost:5000/api/auth/google/callback`
3. Keep `GOOGLE_CALLBACK_URL` and `FRONTEND_URL` in `backend/.env` set to those
   local URLs. Google credentials belong in the backend only; the frontend no
   longer needs a Google client ID.
