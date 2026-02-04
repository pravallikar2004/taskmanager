const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "supersecret123";

function protectRoute(req, res, next) {
  const authHeader = req.headers.authorization;
  
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Login required!" });
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid token!" });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    console.log("🔐 Role Check:", {
      userRole: req.user?.role,
      requiredRoles: roles,
      allowed: req.user && roles.includes(req.user.role)
    });

    if (!req.user || !roles.includes(req.user.role)) {
      console.log("❌ Forbidden - User role:", req.user?.role, "Required:", roles);
      return res.status(403).json({ message: "Forbidden - Insufficient permissions" });
    }
    console.log("✅ Role check passed");
    next();
  };
}

module.exports = { protectRoute, requireRole, JWT_SECRET };