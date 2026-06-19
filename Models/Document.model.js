const mongoose = require("mongoose");

const documentSchema = new mongoose.Schema(
  {
    rider: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: ["National ID", "Driving License", "Bike Registration", "Insurance"],
      required: true,
    },
    status: {
      type: String,
      enum: ["Verified", "Pending", "Rejected"],
      default: "Pending",
    },
    fileUrl: { type: String, default: "" },
    rejectionReason: { type: String, default: "" },
    verifiedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Document || mongoose.model("Document", documentSchema);
