# Deploying Lectern (Google Cloud Run + Firebase Hosting)

Lectern has two parts, and each goes to its own Google service:

| Part | Folder | Where it runs |
|---|---|---|
| Backend (Express API, talks to Gemini) | `backend/` | Cloud Run |
| Frontend (static website) | repo root, built to `out/` | Firebase Hosting |

You need a Google account, the [gcloud CLI](https://cloud.google.com/sdk/docs/install), Node.js 22 and the Firebase CLI
(`npm install -g firebase-tools`). Cloud Run needs a Google Cloud project with **billing enabled**. Light use stays inside
the free tier, and step 1 below caps the cost.

All commands are for Windows PowerShell. Replace `PROJECT_ID` with your Google Cloud project id.

## 0. One-time setup

```powershell
gcloud auth login
gcloud config set project PROJECT_ID
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com
```

## 1. Store the Gemini key as a secret

Type the key only at the masked prompt. Never put it in a command line, a file in the repo, or a chat.

```powershell
$k = Read-Host "Gemini API key" -AsSecureString
$p = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($k))
$f = Join-Path $env:TEMP "lectern-key.txt"
[IO.File]::WriteAllText($f, $p, (New-Object Text.UTF8Encoding $false))
gcloud secrets create gemini-api-key --data-file=$f
Remove-Item $f -Force
```

Let Cloud Run read it (the project number is shown by `gcloud projects describe PROJECT_ID --format="value(projectNumber)"`):

```powershell
gcloud secrets add-iam-policy-binding gemini-api-key `
  --member="serviceAccount:PROJECT_NUMBER-compute@developer.gserviceaccount.com" `
  --role="roles/secretmanager.secretAccessor"
```

## 2. Deploy the backend

```powershell
cd "D:\my all competition\Ryzen\lectern"
gcloud run deploy lectern-api `
  --source backend `
  --region asia-south1 `
  --allow-unauthenticated `
  --max-instances 3 `
  --memory 512Mi `
  --timeout 120 `
  --set-env-vars "ALLOWED_ORIGINS=http://localhost:3000" `
  --set-secrets "GEMINI_API_KEY=gemini-api-key:latest"
```

When it finishes it prints a **Service URL** like `https://lectern-api-xxxxx-el.a.run.app`. Check it:

```powershell
curl https://lectern-api-xxxxx-el.a.run.app/health
```

`--max-instances 3` keeps costs and Gemini quota use bounded. The Dockerfile already sets `TRUST_PROXY=1`
so the per-IP rate limit sees real visitor addresses.

## 3. Build and deploy the frontend

The API address is baked in at build time, so build **after** you have the Service URL.

```powershell
cd "D:\my all competition\Ryzen\lectern"
$env:STATIC_EXPORT = "1"
$env:NEXT_PUBLIC_API_URL = "https://lectern-api-xxxxx-el.a.run.app"
npm run build
Remove-Item Env:STATIC_EXPORT, Env:NEXT_PUBLIC_API_URL

firebase login
firebase use --add          # pick your Google Cloud project, give it an alias such as "default"
firebase deploy --only hosting
```

Firebase prints the **Hosting URL**, for example `https://PROJECT_ID.web.app`.

## 4. Allow the website to call the API (CORS)

```powershell
gcloud run services update lectern-api --region asia-south1 `
  --update-env-vars "ALLOWED_ORIGINS=https://PROJECT_ID.web.app"
```

Open the Hosting URL, add a PDF and press Summarize. If the page says it cannot reach the backend, the usual cause is
a wrong `NEXT_PUBLIC_API_URL` (rebuild step 3) or a wrong `ALLOWED_ORIGINS` (repeat step 4). To allow more than one origin,
separate them with commas using a custom delimiter, e.g. `--update-env-vars "^@^ALLOWED_ORIGINS=https://a.web.app,https://b.example"`.

## 5. Later updates

- Backend code changed: repeat step 2 (the secret and settings are remembered, so a shorter
  `gcloud run deploy lectern-api --source backend --region asia-south1` is enough).
- Frontend changed: repeat step 3.
- Key rotated: add a new secret version with `gcloud secrets versions add gemini-api-key --data-file=<file>`
  and redeploy, then delete the old key in Google AI Studio.

## Without a billing account

If you cannot enable billing, any host that runs a Node 22 web service works for the backend (set the same three
environment variables: `GEMINI_API_KEY`, `ALLOWED_ORIGINS`, `TRUST_PROXY=1`; start command `node server.js`; root folder `backend`).
The frontend deployment is unchanged.
