const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "change-this-password";
const ROOT = __dirname;
const STORAGE = process.env.STORAGE_DIR || path.join(ROOT, "storage");
const AUDIO_DIR = path.join(STORAGE, "audio");
const LYRICS_DIR = path.join(STORAGE, "lyrics");
const DB_FILE = path.join(STORAGE, "songs.json");

for (const dir of [STORAGE, AUDIO_DIR, LYRICS_DIR]) fs.mkdirSync(dir, { recursive: true });
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, "[]");

const readSongs = () => {
  try { return JSON.parse(fs.readFileSync(DB_FILE, "utf8")); }
  catch { return []; }
};
const writeSongs = songs => fs.writeFileSync(DB_FILE, JSON.stringify(songs, null, 2));

app.use(express.json());
app.use(express.static(path.join(ROOT, "public")));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, file.fieldname === "audio" ? AUDIO_DIR : LYRICS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, "");
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 9)}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 30 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
const audioExtensions = [
  ".mp3",
  ".mpeg",
  ".mpga",
  ".wav",
  ".m4a",
  ".aac",
  ".ogg",
  ".oga",
  ".flac",
  ".opus",
  ".webm"
];

const ext = path.extname(file.originalname).toLowerCase();

if (
  file.fieldname === "audio" &&
  !file.mimetype.startsWith("audio/") &&
  !audioExtensions.includes(ext)
) {
  return cb(new Error("Unsupported audio file. Please choose MP3, WAV or another supported audio format."));
}    if (file.fieldname === "lyrics" && !/\.(txt|lrc)$/i.test(file.originalname)) return cb(new Error("Lyrics must be a .txt or .lrc file."));
    cb(null, true);
  }
});

function requireAdmin(req, res, next) {
  const token = req.headers["x-admin-password"];
  if (!token || token !== ADMIN_PASSWORD) return res.status(401).json({ error: "Incorrect creator password." });
  next();
}

app.get("/api/songs", (req, res) => {
  const songs = readSongs().sort((a,b) => b.createdAt - a.createdAt);
  res.json(songs.map(({ id, title, artist, audioUrl, lyricsUrl, createdAt }) => ({ id, title, artist, audioUrl, lyricsUrl, createdAt })));
});

app.post("/api/songs", requireAdmin, upload.fields([{ name: "audio", maxCount: 1 }, { name: "lyrics", maxCount: 1 }]), (req, res) => {
  const audio = req.files?.audio?.[0];
  const lyrics = req.files?.lyrics?.[0];
  if (!audio || !lyrics) {
    if (audio) fs.unlinkSync(audio.path);
    if (lyrics) fs.unlinkSync(lyrics.path);
    return res.status(400).json({ error: "Please upload both the song and its lyrics." });
  }
  const title = String(req.body.title || path.parse(audio.originalname).name).trim().slice(0, 100);
  const artist = String(req.body.artist || "A song for Bubu").trim().slice(0, 100);
  const song = {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2,7)}`,
    title: title || "Untitled song",
    artist: artist || "A song for Bubu",
    audioUrl: `/media/audio/${path.basename(audio.filename)}`,
    lyricsUrl: `/media/lyrics/${path.basename(lyrics.filename)}`,
    createdAt: Date.now()
  };
  const songs = readSongs();
  songs.push(song);
  writeSongs(songs);
  res.status(201).json(song);
});

app.delete("/api/songs/:id", requireAdmin, (req, res) => {
  const songs = readSongs();
  const song = songs.find(s => s.id === req.params.id);
  if (!song) return res.status(404).json({ error: "Song not found." });
  for (const url of [song.audioUrl, song.lyricsUrl]) {
    const folder = url.startsWith("/media/audio/") ? AUDIO_DIR : LYRICS_DIR;
    const file = path.join(folder, path.basename(url));
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }
  writeSongs(songs.filter(s => s.id !== song.id));
  res.json({ ok: true });
});

app.use("/media/audio", express.static(AUDIO_DIR));
app.use("/media/lyrics", express.static(LYRICS_DIR, { setHeaders: (res) => res.setHeader("Content-Type", "text/plain; charset=utf-8") }));

app.get("*", (req, res) => res.sendFile(path.join(ROOT, "public", "index.html")));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(400).json({ error: err.message || "Something went wrong." });
});

app.listen(PORT, () => console.log(`BUBU PLAYER running at http://localhost:${PORT}`));
