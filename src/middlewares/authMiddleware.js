// middleware to authenticate JWT tokens

const jwt = require("jsonwebtoken");
const User = require("../models/User");

const authMiddleware = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header) {
    return res.status(401).json({ message: "Not authorized" });
  }

  const token = header.startsWith("Bearer ") ? header.split(" ")[1] : header;

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }

  // role and ban status come from the database so admin changes apply at once
  const user = await User.findById(decoded.id).select("role isBanned");
  if (!user) return res.status(401).json({ message: "Account no longer exists" });
  if (user.isBanned) return res.status(401).json({ message: "Your account has been banned" });

  req.user = { id: decoded.id, role: user.role };
  next();
};

// for public routes: identifies a signed-in user, but never blocks the request
const optionalAuth = async (req, res, next) => {
  const header = req.headers.authorization;
  if (header) {
    const token = header.startsWith("Bearer ") ? header.split(" ")[1] : header;
    try {
      const { id } = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(id).select("role isBanned");
      if (user && !user.isBanned) req.user = { id, role: user.role };
    } catch {
      // invalid token: treat the request as a visitor
    }
  }
  next();
};

module.exports = authMiddleware;
module.exports.optionalAuth = optionalAuth;
