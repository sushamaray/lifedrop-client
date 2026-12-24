"use client";

import {
  useEffect,
  useRef,
  useState,
  useId,
  type FormEvent,
} from "react";

import {
  MessageCircle,
  X,
  Send,
  Bot,
  UserRound,
  LoaderCircle,
  RotateCcw,
  AlertCircle,
  HeartHandshake,
} from "lucide-react";

type ChatRole = "user" | "assistant";

interface ChatMessage {
  role: ChatRole;
  content: string;
}

interface ChatResponse {
  success: boolean;
  message?: string;
  data?: {
    reply: string;
  };
}

const API_URL = (
  process.env.NEXT_PUBLIC_AUTH_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_LENGTH = 6;
const MAX_HISTORY_CONTENT_LENGTH = 2000;

const WELCOME_MESSAGE =
  "Hello! I'm your LifeDrop Assistant. I can help you learn about blood donation eligibility, preparation, the donation process and aftercare. How can I help you today?";

const SUGGESTED_QUESTIONS = [
  "Who can donate blood?",
  "How should I prepare before donating?",
  "What happens during blood donation?",
  "What should I do after donating?",
];

function MessageContent({
  content,
}: {
  content: string;
}) {
  return (
    <div className="space-y-2 break-words">
      {content.split("\n").map((line, index) => {
        const trimmed = line.trim();

        if (!trimmed) {
          return null;
        }

        const isBullet = /^[-*]\s+/.test(trimmed);

        const cleanLine = trimmed
          .replace(/^[-*]\s+/, "")
          .replace(/^#{1,6}\s+/, "");

        const parts = cleanLine.split(
          /(\*\*[^*]+\*\*)/g
        );

        return (
          <div
            key={index}
            className={
              isBullet
                ? "flex items-start gap-2"
                : ""
            }
          >
            {isBullet && (
              <span
                aria-hidden="true"
                className="mt-[9px] size-1.5 shrink-0 rounded-full bg-current"
              />
            )}

            <p className="min-w-0">
              {parts.map((part, partIndex) =>
                part.startsWith("**") &&
                part.endsWith("**") ? (
                  <strong key={partIndex}>
                    {part.slice(2, -2)}
                  </strong>
                ) : (
                  <span key={partIndex}>
                    {part}
                  </span>
                )
              )}
            </p>
          </div>
        );
      })}
    </div>
  );
}

export default function ChatWidget() {
  const panelId = useId();
  const titleId = useId();

  const [isOpen, setIsOpen] = useState(false);

  const [messages, setMessages] =
    useState<ChatMessage[]>([]);

  const [input, setInput] = useState("");

  const [isLoading, setIsLoading] =
    useState(false);

  const [error, setError] = useState("");

  const submitLock = useRef(false);

  const controllerRef =
    useRef<AbortController | null>(null);

  const messagesEndRef =
    useRef<HTMLDivElement | null>(null);

  const inputRef =
    useRef<HTMLTextAreaElement | null>(null);

  const launcherRef =
    useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "end",
      });
    }
  }, [
    isOpen,
    messages,
    isLoading,
    error,
  ]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        launcherRef.current?.focus();
      }
    }

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [isOpen]);

  function closeChat() {
    setIsOpen(false);
    launcherRef.current?.focus();
  }

  function clearConversation() {
    if (submitLock.current) {
      return;
    }

    setMessages([]);
    setInput("");
    setError("");

    inputRef.current?.focus();
  }

  async function sendMessage(
    value: string
  ) {
    const message = value.trim();

    if (!message || submitLock.current) {
      return;
    }

    if (
      message.length > MAX_MESSAGE_LENGTH
    ) {
      setError(
        `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`
      );

      return;
    }

    const history = messages
      .slice(-MAX_HISTORY_LENGTH)
      .map((entry) => ({
        role: entry.role,

        content: entry.content.slice(
          0,
          MAX_HISTORY_CONTENT_LENGTH
        ),
      }));

    submitLock.current = true;

    setIsLoading(true);
    setError("");
    setInput("");

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        content: message,
      },
    ]);

    const controller = new AbortController();

    controllerRef.current = controller;

    let didTimeout = false;

    const timeout = window.setTimeout(() => {
      didTimeout = true;
      controller.abort();
    }, 35000);

    try {
      const response = await fetch(
        `${API_URL}/api/chat`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            message,
            history,
          }),

          signal: controller.signal,

          cache: "no-store",
        }
      );

      let result: ChatResponse;

      try {
        result =
          (await response.json()) as ChatResponse;
      } catch {
        throw new Error(
          "The assistant returned an invalid response."
        );
      }

      if (
        !response.ok ||
        result.success !== true
      ) {
        throw new Error(
          result.message ||
            "Unable to get a response. Please try again."
        );
      }

      if (
        typeof result.data?.reply !== "string" ||
        !result.data.reply.trim()
      ) {
        throw new Error(
          "The assistant returned an empty response."
        );
      }

      if (controller.signal.aborted) {
        return;
      }

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: result.data!.reply.trim(),
        },
      ]);
    } catch (caughtError) {
      if (
        controller.signal.aborted &&
        !didTimeout
      ) {
        return;
      }

      setMessages((previous) =>
        previous.slice(0, -1)
      );

      setInput(message);

      if (didTimeout) {
        setError(
          "The assistant took too long to respond. Please try again."
        );
      } else {
        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Unable to contact the assistant."
        );
      }
    } finally {
      window.clearTimeout(timeout);

      if (
        controllerRef.current === controller
      ) {
        controllerRef.current = null;
        submitLock.current = false;

        if (
          !controller.signal.aborted ||
          didTimeout
        ) {
          setIsLoading(false);
        }
      }
    }
  }

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    void sendMessage(input);
  }

  return (
    <div className="fixed bottom-5 right-5 z-[60] sm:bottom-6 sm:right-6">

      {/* Chat Panel */}

      {isOpen && (
        <section
          id={panelId}
          role="dialog"
          aria-labelledby={titleId}
          className="
            absolute bottom-[76px] right-0
            flex h-[min(580px,calc(100dvh-120px))]
            w-[calc(100vw-40px)]
            max-w-[400px]
            flex-col overflow-hidden
            rounded-[12px]
            border border-[#EADAD7]
            bg-white
            shadow-[0_12px_60px_rgba(0,0,0,0.18)]
            sm:w-[400px]
          "
        >

          {/* Header */}

          <header className="flex shrink-0 items-center gap-3 bg-[#B91C1C] px-4 py-4 text-white">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/15">
              <Bot className="size-6" />
            </div>

            <div className="min-w-0 flex-1">
              <h2
                id={titleId}
                className="text-sm font-extrabold sm:text-base"
              >
                LifeDrop Assistant
              </h2>

              <p className="mt-1 text-[10px] text-red-100 sm:text-xs">
                Blood donation information
              </p>
            </div>

            <button
              type="button"
              title="Clear conversation"
              aria-label="Clear conversation"
              onClick={clearConversation}
              disabled={isLoading}
              className="flex size-8 shrink-0 items-center justify-center rounded-[5px] transition-colors hover:bg-white/15 disabled:opacity-40"
            >
              <RotateCcw className="size-4" />
            </button>

            <button
              type="button"
              aria-label="Close assistant"
              onClick={closeChat}
              className="flex size-8 shrink-0 items-center justify-center rounded-[5px] transition-colors hover:bg-white/15"
            >
              <X className="size-5" />
            </button>
          </header>

          {/* Conversation */}

          <div
            role="log"
            aria-label="Chat conversation"
            aria-live="polite"
            aria-relevant="additions"
            className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-[#FFFBFA] p-4"
          >

            {/* Welcome Message */}

            <div className="flex items-start gap-2">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#FFF0EE] text-[#B91C1C]">
                <Bot className="size-4" />
              </div>

              <div className="max-w-[86%] rounded-[9px] rounded-tl-none border border-[#EADAD7] bg-white px-3 py-3 text-xs leading-6 text-[#374151] sm:text-sm">
                {WELCOME_MESSAGE}
              </div>
            </div>

            {/* Suggested Questions */}

            {messages.length === 0 &&
              !isLoading && (
                <div className="space-y-2 pl-10">
                  <p className="text-[11px] font-semibold text-[#64748B]">
                    Suggested questions
                  </p>

                  {SUGGESTED_QUESTIONS.map(
                    (question) => (
                      <button
                        key={question}
                        type="button"
                        onClick={() =>
                          void sendMessage(question)
                        }
                        className="block w-full rounded-[6px] border border-[#EADAD7] bg-white px-3 py-2.5 text-left text-xs font-medium leading-5 text-[#B91C1C] transition-colors hover:border-[#B91C1C] hover:bg-[#FFF0EE]"
                      >
                        {question}
                      </button>
                    )
                  )}
                </div>
              )}

            {/* Conversation Messages */}

            {messages.map((message, index) => {
              const isUser =
                message.role === "user";

              return (
                <div
                  key={index}
                  className={`flex items-start gap-2 ${
                    isUser
                      ? "flex-row-reverse"
                      : ""
                  }`}
                >
                  <div
                    className={`flex size-8 shrink-0 items-center justify-center rounded-full ${
                      isUser
                        ? "bg-[#B91C1C] text-white"
                        : "bg-[#FFF0EE] text-[#B91C1C]"
                    }`}
                  >
                    {isUser ? (
                      <UserRound className="size-4" />
                    ) : (
                      <Bot className="size-4" />
                    )}
                  </div>

                  <div
                    className={`min-w-0 max-w-[86%] rounded-[9px] px-3 py-3 text-xs leading-6 sm:text-sm ${
                      isUser
                        ? "rounded-tr-none bg-[#B91C1C] text-white"
                        : "rounded-tl-none border border-[#EADAD7] bg-white text-[#374151]"
                    }`}
                  >
                    <span className="sr-only">
                      {isUser
                        ? "You: "
                        : "LifeDrop Assistant: "}
                    </span>

                    <MessageContent
                      content={message.content}
                    />
                  </div>
                </div>
              );
            })}

            {/* Loading Indicator */}

            {isLoading && (
              <div
                role="status"
                className="flex items-start gap-2"
              >
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#FFF0EE] text-[#B91C1C]">
                  <Bot className="size-4" />
                </div>

                <div className="flex items-center gap-2 rounded-[8px] border border-[#EADAD7] bg-white px-3 py-3 text-xs text-[#64748B]">
                  <LoaderCircle className="size-4 animate-spin text-[#B91C1C]" />

                  Assistant is thinking...
                </div>
              </div>
            )}

            {/* Error */}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-[6px] border border-[#F1CBC7] bg-[#FFF0EE] p-3 text-xs leading-5 text-[#B91C1C]"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />

                <p>{error}</p>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Message Input */}

          <div className="shrink-0 border-t border-[#EADAD7] bg-white p-3">
            <form
              onSubmit={handleSubmit}
              className="flex items-end gap-2"
            >
              <textarea
                ref={inputRef}
                value={input}
                aria-label="Your message"
                placeholder="Ask about blood donation..."
                rows={2}
                maxLength={MAX_MESSAGE_LENGTH}
                disabled={isLoading}
                onChange={(event) => {
                  setInput(event.target.value);
                  setError("");
                }}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault();

                    void sendMessage(input);
                  }
                }}
                className="min-h-12 min-w-0 flex-1 resize-none rounded-[6px] border border-[#EADAD7] bg-white px-3 py-2.5 text-xs leading-5 text-[#1F2937] outline-none placeholder:text-[#94A3B8] focus:border-[#B91C1C] focus:ring-2 focus:ring-[#B91C1C]/10 disabled:bg-[#F8FAFC] sm:text-sm"
              />

              <button
                type="submit"
                aria-label="Send message"
                disabled={
                  isLoading || !input.trim()
                }
                className="flex size-12 shrink-0 items-center justify-center rounded-[6px] bg-[#B91C1C] text-white transition-colors hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isLoading ? (
                  <LoaderCircle className="size-5 animate-spin" />
                ) : (
                  <Send className="size-5" />
                )}
              </button>
            </form>

            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[10px] text-[#64748B]">
                {input.length}/{MAX_MESSAGE_LENGTH}
              </span>

              <span className="text-[10px] text-[#64748B]">
                Powered by Gemini
              </span>
            </div>

            <p className="mt-2 text-center text-[10px] leading-4 text-[#64748B]">
              General information, not personal
              medical advice. Avoid sharing sensitive
              personal information.
            </p>
          </div>
        </section>
      )}

      {/* Floating Launcher */}

      <button
        ref={launcherRef}
        type="button"
        aria-label={
          isOpen
            ? "Close LifeDrop Assistant"
            : "Open LifeDrop Assistant"
        }
        aria-expanded={isOpen}
        aria-controls={
          isOpen ? panelId : undefined
        }
        onClick={() =>
          setIsOpen((previous) => !previous)
        }
        className="
          group relative flex size-14
          items-center justify-center
          rounded-full bg-[#B91C1C]
          text-white
          shadow-[0_6px_24px_rgba(185,28,28,0.35)]
          transition-all
          hover:bg-[#991B1B]
          focus-visible:outline-2
          focus-visible:outline-offset-4
          focus-visible:outline-[#B91C1C]
          sm:size-16
        "
      >
        {isOpen ? (
          <X className="size-7" />
        ) : (
          <>
            <MessageCircle className="size-7" />

            <span className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full border-2 border-white bg-[#991B1B]">
              <HeartHandshake className="size-3" />
            </span>
          </>
        )}
      </button>
    </div>
  );
}