const mongoose = require("mongoose");

const bikeSchema = new mongoose.Schema(
  {
    rider: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    plateNumber: { type: String, required: true },
    engineNumber: { type: String, default: "" },
    chassisNumber: { type: String, default: "" },
    yearOfManufacture: { type: String, default: "2024" },
    fuelType: { type: String, default: "Octane" },
    ownership: { type: String, default: "Self Owned" },
    nextFitnessCheck: { type: Date },
    registrationStatus: { type: String, default: "Automatic Update via BRTA" },
    isActive: { type: Boolean, default: true },
    isVerified: { type: Boolean, default: false },
    healthScore: { type: Number, default: 94 },
    image: { type: String, default: "" },
    healthDetails: {
      enginePerformance: { type: String, default: "Excellent" },
      tirePressure: { type: String, default: "Validated" },
      brakeFluid: { type: String, default: "Check in 12 days" },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Bike || mongoose.model("Bike", bikeSchema);
