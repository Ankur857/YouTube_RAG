
import { useState } from "react";
import { processVideo, askQuestion } from "./services/api";
import "./App.css";

function App() {
  const [url, setUrl] = useState("");
  const [videoId, setVideoId] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [processing, setProcessing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Process the YouTube video
  const handleProcess = async () => {
    if (!url.trim() || processing || loading) return;

    setProcessing(true);
    setError("");

    try {
      const data = await processVideo(url.trim());

      setVideoId(data.video_id);
      setMessages([]);
      setQuestion("");

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to process video."
      );
    } finally {
      setProcessing(false);
    }
  };

  // Send a question to the RAG backend
  const handleSend = async (e) => {
    e.preventDefault();

    if (!question.trim() || !videoId || loading || processing)
      return;

    const currentQuestion = question.trim();

    setMessages((prev) => [
      ...prev,
      { role: "user", content: currentQuestion },
    ]);

    setQuestion("");
    setLoading(true);
    setError("");

    try {
      const data = await askQuestion(
        videoId,
        currentQuestion
      );

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.answer },
      ]);

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to generate answer."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">

      <header className="header">
        <h1>TubeMind AI</h1>
        <p>Chat with YouTube videos using AI</p>
      </header>

      <div className="video-input">
        <input
          type="url"
          placeholder="Paste YouTube video URL..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />

        <button
          onClick={handleProcess}
          disabled={processing || loading || !url.trim()}
        >
          {processing ? "Processing..." : "Process Video"}
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <main className="workspace">

        <section className="video-panel">
          <h2>Video</h2>

          {videoId ? (
            <>
              <iframe
                src={`https://www.youtube.com/embed/${videoId}`}
                title="YouTube video player"
                allowFullScreen
              />

              <p className="success">
                Video processed successfully
              </p>
            </>
          ) : (
            <div className="placeholder">
              Enter a YouTube URL to get started.
            </div>
          )}
        </section>

        <section className="chat-panel">
          <h2>AI Assistant</h2>

          <div className="messages">

            {messages.length === 0 && (
              <p className="empty-chat">
                Ask a question about the video.
              </p>
            )}

            {messages.map((message, index) => (
              <div
                key={index}
                className={`message ${message.role}`}
              >
                <strong>
                  {message.role === "user" ? "You" : "AI"}
                </strong>

                <p>{message.content}</p>
              </div>
            ))}

            {loading && (
              <div className="message assistant">
                Thinking...
              </div>
            )}

          </div>

          <form
            className="chat-input"
            onSubmit={handleSend}
          >
            <input
              placeholder="Ask about this video..."
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={!videoId || processing}
            />

            <button
              type="submit"
              disabled={!videoId || loading || processing || !question.trim()}
            >
              Send
            </button>
          </form>

        </section>

      </main>

    </div>
  );
}

export default App;
