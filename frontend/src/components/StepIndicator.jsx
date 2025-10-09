import React from 'react';
import '../styles/StepForm.css';

const StepIndicator = ({ steps, currentStep }) => {
  return (
    <div className="step-indicator">
      {steps.map((step, index) => (
        <div
          key={step.number}
          className={`step ${step.number === currentStep ? 'active' : ''} ${
            step.number < currentStep ? 'completed' : ''
          }`}
        >
          <div className="step-number">
            {step.number < currentStep ? '✓' : step.number}
          </div>
          <div className="step-title">{step.title}</div>
        </div>
      ))}
    </div>
  );
};

export default StepIndicator;


