const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const http = require("http");
const { Server } = require("socket.io");
dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: ["http://localhost:5173", "http://localhost:3000"],
    methods: ["GET", "POST", "PUT"],
    credentials: true,
  },
});

app.use(cors({ origin: ["http://localhost:5173", "http://localhost:3000"], credentials: true }));
app.use(express.json());

const onlineRiders = new Map();
const onlinePassengers = new Map();

io.on("connection", (socket) => {
  console.log("🔌 Connected:", socket.id);

  socket.on("rider:register", (riderId) => {
    onlineRiders.set(riderId, socket.id);
    console.log(`🏍️ Rider online: ${riderId} | Total online: ${onlineRiders.size}`);
  });

  socket.on("passenger:register", (passengerId) => {
    onlinePassengers.set(passengerId, socket.id);
    console.log(`🧍 Passenger online: ${passengerId}`);
  });

  socket.on("disconnect", () => {
    onlineRiders.forEach((sId, rId) => { if (sId === socket.id) onlineRiders.delete(rId); });
    onlinePassengers.forEach((sId, pId) => { if (sId === socket.id) onlinePassengers.delete(pId); });
    console.log("❌ Disconnected:", socket.id);
  });
});

app.use((req, res, next) => {
  req.io = io;
  req.onlineRiders = onlineRiders;
  req.onlinePassengers = onlinePassengers;
  next();
});

app.use("/api/auth", require("./Routes/auth.routes"));
app.use("/api/rides", require("./Routes/ride.routes"));
app.use("/api/rider", require("./Routes/rider.routes"));
app.use("/api/passenger", require("./Routes/passenger.routes"));
app.use("/api/wallet", require("./Routes/wallet.routes"));
app.use("/api/bike", require("./Routes/bike.routes"));

app.get("/", (req, res) => {
  res.json({ message: "CholoKhulna API is running!" });
});

mongoose
  .connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
    family: 4,
  })
  .then(() => {
    console.log("✅ MongoDB Connected!");
    server.listen(process.env.PORT || 5000, () => {
      console.log(`🚀 Server running on port ${process.env.PORT || 5000}`);
    });
  })
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err.message);
  });