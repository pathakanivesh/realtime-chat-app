import React, { useState } from 'react';
import '../styles/PrivateMessageButton.css';

const PrivateMessageButton = ({ user, onStartPrivateChat, currentUser }) => {
  const [showTooltip, setShowTooltip] = useState(false);

  if (user.username === currentUser) {
    return null; // Don't show button for own user
  }

  return (
    <div className="private-message-button-container">
      <button
        className="private-message-btn"
        onClick={() => onStartPrivateChat(user.username)}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        title={`Message ${user.username} privately`}
      >
        💬
      </button>
      
      {showTooltip && (
        <div className="private-message-tooltip">
          Message {user.username} privately
        </div>
      )}
    </div>
  );
};

export default PrivateMessageButton;


