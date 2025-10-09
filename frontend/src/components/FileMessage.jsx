import React, { useState } from 'react';
import '../styles/FileMessage.css';

const FileMessage = ({ file, username, currentUser, timestamp }) => {
  const [imageError, setImageError] = useState(false);
  const isImage = file.mimetype.startsWith('image/');
  const isOwnMessage = username === currentUser;

  const getFileIcon = () => {
    const ext = file.originalName.split('.').pop().toLowerCase();
    const iconMap = {
      pdf: '📄',
      doc: '📝',
      docx: '📝',
      txt: '📄',
      zip: '📦',
      rar: '📦',
      default: '📎'
    };
    return iconMap[ext] || iconMap.default;
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = file.url;
    link.download = file.originalName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImageClick = () => {
    if (isImage) {
      window.open(file.url, '_blank');
    }
  };

  return (
    <div className={`file-message ${isOwnMessage ? 'own-file' : 'other-file'}`}>
      <div className="file-header">
        <span className="file-sender">{username}</span>
        <span className="file-time">{timestamp}</span>
      </div>
      
      <div className="file-content">
        {isImage ? (
          <div className="image-container">
            <img
              src={file.url}
              alt={file.originalName}
              onError={() => setImageError(true)}
              onClick={handleImageClick}
              className="shared-image"
            />
            {imageError && (
              <div className="image-error">
                <span className="file-icon">{getFileIcon()}</span>
                <span>Failed to load image</span>
              </div>
            )}
          </div>
        ) : (
          <div className="file-document" onClick={handleDownload}>
            <div className="file-icon-large">{getFileIcon()}</div>
            <div className="file-details">
              <div className="file-name">{file.originalName}</div>
              <div className="file-size">{formatFileSize(file.size)}</div>
            </div>
            <button className="download-btn" title="Download">
              ⬇️
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default FileMessage;


