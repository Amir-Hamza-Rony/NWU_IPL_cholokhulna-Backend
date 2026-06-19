const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    transactionId: { type: String, unique: true },
    type: {
      type: String,
      enum: ["Top Up", "Ride Payment", "Commission", "Withdrawal", "Referral Bonus"],
      required: true,
    },
    method: { type: String, default: "" },
    amount: { type: Number, required: true },
    status: {
      type: String,
      enum: ["Completed", "Pending", "Failed"],
      default: "Pending",
    },
    description: { type: String, default: "" },
    ride: { type: mongoose.Schema.Types.ObjectId, ref: "Ride", default: null },
  },
  { timestamps: true }
);

transactionSchema.pre("save", function () {
  if (!this.transactionId) {
    const num = Math.floor(Math.random() * 90000 + 10000);
    this.transactionId = `#CK-${num}`;
  }
});

module.exports = mongoose.models.Transaction || mongoose.model("Transaction", transactionSchema);