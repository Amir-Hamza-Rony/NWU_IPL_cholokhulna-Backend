const express = require("express");
const router = express.Router();
const Ride = require("../Models/Ride.model");
const User = require("../Models/User.model");
const { protect, riderOnly } = require("../middleware/auth.middleware");

router.get("/earnings", protect, riderOnly, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("totalEarnings walletBalance totalRides");
    res.json({ success: true, earnings: user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get("/transactions", protect, riderOnly, async (req, res) => {
  try {
    const rides = await Ride.find({ rider: req.user._id, status: "Completed" })
      .populate("passenger", "name")
      .sort({ createdAt: -1 })
      .limit(20);
    res.json({ success: true, transactions: rides });
  } catch (err) {
    console.error("RIDE REQUEST ERROR:", err);
    res.status(500).json({ message: err.message });
}
});

router.put("/toggle-online", protect, riderOnly, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    user.isOnline = !user.isOnline;
    await user.save();
    res.json({ success: true, isOnline: user.isOnline });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get("/profile", protect, riderOnly, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password");
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;