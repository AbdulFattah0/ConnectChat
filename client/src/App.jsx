import { useState, useEffect, useRef } from "react";
import io from "socket.io-client";

/* Material UI & Styling */
import { createTheme, ThemeProvider } from "@mui/material";
import "./App.css";

const theme = createTheme({
  palette: {
    primary: {
      main: "#0f3460",
    },
  },
});

/* Components */
import Header from "./components/Header";
import Login from "./components/Login";
import Chat from "./components/Chat";

/* App Component */

function App() {
  /* Login */

  const [joinInfo, setJoinInfo] = useState({
    userName: "",
    roomName: "",
    error: "",
  });

  const hasJoined = () =>
    joinInfo.userName && joinInfo.roomName && !joinInfo.error;

  const joinRoom = (joinData) => socket.current?.emit("join", joinData);

  /* Chat */

  const [chatLog, setChatLog] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [roomInfo, setRoomInfo] = useState({
    roomName: "",
    users: [],
  });

  const sendMessage = (text) => {
    socket.current?.send(text);
  };

  const editMessage = (editInfo) => {
    socket.current?.emit("edit", editInfo);
  };

  const deleteMessage = (deleteInfo) => {
    socket.current?.emit("delete", deleteInfo);
  };

  const leaveRoom = () => {
    socket.current?.disconnect();

    setJoinInfo({
      userName: "",
      roomName: "",
      error: "",
    });

    setChatLog([]);
    setTypingUsers([]);
    setRoomInfo({
      roomName: "",
      users: [],
    });

    effectRan.current = false;
    connectToServer();
  };

  const notifyTyping = (typingInfo) => {
    socket.current.emit("typing", typingInfo);
  };

  /* WebSocket */

  const effectRan = useRef(false);
  const socket = useRef();

  const connectToServer = () => {
    if (effectRan.current) return;

    try {
      const wsServerAddress =
        window.location.port == 5173 ? "localhost:9000" : "/";
      const ws = io.connect(wsServerAddress, { transports: ["websocket"] });

      ws.on("join-response", setJoinInfo);
      ws.on("chat update", setChatLog);
      ws.on("room info update", setRoomInfo);
      ws.on("typing", setTypingUsers);

      socket.current = ws;
      effectRan.current = true;
    } catch (e) {
      console.warn(e);
    }
  };

  useEffect(() => {
    connectToServer();
  }, []);

  /* App Rendering */

  return (
    <ThemeProvider theme={theme}>
      <Header title="Chattrix - AbdulMarouf" />
      {hasJoined() ? (
        <Chat
          {...joinInfo}
          roomInfo={roomInfo}
          chatUsers={roomInfo.users}
          chatLog={chatLog}
          sendMessage={sendMessage}
          editMessage={editMessage}
          deleteMessage={deleteMessage}
          notifyTyping={notifyTyping}
          leaveRoom={leaveRoom}
          typingUsers={typingUsers}
        />
      ) : (
        <Login joinRoom={joinRoom} error={joinInfo.error} />
      )}
    </ThemeProvider>
  );
}

export default App;
