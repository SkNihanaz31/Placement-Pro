
import { useEffect, useState } from "react";
import { supabase } from "../supabase";

type Question = {
  question: string;
  options: string[];
  answer: string;
  explanation: string;
};

type HistoryItem = {
  id: string;
  category: string;
  difficulty: string | null;
  total_questions: number;
  correct_answers: number;
  score_percentage: number;
  questions: Question[] | null;
  selected_answers: Record<string, string> | null;
  correct_answers_detail: string[] | null;
  explanations: string[] | null;
  created_at: string;
};

type AptitudeProps = {
  onBack: () => void;
};

const API_URL = "https://placement-pro-backend-5zz0.onrender.com";

export default function Aptitude({ onBack }: AptitudeProps) {
  const [category, setCategory] = useState("Quantitative");
  const [difficulty, setDifficulty] = useState("Beginner");

  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] =
    useState<Record<number, string>>({});

  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const [saving, setSaving] = useState(false);
  const [viewHistory, setViewHistory] = useState<HistoryItem | null>(null);

  async function loadHistory() {
    const { data: userData } = await supabase.auth.getUser();

    if (!userData.user) return;

    const { data, error } = await supabase
      .from("aptitude_history")
      .select("*")
      .eq("user_id", userData.user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("History loading error:", error);
      return;
    }

    setHistory((data || []) as HistoryItem[]);
  }

  useEffect(() => {
    loadHistory();
  }, []);

  async function startTest() {
    setLoading(true);
    setError("");
    setQuestions([]);
    setSelectedAnswers({});
    setCurrentIndex(0);
    setSubmitted(false);
    setViewHistory(null);

    try {
     
const response = await fetch(
  `${API_URL}/api/aptitude/questions`,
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

const responseText = await response.text();

console.log("Aptitude API Status:", response.status);
console.log("Aptitude API Response:", responseText);

let data;

try {
  data = JSON.parse(responseText);
} catch {
  throw new Error(
    `Backend returned HTML instead of JSON. Status: ${response.status}. Check API URL and backend route.`
  );
}

if (!response.ok) {
  throw new Error(data.error || "Question generation failed");
}

if (!Array.isArray(data.questions) || data.questions.length !== 5) {
  throw new Error("AI did not return 5 valid questions.");
}

setQuestions(data.questions);


      if (!response.ok) {
        throw new Error(data.error || "Question generation failed");
      }

      if (!Array.isArray(data.questions) || data.questions.length !== 5) {
        throw new Error("AI did not return 5 valid questions.");
      }

      setQuestions(data.questions);
    } catch (err) {
      console.error("Aptitude Error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate questions. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function selectAnswer(option: string) {
    if (submitted) return;

    setSelectedAnswers((previous) => ({
      ...previous,
      [currentIndex]: option
    }));
  }

  const correctAnswers = questions.filter(
    (question, index) =>
      selectedAnswers[index] === question.answer
  ).length;

  const percentage =
    questions.length > 0
      ? Math.round((correctAnswers / questions.length) * 100)
      : 0;

  async function submitTest() {
    if (saving || submitted) return;

    setSaving(true);
    setError("");

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user) {
        setError("Please login again to save your test result.");
        return;
      }

      const correctAnswersDetail = questions.map(
        (question) => question.answer
      );

      const explanations = questions.map(
        (question) => question.explanation
      );

      const { error: saveError } = await supabase
        .from("aptitude_history")
        .insert({
          user_id: userData.user.id,
          category,
          difficulty,
          total_questions: questions.length,
          correct_answers: correctAnswers,
          score_percentage: percentage,
          questions,
          selected_answers: Object.fromEntries(
            Object.entries(selectedAnswers).map(([key, value]) => [
              key,
              value
            ])
          ),
          correct_answers_detail: correctAnswersDetail,
          explanations
        });

      if (saveError) {
        console.error("Supabase Save Error:", saveError);
        setError("Your score could not be saved. Please try again.");
        return;
      }

      setSubmitted(true);
      await loadHistory();
    } catch (err) {
      console.error("Submit Error:", err);
      setError("Something went wrong while saving your result.");
    } finally {
      setSaving(false);
    }
  }

  function tryAgain() {
    setQuestions([]);
    setCurrentIndex(0);
    setSelectedAnswers({});
    setSubmitted(false);
    setError("");
    setViewHistory(null);
  }

  const currentQuestion = questions[currentIndex];

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-5xl mx-auto">

        <button
          onClick={onBack}
          className="flex items-center gap-2 text-blue-400 hover:text-blue-300 mb-6 font-semibold transition"
        >
          <span className="text-2xl">←</span>
          Back to Dashboard
        </button>

        <h1 className="text-3xl font-bold mb-2">
          AI Aptitude Preparation
        </h1>

        <p className="text-slate-400 mb-8">
          Practice placement aptitude questions generated by Gemini AI.
        </p>

        {questions.length === 0 && !viewHistory && (
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 mb-8">
            <h2 className="text-xl font-semibold mb-5">
              Start Your Aptitude Test
            </h2>

            <label className="block mb-2 text-slate-300">
              Select Category
            </label>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full p-3 mb-5 rounded-lg bg-slate-800 border border-slate-600 text-white"
            >
              <option value="Quantitative">Quantitative Aptitude</option>
              <option value="Reasoning">Logical Reasoning</option>
              <option value="Verbal">Verbal Ability</option>
            </select>

            <label className="block mb-2 text-slate-300">
              Select Difficulty
            </label>

            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full p-3 mb-6 rounded-lg bg-slate-800 border border-slate-600 text-white"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>

            <button
              onClick={startTest}
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 p-3 rounded-lg font-semibold"
            >
              {loading ? "Generating Questions..." : "Generate AI Questions"}
            </button>

            {loading && (
              <p className="text-center text-blue-300 mt-4">
                Gemini AI is preparing your questions. Please wait...
              </p>
            )}
          </div>
        )}

        {error && (
          <div className="bg-red-950 border border-red-700 text-red-300 p-4 rounded-lg mb-6">
            {error}
          </div>
        )}

        {questions.length > 0 && !submitted && currentQuestion && (
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 mb-8">
            <div className="flex justify-between mb-5 gap-3">
              <span className="text-blue-300">
                {category} - {difficulty}
              </span>

              <span className="text-slate-300">
                Question {currentIndex + 1} / {questions.length}
              </span>
            </div>

            <div className="w-full bg-slate-700 h-2 rounded-full mb-7">
              <div
                className="bg-blue-500 h-2 rounded-full"
                style={{
                  width: `${((currentIndex + 1) / questions.length) * 100}%`
                }}
              />
            </div>

            <h2 className="text-xl font-semibold mb-6">
              {currentQuestion.question}
            </h2>

            <div className="space-y-3">
              {currentQuestion.options.map((option, index) => (
                <button
                  key={index}
                  onClick={() => selectAnswer(option)}
                  className={`w-full text-left p-4 rounded-lg border transition ${
                    selectedAnswers[currentIndex] === option
                      ? "bg-blue-700 border-blue-400"
                      : "bg-slate-800 border-slate-600 hover:border-blue-400"
                  }`}
                >
                  {String.fromCharCode(65 + index)}. {option}
                </button>
              ))}
            </div>

            <div className="flex justify-between mt-8 gap-3">
              <button
                onClick={() =>
                  setCurrentIndex((previous) => previous - 1)
                }
                disabled={currentIndex === 0}
                className="px-5 py-3 rounded-lg bg-slate-700 disabled:opacity-40"
              >
                Previous
              </button>

              {currentIndex < questions.length - 1 ? (
                <button
                  onClick={() =>
                    setCurrentIndex((previous) => previous + 1)
                  }
                  disabled={!selectedAnswers[currentIndex]}
                  className="px-5 py-3 rounded-lg bg-blue-600 disabled:opacity-40"
                >
                  Next
                </button>
              ) : (
                <button
                  onClick={submitTest}
                  disabled={
                    Object.keys(selectedAnswers).length !== questions.length ||
                    saving
                  }
                  className="px-5 py-3 rounded-lg bg-green-600 disabled:opacity-40"
                >
                  {saving ? "Saving Result..." : "Submit Test"}
                </button>
              )}
            </div>

            <p className="text-slate-400 text-sm mt-5">
              Answer all 5 questions before submitting your test.
            </p>
          </div>
        )}

        {submitted && (
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 mb-8">
            <h2 className="text-2xl font-bold mb-5">
              Your Test Result
            </h2>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-slate-800 p-5 rounded-xl">
                <p className="text-slate-400">Correct Answers</p>
                <h3 className="text-3xl font-bold text-green-400">
                  {correctAnswers}/{questions.length}
                </h3>
              </div>

              <div className="bg-slate-800 p-5 rounded-xl">
                <p className="text-slate-400">Your Score</p>
                <h3 className="text-3xl font-bold text-blue-400">
                  {percentage}%
                </h3>
              </div>
            </div>

            <h3 className="text-xl font-semibold mb-4">
              Answer Review
            </h3>

            <div className="space-y-5">
              {questions.map((question, index) => {
                const isCorrect =
                  selectedAnswers[index] === question.answer;

                return (
                  <div key={index} className="bg-slate-800 p-4 rounded-xl">
                    <p className="font-semibold mb-3">
                      {index + 1}. {question.question}
                    </p>

                    <p className={isCorrect ? "text-green-400" : "text-red-400"}>
                      Your answer: {selectedAnswers[index] || "Not answered"}
                    </p>

                    <p className="text-green-400 mt-2">
                      Correct answer: {question.answer}
                    </p>

                    <p className="text-slate-300 mt-3">
                      Explanation: {question.explanation}
                    </p>
                  </div>
                );
              })}
            </div>

            <button
              onClick={tryAgain}
              className="w-full mt-7 bg-blue-600 hover:bg-blue-700 p-3 rounded-lg font-semibold"
            >
              Start Another Test
            </button>
          </div>
        )}

        {viewHistory && (
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 mb-8">
            <h2 className="text-xl font-bold mb-4">
              Previous Test Revision
            </h2>

            <p className="text-blue-300 mb-4">
              {viewHistory.category} - {viewHistory.difficulty || "Difficulty unavailable"}
            </p>

            {viewHistory.questions?.map((question, index) => (
              <div key={index} className="bg-slate-800 p-4 rounded-xl mb-4">
                <p className="font-semibold mb-3">
                  {index + 1}. {question.question}
                </p>

                {question.options.map((option, optionIndex) => (
                  <p key={optionIndex} className="text-slate-300 mb-1">
                    {String.fromCharCode(65 + optionIndex)}. {option}
                  </p>
                ))}

                <p className="text-blue-300 mt-3">
                  Your answer: {viewHistory.selected_answers?.[String(index)] || "Not answered"}
                </p>

                <p className="text-green-400 mt-2">
                  Correct answer: {question.answer}
                </p>

                <p className="text-slate-300 mt-2">
                  Explanation: {question.explanation}
                </p>
              </div>
            ))}

            {!viewHistory.questions?.length && (
              <p className="text-slate-400">
                Full revision details are not available for this older test.
              </p>
            )}

            <button
              onClick={() => setViewHistory(null)}
              className="w-full mt-4 bg-blue-600 p-3 rounded-lg font-semibold"
            >
              Back to History
            </button>
          </div>
        )}

        <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-5">
            My Aptitude Test History
          </h2>

          {history.length === 0 ? (
            <p className="text-slate-400">
              No test history available. Complete your first test!
            </p>
          ) : (
            <div className="space-y-3">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="bg-slate-800 rounded-lg p-4 flex flex-wrap justify-between items-center gap-3"
                >
                  <div>
                    <p className="font-semibold">{item.category}</p>

                    <p className="text-sm text-slate-400">
                      {item.difficulty || "Older test"}
                    </p>

                    <p className="text-sm text-slate-400">
                      {new Date(item.created_at).toLocaleString()}
                    </p>

                    <p className="text-sm text-slate-400">
                      {item.correct_answers}/{item.total_questions} correct
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="text-2xl font-bold text-blue-400">
                      {Number(item.score_percentage)}%
                    </span>

                    <button
                      onClick={() => setViewHistory(item)}
                      className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg"
                    >
                      Revise
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
