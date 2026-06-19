const express = require("express");
const router = express.Router();
const User = require("../Models/User.model");
const { protect, passengerOnly } = require("../middleware/auth.middleware");

router.get("/profile", protect, passengerOnly, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password");
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put("/profile", protect, passengerOnly, async (req, res) => {
  try {
    const updates = req.body;
    delete updates.password;
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true }).select("-password");
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post("/emergency-contact", protect, passengerOnly, async (req, res) => {
  try {
    const { name, phone, relation } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { emergencyContact: { name, phone, relation } },
      { new: true }
    ).select("-password");
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;