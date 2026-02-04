const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("../middleware/auth");

function setupSocketIO(io) {
  
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error("Authentication error: No token provided"));
    }

    try {
      const decoded = jwt.verify(token, JWT_SECRET);

      socket.userId = decoded.email;
      socket.userEmail = decoded.email;
      socket.userName = decoded.name;
      socket.userRole = decoded.role;

      next();
    } catch (err) {
      next(new Error(`Authentication error: ${err.message}`));
    }
  });

  
  io.on("connection", (socket) => {
    socket.on("disconnect", (reason) => {
    });

    socket.on("error", (error) => {
    });
  });

  return io;
}

module.exports = { setupSocketIO };