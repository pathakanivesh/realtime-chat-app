import React, { useState } from 'react';
import StepIndicator from './StepIndicator';
import '../styles/StepForm.css';

const StepForm = ({ onComplete }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    personalInfo: {
      firstName: '',
      lastName: '',
      email: '',
      age: ''
    },
    chatPreferences: {
      username: '',
      room: 'general',
      theme: 'light'
    },
    confirmation: {
      terms: false,
      newsletter: false
    }
  });

  const steps = [
    { number: 1, title: 'Personal Info' },
    { number: 2, title: 'Chat Preferences' },
    { number: 3, title: 'Confirmation' }
  ];

  const handleInputChange = (step, field, value) => {
    setFormData(prev => ({
      ...prev,
      [step]: {
        ...prev[step],
        [field]: value
      }
    }));
  };

  const nextStep = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

const handleSubmit = () => {
  // Save user data to localStorage for the chat component
  localStorage.setItem('chatUsername', formData.chatPreferences.username);
  localStorage.setItem('chatRoom', formData.chatPreferences.room);
  localStorage.setItem('chatTheme', formData.chatPreferences.theme); // Save theme
  
  onComplete(formData);
};
  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="step-content">
            <h3>Personal Information</h3>
            <div className="form-group">
              <label>First Name:</label>
              <input
                type="text"
                value={formData.personalInfo.firstName}
                onChange={(e) => handleInputChange('personalInfo', 'firstName', e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Last Name:</label>
              <input
                type="text"
                value={formData.personalInfo.lastName}
                onChange={(e) => handleInputChange('personalInfo', 'lastName', e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Email:</label>
              <input
                type="email"
                value={formData.personalInfo.email}
                onChange={(e) => handleInputChange('personalInfo', 'email', e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Age:</label>
              <input
                type="number"
                value={formData.personalInfo.age}
                onChange={(e) => handleInputChange('personalInfo', 'age', e.target.value)}
                min="13"
                required
              />
            </div>
          </div>
        );

      case 2:
        return (
          <div className="step-content">
            <h3>Chat Preferences</h3>
            <div className="form-group">
              <label>Username:</label>
              <input
                type="text"
                value={formData.chatPreferences.username}
                onChange={(e) => handleInputChange('chatPreferences', 'username', e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Room:</label>
              <select
                value={formData.chatPreferences.room}
                onChange={(e) => handleInputChange('chatPreferences', 'room', e.target.value)}
              >
                <option value="general">General</option>
                <option value="random">Random</option>
                <option value="help">Help</option>
                <option value="games">Games</option>
              </select>
            </div>
            {/* <div className="form-group">
              <label>Theme:</label>
              <div className="radio-group">
                <label>
                  <input
                    type="radio"
                    value="light"
                    checked={formData.chatPreferences.theme === 'light'}
                    onChange={(e) => handleInputChange('chatPreferences', 'theme', e.target.value)}
                  />
                  Light
                </label>
                <label>
                  <input
                    type="radio"
                    value="dark"
                    checked={formData.chatPreferences.theme === 'dark'}
                    onChange={(e) => handleInputChange('chatPreferences', 'theme', e.target.value)}
                  />
                  Dark
                </label>
              </div>
            </div> */}
          </div>
        );

      case 3:
        return (
          <div className="step-content">
            <h3>Confirmation</h3>
            <div className="summary">
              <h4>Personal Information:</h4>
              <p>Name: {formData.personalInfo.firstName} {formData.personalInfo.lastName}</p>
              <p>Email: {formData.personalInfo.email}</p>
              <p>Age: {formData.personalInfo.age}</p>

              <h4>Chat Preferences:</h4>
              <p>Username: {formData.chatPreferences.username}</p>
              <p>Room: {formData.chatPreferences.room}</p>
              <p>Theme: {formData.chatPreferences.theme}</p>
            </div>
            <div className="form-group checkbox-group">
              <label>
                <input
                  type="checkbox"
                  checked={formData.confirmation.terms}
                  onChange={(e) => handleInputChange('confirmation', 'terms', e.target.checked)}
                  required
                />
                I agree to the Terms and Conditions
              </label>
            </div>
            <div className="form-group checkbox-group">
              <label>
                <input
                  type="checkbox"
                  checked={formData.confirmation.newsletter}
                  onChange={(e) => handleInputChange('confirmation', 'newsletter', e.target.checked)}
                />
                Subscribe to newsletter
              </label>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const isStepValid = () => {
    switch (currentStep) {
      case 1:
        return (
          formData.personalInfo.firstName.trim() &&
          formData.personalInfo.lastName.trim() &&
          formData.personalInfo.email.trim() &&
          formData.personalInfo.age
        );
      case 2:
        return formData.chatPreferences.username.trim();
      case 3:
        return formData.confirmation.terms;
      default:
        return false;
    }
  };

  return (
    <div className="step-form">
      <StepIndicator steps={steps} currentStep={currentStep} />
      
      <div className="form-container">
        {renderStep()}
        
        <div className="form-navigation">
          {currentStep > 1 && (
            <button onClick={prevStep} className="btn btn-secondary">
              Previous
            </button>
          )}
          
          {currentStep < steps.length ? (
            <button 
              onClick={nextStep} 
              className="btn btn-primary"
              disabled={!isStepValid()}
            >
              Next
            </button>
          ) : (
            <button 
              onClick={handleSubmit} 
              className="btn btn-primary"
              disabled={!isStepValid()}
            >
              Complete Registration
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default StepForm;