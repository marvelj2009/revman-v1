# SETUP — Windows 11 (native)

Get PostgreSQL 18 + PostGIS, Node.js LTS, and Flutter 3.44 installed, then run the whole IOAMRS workspace. Every step ends with a **verify** check — don't move on until it passes.

> Open **PowerShell** for all commands. After any install that touches PATH, **close and reopen** the terminal so PATH refreshes. Most installs use `winget` (built into Windows 11). Check it works first:
> ```powershell
> winget --version
> ```
> If `winget` is missing, update "App Installer" from the Microsoft Store.

---

## Part A — Node.js LTS (for the backend + web)

```powershell
winget install OpenJS.NodeJS.LTS
```
**Verify** (new terminal):
```powershell
node -v   # expect v22.x or v24.x
npm -v
```

---

## Part B — PostgreSQL 18 + PostGIS

Use the EDB graphical installer here (not winget) because it bundles **StackBuilder**, which is the cleanest way to add PostGIS, and lets you set the superuser password in the UI.

1. Go to https://www.postgresql.org/download/windows/ → "Download the installer" → choose **PostgreSQL 18** (Windows x86-64). Run the `.exe`.
2. In the wizard:
   - Components: keep **PostgreSQL Server**, **pgAdmin 4**, **Stack Builder**, **Command Line Tools**.
   - **Password**: set a superuser (`postgres`) password and **write it down** — you'll need it everywhere.
   - **Port**: `5432` (default). Locale: default.
3. At the end, **leave "Launch Stack Builder" ticked** → in StackBuilder: select your PostgreSQL 18 install → **Spatial Extensions** → **PostGIS 3.6 Bundle** → Next → install.
4. Add the Postgres CLI to PATH so `psql` works anywhere:
   ```powershell
   [Environment]::SetEnvironmentVariable(
     "Path",
     $env:Path + ";C:\Program Files\PostgreSQL\18\bin",
     "User"
   )
   ```

**Verify** (new terminal — it will prompt for the password you set):
```powershell
psql -U postgres -c "SELECT version();"
```

### Create the IOAMRS database and enable extensions
```powershell
psql -U postgres -c "CREATE DATABASE ioamrs;"
psql -U postgres -d ioamrs -c "CREATE EXTENSION IF NOT EXISTS postgis; CREATE EXTENSION IF NOT EXISTS pgcrypto;"
```
**Verify** PostGIS is live:
```powershell
psql -U postgres -d ioamrs -c "SELECT postgis_full_version();"
```
Your connection string for the NestJS build later:
```
postgres://postgres:<YOUR_PASSWORD>@localhost:5432/ioamrs
```

---

## Part C — Flutter 3.44 + Android Studio + emulator

### C1. Git (Flutter requires it)
```powershell
winget install Git.Git
```

### C2. Flutter SDK — install at a SHORT path
Long paths break Flutter builds on Windows, so install at `C:\flutter`, **not** under your user/Documents folder.

1. Download the stable zip from https://docs.flutter.dev/install/archive → "flutter_windows_3.44.x-stable.zip".
2. Extract so the SDK lives at `C:\flutter` (you should have `C:\flutter\bin`).
3. Add it to PATH:
   ```powershell
   [Environment]::SetEnvironmentVariable("Path", $env:Path + ";C:\flutter\bin", "User")
   ```

**Verify** (new terminal):
```powershell
flutter --version   # expect 3.44.x stable
```

### C3. Enable Windows long paths (prevents build errors)
Run PowerShell **as Administrator**:
```powershell
New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" `
  -Name "LongPathsEnabled" -Value 1 -PropertyType DWORD -Force
```

### C4. Android Studio (provides the Android SDK + emulator)
```powershell
winget install Google.AndroidStudio
```
Open Android Studio once and let the **Setup Wizard** finish — it downloads the Android SDK, platform-tools, and emulator. (Standard install is fine.)

### C5. Accept licenses and check the toolchain
```powershell
flutter doctor --android-licenses   # press 'y' through all
flutter doctor                       # resolve anything not ticked
```
Web/desktop warnings are fine to ignore; you only need **Flutter**, **Android toolchain**, and **Android Studio** ticked for this project.

### C6. Create and launch an emulator
In Android Studio: **More Actions → Virtual Device Manager → Create Device** → pick e.g. **Pixel 7** → a recent system image (e.g. API 34/35) → Finish → ▶ to launch.
Or from the terminal:
```powershell
flutter emulators                       # list available
flutter emulators --launch <emulator_id>
```

---

## Part D — Run the whole workspace

Assuming the repo is at `C:\ioamrs` (adjust the path to wherever you unzipped it).

**1. Core tests (no install needed):**
```powershell
cd C:\ioamrs\packages\core
node --test          # expect: # pass 25  # fail 0
```

**2. Reference API:**
```powershell
cd C:\ioamrs\backend\reference-server
node server.js       # http://localhost:4000  (leave this terminal running)
```

**3. Web admin (new terminal):**
```powershell
cd C:\ioamrs\web
copy .env.example .env
npm install
npm run dev          # http://localhost:5173
```

**4. Flutter field app (new terminal, with the emulator running):**
```powershell
cd C:\ioamrs\mobile
flutter pub get
flutter run
```
The app talks to the API at `http://10.0.2.2:4000` (the Android emulator's alias for your PC's `localhost` — already configured in `lib/core/api_client.dart`). If Windows Firewall prompts, **Allow** Node.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| `psql` / `flutter` "not recognized" | You didn't reopen the terminal after editing PATH. Close all terminals, open a fresh one. |
| Postgres asks for a password you forgot | Re-run the EDB installer to repair, or reset via `pg_ctl`/single-user mode; easiest is reinstall and set a new password. |
| `flutter doctor` flags Android licenses | `flutter doctor --android-licenses` and accept all. |
| Flutter build fails with a long-path error | Confirm SDK is at `C:\flutter` and you enabled `LongPathsEnabled` (Part C3), then reboot. |
| Emulator app can't reach the API | Use `10.0.2.2`, not `localhost`/`127.0.0.1`; make sure `node server.js` is running and Firewall allowed it. |
| `CREATE EXTENSION postgis` errors | PostGIS bundle wasn't installed — rerun StackBuilder (Part B step 3). |
| Port 5432 already in use | Another Postgres is running; stop it in Services, or install on `5433` and update the connection string. |

---

## What's next once this is green
With Postgres + PostGIS live, the next build step is the real **NestJS + PostgreSQL** backend: migrations generated from `docs/05_Database_Design.md`, then JWT/MFA/RBAC, then swapping the web/mobile clients off the reference server onto it. Tell me when `flutter doctor` is clean and `psql ... postgis_full_version()` returns a version, and I'll generate that backend against your `ioamrs` database.
