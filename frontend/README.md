# eComBaba Test Desk (UI)

A button-click front end for the Playwright tests in `../backend`.

## Start it

Open PowerShell in this `frontend` folder:

```powershell
npm start
```

This builds the page and starts the local server. Then open **http://localhost:4545** in your browser.

After the first time you can skip the build and start only the server:

```powershell
cd ..\backend
npm run ui
```

## Use it

1. **Sign in.** Press **Sign in as owner** at the top. A browser window opens; log in there yourself. **Sign in as staff** is optional and only needed for the permission checks.
2. **Run checks.** Open a section on the left, pick the screen sizes, and press **Start checking**. To check every section, use the Overview page.
3. **Read the results.**
   - **New problems** are explained in plain words, with:
     - how bad each one is;
     - what should happen and what happened instead;
     - the steps to see it yourself;
     - screenshots and proof from the server.
   - **Old bugs** say whether each one is fixed now or still broken.
4. **If you press Stop,** press **Clean up last run** afterwards so the test data is tidied away.

## How it fits together

| Part | Where | What it does |
|---|---|---|
| Page | `frontend/src` (React) | What you see |
| Server | `backend/server/server.mjs` | Starts and stops test runs one at a time, streams progress, serves results, screenshots and the sign-in window. Listens only on this computer (127.0.0.1). |
| Results | `backend/latest/bugs/section_*.json` | Written by the reporter after every run |

### Developing the page

Run two terminals:

```powershell
cd ..\backend
npm run ui
```

```powershell
npm run dev
```

Then open http://localhost:5173.
