import express from "express";
import http from "http";
import { Server } from "socket.io";
import * as data from "./data.js";
import * as colors from "./colors.js";
// Reads PORT from the OS, the --env-file flag, or defaults to 9000
const PORT = process.env.PORT || 9000;

// The express server (configured, then passed to httpServer)
const app = express();

// Allows static hosting content of the public/ folder
// https://expressjs.com/en/api.html#express.static
app.use(express.static("public"));

// Parses incoming requests with JSON payloads
// https://expressjs.com/en/api.html#express.json
app.use(express.json());

// Custom application-level middleware for logging all requests
app.use((req, _res, next) => {
  const timestamp = new Date(Date.now());
  console.log(
    `[${timestamp.toDateString()} ${timestamp.toTimeString()}] / ${timestamp.toISOString()}`,
  );
  console.log(req.method, req.hostname, req.path);
  console.log("headers:", req.headers);
  console.log("body:", req.body);
  next();
});

// Creating an httpServer using the express configuration
// https://nodejs.org/api/http.html#httpcreateserveroptions-requestlistener
const httpServer = http.createServer(app);

// New socket server
const io = new Server(httpServer);

// Socket event handling
io.on("connect", (socket) => {
  console.log("New connection", socket.id);

  socket.on("disconnect", () => {
    const { userName, color } = socket.data;

    if (userName) {
      data.unregisterUser(userName);
      console.log(`User disconnected: ${userName}`);
    }

    if (color) {
      colors.releaseColor(color);
    }
  });

  socket.on("join", (joinInfo) => {
    console.log(joinInfo);

    const { roomName, userName } = joinInfo;

    if (data.isUserNameAvailable(userName)) {
      socket.data = {
        ...joinInfo,
        color: colors.getRandomColor(),
      };

      socket.join(roomName);
      data.registerUser(userName);

      socket.on("message", (text) => {
        const { roomName, userName, color } = socket.data;
        const messageInfo = { sender: userName, text, color };

        console.log(roomName, messageInfo);
        data.addMessage(roomName, messageInfo);
        io.to(roomName).emit("chat update", data.roomLog(roomName));
      });

      data.addMessage(roomName, {
        sender: "",
        text: `${userName} has joined room ${roomName}`,
      });

      io.to(roomName).emit("chat update", data.roomLog(roomName));
      socket.emit("join-response", joinInfo);
      io.to(socket.id).emit("joined", roomName);
      io.to(roomName).emit(
        "room broadcast",
        `${userName} has joined ${roomName}`,
      );
    } else {
      joinInfo.error = `The name ${userName} is already taken`;
      socket.emit("join-response", joinInfo);
    }
  });
});
// Start the server listening on PORT, then call the callback (second argument)
httpServer.listen(PORT, () => console.log(`Listening on port ${PORT}`));
