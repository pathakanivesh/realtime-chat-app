import React, { useState, useEffect, useRef, useCallback } from 'react';
import io from 'socket.io-client';
import { useTheme } from '../context/ThemeContext';
import MessageReactions from './MessageReactions';
import ReadReceipts from './ReadReceipts';
import FileUpload from './FileUpload';
import FileMessage from './FileMessage';
import PrivateChat from './PrivateChat';
import PrivateMessageButton from './PrivateMessageButton';
import '../styles/ChatApp.css';

// Use environment variable with fallback to Render backend
const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'https://realtime-chat-app-n6hl.onrender.com';
const API_URL = process.env.REACT_APP_API_URL || 'https://realtime-chat-app-n6hl.onrender.com';

console.log('Connecting to backend:', SOCKET_URL);

const ChatApp = () => {
  const [socket, setSocket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [currentMessage, setCurrentMessage] = useState('');
  const [username, setUsername] = useState('');
  const [room, setRoom] = useState('general');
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
    const savedUsername = localStorage.getItem('chatUsername');
    const savedRoom = localStorage.getItem('chatRoom');

    if (savedUsername && savedRoom) {
      setUsername(savedUsername);
      setRoom(savedRoom);
      initializeSocket(savedUsername, savedRoom);
    }

    // Cleanup function
    return () => {
      if (socketRef.current) {
        console.log('Cleaning up socket connection...');
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, []);

  // Mark messages as seen when they become visible
  useEffect(() => {
    const handleScroll = () => {
      if (messagesContainerRef.current && socket && isConnected) {
        const container = messagesContainerRef.current;
        const scrollTop = container.scrollTop;
        const containerHeight = container.clientHeight;
        
        // Simple heuristic: if we're near the bottom, mark all as seen
        const isNearBottom = container.scrollHeight - scrollTop - containerHeight < 100;
        
        if (isNearBottom) {
          markAllMessagesAsSeen();
        }
      }
    };

    const messagesContainer = messagesContainerRef.current;
    if (messagesContainer) {
      messagesContainer.addEventListener('scroll', handleScroll);
    }

    return () => {
      if (messagesContainer) {
        messagesContainer.removeEventListener('scroll', handleScroll);
      }
    };
  }, [socket, isConnected]);

  // Mark all messages as seen when component mounts or user changes
  useEffect(() => {
    if (socket && isConnected && messages.length > 0 && !hasMarkedInitialRef.current) {
      console.log('Initial mark all messages as seen');
      markAllMessagesAsSeen();
      hasMarkedInitialRef.current = true;
    }
  }, [socket, isConnected, messages.length]);

  // Handle starting private chat
  const startPrivateChat = (otherUser) => {
    setActivePrivateChat(otherUser);
  };

  // Handle closing private chat
  const closePrivateChat = () => {
    setActivePrivateChat(null);
  };

  // Handle reconnection
  const handleReconnect = useCallback(() => {
    if (username && room && !isConnected) {
      console.log('Attempting to reconnect...');
      setConnectionError('Attempting to reconnect...');
      initializeSocket(username, room);
    }
  }, [username, room, isConnected]);

  const initializeSocket = useCallback((user, room) => {
    if (socketRef.current) {
      socketRef.current.disconnect();
    }

    console.log('Initializing new socket connection to:', SOCKET_URL);
    const newSocket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      timeout: 10000
    });

    // Socket event handlers
    const handleConnect = () => {
      console.log('Socket connected:', newSocket.id);
      setIsConnected(true);
      setConnectionError(null);
      
      newSocket.emit('user_join', {
        username: user,
        room: room
      });
    };

    const handleDisconnect = (reason) => {
      console.log('Socket disconnected:', reason);
      setIsConnected(false);
      
      if (reason === 'io server disconnect') {
        // Server initiated disconnect, try to reconnect
        setConnectionError('Disconnected from server. Reconnecting...');
        reconnectTimeoutRef.current = setTimeout(handleReconnect, 2000);
      } else if (reason === 'io client disconnect') {
        setConnectionError('Disconnected');
      } else {
        setConnectionError('Connection lost. Reconnecting...');
        reconnectTimeoutRef.current = setTimeout(handleReconnect, 2000);
      }
    };

    const handleReceiveMessage = (message) => {
      console.log('Received message:', message);
      setMessages(prev => {
        const messageExists = prev.some(msg => msg.id === message.id);
        if (messageExists) {
          return prev;
        }
        return [...prev, message];
      });
    };

    // Handle private messages in main chat (for notifications)
    const handleReceivePrivateMessage = (privateMessage) => {
      console.log('Received private message:', privateMessage);
      if (activePrivateChat !== privateMessage.sender && activePrivateChat !== privateMessage.receiver) {
        console.log(`New private message from ${privateMessage.sender}`);
      }
    };

    const handlePreviousMessages = (previousMessages) => {
      console.log('Loading previous messages:', previousMessages.length);
      setMessages(previousMessages);
    };

    const handleOnlineUsers = (users) => {
      console.log('Online users updated:', users.length);
      setOnlineUsers(users);
    };

    const handleUserJoined = (data) => {
      console.log('User joined:', data.username);
      setMessages(prev => [...prev, {
        id: Date.now() + Math.random(),
        username: 'System',
        message: data.message,
        timestamp: new Date().toLocaleTimeString(),
        type: 'system'
      }]);
    };

    const handleUserLeft = (data) => {
      console.log('User left:', data.username);
      setMessages(prev => [...prev, {
        id: Date.now() + Math.random(),
        username: 'System',
        message: data.message,
        timestamp: new Date().toLocaleTimeString(),
        type: 'system'
      }]);
    };

    const handleUserTyping = (data) => {
      console.log('User typing:', data.username);
      setTypingUsers(prev => {
        if (!prev.includes(data.username)) {
          return [...prev, data.username];
        }
        return prev;
      });
    };

    const handleUserStopTyping = (data) => {
      console.log('User stopped typing:', data.username);
      setTypingUsers(prev => prev.filter(user => user !== data.username));
    };

    const handleMessageUpdated = (updatedMessage) => {
      console.log('Message updated with read receipts:', updatedMessage);
      setMessages(prev => prev.map(msg => 
        msg.id === updatedMessage.id ? updatedMessage : msg
      ));
    };

    const handleAllMessagesUpdated = (updatedMessages) => {
      console.log('All messages updated with read receipts');
      setMessages(updatedMessages);
    };

    const handleMessageSeenByUser = (data) => {
      console.log('Your message was seen by:', data.seenBy);
    };

    const handleConnectError = (error) => {
      console.error('Connection error:', error);
      setConnectionError(`Connection failed: ${error.message}`);
      setIsConnected(false);
    };

    const handleReconnectError = (error) => {
      console.error('Reconnection error:', error);
      setConnectionError('Reconnection failed. Please refresh the page.');
    };

    // Add event listeners
    newSocket.on('connect', handleConnect);
    newSocket.on('disconnect', handleDisconnect);
    newSocket.on('receive_message', handleReceiveMessage);
    newSocket.on('receive_private_message', handleReceivePrivateMessage);
    newSocket.on('previous_messages', handlePreviousMessages);
    newSocket.on('online_users', handleOnlineUsers);
    newSocket.on('user_joined', handleUserJoined);
    newSocket.on('user_left', handleUserLeft);
    newSocket.on('user_typing', handleUserTyping);
    newSocket.on('user_stop_typing', handleUserStopTyping);
    newSocket.on('message_updated', handleMessageUpdated);
    newSocket.on('all_messages_updated', handleAllMessagesUpdated);
    newSocket.on('message_seen_by_user', handleMessageSeenByUser);
    newSocket.on('connect_error', handleConnectError);
    newSocket.on('reconnect_error', handleReconnectError);

    socketRef.current = newSocket;
    setSocket(newSocket);

    return () => {
      console.log('Removing socket event listeners...');
      newSocket.off('connect', handleConnect);
      newSocket.off('disconnect', handleDisconnect);
      newSocket.off('receive_message', handleReceiveMessage);
      newSocket.off('receive_private_message', handleReceivePrivateMessage);
      newSocket.off('previous_messages', handlePreviousMessages);
      newSocket.off('online_users', handleOnlineUsers);
      newSocket.off('user_joined', handleUserJoined);
      newSocket.off('user_left', handleUserLeft);
      newSocket.off('user_typing', handleUserTyping);
      newSocket.off('user_stop_typing', handleUserStopTyping);
      newSocket.off('message_updated', handleMessageUpdated);
      newSocket.off('all_messages_updated', handleAllMessagesUpdated);
      newSocket.off('message_seen_by_user', handleMessageSeenByUser);
      newSocket.off('connect_error', handleConnectError);
      newSocket.off('reconnect_error', handleReconnectError);
    };
  }, [activePrivateChat, handleReconnect]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Mark a specific message as seen
  const markMessageAsSeen = (messageId) => {
    if (socket && isConnected && !seenMessagesRef.current.has(messageId)) {
      socket.emit('message_seen', { messageId });
      seenMessagesRef.current.add(messageId);
      console.log('Marking message as seen:', messageId);
    }
  };

  // Mark all messages as seen
  const markAllMessagesAsSeen = useCallback(() => {
    if (socket && isConnected && messages.length > 0) {
      let hasUnseenMessages = false;
      
      messages.forEach(message => {
        if (message.username !== username && 
            message.type !== 'system' && 
            !seenMessagesRef.current.has(message.id)) {
          hasUnseenMessages = true;
        }
      });
      
      if (hasUnseenMessages) {
        console.log('Marking all messages as seen');
        socket.emit('mark_all_seen');
        
        messages.forEach(message => {
          if (message.username !== username && message.type !== 'system') {
            seenMessagesRef.current.add(message.id);
          }
        });
      }
    }
  }, [socket, isConnected, messages, username]);

  // Handle file upload
  const handleFileUpload = (fileData) => {
    if (socket && isConnected) {
      socket.emit('send_file_message', fileData);
    }
  };

  const handleTyping = () => {
    if (socket && isConnected) {
      socket.emit('typing_start');
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('typing_stop');
      }, 1000);
    }
  };

  const stopTyping = () => {
    if (socket && isConnected) {
      socket.emit('typing_stop');
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    }
  };

  const handleAddReaction = (messageId, reaction) => {
    if (socket && isConnected) {
      socket.emit('add_reaction', {
        messageId: messageId,
        reaction: reaction
      });
    }
  };

  const handleRemoveReaction = (messageId) => {
    if (socket && isConnected) {
      socket.emit('remove_reaction', {
        messageId: messageId
      });
    }
  };

  const sendMessage = () => {
    if (currentMessage.trim() && socket && isConnected) {
      const messageData = {
        message: currentMessage
      };
      console.log('Sending message:', messageData);
      socket.emit('send_message', messageData);
      setCurrentMessage('');
      stopTyping();
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      sendMessage();
    }
  };

  const handleInputChange = (e) => {
    setCurrentMessage(e.target.value);
    handleTyping();
  };

  // Render message content based on type
  const renderMessageContent = (message) => {
    if (message.type === 'file' && message.file) {
      return (
        <FileMessage
          file={message.file}
          username={message.username}
          currentUser={username}
          timestamp={message.timestamp}
        />
      );
    } else {
      return <div className="message-content">{message.message}</div>;
    }
  };

  // Check if message should show header
  const shouldShowHeader = (message) => {
    return message.type !== 'system' && message.type !== 'file';
  };

  // Manual reconnect
  const manualReconnect = () => {
    if (username && room) {
      handleReconnect();
    }
  };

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
    <div className={`chat-app ${isDarkMode ? 'dark-theme' : 'light-theme'}`}>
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
          <span className={`status ${isConnected ? 'connected' : 'disconnected'}`}>
            {isConnected ? 'Connected' : 'Disconnected'}
          </span>
          <span className="username">Welcome, {username}!</span>
          <span className="socket-id">ID: {socket?.id?.substring(0, 8) || '...'}</span>
          
          {/* Connection error and reconnect button */}
          {connectionError && (
            <div className="connection-error">
              <span className="error-text">{connectionError}</span>
              <button className="reconnect-btn" onClick={manualReconnect}>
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
                {user.username === username && ' (You)'}
                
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
                  message.username === username ? 'own-message' : 
                  message.type === 'system' ? 'system-message' : 'other-message'
                }`}
              >
                {shouldShowHeader(message) && (
                  <div className="message-header">
                    <strong>{message.username}</strong>
                    <span className="timestamp">{message.timestamp}</span>
                  </div>
                )}
                
                {renderMessageContent(message)}
                
                {message.type !== 'system' && message.message && (
                  <MessageReactions
                    message={message}
                    onAddReaction={handleAddReaction}
                    onRemoveReaction={handleRemoveReaction}
                    currentUser={username}
                  />
                )}
                
                {message.type !== 'system' && message.username === username && (
                  <ReadReceipts
                    message={message}
                    currentUser={username}
                    onlineUsers={onlineUsers}
                  />
                )}
              </div>
            ))}
            
            {typingUsers.length > 0 && (
              <div className="typing-indicator">
                <div className="typing-text">
                  {typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing
                </div>
                <div className="typing-dots">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            )}
            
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
              onBlur={stopTyping}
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