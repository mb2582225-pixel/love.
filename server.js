const express = require("express");
const Database = require("better-sqlite3");
const crypto = require("crypto");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || "CHANGE-ME-12345";
const db = new Database(process.env.DB_FILE || "answers.db");

db.exec(`
CREATE TABLE IF NOT EXISTS answers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invite TEXT UNIQUE NOT NULL,
  love TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  message TEXT,
  created_at TEXT NOT NULL
);
`);

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/invite", (req,res) => {
  const invite = crypto.randomBytes(18).toString("hex");
  res.json({ invite, url: `${req.protocol}://${req.get("host")}/?invite=${invite}` });
});

app.post("/api/answer", (req,res) => {
  const { invite, love, date, time, message } = req.body || {};
  if (!invite || !love || !date || !time) return res.status(400).json({error:"اطلاعات ناقص است."});

  try {
    db.prepare(`INSERT INTO answers(invite,love,date,time,message,created_at) VALUES(?,?,?,?,?,?)`)
      .run(invite, love, date, time, message || "", new Date().toISOString());
    res.json({ok:true});
  } catch(e) {
    if (String(e).includes("UNIQUE")) return res.status(409).json({error:"این دعوت قبلاً پاسخ داده شده است."});
    res.status(500).json({error:"خطا در ذخیره پاسخ."});
  }
});

app.get("/api/check", (req,res) => {
  const invite = req.query.invite;
  if (!invite) return res.json({answered:false});
  const row = db.prepare("SELECT 1 FROM answers WHERE invite=?").get(invite);
  res.json({answered:!!row});
});

app.get("/api/admin", (req,res) => {
  if (req.query.key !== ADMIN_KEY) return res.status(401).json({error:"کلید مدیریت اشتباه است."});
  const rows = db.prepare("SELECT invite,love,date,time,message,created_at FROM answers ORDER BY id DESC").all();
  res.json(rows);
});

app.get("*", (req,res) => res.sendFile(path.join(__dirname,"public","index.html")));

app.listen(PORT, () => console.log(`Love app running on port ${PORT}`));
