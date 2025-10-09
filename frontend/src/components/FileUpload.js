import React, { useRef, useState } from 'react';
import '../styles/FileUpload.css';

// Use environment variable with fallback to Render backend
const API_URL = process.env.REACT_APP_API_URL || 'https://realtime-chat-app-n6hl.onrender.com';

console.log('FileUpload using API URL:', API_URL);

const FileUpload = ({ onFileUpload, onClose }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Check file size (10MB limit)
      if (file.size > 10 * 1024 * 1024) {
        setUploadError('File size must be less than 10MB');
        return;
      }

      setSelectedFile(file);
      setUploadError(null);

      // Create preview for images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => setPreview(e.target.result);
        reader.readAsDataURL(file);
      } else {
        setPreview(null);
      }
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    setUploadError(null);
    
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      console.log('Uploading file to:', `${API_URL}/upload`);

      const response = await fetch(`${API_URL}/upload`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Upload failed' }));
        throw new Error(errorData.error || `Upload failed with status: ${response.status}`);
      }

      const fileData = await response.json();
      
      console.log('File upload successful:', fileData);
      
      // Call parent with file data
      onFileUpload({
        file: fileData,
        caption: caption.trim()
      });

      // Reset and close
      setSelectedFile(null);
      setPreview(null);
      setCaption('');
      onClose();
    } catch (error) {
      console.error('Upload error:', error);
      setUploadError(error.message || 'Failed to upload file. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const getFileIcon = (filename) => {
    const ext = filename.split('.').pop().toLowerCase();
    const iconMap = {
      pdf: '📄',
      doc: '📝',
      docx: '📝',
      txt: '📄',
      zip: '📦',
      rar: '📦',
      jpg: '🖼️',
      jpeg: '🖼️',
      png: '🖼️',
      gif: '🖼️',
      default: '📎'
    };
    return iconMap[ext] || iconMap.default;
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.currentTarget.classList.add('drag-over');
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file) {
      // Check file size
      if (file.size > 10 * 1024 * 1024) {
        setUploadError('File size must be less than 10MB');
        return;
      }

      // Check file type
      const allowedTypes = [
        'image/jpeg',
        'image/jpg', 
        'image/png',
        'image/gif',
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain',
        'application/zip',
        'application/x-zip-compressed'
      ];

      if (!allowedTypes.includes(file.type)) {
        setUploadError('File type not allowed. Please upload images, PDFs, documents, or ZIP files.');
        return;
      }

      setSelectedFile(file);
      setUploadError(null);

      // Create preview for images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => setPreview(e.target.result);
        reader.readAsDataURL(file);
      } else {
        setPreview(null);
      }
    }
  };

  return (
    <div className="file-upload-overlay">
      <div className="file-upload-modal">
        <div className="file-upload-header">
          <h3>Share File</h3>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <div className="file-upload-content">
          {!selectedFile ? (
            <div className="file-drop-zone">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                accept="image/*,.pdf,.doc,.docx,.txt,.zip,.rar"
                style={{ display: 'none' }}
              />
              <div 
                className="drop-zone"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <div className="upload-icon">📁</div>
                <p>Click to select or drag and drop a file</p>
                <p className="file-size-info">Max size: 10MB</p>
                <p className="file-types-info">Supported: Images, PDF, DOC, TXT, ZIP</p>
              </div>
              
              {/* Error display */}
              {uploadError && (
                <div className="upload-error">
                  ⚠️ {uploadError}
                </div>
              )}
            </div>
          ) : (
            <div className="file-preview">
              <div className="preview-header">
                <span className="file-icon">
                  {preview ? '🖼️' : getFileIcon(selectedFile.name)}
                </span>
                <div className="file-info">
                  <div className="file-name">{selectedFile.name}</div>
                  <div className="file-size">
                    {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                  </div>
                </div>
                <button 
                  className="change-file-btn"
                  onClick={() => {
                    setSelectedFile(null);
                    setPreview(null);
                    setUploadError(null);
                  }}
                >
                  Change
                </button>
              </div>

              {preview && (
                <div className="image-preview">
                  <img src={preview} alt="Preview" />
                </div>
              )}

              <div className="caption-input">
                <label>Add a caption (optional):</label>
                <input
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Describe this file..."
                  maxLength={200}
                />
                <span className="char-count">{caption.length}/200</span>
              </div>

              {/* Error display */}
              {uploadError && (
                <div className="upload-error">
                  ⚠️ {uploadError}
                </div>
              )}

              <div className="upload-actions">
                <button 
                  className="cancel-btn"
                  onClick={() => {
                    setSelectedFile(null);
                    setPreview(null);
                    setCaption('');
                    setUploadError(null);
                  }}
                  disabled={uploading}
                >
                  Cancel
                </button>
                <button 
                  className="upload-btn"
                  onClick={handleUpload}
                  disabled={uploading}
                >
                  {uploading ? 'Uploading...' : 'Share File'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FileUpload;