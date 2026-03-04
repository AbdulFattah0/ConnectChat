import { useState, useEffect, useRef } from "react";
import {
    Paper,
    CardHeader,
    CardContent,
    Typography,
    TextField,
    Button
} from "@mui/material";

import io from "socket.io-client";

const Socket = () => {

    /* Chat Log */

    const [chatLog, setChatLog] = useState([]);

    // https://react.dev/reference/react/useState#setstate
    // If you pass a function as nextState, it will be treated as an updater function
    // It should take the pending state as its only argument and return the next state
    const appendToChatLog = newLine => setChatLog(currentLog => [...currentLog, newLine]);
    const renderChatLog = () => chatLog.map((line, index) => <div key={index}>
        <Typography variant="h6">{line}</Typography>
    </div>);

    /* Log In */

    // (1) State for room joining data
    const [userName, setUserName] = useState("");
    const [roomToJoin, setRoomToJoin] = useState("");
    /* Room */

    const [roomName, setRoomName] = useState("");

    /* WebSocket */

    // https://react.dev/reference/react/useRef
    // useRef is a React Hook that lets you reference a value that’s not needed for rendering
    const effectRan = useRef(false);
    const socket = useRef();

    const connectToServer = () => {
        if (effectRan.current) return; // Don't run twice with Strict Mode

        try {
            // Only use localhost:9000 if the app is being hosted on port 5173 (i.e. Vite)
            const wsServerAddress = window.location.hostname == "localhost" ? "localhost:9000" : "/";
            const ws = io.connect(wsServerAddress, {
                forceNew: true,
                transports: ["websocket"],
            });

            // (2) Listeners for chat room joining and log updates
            //ws.on("connect", () => appendToChatLog("Client connected"));
            //ws.on("disconnect", () => appendToChatLog("Client disconnected"));

             // server tells THIS client it successfully joined
            ws.on("joined", (joinedRoomName) => {
            setRoomName(joinedRoomName);
            //appendToChatLog(`You joined room: ${joinedRoomName}`);
            });

            // server broadcasts messages to the room
            ws.on("room broadcast", (message) => {
            appendToChatLog(message);
            });


            socket.current = ws;
            effectRan.current = true; // Flag to prevent connecting twice
        }
        catch (e) {
            console.warn(e);
        }
    };

    const joinRoom = () => {
        // (3) Emit join request to the server
        if (!socket.current) return;

        socket.current.emit("join", {
        roomName: roomToJoin.trim(),
        userName: userName.trim(),
        });
    };
    

    /* Component Life Cycle */

    useEffect(() => {
        connectToServer();
    }, []);

    /* Component Rendering - These will become their own components */

    const renderLogInWindow = () => {
    const canJoin = userName.trim() && roomToJoin.trim();

    return (
        <Paper elevation={4} sx={{ mt: "1em" }}>
            <CardContent>
                <CardHeader title="Join Chat Room" />
                <TextField fullWidth label="User Name"
                    sx={{ mb: "1em" }}
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                />
                <TextField fullWidth label="Room Name"
                    sx={{ mb: "1em" }}
                    value={roomToJoin}
                    onChange={(e) => setRoomToJoin(e.target.value)}
                />

                <Button fullWidth variant="contained" disabled={!canJoin} onClick={joinRoom}>
                    Join Room
                </Button>
            </CardContent>
        </Paper>
    );
};

    const renderChatWindow = () => (
        <Paper elevation={4} sx={{ mt: "1em" }}>
            <CardHeader title={roomName} />
            <CardContent>
                {renderChatLog()}
            </CardContent>
        </Paper>
    );

    /* App Rendering */

    return roomName ? renderChatWindow() : renderLogInWindow();
};

export default Socket;