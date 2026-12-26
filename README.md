# BUBU PLAYER

A multi-song, shareable music website.

## How it works
- Creator opens **Creator studio**, enters the admin password, and uploads a song plus its lyrics.
- The website stores each upload on the server and adds it to the public playlist.
- Visitors open the shared website URL, select any song, and press play. No visitor upload is needed.
- **Share with Bubu** opens the phone's share sheet when supported, or WhatsApp Web as a fallback.

## Run locally
1. Install Node.js (LTS).
2. Open this folder in a terminal.
3. Run `npm install`.
4. Set an environment variable `ADMIN_PASSWORD` to a private password.
   - PowerShell: `$env:ADMIN_PASSWORD="your-private-password"`
   - macOS/Linux: `export ADMIN_PASSWORD="your-private-password"`
5. Run `npm start`.
6. Open `http://localhost:3000`.

## Lyrics synchronization
For automatic line highlighting, upload an `.lrc` file with timestamps, for example:
```
[00:00.00]First lyric line
[00:05.20]Second lyric line
[00:09.80]Third lyric line
```
A plain `.txt` file displays lyrics but cannot reliably synchronize them to the singer because it has no timing data.

## Publish and share
Deploy this Node app to a host that supports persistent disk storage. The included `render.yaml` configures a Render web service with a persistent disk. Set `ADMIN_PASSWORD` in the host's environment settings before publishing. Once deployed, use the public HTTPS URL in the Share button.

**Important:** The upload folder and `songs.json` must remain on persistent storage. Do not deploy this disk-based version to a serverless/static-only host; otherwise uploaded songs may disappear on restart/redeploy. Keep the creator password private. This starter version has a single shared creator password and is intended for a small private playlist.
