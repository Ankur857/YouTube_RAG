import { useEffect, useRef, useState } from "react";
import { askQuestion, processVideo } from "./services/api";
import {
  AlertIcon,
  BrandLogo,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  ExternalLinkIcon,
  LinkIcon,
  LoaderIcon,
  MessageIcon,
  PlayIcon,
  SendIcon,
  SparklesIcon,
  TrashIcon,
} from "./components/Icons";
import "./App.css";

const SUGGESTED_PROMPTS = [
  "Summarize the key takeaways",
  "What are the main topics covered?",
  "List any actionable tips or steps",
  "Explain the core argument simply",
];

function formatTime(date = new Date()) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function App() {
  const [url, setUrl] = useState("");
  const [videoId, setVideoId] = useState("");
  const [question, setQuestion] = useState("");
  const [chatsByVideo, setChatsByVideo] = useState({});
  const [recentVideos, setRecentVideos] = useState([]);
  const [processing, setProcessing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState(null);

  const messagesEndRef = useRef(null);
  const chatInputRef = useRef(null);
  const msgCounterRef = useRef(0);

  const messages = videoId ? chatsByVideo[videoId] || [] : [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, loading]);

  const handleProcess = async (e) => {
    e.preventDefault();
    const trimmedUrl = url.trim();
    if (!trimmedUrl || processing || loading) return;

    setProcessing(true);
    setError("");

    try {
      const data = await processVideo(trimmedUrl);
      const nextId = data.video_id;

      setVideoId(nextId);
      setQuestion("");
      setChatsByVideo((prev) => ({
        ...prev,
        [nextId]: prev[nextId] ?? [],
      }));
      setRecentVideos((prev) => [
        { id: nextId, url: trimmedUrl },
        ...prev.filter((item) => item.id !== nextId),
      ].slice(0, 5));

      setTimeout(() => chatInputRef.current?.focus(), 80);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to process video. Check the URL and try again."
      );
    } finally {
      setProcessing(false);
    }
  };

  const submitQuestion = async (rawText) => {
    const trimmedQuestion = rawText.trim();
    if (!trimmedQuestion || !videoId || loading || processing) return;

    msgCounterRef.current += 1;
    const userMsg = {
      id: `msg-${msgCounterRef.current}-user`,
      role: "user",
      content: trimmedQuestion,
      timestamp: formatTime(),
    };

    setChatsByVideo((prev) => ({
      ...prev,
      [videoId]: [...(prev[videoId] || []), userMsg],
    }));

    setQuestion("");
    setLoading(true);
    setError("");

    try {
      const data = await askQuestion(videoId, trimmedQuestion);
      msgCounterRef.current += 1;
      const assistantMsg = {
        id: `msg-${msgCounterRef.current}-ai`,
        role: "assistant",
        content: data.answer,
        timestamp: formatTime(),
      };

      setChatsByVideo((prev) => ({
        ...prev,
        [videoId]: [...(prev[videoId] || []), assistantMsg],
      }));
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to generate answer. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSend = (e) => {
    e.preventDefault();
    submitQuestion(question);
  };

  const handleComposerKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitQuestion(question);
    }
  };

  const handleCopy = async (msg) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      setTimeout(() => {
        setCopiedId((current) => (current === msg.id ? null : current));
      }, 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleSelectRecent = (item) => {
    if (processing || loading) return;
    setVideoId(item.id);
    setUrl(item.url);
    setError("");
  };

  const handleClearChat = () => {
    if (!videoId || loading) return;
    setChatsByVideo((prev) => ({
      ...prev,
      [videoId]: [],
    }));
  };

  const statusText = processing
    ? "Indexing transcript..."
    : videoId
      ? `Active • ${videoId}`
      : "Awaiting video";

  const statusTone = processing
    ? "status-pill--busy"
    : videoId
      ? "status-pill--ready"
      : "status-pill--idle";

  return (
    <div className="app-shell">
      <div className="ambient-glow" aria-hidden="true" />

      <div className="app">
        <header className="topbar">
          <div className="brand">
            <BrandLogo className="brand-logo" />
            <div>
              <h1>TubeMind AI</h1>
              <p>Transcript-grounded Q&amp;A for any YouTube video</p>
            </div>
          </div>

          <div className={`status-pill ${statusTone}`}>
            <span className="status-dot" />
            <span>{statusText}</span>
          </div>
        </header>

        <section className="url-bar-section" aria-label="YouTube URL input">
          <form className="video-input" onSubmit={handleProcess}>
            <div className="input-field-wrap">
              <LinkIcon className="input-leading-icon" />
              <input
                type="url"
                placeholder="Paste a YouTube video URL (e.g. https://www.youtube.com/watch?v=...)"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                disabled={processing}
                aria-label="YouTube video URL"
              />
              {url && !processing && (
                <button
                  type="button"
                  className="icon-clear-btn"
                  onClick={() => setUrl("")}
                  aria-label="Clear URL"
                  title="Clear URL"
                >
                  <CloseIcon className="icon-sm" />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="primary-btn"
              disabled={processing || loading || !url.trim()}
            >
              {processing ? (
                <>
                  <LoaderIcon className="icon-sm spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <SparklesIcon className="icon-sm" />
                  <span>Analyze Video</span>
                </>
              )}
            </button>
          </form>

          {recentVideos.length > 1 && (
            <div className="recent-strip">
              <span className="recent-label">Session history:</span>
              <div className="recent-chips">
                {recentVideos.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`recent-chip ${item.id === videoId ? "is-active" : ""}`}
                    onClick={() => handleSelectRecent(item)}
                    disabled={processing || loading}
                  >
                    <PlayIcon className="icon-xs" />
                    <span>{item.id}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {error && (
          <div className="error-banner" role="alert">
            <div className="error-banner-content">
              <AlertIcon className="icon-sm" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              className="error-dismiss"
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              <CloseIcon className="icon-sm" />
            </button>
          </div>
        )}

        <main className="workspace">
          <section className="panel video-panel">
            <div className="panel-header">
              <div className="panel-title">
                <PlayIcon className="icon-sm panel-icon" />
                <h2>Video Studio</h2>
              </div>

              {videoId && (
                <a
                  className="external-link"
                  href={`https://www.youtube.com/watch?v=${videoId}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span>Open on YouTube</span>
                  <ExternalLinkIcon className="icon-xs" />
                </a>
              )}
            </div>

            {processing ? (
              <div className="video-stage video-stage--loading">
                <LoaderIcon className="icon-lg spin" />
                <p className="stage-title">Indexing video transcript...</p>
                <p className="stage-subtitle">
                  Fetching captions and building vector embeddings
                </p>
              </div>
            ) : videoId ? (
              <div className="video-player-wrap">
                <iframe
                  src={`https://www.youtube.com/embed/${videoId}`}
                  title="YouTube video player"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="video-stage video-stage--empty">
                <div className="empty-icon-ring">
                  <PlayIcon className="icon-lg" />
                </div>
                <p className="stage-title">No video loaded yet</p>
                <p className="stage-subtitle">
                  Paste any YouTube link above to index its transcript and start asking questions.
                </p>
                <div className="steps-preview">
                  <div className="step-pill">1. Paste URL</div>
                  <div className="step-pill">2. Index Transcript</div>
                  <div className="step-pill">3. Ask Anything</div>
                </div>
              </div>
            )}

            <div className="panel-footer-meta">
              {videoId ? (
                <>
                  <div className="ready-badge">
                    <CheckIcon className="icon-xs" />
                    <span>Transcript indexed &amp; ready</span>
                  </div>
                  <div className="quick-prompts">
                    <span className="quick-prompts-label">Try asking:</span>
                    <div className="prompt-chips">
                      {SUGGESTED_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          className="prompt-chip"
                          onClick={() => submitQuestion(prompt)}
                          disabled={loading || processing}
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <p className="footer-hint">
                  Supports standard YouTube watch URLs, shortened <code>youtu.be</code> links, and embeds with available captions.
                </p>
              )}
            </div>
          </section>

          <section className="panel chat-panel">
            <div className="panel-header">
              <div className="panel-title">
                <SparklesIcon className="icon-sm panel-icon" />
                <h2>AI Assistant</h2>
                {messages.length > 0 && (
                  <span className="count-badge">{messages.length}</span>
                )}
              </div>

              {messages.length > 0 && (
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={handleClearChat}
                  disabled={loading}
                  title="Clear conversation"
                >
                  <TrashIcon className="icon-xs" />
                  <span>Clear</span>
                </button>
              )}
            </div>

            <div className="messages" aria-live="polite">
              {messages.length === 0 && !loading ? (
                <div className="empty-chat">
                  <div className="empty-icon-ring empty-icon-ring--muted">
                    <MessageIcon className="icon-lg" />
                  </div>
                  <p className="stage-title">
                    {videoId
                      ? "Ready for your questions"
                      : "Waiting for a video"}
                  </p>
                  <p className="stage-subtitle">
                    {videoId
                      ? "Ask for summaries, explanations, timestamps, or specific details mentioned in the video."
                      : "Once a video is analyzed, you can chat with its transcript right here."}
                  </p>
                </div>
              ) : (
                <>
                  {messages.map((message) => (
                    <article
                      key={message.id}
                      className={`message ${message.role}`}
                    >
                      <div className="message-meta">
                        <span className="message-author">
                          {message.role === "user" ? "You" : "TubeMind AI"}
                        </span>
                        <div className="message-actions">
                          <span className="message-time">{message.timestamp}</span>
                          {message.role === "assistant" && (
                            <button
                              type="button"
                              className="copy-btn"
                              onClick={() => handleCopy(message)}
                              aria-label="Copy answer"
                              title="Copy answer"
                            >
                              {copiedId === message.id ? (
                                <>
                                  <CheckIcon className="icon-xs" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <CopyIcon className="icon-xs" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="message-body">
                        <p>{message.content}</p>
                      </div>
                    </article>
                  ))}

                  {loading && (
                    <div className="message assistant message--typing">
                      <div className="message-meta">
                        <span className="message-author">TubeMind AI</span>
                      </div>
                      <div className="typing-dots" aria-label="Generating answer">
                        <span />
                        <span />
                        <span />
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>

            <form className="chat-composer" onSubmit={handleSend}>
              <div className="composer-box">
                <textarea
                  ref={chatInputRef}
                  rows={2}
                  placeholder={
                    videoId
                      ? "Ask anything about this video... (Enter to send, Shift+Enter for new line)"
                      : "Process a video first to unlock chat..."
                  }
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={handleComposerKeyDown}
                  disabled={!videoId || processing}
                  aria-label="Ask a question about the video"
                />

                <button
                  type="submit"
                  className="send-btn"
                  disabled={!videoId || loading || processing || !question.trim()}
                  aria-label="Send question"
                >
                  {loading ? (
                    <LoaderIcon className="icon-sm spin" />
                  ) : (
                    <SendIcon className="icon-sm" />
                  )}
                  <span>Send</span>
                </button>
              </div>
            </form>
          </section>
        </main>
      </div>
    </div>
  );
}

export default App;
