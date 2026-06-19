const express = require("express");
const router = express.Router();
const Bike = require("../Models/Bike.model");
const Document = require("../Models/Document.model");
const { protect, riderOnly } = require("../middleware/auth.middleware");

router.get("/", protect, riderOnly, async (req, res) => {
  try {
    const bikes = await Bike.find({ rider: req.user._id });
    res.json({ success: true, bikes });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post("/", protect, riderOnly, async (req, res) => {
  try {
    const bike = await Bike.create({ ...req.body, rider: req.user._id });
    res.status(201).json({ success: true, bike });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put("/:id", protect, riderOnly, async (req, res) => {
  try {
    const bike = await Bike.findOneAndUpdate(
      { _id: req.params.id, rider: req.user._id },
      req.body,
      { new: true }
    );
    res.json({ success: true, bike });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get("/documents", protect, riderOnly, async (req, res) => {
  try {
    const docs = await Document.find({ rider: req.user._id });
    res.json({ success: true, documents: docs });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post("/documents", protect, riderOnly, async (req, res) => {
  try {
    const doc = await Document.create({ ...req.body, rider: req.user._id });
    res.status(201).json({ success: true, document: doc });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;