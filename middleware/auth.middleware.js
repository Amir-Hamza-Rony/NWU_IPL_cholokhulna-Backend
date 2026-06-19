const jwt = require("jsonwebtoken");
const User = require("../Models/User.model");

const protect = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization?.startsWith("Bearer")) {
      token = req.headers.authorization.split(" ")[1];
    }
    if (!token) {
      return res.status(401).json({ message: "Not authorized, no token" });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select("-password");
    if (!req.user) {
      return res.status(401).json({ message: "User not found" });
    }
    next();
  } catch (err) {
    res.status(401).json({ message: "Token invalid or expired" });
  }
};

const riderOnly = (req, res, next) => {
  if (req.user?.role !== "rider") {
    return res.status(403).json({ message: "Rider access only" });
  }
  next();
};

const passengerOnly = (req, res, next) => {
  if (req.user?.role !== "passenger") {
    return res.status(403).json({ message: "Passenger access only" });
  }
  next();
};

module.exports = { protect, riderOnly, passengerOnly };