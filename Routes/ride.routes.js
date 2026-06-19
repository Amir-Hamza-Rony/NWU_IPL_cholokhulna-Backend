const express = require("express");
const router = express.Router();
const Ride = require("../Models/Ride.model");
const User = require("../Models/User.model");
const Transaction = require("../Models/Transaction.model");
const { protect, riderOnly, passengerOnly } = require("../middleware/auth.middleware");

// @POST /api/rides/request - Passenger requests a ride
router.post("/request", protect, passengerOnly, async (req, res) => {
  try {
    const { pickupLocation, dropoffLocation, fare, scheduledTime, paymentMethod, rideType, note } = req.body;

    const ride = await Ride.create({
      passenger: req.user._id,
      pickupLocation,
      dropoffLocation,
      fare,
      rideType: rideType || "cng",
      note: note || "",
      scheduledTime: scheduledTime || Date.now(),
      paymentMethod: paymentMethod || "Cash on Delivery",
    });

    const onlineRiders = req.onlineRiders;
    const io = req.io;

    if (onlineRiders && onlineRiders.size > 0) {
      const rideData = {
        ...ride.toObject(),
        passenger: {
          _id: req.user._id,
          name: req.user.name,
          rating: req.user.rating,
          phone: req.user.phone,
        },
      };
      onlineRiders.forEach((socketId) => {
        io.to(socketId).emit("ride:new_request", rideData);
      });
    }

    res.status(201).json({ success: true, ride });
  } catch (err) {
    console.error("RIDE REQUEST ERROR:", err);
    res.status(500).json({ message: err.message });
  }
});

// @GET /api/rides/available - Get all pending rides (for riders)
router.get("/available", protect, riderOnly, async (req, res) => {
  try {
    const rides = await Ride.find({ status: "Pending", rider: null })
      .populate("passenger", "name rating totalRides phone")
      .sort({ createdAt: -1 });
    res.json({ success: true, rides });
  } catch (err) {
    console.error("RIDES AVAILABLE ERROR:", err);
    res.status(500).json({ message: err.message });
  }
});

// @PUT /api/rides/:id/accept - Rider accepts a ride
router.put("/:id/accept", protect, riderOnly, async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);
    if (!ride) return res.status(404).json({ message: "Ride not found" });
    if (ride.status !== "Pending") return res.status(400).json({ message: "Ride already taken" });

    const updatedRide = await Ride.findByIdAndUpdate(
      req.params.id,
      { rider: req.user._id, status: "Accepted", acceptedAt: new Date() },
      { new: true }
    )
      .populate("passenger", "name phone rating")
      .populate("rider", "name phone rating");

    const io = req.io;
    const onlinePassengers = req.onlinePassengers;
    const passengerSocketId = onlinePassengers?.get(ride.passenger.toString());

    if (passengerSocketId) {
      io.to(passengerSocketId).emit("ride:accepted", {
        ride: updatedRide,
        rider: {
          name: req.user.name,
          rating: req.user.rating,
          phone: req.user.phone,
        },
      });
    }

    const onlineRiders = req.onlineRiders;
    if (onlineRiders) {
      onlineRiders.forEach((socketId, riderId) => {
        if (riderId !== req.user._id.toString()) {
          io.to(socketId).emit("ride:taken", { rideId: req.params.id });
        }
      });
    }

    res.json({ success: true, ride: updatedRide });
  } catch (err) {
    console.error("RIDE ACCEPT ERROR:", err);
    res.status(500).json({ message: err.message });
  }
});

// @PUT /api/rides/:id/complete - Complete a ride + wallet transfer
router.put("/:id/complete", protect, async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.id);
    if (!ride) return res.status(404).json({ message: "Ride not found" });
    if (ride.status !== "Accepted" && ride.status !== "Ongoing") {
      return res.status(400).json({ message: "Ride cannot be completed from current status" });
    }

    ride.status = "Completed";
    ride.completedAt = new Date();
    await ride.save();

    if (ride.paymentMethod === "Wallet") {
      const passenger = await User.findById(ride.passenger);
      if (!passenger || passenger.walletBalance < ride.fare) {
        return res.status(400).json({ message: "Passenger wallet balance insufficient" });
      }

      await User.findByIdAndUpdate(ride.passenger, {
        $inc: { walletBalance: -ride.fare, totalRides: 1 },
      });

      await Transaction.create({
        user: ride.passenger,
        type: "Ride Payment",
        method: "Wallet",
        amount: ride.fare,
        status: "Completed",
        description: `Ride payment: ${ride.pickupLocation} → ${ride.dropoffLocation}`,
        ride: ride._id,
      });

      await User.findByIdAndUpdate(ride.rider, {
        $inc: { walletBalance: ride.netEarning, totalEarnings: ride.netEarning, totalRides: 1 },
      });

      await Transaction.create({
        user: ride.rider,
        type: "Ride Payment",
        method: "Wallet Transfer",
        amount: ride.netEarning,
        status: "Completed",
        description: `Ride earned: ${ride.pickupLocation} → ${ride.dropoffLocation}`,
        ride: ride._id,
      });
    } else {
      await User.findByIdAndUpdate(ride.rider, {
        $inc: { totalEarnings: ride.netEarning, totalRides: 1 },
      });
      await User.findByIdAndUpdate(ride.passenger, {
        $inc: { totalRides: 1 },
      });
    }

    const io = req.io;
    const onlinePassengers = req.onlinePassengers;
    const passengerSocketId = onlinePassengers?.get(ride.passenger.toString());
    if (passengerSocketId) {
      io.to(passengerSocketId).emit("ride:completed", {
        ride,
        netEarning: ride.netEarning,
        fare: ride.fare,
      });
    }

    res.json({ success: true, ride });
  } catch (err) {
    console.error("RIDE COMPLETE ERROR:", err);
    res.status(500).json({ message: err.message });
  }
});

// @PUT /api/rides/:id/cancel - Cancel a ride
router.put("/:id/cancel", protect, async (req, res) => {
  try {
    const ride = await Ride.findByIdAndUpdate(
      req.params.id,
      { status: "Cancelled" },
      { new: true }
    );

    const io = req.io;
    const onlineRiders = req.onlineRiders;
    if (ride.rider) {
      const riderSocketId = onlineRiders?.get(ride.rider.toString());
      if (riderSocketId) {
        io.to(riderSocketId).emit("ride:cancelled", ride);
      }
    }

    res.json({ success: true, ride });
  } catch (err) {
    console.error("RIDE CANCEL ERROR:", err);
    res.status(500).json({ message: err.message });
  }
});

// @GET /api/rides/my - Get my rides
router.get("/my", protect, async (req, res) => {
  try {
    const query = req.user.role === "passenger"
      ? { passenger: req.user._id }
      : { rider: req.user._id };
    const rides = await Ride.find(query)
      .populate("rider", "name rating totalRides phone")
      .populate("passenger", "name rating phone")
      .sort({ createdAt: -1 });
    res.json({ success: true, rides });
  } catch (err) {
    console.error("MY RIDES ERROR:", err);
    res.status(500).json({ message: err.message });
  }
});

// @POST /api/rides/post - Rider posts a ride offer
router.post("/post", protect, riderOnly, async (req, res) => {
  try {
    const { pickupLocation, dropoffLocation, scheduledTime, seatsAvailable, fare } = req.body;
    if (!pickupLocation || !dropoffLocation) {
      return res.status(400).json({ message: "Pickup and dropoff locations required" });
    }
    const ride = await Ride.create({
      passenger: req.user._id,
      rider: req.user._id,
      pickupLocation,
      dropoffLocation,
      fare: fare || 0,
      scheduledTime: scheduledTime || Date.now(),
      seatsAvailable: seatsAvailable || 1,
      status: "Pending",
    });
    res.status(201).json({ success: true, ride });
  } catch (err) {
    console.error("POST RIDE ERROR:", err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;