import React, { useState } from 'react';
import '../styles/MessageReactions.css';

const MessageReactions = ({ message, onAddReaction, onRemoveReaction, currentUser }) => {
  const [showReactionPicker, setShowReactionPicker] = useState(false);

  const reactions = ['👍', '❤️', '😂', '😮', '😢', '🙁'];

  const handleReactionClick = (reaction) => {
    const userReaction = message.reactions?.find(r => r.username === currentUser);
    
    if (userReaction) {
      if (userReaction.reaction === reaction) {
        // Remove reaction if clicking the same one
        onRemoveReaction(message.id);
      } else {
        // Change reaction
        onAddReaction(message.id, reaction);
      }
    } else {
      // Add new reaction
      onAddReaction(message.id, reaction);
    }
    
    setShowReactionPicker(false);
  };

  const getUserReaction = () => {
    return message.reactions?.find(r => r.username === currentUser)?.reaction;
  };

  const getReactionCounts = () => {
    if (!message.reactions) return {};
    
    return message.reactions.reduce((acc, reaction) => {
      acc[reaction.reaction] = (acc[reaction.reaction] || 0) + 1;
      return acc;
    }, {});
  };

  const reactionCounts = getReactionCounts();
  const userReaction = getUserReaction();

  return (
    <div className="message-reactions">
      {/* Reaction Picker */}
      {showReactionPicker && (
        <div className="reaction-picker">
          {reactions.map(reaction => (
            <button
              key={reaction}
              className="reaction-option"
              onClick={() => handleReactionClick(reaction)}
            >
              {reaction}
            </button>
          ))}
        </div>
      )}

      {/* Existing Reactions */}
      {message.reactions && message.reactions.length > 0 && (
        <div className="reactions-list">
          {Object.entries(reactionCounts).map(([reaction, count]) => (
            <div
              key={reaction}
              className={`reaction-item ${userReaction === reaction ? 'user-reaction' : ''}`}
              onClick={() => handleReactionClick(reaction)}
            >
              <span className="reaction-emoji">{reaction}</span>
              <span className="reaction-count">{count}</span>
            </div>
          ))}
        </div>
      )}

      {/* Add Reaction Button */}
      <button
        className="add-reaction-btn"
        onClick={() => setShowReactionPicker(!showReactionPicker)}
        title="Add reaction"
      >
        <span>+</span>
      </button>
    </div>
  );
};

export default MessageReactions;


