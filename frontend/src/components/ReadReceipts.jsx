import React from 'react';
import '../styles/ReadReceipts.css';

const ReadReceipts = ({ message, currentUser, onlineUsers }) => {
  // Don't show receipts for system messages or own messages that nobody has seen
  if (!message.seenBy || message.seenBy.length === 0 || message.username !== currentUser) {
    return null;
  }

  // Get online users who have seen the message (excluding current user)
  const onlineSeenBy = message.seenBy.filter(username => 
    onlineUsers.some(user => user.username === username) && username !== currentUser
  );

  // Get all users who have seen the message (including offline, excluding current user)
  const allSeenBy = message.seenBy.filter(username => username !== currentUser);

  const getReceiptText = () => {
    if (allSeenBy.length === 0) {
      return null;
    }
    
    if (onlineSeenBy.length === 0) {
      return '✓✓'; // Seen by someone but no one online now
    }
    
    if (onlineSeenBy.length === 1) {
      return `✓✓ ${onlineSeenBy[0]}`;
    }
    
    if (onlineSeenBy.length === 2) {
      return `✓✓ ${onlineSeenBy.join(' and ')}`;
    }
    
    return `✓✓ ${onlineSeenBy[0]} and ${onlineSeenBy.length - 1} others`;
  };

  const getReceiptTitle = () => {
    if (allSeenBy.length === 0) return '';
    
    const seenList = allSeenBy.join(', ');
    return `Seen by: ${seenList}`;
  };

  const receiptText = getReceiptText();
  
  if (!receiptText) {
    return null;
  }

  return (
    <div className="read-receipts" title={getReceiptTitle()}>
      <span className={`receipt-text ${onlineSeenBy.length > 0 ? 'seen-online' : 'seen-offline'}`}>
        {receiptText}
      </span>
    </div>
  );
};

export default ReadReceipts;


