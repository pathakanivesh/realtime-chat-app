import React, { useState, useEffect, useRef, useCallback } from "react";
import io from "socket.io-client";
import { useTheme } from "../context/ThemeContext.jsx";
import MessageReactions from "./MessageReactions.jsx";
import ReadReceipts from "./ReadReceipts.jsx";
import FileUpload from "./FileUpload.jsx";
import FileMessage from "./FileMessage.jsx";
import PrivateChat from "./PrivateChat.jsx";
import PrivateMessageButton from "./PrivateMessageButton.jsx";
import "../styles/ChatApp.css";

// Use environment variable with fallback
const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || "http://localhost:5000";
const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

console.log("Connecting to backend:", SOCKET_URL);

const ChatApp = () => {
  const [socket, setSocket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [currentMessage, setCurrentMessage] = useState("");
  const [username, setUsername] = useState("");
  const [room, setRoom] = useState("general");
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [showFileUpload, setShowFileUpload] = useState(false);
  const [activePrivateChat, setActivePrivateChat] = useState(null);
  const [connectionError, setConnectionError] = useState(null);
  
  const { isDarkMode } = useTheme();
  
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const socketRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const seenMessagesRef = useRef(new Set());
  const hasMarkedInitialRef = useRef(false);
  const reconnectTimeoutRef = useRef(null);

  useEffect(() => {
    // Get user data from localStorage
    const savedUsername = localStorage.getItem("chatUsername");
    const savedRoom = localStorage.getItem("chatRoom");

    if (savedUsername && savedRoom) {
      setUsername(savedUsername);
      setRoom(savedRoom);
      initializeSocket(savedUsername, savedRoom);
    }

    // Cleanup function
    return () => {
      if (socketRef.current) {
        console.log("Cleaning up socket connection...");
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  // ... (rest of your ChatApp.jsx code - I'll include the key parts)

  const initializeSocket = useCallback((user, room) => {
    if (socketRef.current) {
      socketRef.current.disconnect();
    }

    console.log("Initializing new socket connection to:", SOCKET_URL);
    const newSocket = io(SOCKET_URL, {
      transports: ["websocket", "polling"],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      timeout: 10000
    });

    // Socket event handlers
    const handleConnect = () => {
      console.log("Socket connected:", newSocket.id);
      setIsConnected(true);
      setConnectionError(null);
      
      newSocket.emit("user_join", {
        username: user,
        room: room
      });
    };

    const handleDisconnect = (reason) => {
      console.log("Socket disconnected:", reason);
      setIsConnected(false);
      
      if (reason === "io server disconnect") {
        setConnectionError("Disconnected from server. Reconnecting...");
        reconnectTimeoutRef.current = setTimeout(() => handleReconnect(), 2000);
      } else if (reason === "io client disconnect") {
        setConnectionError("Disconnected");
      } else {
        setConnectionError("Connection lost. Reconnecting...");
        reconnectTimeoutRef.current = setTimeout(() => handleReconnect(), 2000);
      }
    };

    const handleReceiveMessage = (message) => {
      console.log("Received message:", message);
      setMessages(prev => {
        const messageExists = prev.some(msg => msg.id === message.id);
        if (messageExists) {
          return prev;
        }
        return [...prev, message];
      });
    };

    // ... (other socket event handlers)

    // Add event listeners
    newSocket.on("connect", handleConnect);
    newSocket.on("disconnect", handleDisconnect);
    newSocket.on("receive_message", handleReceiveMessage);
    newSocket.on("previous_messages", handlePreviousMessages);
    newSocket.on("online_users", handleOnlineUsers);
    newSocket.on("user_joined", handleUserJoined);
    newSocket.on("user_left", handleUserLeft);
    newSocket.on("user_typing", handleUserTyping);
    newSocket.on("user_stop_typing", handleUserStopTyping);
    newSocket.on("message_updated", handleMessageUpdated);
    newSocket.on("all_messages_updated", handleAllMessagesUpdated);
    newSocket.on("message_seen_by_user", handleMessageSeenByUser);
    newSocket.on("connect_error", handleConnectError);

    socketRef.current = newSocket;
    setSocket(newSocket);

    return () => {
      console.log("Removing socket event listeners...");
      newSocket.off("connect", handleConnect);
      newSocket.off("disconnect", handleDisconnect);
      newSocket.off("receive_message", handleReceiveMessage);
      newSocket.off("previous_messages", handlePreviousMessages);
      newSocket.off("online_users", handleOnlineUsers);
      newSocket.off("user_joined", handleUserJoined);
      newSocket.off("user_left", handleUserLeft);
      newSocket.off("user_typing", handleUserTyping);
      newSocket.off("user_stop_typing", handleUserStopTyping);
      newSocket.off("message_updated", handleMessageUpdated);
      newSocket.off("all_messages_updated", handleAllMessagesUpdated);
      newSocket.off("message_seen_by_user", handleMessageSeenByUser);
      newSocket.off("connect_error", handleConnectError);
    };
  }, [activePrivateChat]);

  // Handle reconnection
  const handleReconnect = useCallback(() => {
    if (username && room && !isConnected) {
      console.log("Attempting to reconnect...");
      setConnectionError("Attempting to reconnect...");
      initializeSocket(username, room);
    }
  }, [username, room, isConnected, initializeSocket]);

  // ... (rest of your ChatApp.jsx methods)

  // If private chat is active, render private chat component
  if (activePrivateChat) {
    return (
      <PrivateChat
        otherUser={activePrivateChat}
        onClose={closePrivateChat}
        socket={socket}
        currentUser={username}
        isConnected={isConnected}
      />
    );
  }

  return (
    <div className={`chat-app ${isDarkMode ? "dark-theme" : "light-theme"}`}>
      {/* File Upload Modal */}
      {showFileUpload && (
        <FileUpload
          onFileUpload={handleFileUpload}
          onClose={() => setShowFileUpload(false)}
          apiUrl={API_URL}
        />
      )}

      <div className="chat-header">
        <h2>Chat Room: {room}</h2>
        <div className="connection-status">
          <span className={`status ${isConnected ? "connected" : "disconnected"}`}>
            {isConnected ? "Connected" : "Disconnected"}
          </span>
          <span className="username">Welcome, {username}!</span>
          <span className="socket-id">ID: {socket?.id?.substring(0, 8) || "..."}</span>
          
          {/* Connection error and reconnect button */}
          {connectionError && (
            <div className="connection-error">
              <span className="error-text">{connectionError}</span>
              <button className="reconnect-btn" onClick={handleReconnect}>
                🔄 Reconnect
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="chat-container">
        <div className="online-users">
          <h3>Online Users ({onlineUsers.length})</h3>
          <div className="users-list">
            {onlineUsers.map(user => (
              <div key={user.id} className="user-item">
                <span className="user-status"></span>
                <span className="user-name">{user.username}</span>
                {user.username === username && " (You)"}
                
                <PrivateMessageButton
                  user={user}
                  onStartPrivateChat={startPrivateChat}
                  currentUser={username}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="chat-main">
          <div 
            className="messages-container" 
            ref={messagesContainerRef}
          >
            {messages.map(message => (
              <div
                key={`${message.id}-${message.timestamp}`}
                className={`message ${
                  message.username === username ? "own-message" : 
                  message.type === "system" ? "system-message" : "other-message"
                }`}
              >
                {/* Message content will be rendered here */}
              </div>
            ))}
            
            <div ref={messagesEndRef} />
          </div>

          <div className="message-input">
            <button 
              className="file-upload-btn"
              onClick={() => setShowFileUpload(true)}
              title="Share file"
              disabled={!isConnected}
            >
              📎
            </button>
            
            <input
              type="text"
              value={currentMessage}
              onChange={handleInputChange}
              onKeyPress={handleKeyPress}
              placeholder={isConnected ? "Type your message..." : "Connecting..."}
              disabled={!isConnected}
            />
            <button 
              onClick={sendMessage} 
              disabled={!currentMessage.trim() || !isConnected}
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatApp;
