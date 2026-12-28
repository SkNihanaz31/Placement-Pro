
import { useEffect, useState } from "react";
import { supabase } from "../supabase";

type CodingPracticeProps = {
  onBack: () => void;
};

type Language = "C" | "C++" | "Java" | "Python";
type Difficulty = "Beginner" | "Intermediate" | "Advanced";

type Question = {
  id: string;
  title: string;
  description: string;
  sampleInput: string;
  sampleOutput: string;
  constraints: string;
  language: Language;
  difficulty: Difficulty;
};

type Progress = {
  question_id: string;
  question_title: string;
  language: Language;
  difficulty: Difficulty;
  score: number;
  is_correct: boolean;
};

type CodingAttempt = {
  id: string;
  question_id: string;
  question_title: string;
  question_description: string;
  language: Language;
  difficulty: Difficulty;
  submitted_code: string;
  custom_input: string;
  actual_output: string;
  expected_output: string;
  is_correct: boolean;
  created_at: string;
};

const API_URL =  "https://placement-pro-backend-5zz0.onrender.com";

export default function CodingPractice({ onBack }: CodingPracticeProps) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [language, setLanguage] = useState<Language>("C");
  const [difficulty, setDifficulty] = useState<Difficulty>("Beginner");

  const [questionIndex, setQuestionIndex] = useState(0);
  const [code, setCode] = useState("");
  const [customInput, setCustomInput] = useState("");
  const [output, setOutput] = useState("");

  const [score, setScore] = useState(0);
  const [completed, setCompleted] = useState<string[]>([]);
  const [progress, setProgress] = useState<Progress[]>([]);

  const [attempts, setAttempts] = useState<CodingAttempt[]>([]);
  const [selectedAttempt, setSelectedAttempt] =
    useState<CodingAttempt | null>(null);

  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [progressError, setProgressError] = useState("");
  const [historyError, setHistoryError] = useState("");

  const [previousQuestions, setPreviousQuestions] = useState<string[]>([]);

  const question = questions[questionIndex];

  // Get logged-in student's access token
  const getAccessToken = async () => {
    const {
      data: { session },
      error
    } = await supabase.auth.getSession();

    if (error) throw error;

    if (!session?.access_token) {
      throw new Error("Please login again.");
    }

    return session.access_token;
  };

  // Load saved coding progress
  const loadProgress = async () => {
    try {
      setProgressError("");

      const token = await getAccessToken();

      const response = await fetch(`${API_URL}/api/coding/progress`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load progress");
      }

      const records: Progress[] = data.progress || [];

      setProgress(records);

      const correctRecords = records.filter(item => item.is_correct);

      setCompleted(correctRecords.map(item => item.question_id));

      setScore(
        correctRecords.reduce((total, item) => total + item.score, 0)
      );
    } catch (err) {
      console.error("Progress Loading Error:", err);

      setProgressError(
        err instanceof Error ? err.message : "Unable to load progress."
      );
    }
  };

  // Load all coding attempts
  const loadAttempts = async () => {
    try {
      setHistoryError("");

      const token = await getAccessToken();

      const response = await fetch(`${API_URL}/api/coding/attempts`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load coding history");
      }

      setAttempts(data.attempts || []);
    } catch (err) {
      console.error("Coding History Error:", err);

      setHistoryError(
        err instanceof Error ? err.message : "Unable to load coding history."
      );
    }
  };

  // Save correct answer in coding progress
  const saveProgress = async (currentQuestion: Question) => {
    try {
      setSaving(true);
      setProgressError("");

      const token = await getAccessToken();

      const response = await fetch(`${API_URL}/api/coding/progress`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          questionId: currentQuestion.id,
          questionTitle: currentQuestion.title,
          language: currentQuestion.language,
          difficulty: currentQuestion.difficulty,
          score: 10,
          isCorrect: true
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to save progress");
      }

      await loadProgress();
      return true;
    } catch (err) {
      console.error("Progress Saving Error:", err);

      setProgressError(
        err instanceof Error ? err.message : "Unable to save progress."
      );

      return false;
    } finally {
      setSaving(false);
    }
  };

  // Save every coding attempt, correct or incorrect
  const saveAttempt = async (
    currentQuestion: Question,
    submittedCode: string,
    usedInput: string,
    actualOutput: string,
    isCorrect: boolean
  ) => {
    const token = await getAccessToken();

    const response = await fetch(`${API_URL}/api/coding/attempt`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        questionId: currentQuestion.id,
        questionTitle: currentQuestion.title,
        questionDescription: currentQuestion.description,
        language: currentQuestion.language,
        difficulty: currentQuestion.difficulty,
        submittedCode,
        customInput: usedInput,
        actualOutput,
        expectedOutput: currentQuestion.sampleOutput,
        isCorrect
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to save coding attempt");
    }

    await loadAttempts();
  };

  // Generate AI coding questions
  const generateQuestions = async (
    selectedLanguage: Language = language,
    selectedDifficulty: Difficulty = difficulty
  ) => {
    setLoading(true);
    setError("");
    setOutput("");
    setQuestions([]);
    setQuestionIndex(0);
    setCode("");
    setCustomInput("");
    setSelectedAttempt(null);

    try {
      const response = await fetch(`${API_URL}/api/coding/questions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          language: selectedLanguage,
          difficulty: selectedDifficulty,
          previousQuestions,
          requestId: `${Date.now()}-${Math.random()}`
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to generate questions");
      }

      if (!Array.isArray(data.questions) || data.questions.length === 0) {
        throw new Error("No questions received from AI");
      }

      setQuestions(data.questions);

      setPreviousQuestions(prev => [
        ...prev,
        ...data.questions.map((q: Question) => q.title)
      ]);
    } catch (err) {
      console.error("Coding Questions Error:", err);

      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  };

  // Change language
  const changeLanguage = (newLanguage: Language) => {
    setLanguage(newLanguage);
    generateQuestions(newLanguage, difficulty);
  };

  // Change difficulty
  const changeDifficulty = (newDifficulty: Difficulty) => {
    setDifficulty(newDifficulty);
    generateQuestions(language, newDifficulty);
  };

  // Change question
  const changeQuestion = (index: number) => {
    setQuestionIndex(index);
    setCode("");
    setCustomInput("");
    setOutput("");
    setSelectedAttempt(null);
  };

  // Normalize output for comparison
  const normalizeOutput = (value: string) => {
    return value
      .replace(/\r\n/g, "\n")
      .trim()
      .split("\n")
      .map(line => line.trim())
      .join("\n");
  };

  // Execute code and save every completed execution
  const runCode = async () => {
    if (!code.trim()) {
      setOutput("Please write your code first.");
      return;
    }

    if (!question) {
      setOutput("Please select a coding question.");
      return;
    }

    setRunning(true);
    setOutput("Compiling and checking your answer...");

    try {
      const usedInput =
        customInput.trim() === ""
          ? question.sampleInput
          : customInput;

      const response = await fetch(`${API_URL}/api/coding/execute`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          language,
          code,
          input: usedInput
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Code execution failed");
      }

      const programOutput = data.output || "";
      const executionError = data.error || "";

      if (data.status !== "success" || data.exitCode !== 0) {
        const failureOutput =
          executionError || programOutput || "Please check your code.";

        setOutput(`Execution Failed!\n\n${failureOutput}`);

        // Save failed execution too
        await saveAttempt(
          question,
          code,
          usedInput,
          failureOutput,
          false
        );

        setOutput(
          `Execution Failed!\n\n${failureOutput}\n\nThis attempt has been saved in your revision history.`
        );

        return;
      }

      const actual = normalizeOutput(programOutput);
      const expected = normalizeOutput(question.sampleOutput || "");

      const isCorrect =
        actual === expected && expected.length > 0;

      // Save correct and incorrect attempts
      await saveAttempt(
        question,
        code,
        usedInput,
        programOutput,
        isCorrect
      );

      if (isCorrect) {
        if (completed.includes(question.id)) {
          setOutput(
            `Correct Answer!\n\nYour Output:\n${programOutput}\n\nYou have already earned points for this question.\n\nAttempt saved successfully.`
          );
          return;
        }

        setOutput(
          `Correct Answer! Congratulations!\n\nYour Output:\n${programOutput}\n\nSaving your 10 points...`
        );

        const saved = await saveProgress(question);

        if (saved) {
          setOutput(
            `Correct Answer! Congratulations!\n\nYour Output:\n${programOutput}\n\n10 points saved successfully in Supabase!\n\nYour attempt is also saved in revision history.`
          );
        } else {
          setOutput(
            `Correct Answer!\n\nYour Output:\n${programOutput}\n\nYour attempt is saved, but progress could not be saved.`
          );
        }
      } else {
        setOutput(
          `Incorrect Answer!\n\nYour Output:\n${programOutput || "(No output)"}\n\nExpected Output:\n${question.sampleOutput || "(No expected output available)"}\n\nYour attempt has been saved in revision history. Please review your logic and try again.`
        );
      }
    } catch (err) {
      console.error("Code Execution or Saving Error:", err);

      setOutput(
        err instanceof Error
          ? err.message
          : "Unable to execute code or save your attempt."
      );
    } finally {
      setRunning(false);
    }
  };

  // Next question
  const nextQuestion = () => {
    if (questionIndex < questions.length - 1) {
      changeQuestion(questionIndex + 1);
    } else {
      setOutput(
        "You have reached the last question. Generate new questions to continue!"
      );
    }
  };

  // Load data when component opens
  useEffect(() => {
    loadProgress();
    loadAttempts();
    generateQuestions("C", "Beginner");
  }, []);

  return (
    <div className="min-h-screen bg-slate-100 p-6">
      <div className="max-w-7xl mx-auto">

        <button
          onClick={onBack}
          className="bg-black text-white px-5 py-3 rounded-lg mb-6"
        >
          ← Back to Dashboard
        </button>

        <div className="flex flex-wrap justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-black">
              Coding Practice 💻
            </h1>
            <p className="text-gray-600 mt-2">
              Practice coding with AI-generated questions.
            </p>
          </div>

          <div className="bg-white rounded-xl shadow p-5">
            <p className="text-gray-500">Your Total Score</p>
            <h2 className="text-3xl font-bold text-black">{score}</h2>
            <p className="text-sm text-gray-500">
              {completed.length} completed questions
            </p>
          </div>
        </div>

        {progressError && (
          <div className="bg-yellow-50 border border-yellow-300 text-yellow-800 p-4 rounded-xl mb-6">
            {progressError}
            <button
              onClick={loadProgress}
              className="underline font-semibold ml-2"
            >
              Retry
            </button>
          </div>
        )}

        <div className="bg-white p-5 rounded-2xl shadow mb-6">
          <h2 className="text-xl font-bold mb-4">
            Choose Your Practice Settings
          </h2>

          <div className="grid md:grid-cols-2 gap-5">
            <div>
              <label className="block font-semibold mb-2">
                Programming Language
              </label>

              <select
                value={language}
                disabled={loading || running}
                onChange={e => changeLanguage(e.target.value as Language)}
                className="w-full border p-3 rounded-lg"
              >
                <option value="C">C Language</option>
                <option value="C++">C++</option>
                <option value="Java">Java</option>
                <option value="Python">Python</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-2">
                Difficulty Level
              </label>

              <select
                value={difficulty}
                disabled={loading || running}
                onChange={e => changeDifficulty(e.target.value as Difficulty)}
                className="w-full border p-3 rounded-lg"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <button
            onClick={() => generateQuestions()}
            disabled={loading || running}
            className="bg-black hover:bg-gray-800 disabled:bg-gray-400 text-white font-bold px-6 py-3 rounded-lg mt-5"
          >
            {loading ? "Generating Questions..." : "✨ Generate New Questions"}
          </button>

          <p className="text-sm text-gray-500 mt-3">
            Gemini AI generates a fresh set of 5 questions for your selected language and difficulty.
          </p>
        </div>

        {loading && (
          <div className="bg-white p-10 rounded-2xl shadow text-center mb-6">
            <div className="text-4xl mb-4">🤖</div>
            <h2 className="text-xl font-bold">
              Gemini AI is generating questions...
            </h2>
            <p className="text-gray-500 mt-2">
              Please wait. Your new coding questions are being prepared.
            </p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-300 text-red-700 p-5 rounded-xl mb-6">
            <h3 className="font-bold">Unable to generate questions</h3>
            <p className="mt-2">{error}</p>

            <button
              onClick={() => generateQuestions()}
              disabled={loading}
              className="bg-red-700 text-white px-4 py-2 rounded-lg mt-4"
            >
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && questions.length > 0 && question && (
          <div className="grid lg:grid-cols-3 gap-6">

            <div className="bg-white p-5 rounded-2xl shadow">
              <h2 className="text-xl font-bold mb-4">
                AI Coding Questions
              </h2>

              {questions.map((q, index) => (
                <button
                  key={q.id}
                  onClick={() => changeQuestion(index)}
                  className={`w-full text-left p-4 rounded-xl mb-3 border ${
                    questionIndex === index
                      ? "border-black bg-gray-100"
                      : "border-gray-200"
                  }`}
                >
                  <p className="font-semibold">
                    {completed.includes(q.id) ? "✅ " : ""}
                    {index + 1}. {q.title}
                  </p>

                  <p className="text-sm text-gray-500 mt-1">
                    {q.difficulty}
                  </p>
                </button>
              ))}
            </div>

            <div className="bg-white p-6 rounded-2xl shadow">
              <span className="text-sm bg-gray-200 px-3 py-1 rounded-full">
                {question.difficulty}
              </span>

              <h2 className="text-2xl font-bold mt-4">
                {question.title}
              </h2>

              <p className="text-gray-600 mt-4 whitespace-pre-wrap">
                {question.description}
              </p>

              <div className="bg-slate-100 p-4 rounded-xl mt-5">
                <h3 className="font-bold mb-2">Sample Input</h3>
                <div className="text-sm font-mono whitespace-pre-wrap">
                  {question.sampleInput}
                </div>
              </div>

              <div className="bg-slate-100 p-4 rounded-xl mt-4">
                <h3 className="font-bold mb-2">Expected Output</h3>
                <div className="text-sm font-mono whitespace-pre-wrap">
                  {question.sampleOutput}
                </div>
              </div>

              <div className="bg-slate-100 p-4 rounded-xl mt-4">
                <h3 className="font-bold mb-2">Constraints</h3>
                <p className="text-sm">{question.constraints}</p>
              </div>

              <button
                onClick={nextQuestion}
                disabled={questionIndex === questions.length - 1}
                className="bg-black disabled:bg-gray-400 text-white px-5 py-3 rounded-lg mt-6"
              >
                Next Question →
              </button>
            </div>

            <div className="bg-white p-5 rounded-2xl shadow">
              <h2 className="text-xl font-bold mb-4">Code Editor</h2>

              <div className="text-sm text-gray-500 mb-3">
                Selected Language: {language}
              </div>

              <textarea
                value={code}
                onChange={e => setCode(e.target.value)}
                spellCheck={false}
                placeholder="Write your solution here..."
                className="w-full h-72 bg-slate-950 text-green-400 p-4 rounded-xl font-mono text-sm"
              />

              <h3 className="font-bold mt-4 mb-2">
                Custom Input (stdin)
              </h3>

              <textarea
                value={customInput}
                onChange={e => setCustomInput(e.target.value)}
                placeholder="Enter input for your program here..."
                className="w-full h-24 bg-slate-100 border p-3 rounded-lg font-mono text-sm"
              />

              <button
                onClick={runCode}
                disabled={running || loading || saving}
                className="w-full bg-green-700 hover:bg-green-800 disabled:bg-gray-400 text-white font-bold p-3 rounded-lg mt-4"
              >
                {running ? "⏳ Running Code..." : saving ? "Saving Progress..." : "▶ Run Code"}
              </button>

              {output && (
                <div className="bg-slate-100 p-4 rounded-xl mt-4">
                  <h3 className="font-bold mb-2">
                    Execution Result
                  </h3>

                  <div className="text-sm font-mono whitespace-pre-wrap">
                    {output}
                  </div>
                </div>
              )}

              <p className="text-xs text-gray-500 mt-4">
                Your code is compiled and executed using the Placement Pro backend compiler.
              </p>
            </div>

          </div>
        )}

        {/* SAVED CODING PROGRESS */}
        <div className="bg-white p-5 rounded-2xl shadow mt-6">
          <h2 className="text-xl font-bold mb-3">
            Saved Coding Progress
          </h2>

          {progress.length === 0 ? (
            <p className="text-gray-500">
              No saved coding progress yet. Solve a question correctly to earn points.
            </p>
          ) : (
            <div className="space-y-3">
              {progress.map((item, index) => (
                <div
                  key={item.question_id}
                  className="flex flex-wrap justify-between gap-2 border-b pb-3"
                >
                  <div>
                    <p className="font-semibold">
                      {index + 1}. {item.question_title}
                    </p>
                    <p className="text-sm text-gray-500">
                      {item.language} · {item.difficulty}
                    </p>
                  </div>

                  <p className="font-bold text-green-700">
                    {item.is_correct ? `+${item.score} points` : "Not completed"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* CODING ATTEMPT REVISION HISTORY */}
        <div className="bg-white p-5 rounded-2xl shadow mt-6">
          <div className="flex flex-wrap justify-between gap-3 mb-4">
            <div>
              <h2 className="text-xl font-bold">
                Coding Attempt History 📚
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Revise your previous coding submissions.
              </p>
            </div>

            <button
              onClick={loadAttempts}
              className="bg-black text-white px-4 py-2 rounded-lg"
            >
              Refresh History
            </button>
          </div>

          {historyError && (
            <p className="text-red-600 mb-3">{historyError}</p>
          )}

          {attempts.length === 0 ? (
            <p className="text-gray-500">
              No coding attempts saved yet. Run your first program to see it here.
            </p>
          ) : (
            <div className="space-y-4">
              {attempts.map((attempt, index) => (
                <div
                  key={attempt.id}
                  className="border rounded-xl p-4"
                >
                  <div className="flex flex-wrap justify-between gap-3">
                    <div>
                      <h3 className="font-bold">
                        {index + 1}. {attempt.question_title}
                      </h3>

                      <p className="text-sm text-gray-500 mt-1">
                        {attempt.language} · {attempt.difficulty}
                      </p>

                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(attempt.created_at).toLocaleString()}
                      </p>
                    </div>

                    <span
                      className={`font-bold ${
                        attempt.is_correct
                          ? "text-green-700"
                          : "text-red-600"
                      }`}
                    >
                      {attempt.is_correct ? "✓ Correct" : "✗ Incorrect"}
                    </span>
                  </div>

                  <button
                    onClick={() =>
                      setSelectedAttempt(
                        selectedAttempt?.id === attempt.id
                          ? null
                          : attempt
                      )
                    }
                    className="bg-blue-700 text-white px-4 py-2 rounded-lg mt-3"
                  >
                    {selectedAttempt?.id === attempt.id
                      ? "Hide Revision"
                      : "View Revision"}
                  </button>

                  {selectedAttempt?.id === attempt.id && (
                    <div className="mt-4 space-y-3">
                      <div>
                        <h4 className="font-bold mb-2">
                          Question
                        </h4>
                        <p className="text-sm whitespace-pre-wrap text-gray-700">
                          {attempt.question_description || attempt.question_title}
                        </p>
                      </div>

                      <div>
                        <h4 className="font-bold mb-2">
                          Your Submitted Code
                        </h4>
                        <pre className="bg-slate-950 text-green-400 p-4 rounded-xl text-sm whitespace-pre-wrap overflow-x-auto">
                          {attempt.submitted_code}
                        </pre>
                      </div>

                      <div>
                        <h4 className="font-bold mb-2">
                          Your Input
                        </h4>
                        <pre className="bg-slate-100 p-3 rounded-lg text-sm whitespace-pre-wrap">
                          {attempt.custom_input || "(No input)"}
                        </pre>
                      </div>

                      <div>
                        <h4 className="font-bold mb-2">
                          Actual Output
                        </h4>
                        <pre className="bg-slate-100 p-3 rounded-lg text-sm whitespace-pre-wrap">
                          {attempt.actual_output || "(No output)"}
                        </pre>
                      </div>

                      <div>
                        <h4 className="font-bold mb-2">
                          Expected Output
                        </h4>
                        <pre className="bg-slate-100 p-3 rounded-lg text-sm whitespace-pre-wrap">
                          {attempt.expected_output || "(No expected output)"}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
