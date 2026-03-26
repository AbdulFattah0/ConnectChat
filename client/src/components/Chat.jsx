import { useState, useEffect, useRef } from "react";
import {
  Box,
  Paper,
  CardHeader,
  CardContent,
  Divider,
  Typography,
  TextField,
  Button,
  List,
  Stack,
  Drawer,
} from "@mui/material";

import SendIcon from "@mui/icons-material/Send";
import LogoutIcon from "@mui/icons-material/Logout";
import MenuIcon from "@mui/icons-material/Menu";
import * as fns from "date-fns";

const Chat = (props) => {
  /* Menu */

  const [menuOpen, setMenuOpen] = useState(false);

  const renderMenu = () => {
    const roomName = props.roomInfo?.roomName ?? props.roomName;
    const users = props.roomInfo?.users ?? [];

    return (
      <Box sx={{ width: 250, p: "1em" }}>
        <Typography variant="h6" sx={{ mb: "1em" }}>
          Room Details
        </Typography>

        <Typography variant="body1" sx={{ mb: "0.5em" }}>
          <strong>Room:</strong> {roomName}
        </Typography>

        <Typography variant="body1" sx={{ mb: "1em" }}>
          <strong>Users:</strong> {users.length}
        </Typography>

        <Divider sx={{ mb: "1em" }} />

        <Stack spacing={1} sx={{ mb: "1.5em" }}>
          {users.map((user, index) => (
            <Typography key={index} sx={{ color: user.color }}>
              {user.userName}
            </Typography>
          ))}
        </Stack>

        <Button
          fullWidth
          variant="contained"
          color="error"
          onClick={() => {
            setMenuOpen(false);
            props.leaveRoom();
          }}
        >
          Leave Room
        </Button>
      </Box>
    );
  };

  /* Chat Log */

  const lastMessageRef = useRef(null);

  const [messageText, setMessageText] = useState("");
  const handleSendMessage = () => {
    if (!messageText) return;

    if (messageText.startsWith("/edit ")) {
      const editedText = messageText.substring(6);

      props.editMessage &&
        props.editMessage({
          roomName: props.roomName,
          userName: props.userName,
          text: editedText,
        });
    } else if (messageText === "/del") {
      props.deleteMessage &&
        props.deleteMessage({
          roomName: props.roomName,
          userName: props.userName,
        });
    } else {
      props.sendMessage(messageText);
    }

    setMessageText("");

    const { userName, roomName } = props;

    props.notifyTyping &&
      props.notifyTyping({
        roomName,
        userName,
        isTyping: false,
      });
  };

  const handleMessageTextChange = (e) => {
    setMessageText(e.target.value);

    // Adding text to an empty field
    const startedTyping = messageText == "" && e.target.value != "";
    // Erasing a text field to empty
    const finishedTyping = messageText != "" && e.target.value == "";

    // Don't spam the notification at every keystroke
    if (startedTyping || finishedTyping) {
      const { userName, roomName } = props;
      let typingInfo = { roomName, userName, isTyping: startedTyping };
      // Prevening the function to be called if the function is not in the props
      props.notifyTyping && props.notifyTyping(typingInfo);
    }
  };

  const renderMessage = (message, index) => {
    /* New Day Messages */

    if (message.newDay) {
      return (
        <div key={index} ref={lastMessageRef} style={{ marginBottom: "1em" }}>
          <Typography variant="h6" textAlign="center">
            <strong>{message.text}</strong>
          </Typography>
        </div>
      );
    }
    if (message.typingFeedback) {
      return (
        <Typography
          key="typing-feedback"
          ref={lastMessageRef}
          variant="body1"
          textAlign="center"
          sx={{ marginBottom: "1em" }}
        >
          <i>{message.text}</i>
        </Typography>
      );
    }

    /* Timestamp */

    // This assumes message.timestamp is stored as Unix time
    // https://developer.mozilla.org/en-US/docs/Glossary/Unix_time
    const messageTimestamp = message.timestamp
      ? fns.format(new Date(message.timestamp), "HH:mm")
      : "";

    /* Meta Chat Messages */

    if (message.sender == "") {
      return (
        <div
          key={index}
          ref={lastMessageRef}
          style={{ marginTop: "1em", marginBottom: "1em" }}
        >
          <Typography variant="h6" textAlign="center">
            <i>{message.text}</i>
          </Typography>
          <Typography variant="body2" textAlign="center">
            <i>{messageTimestamp}</i>
          </Typography>
        </div>
      );
    }

    /* User Messages */

    const yourOwnMessage = message.sender == props.userName;
    const messageClassName = yourOwnMessage ? "user-message" : "message";

    /* Status label */

    let statusText = "";

    if (message.deletedAt) {
      statusText = "(deleted)";
    } else if (message.editedAt) {
      statusText = "(edited)";
    }

    return (
      <div key={index} ref={lastMessageRef} className={messageClassName}>
        <div className="message-bubble" style={{ borderColor: message.color }}>
          <Typography
            variant="h6"
            className="message-text"
            sx={{ color: message.color }}
          >
            <strong>{message.sender}</strong>
          </Typography>

          {/* Hide text if deleted */}

          {!message.deletedAt && (
            <Typography variant="h6" className="message-text">
              {message.text}
            </Typography>
          )}

          <Typography variant="body2" sx={{ textAlign: "right" }}>
            <i>
              {statusText && `${statusText} `}
              {messageTimestamp}
            </i>
          </Typography>
        </div>
      </div>
    );
  };

  const renderChatLog = () => {
    const chat = props.chatLog ?? [];
    const chatWithSpecialMessages = [];

    chat.forEach((message) => {
      chatWithSpecialMessages.push(message);
    });

    let typing = (props.typingUsers ?? []).filter(
      (userName) => userName != props.userName,
    );

    if (typing.length > 0) {
      let text = "";

      if (typing.length == 1) {
        text = `${typing[0]} is typing...`;
      } else if (typing.length == 2) {
        text = `${typing[0]} and ${typing[1]} are typing...`;
      } else {
        text = "Multiple users are typing...";
      }

      chatWithSpecialMessages.push({
        sender: "",
        text,
        typingFeedback: true,
      });
    }

    return chatWithSpecialMessages.map(renderMessage);
  };

  useEffect(() => {
    lastMessageRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [props.chatLog, props.typingUsers]);

  /* Render Component */

  return (
    <Paper
      elevation={4}
      sx={{ mt: "0.5em", display: "flex", flexDirection: "column" }}
    >
      {/* <CardHeader title={`${props.roomName} (as ${props.userName})`} /> */}

      <Drawer anchor="left" open={menuOpen} onClose={() => setMenuOpen(false)}>
        {renderMenu()}
      </Drawer>

      <Stack
        direction="row"
        sx={{
          alignItems: "center",
          justifyContent: "space-between",
          pl: "1em",
          pr: "1em",
        }}
      >
        <Button variant="contained" onClick={() => setMenuOpen(true)}>
          <MenuIcon />
        </Button>
        <CardHeader title={props.roomName} />
        <Button variant="contained" onClick={props.leaveRoom}>
          <LogoutIcon />
        </Button>
      </Stack>
      <Divider />

      <CardContent>
        <List sx={{ height: "60vh", overflowY: "scroll", textAlign: "left" }}>
          {renderChatLog()}
        </List>
        <Divider />
        <Box sx={{ mt: "1em", display: "flex", direction: "row", flex: 1 }}>
          <TextField
            fullWidth
            sx={{ mr: "1em", flex: 9 }}
            // value={messageText} onChange={e => setMessageText(e.target.value)}
            value={messageText}
            onChange={handleMessageTextChange}
            onKeyDown={(e) => e.key == "Enter" && handleSendMessage()}
          />
          <Button
            fullWidth
            variant="contained"
            sx={{ flex: 1 }}
            onClick={handleSendMessage}
          >
            <SendIcon />
          </Button>
        </Box>
      </CardContent>
    </Paper>
  );
};

export default Chat;
