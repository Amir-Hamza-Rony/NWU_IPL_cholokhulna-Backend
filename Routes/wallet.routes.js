const express = require("express");
const router = express.Router();
const Transaction = require("../Models/Transaction.model");
const User = require("../Models/User.model");
const { protect } = require("../middleware/auth.middleware");

router.get("/transactions", protect, async (req, res) => {
  try {
    const transactions = await Transaction.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, transactions });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get("/balance", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("walletBalance");
    res.json({ success: true, balance: user.walletBalance });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post("/topup", protect, async (req, res) => {
  try {
    const { amount, method } = req.body;
    await User.findByIdAndUpdate(req.user._id, { $inc: { walletBalance: amount } });
    await Transaction.create({
      user: req.user._id,
      type: "Top Up",
      method: method || "Card",
      amount,
      status: "Completed",
      description: `Wallet top up via ${method || "Card"}`,
    });
    res.json({ success: true, message: "Wallet topped up" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;