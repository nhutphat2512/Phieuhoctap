import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import fs from "fs";

const DB_FILE = path.join(process.cwd(), "database.json");

// In-memory server-side database
let memoryDb: any = {
  users: [
    { id: 'a1', name: 'Quản Trị Viên', username: 'admin', password: 'admin2026', role: 'admin' }
  ],
  students: [],
  certificates: []
};

// Safe startup load of database.json
try {
  if (fs.existsSync(DB_FILE)) {
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    memoryDb = {
      users: Array.isArray(parsed.users) ? parsed.users : memoryDb.users,
      students: Array.isArray(parsed.students) ? parsed.students : [],
      certificates: Array.isArray(parsed.certificates) ? parsed.certificates : []
    };
    console.log("[Server] Loaded existing database.json smoothly.");
  } else {
    fs.writeFileSync(DB_FILE, JSON.stringify(memoryDb, null, 2), "utf-8");
    console.log("[Server] Initialized new database.json smoothly.");
  }
} catch (e) {
  console.error("[Server] Error loading database.json, using memory:", e);
}

// Deep clean & smart data merge helper
function mergeDb(local: any, incoming: any) {
  const merged = { ...local };
  
  // Merge users
  const userMap = new Map();
  (local.users || []).forEach((u: any) => {
    if (u && u.id) userMap.set(u.id, u);
  });
  (incoming.users || []).forEach((u: any) => {
    if (u && u.id) {
      const existingUser = userMap.get(u.id);
      if (u.username === 'admin' || u.role === 'admin') {
        userMap.set(u.id, { ...existingUser, ...u, role: 'admin' });
      } else {
        userMap.set(u.id, { ...existingUser, ...u });
      }
    }
  });
  merged.users = Array.from(userMap.values());

  // Merge students
  const studentMap = new Map();
  (local.students || []).forEach((s: any) => {
    if (s && s.id) studentMap.set(s.id, s);
  });
  (incoming.students || []).forEach((s: any) => {
    if (s && s.id) {
      studentMap.set(s.id, { ...studentMap.get(s.id), ...s });
    }
  });
  merged.students = Array.from(studentMap.values());

  // Merge certificates
  const certMap = new Map();
  (local.certificates || []).forEach((c: any) => {
    if (c && c.id) certMap.set(c.id, c);
  });
  (incoming.certificates || []).forEach((c: any) => {
    if (c && c.id) {
      certMap.set(c.id, { ...certMap.get(c.id), ...c });
    }
  });
  merged.certificates = Array.from(certMap.values());

  return merged;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Configure JSON limit for large uploads (e.g. customized images, lists)
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Pull database state
  app.get("/api/db", (req, res) => {
    res.json(memoryDb);
  });

  // Dual push + merge endpoint to make sync perfect across client devices
  app.post("/api/db", async (req, res) => {
    try {
      const incoming = req.body;
      if (!incoming) {
        return res.status(400).json({ error: "Missing body" });
      }

      const merged = mergeDb(memoryDb, incoming);
      memoryDb = merged;

      // Safe non-blocking write to file
      fs.promises.writeFile(DB_FILE, JSON.stringify(memoryDb, null, 2), "utf-8")
        .then(() => {
          console.log("[Server] Database.json updated smoothly.");
        })
        .catch((err) => {
          console.error("[Server] Error saving file, using RAM backup:", err);
        });

      return res.json(memoryDb);
    } catch (e: any) {
      console.error("[Server] Update database.json error:", e);
      return res.status(500).json({ error: e.message });
    }
  });

  // Safe Same-Origin QR Code Proxy
  app.get("/api/proxy-qr", async (req, res) => {
    try {
      const targetUrl = req.query.url as string;
      if (!targetUrl) {
        return res.status(400).send("Missing target URL parameter");
      }

      const response = await fetch(targetUrl);
      if (!response.ok) {
        return res.status(response.status).send(`Failed to fetch QR image: ${response.statusText}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      res.setHeader("Content-Type", response.headers.get("content-type") || "image/jpeg");
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Cache-Control", "public, max-age=31536000"); // Cache up to 1 year
      return res.send(buffer);
    } catch (err: any) {
      console.error("Proxy QR error in server.ts:", err);
      return res.status(500).send("Proxy QR failed: " + err.message);
    }
  });

  // Vite integration as middleware depending on environment configuration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] Running and listing on port ${PORT}`);
  });
}

startServer();
