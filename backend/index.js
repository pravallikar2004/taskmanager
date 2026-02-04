const http = require("http");
const { Server } = require("socket.io");
const express = require("express");
const path = require("path");
const dotenv = require("dotenv");

dotenv.config();

const pool = require("./database/db");
const corsMiddleware = require("./middleware/cors");
const { protectRoute, requireRole } = require("./middleware/auth");
const { setupSocketIO } = require("./sockets/socket");
const { deleteOldTasks, resetDailyAttendance } = require("./utils/cleanup");

const authRoutes = require("./routes/auth");
const taskRoutes = require("./routes/tasks");
const attendanceRoutes = require("./routes/attendance");
const analyticsRoutes = require("./routes/analytics");

const app = express();
const PORT = process.env.PORT || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

console.log(" Server starting...");
console.log(`Frontend URL: ${FRONTEND_URL}`);
console.log(`Port: ${PORT}`);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

const isProduction = process.env.NODE_ENV === 'production';
const frontendDistPath = path.join(__dirname, "../frontend/dist");

if (isProduction) {
  app.use(express.static(frontendDistPath));
}

app.use(corsMiddleware);

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: [FRONTEND_URL, "http://localhost:5173", "http://localhost:5174", "http://localhost:3000"],
    credentials: true,
    methods: ["GET", "POST"]
  },
  pingInterval: 25000,
  pingTimeout: 60000,
  transports: ['websocket', 'polling']
});

setupSocketIO(io);

app.set('io', io);

app.get("/health", async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({
      status: "ok",
      database: "connected",
      timestamp: result.rows[0].now
    });
  } catch (err) {
    res.status(500).json({
      status: "error",
      database: "disconnected",
      error: err.message
    });
  }
});

app.use("/", authRoutes);

app.use("/api/tasks", taskRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/analytics", analyticsRoutes);





app.post("/api/cleanup-tasks", protectRoute, requireRole("teamlead"), async (req, res) => {
  try {
    await deleteOldTasks(io);
    res.json({ message: "Cleanup completed" });
  } catch (err) {
    console.error("Manual cleanup error:", err);
    res.status(500).json({ message: "Cleanup failed" });
  }
});

app.get("/file/:id", protectRoute, requireRole("teamlead", "developer"), async (req, res) => {
  try {
    const { Task } = require("./models");

    const task = await Task.findByPk(req.params.id);

    if (!task) {
      return res.status(404).send("Task not found");
    }

    if (isProduction) {
      return res.sendFile(path.join(frontendDistPath, "index.html"));
    }

    return res.redirect(`${FRONTEND_URL}/file/${req.params.id}`);
  } catch (err) {
    console.error("Error fetching task for view route:", err);
    res.status(500).send("Error reading DB");
  }
});


const spaRoutes = ['/', '/register', '/forgot', '/reset', '/home'];
spaRoutes.forEach(route => {
  app.get(route, (req, res) => {
    if (isProduction) return res.sendFile(path.join(frontendDistPath, 'index.html'));
    return res.redirect(FRONTEND_URL + route);
  });
});

if (isProduction) {
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io') || req.path === '/health') {
      return next();
    }
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
}

setInterval(() => deleteOldTasks(io), 60 * 60 * 1000);
setInterval(resetDailyAttendance, 24 * 60 * 60 * 1000);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server + Socket.IO running on http://0.0.0.0:${PORT}`);
});