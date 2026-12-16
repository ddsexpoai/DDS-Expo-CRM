# DDS Expo CRM — Android and Windows packaging changes

This is an **overlay patch** for the existing `ddsexpoai/DDS-Expo-CRM` repository.
It is not a replacement for the CRM source tree. Copy these files into the matching
paths of a fresh clone of the repository, replacing files when the same path exists.

## What this patch adds

- PWA manifest and a deliberately non-caching service worker.
- Service-worker registration in the Next.js root layout.
- A small deployment commit indicator (`/api/app-version`).
- Electron desktop shell with HTTPS origin restrictions and persistent login session.
- Windows NSIS installer configuration.
- Scripts for running and building the Electron wrapper.

## 1. Apply the patch

1. Clone your repository and check out the `main` branch.
2. Copy the contents of this ZIP into the repository root, preserving folders.
3. Review the replaced `package.json` and `app/layout.tsx`.
4. Keep your existing `.env.local` private; do not add secrets to Git.
5. Run `npm install`, then `npm run typecheck` and `npm run build`.

The lockfile is intentionally not included: `npm install` must regenerate
`package-lock.json` for the added Electron dependencies.

## 2. Configure the actual production URL

Open `desktop/config.json` and replace the placeholder with the exact HTTPS URL
where the CRM is deployed:

```json
{
  "url": "https://YOUR-ACTUAL-CRM-DOMAIN"
}
```

This URL is packaged into the Windows installer, so end users do not need to set
a Windows environment variable. For temporary testing, `DDS_CRM_URL` can override
the config value in the current terminal.

Do not leave the example/placeholder domain in use. The app intentionally refuses
to start without a configured HTTPS URL.

## 3. Deploy the website

Push the PWA and version endpoint changes to GitHub. If Vercel is connected to the
repository, it should deploy the commit automatically. Verify:

- `https://YOUR-ACTUAL-CRM-DOMAIN/manifest.webmanifest`
- `https://YOUR-ACTUAL-CRM-DOMAIN/sw.js`
- `https://YOUR-ACTUAL-CRM-DOMAIN/api/app-version`

The PWA icon files under `public/icons/` are temporary DDS text-mark placeholders.
Replace them with approved DDS Expo CRM brand artwork before release.

## 4. Android APK (Bubblewrap / Trusted Web Activity)

After the production URL and manifest are live:

```powershell
npm install -g @bubblewrap/cli
bubblewrap doctor
bubblewrap init --manifest https://YOUR-ACTUAL-CRM-DOMAIN/manifest.webmanifest
bubblewrap build
```

Use the package ID `com.ddsexpoai.crm`. Keep the signing keystore and passwords
securely backed up. Do not commit them.

For a verified TWA experience, host Digital Asset Links at:

`https://YOUR-ACTUAL-CRM-DOMAIN/.well-known/assetlinks.json`

The JSON must contain the actual Android package name and SHA-256 fingerprint
of the certificate that signs the distributed APK. Generate this using the
Bubblewrap signing key details; do not copy a sample fingerprint. If you later
publish through Play App Signing, use the Play app-signing certificate fingerprint.

## 5. Windows EXE

Run `npm run desktop:build`. The NSIS installer is written to `release/`.
For public distribution, sign the installer with a trusted code-signing certificate
to reduce Windows SmartScreen warnings.

## Automatic updates

The Android TWA and Electron app load the hosted Next.js CRM. Normal website
commits deployed by Vercel therefore become available to both clients without
rebuilding the APK or EXE. Native wrapper changes (Electron main process, Android
package metadata, app icons, permissions, signing configuration) still require
a new installer/package.

This is an online-first design. The service worker does not cache authenticated
CRM pages or API responses. Monday.com credentials and `AUTH_SECRET` must remain
in Vercel server-side environment variables and must never be placed in the APK
or Windows installer.

## Validation status

This patch was assembled against the repository's retrieved `main`-branch files.
The complete application build has not been run in this environment because the
full repository and its dependencies are not installed here. Run the validation
commands above on your machine before deploying.
