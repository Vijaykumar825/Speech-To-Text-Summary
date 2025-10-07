import React, { useState, useEffect, useCallback } from "react";
import SpeechRecognition, {
  useSpeechRecognition,
} from "react-speech-recognition";

// --- Configuration ---
const WAKE_WORD = "hi";
const SLEEP_WORD = "bye";

// Correctly read the API key from the environment variables.
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

// Correctly inject the API key into the endpoint URL.
const GEMINI_API_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${GEMINI_API_KEY}`;

// --- Gemini API Helper Function ---
async function summarizeWithGemini(textToSummarize) {
  // Add a check to ensure the API key is loaded.
  if (!GEMINI_API_KEY) {
    console.error(
      "Gemini API Key is missing! Check .env file and restart server."
    );
    return "API Key is not configured. Please check your .env file and restart the server.";
  }

  if (!textToSummarize || textToSummarize.trim().length < 20) {
    return "The conversation was too short to summarize.";
  }

  const prompt = `Please provide a concise, bullet-point summary of the following transcript:\n\n---\n${textToSummarize}\n---\n\nSummary:`;

  try {
    const response = await fetch(GEMINI_API_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Gemini API Error:", errorData);
      // Provide a more specific error message from the API if available.
      return `API Error: ${errorData.error.message}. Please check your API key's permissions and billing status.`;
    }

    const data = await response.json();
    // Added safety check for response structure
    if (data.candidates && data.candidates[0].content.parts[0].text) {
      return data.candidates[0].content.parts[0].text;
    } else {
      return "Could not extract summary from API response.";
    }
  } catch (error) {
    console.error("Failed to fetch summary:", error);
    return "Failed to connect to the summarization service. Please check your network connection.";
  }
}

// --- Main Speech Module Component ---
const SpeechModule = () => {
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [lastTranscript, setLastTranscript] = useState("");
  const [summary, setSummary] = useState("");
  const [isSummarizing, setIsSummarizing] = useState(false);
  const {
    transcript,
    listening,
    resetTranscript,
    browserSupportsSpeechRecognition,
  } = useSpeechRecognition();

  const handleSleepWord = useCallback(async () => {
    setIsTranscribing(false);
    setIsSummarizing(true);
    setSummary("");
    // A short delay helps ensure the final words are captured before summarizing.
    setTimeout(async () => {
      const finalTranscript = transcript;
      const generatedSummary = await summarizeWithGemini(finalTranscript);
      setSummary(generatedSummary);
      setIsSummarizing(false);
      resetTranscript();
      setLastTranscript("");
    }, 500);
  }, [transcript, resetTranscript]);

  useEffect(() => {
    if (transcript.length <= lastTranscript.length) return;
    const newText = transcript
      .substring(lastTranscript.length)
      .trim()
      .toLowerCase();
    if (newText.includes(WAKE_WORD) && !isTranscribing) {
      setIsTranscribing(true);
      setSummary(""); // Clear previous summary
    }
    if (newText.includes(SLEEP_WORD) && isTranscribing) {
      handleSleepWord();
    }
    setLastTranscript(transcript);
  }, [transcript, isTranscribing, lastTranscript, handleSleepWord]);

  useEffect(() => {
    SpeechRecognition.startListening({ continuous: true, language: "en-US" });
    return () => SpeechRecognition.stopListening();
  }, []);

  if (!browserSupportsSpeechRecognition) {
    return (
      <div className="alert alert-danger">
        Browser doesn't support Speech Recognition.
      </div>
    );
  }

  const getStatus = () => {
    if (isSummarizing)
      return { text: "Generating summary...", variant: "primary" };
    if (!listening)
      return { text: "Microphone permission pending...", variant: "warning" };
    if (isTranscribing)
      return {
        text: "Transcription Active — Say 'Bye' to stop.",
        variant: "success",
      };
    return { text: "Module Sleeping — Say 'Hi' to start.", variant: "info" };
  };
  const status = getStatus();

  return (
    <div className="d-flex flex-column gap-4">
      <div className={`alert alert-${status.variant} text-center`} role="alert">
        {status.text}
      </div>
      <div className="card bg-dark text-white border-secondary">
        <div className="card-header border-secondary">
          <h5 className="mb-0">Live Transcript</h5>
        </div>
        <div
          className="card-body"
          style={{ minHeight: "150px", overflowY: "auto" }}
        >
          <p className="mb-0">
            {isTranscribing ? (
              transcript || <span className="text-muted">Listening...</span>
            ) : (
              <span className="text-muted">Say “Hi” to begin...</span>
            )}
          </p>
        </div>
      </div>
      {(summary || isSummarizing) && (
        <div className="card bg-dark text-white border-secondary">
          <div className="card-header border-secondary">
            <h5 className="mb-0">Conversation Summary</h5>
          </div>
          <div className="card-body" style={{ minHeight: "100px" }}>
            {isSummarizing ? (
              <div className="d-flex justify-content-center align-items-center h-100">
                <div className="spinner-border text-primary" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
              </div>
            ) : (
              <p className="mb-0" style={{ whiteSpace: "pre-wrap" }}>
                {summary}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// --- Main App Component (Wrapper) ---
function App() {
  return (
    <div className="bg-dark min-vh-100 d-flex flex-column justify-content-center align-items-center text-white p-3">
      <header className="text-center mb-4">
        <h1 className="fw-bold text-info mb-2">Internship Coding Challenge</h1>
        <p className="text-secondary">AI-Powered Speech-to-Text Module</p>
      </header>
      <div className="container" style={{ maxWidth: "700px" }}>
        <div className="card bg-secondary bg-opacity-25 border border-secondary p-4 shadow-lg">
          <SpeechModule />
        </div>
      </div>
      <footer className="mt-4 text-center text-muted small">
        <p>Say “Hi” to transcribe, and “Bye” to summarize.</p>
      </footer>
    </div>
  );
}

export default App;
