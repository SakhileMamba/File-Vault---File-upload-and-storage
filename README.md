# Overview

File Vault is a simple React app for keeping and managing personal files. Create an account or sign in with an email address and password, then upload files to a private Supabase Storage bucket. File names, types, sizes, and upload dates are stored in a local Supabase database. Each account can access only its own files.

Run the app locally with Node.js 22.12 or later, Docker Desktop (or another Docker-compatible container runtime), and the Supabase CLI included in this project. Start the local backend with `npm run db:start`, configure `.env.local` as described below, then run `npm run dev`. Open the Vite URL printed in the terminal, usually `http://localhost:5173`.

The project demonstrates a React app connected to local authentication, file storage, and a relational database.

**Software Demo Video:** Add the public or unlisted YouTube URL after recording the required 4–5 minute app demonstration and code walkthrough.

## Local Supabase setup

1. Install and start Docker Desktop (or another Docker-compatible runtime).
2. Run `npm install` to install the app and the project-local Supabase CLI.
3. Start the local Supabase services with `npm run db:start`. On the first run, the CLI downloads the service containers and applies the included database migration. This project skips the optional edge-function and log analytics services.
4. Run `npx supabase status`. Copy the displayed **API URL** and **Publishable key** into `.env.local`, using the variable names in `.env.example`. The API URL normally is `http://127.0.0.1:54321`.
5. Start the React app with `npm run dev`. Supabase Studio is available at `http://127.0.0.1:54323` and the local email inbox at `http://127.0.0.1:54324`.

Local email confirmation is disabled so a new account can sign in immediately. The included migration creates the `user_files` table, private `user-files` bucket, per-file size limit, and Row Level Security policies. Users can read or change only their own records and objects.

The Supabase stack and uploaded files remain on this computer in Docker-managed storage. This avoids cloud storage billing, but the app is available only while the local services are running and the files use local disk space. `npm run db:stop` stops the services without deleting the local database. `npm run db:migrate` applies pending migrations.

## Web Pages

The app is a single-page React experience. The signed-out view lets a person sign in or create an email/password account. After authentication, the file library view loads the current user's file records. It supports file selection and drag-and-drop upload, searching, downloading, renaming, deleting, and signing out. The file list and summary update without a page reload after each action.

## Development Environment

The project uses Visual Studio Code, Node.js, npm, Vite, React, and JavaScript. Supabase CLI runs the local Postgres database, Auth, Storage, and Studio in containers. The Supabase JavaScript client connects the browser app to the local services. CSS provides the basic responsive interface.

## Useful Websites

* [React Documentation](https://react.dev/)
* [Vite Guide](https://vite.dev/guide/)
* [Supabase Local Development](https://supabase.com/docs/guides/local-development)
* [Supabase JavaScript Auth](https://supabase.com/docs/reference/javascript/auth-signinwithpassword)
* [Supabase Storage Uploads](https://supabase.com/docs/reference/javascript/storage-from-upload)
* [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
* [CSE 310 Web Apps Module](https://byui-cse.github.io/cse310-course/modules/module_descriptions.html)

## Future Work

* Record and link the required 4–5 minute software demonstration and code walkthrough.
* Publish the completed project to its own public GitHub repository for course submission.
* Add a password reset flow and clearer upload progress for large files.
* Consider adding folders or file type filters if the library grows.
