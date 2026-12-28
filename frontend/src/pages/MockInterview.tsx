
import { useEffect, useState } from "react";
import { supabase } from "../supabase";

type InterviewRecord = {
  id: string;
  category: string;
  difficulty: string;
  question: string;
  answer: string;
  evaluation: string;
  created_at: string;
  interview_type?: string;
};

type MockInterviewProps = {
  onBack: () => void;
};

function MockInterview({ onBack }: MockInterviewProps) {
  const [category, setCategory] = useState("Technical");
  const [difficulty, setDifficulty] = useState("Beginner");

  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [evaluation, setEvaluation] = useState("");

  const [history, setHistory] = useState<InterviewRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [started, setStarted] = useState(false);

  const loadHistory = async () => {
    setHistoryLoading(true);

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError) throw userError;

      if (!userData.user) {
        setHistory([]);
        return;
      }

      const { data, error } = await supabase
        .from("interview_history")
        .select("*")
        .eq("user_id", userData.user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      setHistory(data || []);
    } catch (err) {
      console.error("History loading error:", err);
      setError("Unable to load interview history.");
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const startInterview = async () => {
    setLoading(true);
    setError("");
    setSaveMessage("");
    setQuestion("");
    setAnswer("");
    setEvaluation("");
    setStarted(false);

    try {
      const response = await fetch(
        "https://placement-pro-backend-5zz0.onrender.com/api/mock-interview/question",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            category,
            difficulty
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to generate question");
      }

      setQuestion(data.question);
      setStarted(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async () => {
    if (!answer.trim()) {
      setError("Please enter your answer first.");
      return;
    }

    setLoading(true);
    setError("");
    setSaveMessage("");
    setEvaluation("");

    try {
      const response = await fetch(
        "https://placement-pro-backend-5zz0.onrender.com/api/mock-interview/evaluate",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            category,
            difficulty,
            question,
            answer
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to evaluate answer");
      }

      setEvaluation(data.evaluation);

      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError) throw userError;

      if (!userData.user) {
        throw new Error("Please log in again to save your interview.");
      }

      const { error: saveError } = await supabase
        .from("interview_history")
        .insert({
          user_id: userData.user.id,
          category,
          difficulty,
          interview_type: "Text",
          question,
          answer,
          evaluation: data.evaluation
        });

      if (saveError) throw saveError;

      setSaveMessage("Interview saved successfully!");

      await loadHistory();
    } catch (err) {
      console.error("Interview error:", err);

      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  };

  const resetInterview = () => {
    setStarted(false);
    setQuestion("");
    setAnswer("");
    setEvaluation("");
    setError("");
    setSaveMessage("");
  };

  return (
    <div className="min-h-screen bg-slate-100 p-6">
      <div className="max-w-4xl mx-auto">

        <button
          onClick={onBack}
          className="mb-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-3 rounded-lg"
        >
          ← Back to Dashboard
        </button>

        <h1 className="text-3xl font-bold text-blue-700">
          AI Mock Interview 💼
        </h1>

        <p className="text-gray-600 mt-2">
          Practice interviews and improve your placement skills.
        </p>

        {!started ? (
          <div className="bg-white rounded-2xl shadow p-6 mt-8">

            <h2 className="text-xl font-bold mb-5">
              Configure Your Interview
            </h2>

            <label className="block font-semibold mb-2">
              Select Interview Category
            </label>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full border rounded-lg p-3 mb-5"
            >
              <option>Technical</option>
              <option>HR</option>
              <option>Aptitude</option>
            </select>

            <label className="block font-semibold mb-2">
              Select Difficulty
            </label>

            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full border rounded-lg p-3 mb-5"
            >
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>

            {error && (
              <p className="text-red-600 mb-4">{error}</p>
            )}

            <button
              onClick={startInterview}
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold p-3 rounded-lg"
            >
              {loading ? "Generating Question..." : "Start Mock Interview"}
            </button>

          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow p-6 mt-8">

            <div className="flex justify-between flex-wrap gap-3 mb-6">

              <span className="bg-blue-100 text-blue-700 px-4 py-2 rounded-lg">
                {category}
              </span>

              <span className="bg-purple-100 text-purple-700 px-4 py-2 rounded-lg">
                {difficulty}
              </span>

              <span className="bg-green-100 text-green-700 px-4 py-2 rounded-lg">
                Text Interview
              </span>

            </div>

            <h2 className="text-xl font-bold mb-4">
              Interview Question
            </h2>

            <div className="bg-blue-50 p-5 rounded-xl text-slate-800">
              {question}
            </div>

            <label className="block font-semibold mt-6 mb-2">
              Your Answer
            </label>

            <textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Type your answer here..."
              rows={6}
              disabled={!!evaluation || loading}
              className="w-full border rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            {error && (
              <p className="text-red-600 mt-3">{error}</p>
            )}

            {saveMessage && (
              <p className="text-green-600 mt-3 font-semibold">
                {saveMessage}
              </p>
            )}

            {!evaluation ? (
              <button
                onClick={submitAnswer}
                disabled={loading}
                className="w-full mt-5 bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white font-semibold p-3 rounded-lg"
              >
                {loading ? "Evaluating Answer..." : "Submit Answer"}
              </button>
            ) : (
              <div className="mt-6">

                <h2 className="text-xl font-bold text-green-700 mb-3">
                  AI Evaluation & Feedback
                </h2>

                <div className="bg-green-50 border border-green-200 rounded-xl p-5 whitespace-pre-wrap">
                  {evaluation}
                </div>

                <button
                  onClick={startInterview}
                  disabled={loading}
                  className="w-full mt-5 bg-blue-600 hover:bg-blue-700 text-white font-semibold p-3 rounded-lg"
                >
                  Next Question
                </button>

              </div>
            )}

            <button
              onClick={resetInterview}
              className="w-full mt-3 border border-gray-300 text-gray-700 font-semibold p-3 rounded-lg"
            >
              Back to Interview Settings
            </button>

          </div>
        )}

        <div className="bg-white rounded-2xl shadow p-6 mt-8">

          <h2 className="text-xl font-bold text-slate-800 mb-4">
            📚 Previous Interview History
          </h2>

          {historyLoading ? (
            <p className="text-gray-500">
              Loading interview history...
            </p>
          ) : history.length === 0 ? (
            <p className="text-gray-500">
              No previous interviews found. Start your first interview!
            </p>
          ) : (
            <div className="space-y-4">

              {history.map((item) => (
                <div
                  key={item.id}
                  className="border rounded-xl p-4"
                >

                  <div className="flex flex-wrap gap-2 mb-3">

                    <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-lg text-sm">
                      {item.category}
                    </span>

                    <span className="bg-purple-100 text-purple-700 px-3 py-1 rounded-lg text-sm">
                      {item.difficulty}
                    </span>

                    <span className="bg-green-100 text-green-700 px-3 py-1 rounded-lg text-sm">
                      {item.interview_type || "Text"}
                    </span>

                  </div>

                  <p className="font-semibold">
                    Question: {item.question}
                  </p>

                  <p className="text-gray-600 mt-2">
                    Your Answer: {item.answer}
                  </p>

                  <details className="mt-3">
                    <summary className="text-blue-600 cursor-pointer font-semibold">
                      View AI Feedback
                    </summary>

                    <div className="bg-green-50 rounded-lg p-4 mt-3 whitespace-pre-wrap">
                      {item.evaluation}
                    </div>
                  </details>

                  <p className="text-gray-400 text-xs mt-3">
                    {new Date(item.created_at).toLocaleString()}
                  </p>

                </div>
              ))}

            </div>
          )}

        </div>

      </div>
    </div>
  );
}

export default MockInterview;