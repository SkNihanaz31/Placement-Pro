
import { useEffect, useState } from "react";
import { supabase } from "../supabase";

type HistoryItem = {
  id: string;
  module: string;
  title: string;
  date: string;
  details: Record<string, any>;
};

type Props = {
  onBack: () => void;
};

function HistoryRevision({ onBack }: Props) {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedModule, setSelectedModule] = useState("All");
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    setLoading(true);
    setError("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        throw new Error("Please login to view your revision history.");
      }

      const userId = authData.user.id;

      const [
        aptitudeResult,
        interviewResult,
        chatResult,
        codingResult,
      ] = await Promise.all([
        supabase
          .from("aptitude_history")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false }),

        supabase
          .from("interview_history")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false }),

        supabase
          .from("chat_history")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false }),

        supabase
          .from("coding_attempt_history")
          .select("*")
          .eq("student_id", userId)
          .order("created_at", { ascending: false }),
      ]);

      const results = [
        aptitudeResult,
        interviewResult,
        chatResult,
        codingResult,
      ];

      const failed = results.find((result) => result.error);

      if (failed?.error) {
        throw new Error(failed.error.message);
      }

      const aptitudeItems: HistoryItem[] = (aptitudeResult.data || []).map(
        (item) => ({
          id: `aptitude-${item.id}`,
          module: "Aptitude",
          title: `${item.category} - ${item.difficulty || "Practice"}`,
          date: item.created_at,
          details: item,
        })
      );

      const interviewItems: HistoryItem[] = (interviewResult.data || []).map(
        (item) => ({
          id: `interview-${item.id}`,
          module: "Mock Interview",
          title: `${item.category} - ${item.interview_type}`,
          date: item.created_at,
          details: item,
        })
      );

      const chatItems: HistoryItem[] = (chatResult.data || []).map(
        (item) => ({
          id: `chat-${item.id}`,
          module: "AI Buddy",
          title: item.question,
          date: item.created_at,
          details: item,
        })
      );

      const codingItems: HistoryItem[] = (codingResult.data || []).map(
        (item) => ({
          id: `coding-${item.id}`,
          module: "Coding Practice",
          title: item.question_title || item.question_id,
          date: item.created_at,
          details: item,
        })
      );

      const combined = [
        ...aptitudeItems,
        ...interviewItems,
        ...chatItems,
        ...codingItems,
      ].sort(
        (a, b) =>
          new Date(b.date).getTime() - new Date(a.date).getTime()
      );

      setHistory(combined);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load history."
      );
    } finally {
      setLoading(false);
    }
  };

  const filteredHistory =
    selectedModule === "All"
      ? history
      : history.filter((item) => item.module === selectedModule);

  const formatDate = (date: string) => {
    if (!date) return "Date unavailable";
    return new Date(date).toLocaleString();
  };

  const renderDetails = (item: HistoryItem) => {
    const data = item.details;

    if (item.module === "Aptitude") {
      return (
        <div className="space-y-3">
          <p>
            <strong>Score:</strong> {data.correct_answers}/
            {data.total_questions} ({data.score_percentage}%)
          </p>
          {(data.questions || []).map((question: any, index: number) => (
            <div key={index} className="bg-slate-50 p-4 rounded-xl">
              <p className="font-semibold">
                {index + 1}. {question.question || question.text || question}
              </p>
              <p className="mt-2 text-sm">
                Your answer:{" "}
                {JSON.stringify(data.selected_answers?.[index] ?? "Not available")}
              </p>
              <p className="text-sm text-green-700">
                Correct answer:{" "}
                {JSON.stringify(data.correct_answers_detail?.[index] ?? "Not available")}
              </p>
              <p className="text-sm text-slate-600 mt-1">
                Explanation:{" "}
                {data.explanations?.[index] ?? "Not available"}
              </p>
            </div>
          ))}
        </div>
      );
    }

    if (item.module === "Mock Interview") {
      return (
        <div className="space-y-3">
          <p><strong>Question:</strong> {data.question}</p>
          <p><strong>Your Answer:</strong> {data.answer}</p>
          <div className="bg-blue-50 p-4 rounded-xl">
            <strong>AI Evaluation & Feedback</strong>
            <p className="whitespace-pre-wrap mt-2">{data.evaluation}</p>
          </div>
        </div>
      );
    }

    if (item.module === "AI Buddy") {
      return (
        <div className="space-y-3">
          <p><strong>Your Question:</strong> {data.question}</p>
          <div className="bg-purple-50 p-4 rounded-xl">
            <strong>AI Buddy Answer</strong>
            <p className="whitespace-pre-wrap mt-2">{data.answer}</p>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        <p><strong>Description:</strong> {data.question_description}</p>
        <p><strong>Language:</strong> {data.language}</p>
        <p><strong>Difficulty:</strong> {data.difficulty}</p>
        <p><strong>Result:</strong> {data.is_correct ? "Correct" : "Incorrect"}</p>

        <div>
          <strong>Your Submitted Code</strong>
          <pre className="bg-slate-900 text-white p-4 rounded-xl overflow-x-auto mt-2">
            {data.submitted_code}
          </pre>
        </div>

        <p><strong>Custom Input:</strong> {data.custom_input || "None"}</p>
        <p><strong>Actual Output:</strong> {data.actual_output || "None"}</p>
        <p><strong>Expected Output:</strong> {data.expected_output || "None"}</p>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-100 p-5 md:p-8">
      <div className="max-w-6xl mx-auto">
        <button
          onClick={onBack}
          className="mb-6 bg-white px-5 py-2 rounded-xl shadow-sm hover:bg-slate-50"
        >
          ← Back to Dashboard
        </button>

        <div className="bg-gradient-to-r from-blue-700 to-indigo-700 text-white p-7 rounded-2xl mb-7">
          <h1 className="text-3xl font-bold">History & Revision</h1>
          <p className="mt-2 text-blue-100">
            Review your previous practice, answers, code and AI feedback.
          </p>
          <p className="mt-4 text-2xl font-bold">{history.length}</p>
          <p className="text-sm text-blue-100">Total saved activities</p>
        </div>

        <div className="flex flex-wrap gap-3 mb-6">
          {["All", "Coding Practice", "Aptitude", "Mock Interview", "AI Buddy"].map(
            (module) => (
              <button
                key={module}
                onClick={() => setSelectedModule(module)}
                className={`px-4 py-2 rounded-xl font-medium ${
                  selectedModule === module
                    ? "bg-blue-600 text-white"
                    : "bg-white text-slate-700 hover:bg-blue-50"
                }`}
              >
                {module}
              </button>
            )
          )}
        </div>

        {loading ? (
          <div className="bg-white p-8 rounded-2xl text-center">
            Loading your revision history...
          </div>
        ) : error ? (
          <div className="bg-red-50 text-red-700 p-5 rounded-xl">
            {error}
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="bg-white p-10 rounded-2xl text-center">
            <div className="text-5xl mb-3">📚</div>
            <h2 className="text-xl font-bold">No history found</h2>
            <p className="text-slate-500 mt-2">
              Your saved activities will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredHistory.map((item) => (
              <div key={item.id} className="bg-white p-5 rounded-2xl shadow-sm">
                <div className="flex flex-wrap justify-between items-center gap-3">
                  <div>
                    <span className="text-sm font-semibold text-blue-600">
                      {item.module}
                    </span>
                    <h3 className="font-bold text-slate-800 mt-1">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-500 mt-1">
                      {formatDate(item.date)}
                    </p>
                  </div>

                  <button
                    onClick={() =>
                      setExpandedId(expandedId === item.id ? null : item.id)
                    }
                    className="bg-blue-50 text-blue-700 px-4 py-2 rounded-xl font-semibold"
                  >
                    {expandedId === item.id ? "Hide Revision" : "View Revision"}
                  </button>
                </div>

                {expandedId === item.id && (
                  <div className="border-t mt-5 pt-5 text-slate-700 space-y-3">
                    {renderDetails(item)}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default HistoryRevision;
