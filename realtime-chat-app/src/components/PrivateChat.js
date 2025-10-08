import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useTheme } from '../context/ThemeContext';
import MessageReactions from './MessageReactions';
import FileUpload from './FileUpload';
import FileMessage from './FileMessage';
import '../styles/PrivateChat.css';

const PrivateChat = ({ 
  otherUser, 
  onClose, 
  socket, 
  currentUser, 
  isConnected 
}) => {
  const [messages, setMessages] = useState([]);
  const [currentMessage, setCurrentMessage] = useState('');
  const [showFileUpload, setShowFileUpload] = useState(false);
  const [typing, setTyping] = useState(false);
  
  const { isDarkMode } = useTheme();
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    if (socket && isConnected && otherUser) {
      // Load private message history
      socket.emit('get_private_messages', { otherUser });

      // Set up private message listeners
      const handlePrivateMessage = (message) => {
        if (
          (message.sender === otherUser && message.receiver === currentUser) ||
          (message.sender === currentUser && message.receiver === otherUser)
        ) {
          setMessages(prev => {
            const messageExists = prev.some(msg => msg.id === message.id);
            if (messageExists) return prev;
            return [...prev, message];
          });
        }
      };

      const handlePrivateMessagesHistory = (data) => {
        if (data.otherUser === otherUser) {
          setMessages(data.messages);
        }
      };

      const handlePrivateMessageSeen = (data) => {
        // Handle read receipts for private messages
        console.log('Private message seen:', data);
      };

      socket.on('receive_private_message', handlePrivateMessage);
      socket.on('private_messages_history', handlePrivateMessagesHistory);
      socket.on('private_message_seen_by_user', handlePrivateMessageSeen);

      return () => {
        socket.off('receive_private_message', handlePrivateMessage);
        socket.off('private_messages_history', handlePrivateMessagesHistory);
        socket.off('private_message_seen_by_user', handlePrivateMessageSeen);
      };
    }
  }, [socket, isConnected, otherUser, currentUser]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Mark all messages as seen when opening chat
    if (messages.length > 0) {
      messages.forEach(message => {
        if (message.sender === otherUser && !message.seenBy?.includes(currentUser)) {
          socket.emit('private_message_seen', {
            messageId: message.id,
            sender: message.sender,
            receiver: message.receiver
          });
        }
      });
    }
  }, [messages, otherUser, currentUser, socket]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const sendPrivateMessage = () => {
    if (currentMessage.trim() && socket && isConnected) {
      socket.emit('send_private_message', {
        receiver: otherUser,
        message: currentMessage
      });
      setCurrentMessage('');
    }
  };

  const handlePrivateFileUpload = (fileData) => {
    if (socket && isConnected) {
      socket.emit('send_private_file_message', {
        receiver: otherUser,
        file: fileData.file,
        caption: fileData.caption
      });
    }
  };

  const handleTyping = () => {
    if (!typing) {
      setTyping(true);
      // You could implement typing indicators for private chats here
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      setTyping(false);
    }, 1000);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      sendPrivateMessage();
    }
  };

  const handleInputChange = (e) => {
    setCurrentMessage(e.target.value);
    handleTyping();
  };

  const renderMessageContent = (message) => {
    if ((message.type === 'private_file' || message.type === 'file') && message.file) {
      return (
        <FileMessage
          file={message.file}
          username={message.sender}
          currentUser={currentUser}
          timestamp={message.timestamp}
        />
      );
    } else {
      return <div className="message-content">{message.message}</div>;
    }
  };

  const isOwnMessage = (message) => {
    return message.sender === currentUser;
  };

  return (
    <div className={`private-chat ${isDarkMode ? 'dark-theme' : 'light-theme'}`}>
      {showFileUpload && (
        <FileUpload
          onFileUpload={handlePrivateFileUpload}
          onClose={() => setShowFileUpload(false)}
        />
      )}

      <div className="private-chat-header">
        <div className="private-chat-info">
          <button className="back-button" onClick={onClose}>←</button>
          <div className="user-info">
            <span className="user-status"></span>
            <strong>{otherUser}</strong>
            <span className="chat-type">Private Chat</span>
          </div>
        </div>
        <button className="close-private-chat" onClick={onClose}>×</button>
      </div>

      <div className="private-messages-container">
        {messages.map(message => (
          <div
            key={`${message.id}-${message.timestamp}`}
            className={`private-message ${
              isOwnMessage(message) ? 'own-private-message' : 'other-private-message'
            }`}
          >
            {!isOwnMessage(message) && (
              <div className="private-message-sender">{message.sender}</div>
            )}
            {renderMessageContent(message)}
            <div className="private-message-time">{message.timestamp}</div>
            
            {/* Message Reactions for private messages */}
            {message.message && (
              <MessageReactions
                message={message}
                onAddReaction={() => {}}
                onRemoveReaction={() => {}}
                currentUser={currentUser}
              />
            )}
            
            {/* Read receipts for private messages */}
            {isOwnMessage(message) && message.seenBy && message.seenBy.length > 1 && (
              <div className="private-read-receipt">
                ✓✓ Seen by {otherUser}
              </div>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="private-message-input">
        <button 
          className="private-file-upload-btn"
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
          placeholder={`Message ${otherUser}...`}
          disabled={!isConnected}
        />
        
        <button 
          onClick={sendPrivateMessage} 
          disabled={!currentMessage.trim() || !isConnected}
        >
          Send
        </button>
      </div>
    </div>
  );
};

export default PrivateChat;