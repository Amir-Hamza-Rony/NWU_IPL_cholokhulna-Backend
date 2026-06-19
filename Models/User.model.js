const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, minlength: 6 },
    phone: { type: String, default: "" },
    role: { type: String, enum: ["passenger", "rider"], required: true },
    avatar: { type: String, default: "" },
    isVerified: { type: Boolean, default: false },
    rating: { type: Number, default: 5.0 },
    totalRides: { type: Number, default: 0 },
    walletBalance: { type: Number, default: 0 },
    referralCode: { type: String },
    language: { type: String, default: "Bengali, English" },
    isOnline: { type: Boolean, default: false },
    currentZone: { type: String, default: "Gollamari" },
    totalEarnings: { type: Number, default: 0 },
    commissionRate: { type: Number, default: 0.17 },
    emergencyContacts: [
      {
        name: String,
        relationship: String,
        phone: String,
        isPrimary: { type: Boolean, default: false },
      },
    ],
  },
  { timestamps: true }
);

userSchema.pre("save", async function () {
  if (this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, 12);
  }
  if (!this.referralCode) {
    const namePart = this.name.split(" ")[0].toUpperCase().slice(0, 5);
    const numPart = Math.floor(Math.random() * 90 + 10);
    this.referralCode = `CHOLO-${namePart}-${numPart}`;
  }
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.models.User || mongoose.model("User", userSchema);