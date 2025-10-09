import React, { useState } from "react";
import StepIndicator from "./StepIndicator.jsx";
import "../styles/StepForm.css";

const StepForm = ({ onComplete }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    username: "",
    room: "general",
    avatar: ""
  });

  const steps = [
    { number: 1, title: "Welcome" },
    { number: 2, title: "Choose Username" },
    { number: 3, title: "Join Room" }
  ];

  const handleNext = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = () => {
    if (formData.username.trim()) {
      // Save to localStorage
      localStorage.setItem("chatUsername", formData.username);
      localStorage.setItem("chatRoom", formData.room);
      
      // Call completion handler
      onComplete(formData);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="step-content">
            <h2>Welcome to Real-Time Chat!</h2>
            <p>Experience seamless real-time messaging with file sharing, reactions, and private chats.</p>
            <div className="features">
              <div className="feature">💬 Real-time messaging</div>
              <div className="feature">📁 File sharing</div>
              <div className="feature">😊 Message reactions</div>
              <div className="feature">🔒 Private chats</div>
              <div className="feature">👥 Online users</div>
              <div className="feature">📱 Responsive design</div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="step-content">
            <h2>Choose Your Username</h2>
            <div className="input-group">
              <label htmlFor="username">Username:</label>
              <input
                type="text"
                id="username"
                value={formData.username}
                onChange={(e) => handleInputChange("username", e.target.value)}
                placeholder="Enter your username..."
                maxLength={20}
                autoFocus
              />
              <div className="input-hint">
                This will be displayed to other users in the chat
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="step-content">
            <h2>Join Chat Room</h2>
            <div className="input-group">
              <label htmlFor="room">Room Name:</label>
              <input
                type="text"
                id="room"
                value={formData.room}
                onChange={(e) => handleInputChange("room", e.target.value)}
                placeholder="Enter room name..."
                maxLength={30}
              />
              <div className="input-hint">
                Join an existing room or create a new one
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const isNextDisabled = () => {
    switch (currentStep) {
      case 2:
        return !formData.username.trim();
      default:
        return false;
    }
  };

  return (
    <div className="step-form">
      <StepIndicator steps={steps} currentStep={currentStep} />
      
      <div className="form-container">
        {renderStep()}
        
        <div className="form-actions">
          {currentStep > 1 && (
            <button className="back-btn" onClick={handleBack}>
              Back
            </button>
          )}
          
          {currentStep < steps.length ? (
            <button 
              className="next-btn" 
              onClick={handleNext}
              disabled={isNextDisabled()}
            >
              Next
            </button>
          ) : (
            <button 
              className="submit-btn" 
              onClick={handleSubmit}
              disabled={!formData.username.trim()}
            >
              Start Chatting!
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default StepForm;
