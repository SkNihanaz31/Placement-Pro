
import { useEffect, useState } from "react";
import { supabase } from "../supabase";

type Message = {
  role: "user" | "ai";
  text: string;
  sources?: string[];
};

type AIBuddyProps = {
  onBack: () => void;
};

function AIBuddy({ onBack }: AIBuddyProps) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);

  // Load previous chat history
  useEffect(() => {
    const loadChatHistory = async () => {
      try {
        const {
          data: { user },
          error: userError
        } = await supabase.auth.getUser();

        if (userError) throw userError;
        if (!user) throw new Error("Please login first.");

        const { data, error } = await supabase
          .from("chat_history")
          .select("question, answer")
          .eq("user_id", user.id)
          .order("created_at", { ascending: true });

        if (error) throw error;

        if (data) {
          const previousMessages: Message[] = data.flatMap((chat) => [
            { role: "user", text: chat.question },
            { role: "ai", text: chat.answer }
          ]);

          setMessages(previousMessages);
        }
      } catch (error) {
        console.error("Chat history error:", error);
      } finally {
        setHistoryLoading(false);
      }
    };

    loadChatHistory();
  }, []);

  // Send question to backend
  const sendMessage = async () => {
    if (!question.trim() || loading) return;

    const userQuestion = question.trim();

    setMessages((prev) => [
      ...prev,
      { role: "user", text: userQuestion }
    ]);

    setQuestion("");
    setLoading(true);

    try {
      const {
        data: { session },
        error: sessionError
      } = await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      if (!session?.access_token) {
        throw new Error("Please login again.");
      }

      // Connect to Render backend
      const response = await fetch(
        "https://placement-pro-backend-5zz0.onrender.com/api/ask",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`
          },
          body: JSON.stringify({
            question: userQuestion
          })
        }
      );

      // Safely read backend response
      const responseText = await response.text();

      let data: any;

      try {
        data = JSON.parse(responseText);
      } catch {
        console.error("Invalid backend response:", responseText);

        throw new Error(
          `Backend returned an invalid response (HTTP ${response.status}). Check the /api/ask route on Render.`
        );
      }

      if (!response.ok) {
        throw new Error(
          data.error || data.message || "AI request failed."
        );
      }

      if (!data.answer) {
        throw new Error("Gemini returned an empty answer.");
      }

      // Get PDF source filenames
      const sources: string[] = Array.isArray(data.sources)
        ? data.sources
            .map((source: string | { fileName?: string }) =>
              typeof source === "string"
                ? source
                : source.fileName
            )
            .filter((name: string | undefined): name is string =>
              Boolean(name)
            )
        : [];

      // Display AI response
      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          text: data.answer,
          sources
        }
      ]);

      // Save conversation in Supabase
      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error("Please login again.");

      const { error: saveError } = await supabase
        .from("chat_history")
        .insert({
          user_id: user.id,
          question: userQuestion,
          answer: data.answer
        });

      if (saveError) {
        console.error("Chat save error:", saveError);
      }

    } catch (error) {
      console.error("AI Buddy Error:", error);

      const errorMessage =
        error instanceof Error
          ? error.message
          : "Something went wrong.";

      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          text: "Error: " + errorMessage
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-lg overflow-hidden">

        <div className="bg-indigo-700 text-white p-6">
          <button
            onClick={onBack}
            className="mb-4 bg-indigo-600 px-4 py-2 rounded-lg hover:bg-indigo-500"
          >
            ← Back to Dashboard
          </button>

          <h1 className="text-2xl font-bold">
            AI Buddy 🤖
          </h1>

          <p className="mt-2 text-indigo-100">
            Your Personal Placement Preparation Assistant
          </p>
        </div>

        <div
          style={{ height: "450px", overflowY: "auto" }}
          className="p-6 space-y-4"
        >
          {historyLoading && (
            <p className="text-center text-indigo-600">
              Loading your previous chats...
            </p>
          )}

          {!historyLoading && messages.length === 0 && (
            <div className="text-center mt-20">
              <h2 className="text-xl font-semibold text-slate-800">
                Hello! 👋
              </h2>

              <p className="text-slate-500 mt-2">
                Ask me about placements, interviews, aptitude,
                coding or resumes. I can also use your uploaded study PDFs.
              </p>
            </div>
          )}

          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${
                message.role === "user"
                  ? "justify-end"
                  : "justify-start"
              }`}
            >
              <div
                className={`max-w-[85%] rounded-2xl p-4 whitespace-pre-wrap ${
                  message.role === "user"
                    ? "bg-indigo-600 text-white"
                    : "bg-blue-100 text-blue-900 border border-blue-200"
                }`}
              >
                {message.text}

                {message.role === "ai" &&
                  message.sources &&
                  message.sources.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-blue-300">
                      <p className="text-sm font-bold mb-2">
                        📚 PDF Sources:
                      </p>

                      {message.sources.map((source, sourceIndex) => (
                        <p
                          key={sourceIndex}
                          className="text-sm mb-1 break-all"
                        >
                          📄 {source}
                        </p>
                      ))}
                    </div>
                  )}
              </div>
            </div>
          ))}

          {loading && (
            <p className="text-indigo-600">
              AI Buddy is thinking...
            </p>
          )}
        </div>

        <div className="border-t p-4 flex gap-3">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") sendMessage();
            }}
            placeholder="Ask your placement question..."
            className="flex-1 border rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500"
          />

          <button
            onClick={sendMessage}
            disabled={loading || !question.trim()}
            className="bg-indigo-600 text-white px-6 py-3 rounded-xl hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? "Wait..." : "Send"}
          </button>
        </div>

      </div>
    </div>
  );
}

export default AIBuddy;
