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
app.use(express.static("public"));

// Parses incoming requests with JSON payloads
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
const httpServer = http.createServer(app);

// New socket server
const io = new Server(httpServer);

// Socket event handling
io.on("connect", (socket) => {
  console.log("New connection", socket.id);

  const emitRoomInfo = (roomName) => {
    io.to(roomName).emit("room info update", {
      roomName,
      users: data.roomUsers(roomName),
    });
  };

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

      data.addUserToRoom(roomName, {
        userName,
        color: socket.data.color,
      });

      socket.on("typing", (typingInfo) => {
        const { roomName, userName, isTyping } = typingInfo;
        data.updateTypingStatus(roomName, userName, isTyping);
        io.to(roomName).emit("typing", data.getTypingUsers(roomName));
      });

      socket.on("message", (text) => {
        const { roomName, userName, color } = socket.data;
        const messageInfo = { sender: userName, text, color };

        console.log(roomName, messageInfo);
        data.addMessage(roomName, messageInfo);
        io.to(roomName).emit("chat update", data.roomLog(roomName));
      });

      socket.on("edit", (editInfo) => {
        const { roomName, userName, text } = editInfo;

        data.editLastMessage(roomName, userName, text);
        io.to(roomName).emit("chat update", data.roomLog(roomName));
      });

      socket.on("delete", (deleteInfo) => {
        const { roomName, userName } = deleteInfo;

        data.deleteLastMessage(roomName, userName);
        io.to(roomName).emit("chat update", data.roomLog(roomName));
      });

      socket.on("disconnect", () => {
        const { roomName, userName, color } = socket.data;

        if (userName) {
          data.unregisterUser(userName);
          console.log(`User disconnected: ${userName}`);

          if (roomName) {
            data.removeUserFromRoom(roomName, userName);

            data.addMessage(roomName, {
              sender: "",
              text: `${userName} has left the room`,
            });

            io.to(roomName).emit("chat update", data.roomLog(roomName));
            emitRoomInfo(roomName);

            data.updateTypingStatus(roomName, userName, false);
            io.to(roomName).emit("typing", data.getTypingUsers(roomName));
          }
        }

        if (color) {
          colors.releaseColor(color);
        }
      });

      data.addMessage(roomName, {
        sender: "",
        text: `${userName} has joined the room`,
      });

      io.to(roomName).emit("chat update", data.roomLog(roomName));
      emitRoomInfo(roomName);

      socket.emit("join-response", joinInfo);
      socket.emit("typing", data.getTypingUsers(roomName));
      socket.emit("joined", roomName);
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

// Start the server listening on PORT
httpServer.listen(PORT, () => console.log(`Listening on port ${PORT}`));
