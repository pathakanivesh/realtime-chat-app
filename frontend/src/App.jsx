import React, { useState } from "react";
import { ThemeProvider, useTheme } from "./context/ThemeContext.jsx";
import "./App.css";
import ChatApp from "./components/ChatApp.jsx";
import StepForm from "./components/StepForm.jsx";

// Theme toggle button component
const ThemeToggle = () => {
  const { isDarkMode, toggleTheme } = useTheme();

  return (
    <button
      className="theme-toggle"
      onClick={toggleTheme}
      title={`Switch to ${isDarkMode ? "light" : "dark"} theme`}
    >
      {isDarkMode ? "??" : "??"}
    </button>
  );
};

function AppContent() {
  const [currentView, setCurrentView] = useState("form");
  const { isDarkMode } = useTheme();

  const handleFormComplete = (formData) => {
    console.log("Form completed:", formData);
    setCurrentView("chat");
  };

  return (
    <div className={`App ${isDarkMode ? "dark-theme" : "light-theme"}`}>
      <header className="App-header">
        <h1>Real-Time Chat Application</h1>
        {currentView === "chat" && <ThemeToggle />}
      </header>

      <main>
        {currentView === "form" ? (
          <StepForm onComplete={handleFormComplete} />
        ) : (
          <ChatApp />
        )}
      </main>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

export default App;


