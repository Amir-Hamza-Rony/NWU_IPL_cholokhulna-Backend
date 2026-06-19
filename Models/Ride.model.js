const mongoose = require("mongoose");

const rideSchema = new mongoose.Schema(
  {
    rideId: { type: String, default: () => `R-${Date.now()}` },
    passenger: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    rider: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },

    pickupLocation: { type: String, required: true },
    dropoffLocation: { type: String, required: true },

    rideType: { type: String, default: "cng" },
    note: { type: String, default: "" },

    status: {
      type: String,
      enum: ["Pending", "Accepted", "Ongoing", "Completed", "Cancelled"],
      default: "Pending",
    },

    fare: { type: Number, required: true },
    commission: { type: Number, default: 0 },
    netEarning: { type: Number, default: 0 },
    paymentMethod: { type: String, default: "Cash" },

    scheduledTime: { type: Date, default: Date.now },
    acceptedAt: { type: Date },
    completedAt: { type: Date },

    distanceKm: { type: Number, default: 0 },
    
    passengerRating: { type: Number, default: 0 },
    riderRating: { type: Number, default: 0 },
  },
  { timestamps: true }
);

rideSchema.pre("save", function () {
  if (this.isModified("fare") || this.isNew) {
    if (this.fare) {
      this.commission = parseFloat((this.fare * 0.17).toFixed(2));
      this.netEarning = parseFloat((this.fare - this.commission).toFixed(2));
    }
  }
});

// Shudhumatro eta ekhon export hobe
module.exports = mongoose.model("Ride", rideSchema);