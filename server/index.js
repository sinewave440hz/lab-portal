import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { initDb, getPool } from "./db.js";

dotenv.config();

const PORT = process.env.PORT || 4000;
const BASIC_USER = process.env.BASIC_USER || "labadmin";
const BASIC_PASS = process.env.BASIC_PASS || "labpass";
const WEB_ORIGIN = process.env.WEB_ORIGIN || "";
let allowedLocations = [];
try {
  allowedLocations = JSON.parse(process.env.LOCATION_OPTIONS || "[]");
} catch (err) {
  console.warn("Failed to parse LOCATION_OPTIONS, falling back to empty list.");
}
const ALLOWED_LOCATIONS = new Set(Array.isArray(allowedLocations) ? allowedLocations : []);

const app = express();

if (WEB_ORIGIN) {
  app.use(cors({ origin: WEB_ORIGIN, credentials: true }));
}

app.use(express.json({ limit: "1mb" }));

function basicAuth(req, res, next) {
  const auth = req.headers.authorization || "";
  const [scheme, encoded] = auth.split(" ");
  if (scheme !== "Basic" || !encoded) {
    res.setHeader("WWW-Authenticate", "Basic realm=\"Lab Portal\"");
    return res.status(401).json({ error: "Unauthorized" });
  }

  const decoded = Buffer.from(encoded, "base64").toString("utf8");
  const [user, pass] = decoded.split(":");
  if (user !== BASIC_USER || pass !== BASIC_PASS) {
    res.setHeader("WWW-Authenticate", "Basic realm=\"Lab Portal\"");
    return res.status(401).json({ error: "Unauthorized" });
  }

  next();
}

app.use("/api", basicAuth);

app.get("/api/health", async (req, res) => {
  res.json({ ok: true });
});

app.get("/api/devices", async (req, res) => {
  const result = await getPool().query(
    "SELECT * FROM devices ORDER BY COALESCE(manufacturer, name) ASC, device ASC NULLS LAST, name ASC"
  );
  res.json(result.rows);
});

app.post("/api/devices", async (req, res) => {
  const {
    manufacturer,
    device,
    serial,
    status,
    location,
    other_info,
    notes,
    last_seen
  } = req.body || {};
  if (!manufacturer || !String(manufacturer).trim()) {
    return res.status(400).json({ error: "manufacturer is required" });
  }
  if (!device || !String(device).trim()) {
    return res.status(400).json({ error: "device is required" });
  }
  if (ALLOWED_LOCATIONS.size && location && !ALLOWED_LOCATIONS.has(location)) {
    return res.status(400).json({ error: "invalid location" });
  }

  const name = `${manufacturer} ${device}`.trim();
  const result = await getPool().query(
    `INSERT INTO devices (name, manufacturer, device, serial, status, location, other_info, notes, last_seen, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())
     RETURNING *`,
    [
      name,
      manufacturer,
      device,
      serial || null,
      status || "unavailable",
      location || null,
      other_info || null,
      notes || null,
      last_seen && String(last_seen).trim() ? last_seen : null
    ]
  );

  res.status(201).json(result.rows[0]);
});

app.get("/api/devices/:id", async (req, res) => {
  const result = await getPool().query("SELECT * FROM devices WHERE id = $1", [req.params.id]);
  if (!result.rows[0]) return res.status(404).json({ error: "Not found" });
  res.json(result.rows[0]);
});

app.put("/api/devices/:id", async (req, res) => {
  const { manufacturer, device, serial, status, location, other_info, notes } = req.body || {};
  const existing = await getPool().query("SELECT * FROM devices WHERE id = $1", [req.params.id]);
  if (!existing.rows[0]) return res.status(404).json({ error: "Not found" });

  const current = existing.rows[0];
  if (manufacturer !== undefined && !String(manufacturer).trim()) {
    return res.status(400).json({ error: "manufacturer is required" });
  }
  if (device !== undefined && !String(device).trim()) {
    return res.status(400).json({ error: "device is required" });
  }
  if (ALLOWED_LOCATIONS.size && location && !ALLOWED_LOCATIONS.has(location)) {
    return res.status(400).json({ error: "invalid location" });
  }
  const nextManufacturer = manufacturer ?? current.manufacturer;
  const nextDevice = device ?? current.device;
  const nextName = `${nextManufacturer || ""} ${nextDevice || ""}`.trim() || current.name;
  const result = await getPool().query(
    `UPDATE devices
     SET name = $1, manufacturer = $2, device = $3, serial = $4, status = $5, location = $6, other_info = $7, notes = $8, last_seen = NOW(), updated_at = NOW()
     WHERE id = $9
     RETURNING *`,
    [
      nextName,
      nextManufacturer ?? null,
      nextDevice ?? null,
      serial ?? current.serial,
      status ?? current.status,
      location ?? current.location,
      other_info ?? current.other_info,
      notes ?? current.notes,
      req.params.id
    ]
  );

  res.json(result.rows[0]);
});

app.delete("/api/devices/:id", async (req, res) => {
  const result = await getPool().query("DELETE FROM devices WHERE id = $1", [req.params.id]);
  res.json({ deleted: result.rowCount > 0 });
});

const staticDir = path.join(process.cwd(), "public");
if (fs.existsSync(staticDir)) {
  app.use(express.static(staticDir));
  app.get("*", (req, res) => {
    if (req.path.startsWith("/api")) {
      return res.status(404).json({ error: "Not found" });
    }
    res.sendFile(path.join(staticDir, "index.html"));
  });
} else {
  app.get("/", (req, res) => {
    res.type("text").send("Lab Portal API running.");
  });
}

async function start() {
  await initDb();
  app.listen(PORT, () => {
    console.log(`Lab Portal API listening on :${PORT}`);
  });
}

start();
