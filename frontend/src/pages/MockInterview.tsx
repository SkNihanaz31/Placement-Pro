
import { useEffect, useRef, useState } from "react";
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

type SpeechRecognitionResult = {
  transcript: string;
};

type SpeechRecognitionEvent = {
  results: ArrayLike<ArrayLike<SpeechRecognitionResult>>;
};

type SpeechRecognitionInstance = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function MockInterview({ onBack }: MockInterviewProps) {
  const [category, setCategory] = useState("Technical");
  const [difficulty, setDifficulty] = useState("Beginner");
  const [interviewType, setInterviewType] = useState("Text");

  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [evaluation, setEvaluation] = useState("");

  const [history, setHistory] = useState<InterviewRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [started, setStarted] = useState(false);
  const [listening, setListening] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const stopSpeaking = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  const speakQuestion = (text: string) => {
    if (!("speechSynthesis" in window)) {
      setError("Your browser does not support voice output.");
      return;
    }

    stopSpeaking();

    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = "en-IN";
    speech.rate = 0.9;
    speech.pitch = 1;

    window.speechSynthesis.speak(speech);
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      stopSpeaking();
    };
  }, []);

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
    stopListening();
    stopSpeaking();

    try {
      const response = await fetch(
        "https://placement-pro-backend-5zz0.onrender.com//api/mock-interview/question",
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

      if (interviewType === "Voice") {
        speakQuestion(data.question);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  };

  const startListening = () => {
    setError("");

    const browserWindow = window as Window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };

    const SpeechRecognition =
      browserWindow.SpeechRecognition ||
      browserWindow.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError(
        "Voice recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge."
      );
      return;
    }

    try {
      stopSpeaking();

      const recognition = new SpeechRecognition();

      recognition.lang = "en-IN";
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onresult = (event) => {
        let transcript = "";

        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }

        setAnswer(transcript);
      };

      recognition.onerror = (event) => {
        setListening(false);

        if (event.error === "not-allowed") {
          setError(
            "Microphone permission denied. Please allow microphone access."
          );
        } else {
          setError("Voice recognition error: " + event.error);
        }
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setListening(true);
    } catch (err) {
      setListening(false);
      setError(
        err instanceof Error ? err.message : "Unable to start microphone"
      );
    }
  };

  const submitAnswer = async () => {
    if (!answer.trim()) {
      setError("Please enter or speak your answer first.");
      return;
    }

    stopListening();
    stopSpeaking();

    setLoading(true);
    setError("");
    setSaveMessage("");
    setEvaluation("");

    try {
      const response = await fetch(
        "https://placement-pro-backend-5zz0.onrender.com//api/mock-interview/evaluate",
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
          interview_type: interviewType,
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
    stopListening();
    stopSpeaking();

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
          AI Mock Interview 🎤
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

            <label className="block font-semibold mb-3">
              Select Interview Type
            </label>

            <div className="grid grid-cols-2 gap-4 mb-6">

              <button
                onClick={() => {
                  setInterviewType("Text");
                  setError("");
                }}
                className={`p-4 rounded-xl border-2 ${
                  interviewType === "Text"
                    ? "border-blue-600 bg-blue-50"
                    : "border-gray-200"
                }`}
              >
                <div className="text-2xl">💬</div>
                <h3 className="font-bold mt-2">Text Interview</h3>
                <p className="text-sm text-gray-500">
                  Type your answers
                </p>
              </button>

              <button
                onClick={() => {
                  setInterviewType("Voice");
                  setError("");
                }}
                className={`p-4 rounded-xl border-2 ${
                  interviewType === "Voice"
                    ? "border-blue-600 bg-blue-50"
                    : "border-gray-200"
                }`}
              >
                <div className="text-2xl">🎤</div>
                <h3 className="font-bold mt-2">Voice Interview</h3>
                <p className="text-sm text-gray-500">
                  Speak your answers
                </p>
              </button>

            </div>

            {interviewType === "Voice" && (
              <div className="bg-blue-50 p-4 rounded-lg mb-5 text-sm text-blue-800">
                The AI interviewer will speak the question.
                Use your microphone to answer in English.
              </div>
            )}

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
                {interviewType} Interview
              </span>
            </div>

            <h2 className="text-xl font-bold mb-4">
              Interview Question
            </h2>

            <div className="bg-blue-50 p-5 rounded-xl text-slate-800">
              {question}
            </div>

            {interviewType === "Voice" && (
              <button
                onClick={() => speakQuestion(question)}
                className="mt-4 bg-purple-600 hover:bg-purple-700 text-white px-5 py-3 rounded-lg"
              >
                🔊 Listen to Question Again
              </button>
            )}

            <label className="block font-semibold mt-6 mb-2">
              Your Answer
            </label>

            <textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder={
                interviewType === "Voice"
                  ? "Your spoken answer will appear here..."
                  : "Type your answer here..."
              }
              rows={6}
              disabled={!!evaluation || loading}
              className="w-full border rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            {interviewType === "Voice" && !evaluation && (
              <div className="flex flex-wrap gap-3 mt-4">

                <button
                  onClick={startListening}
                  disabled={listening || loading}
                  className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-semibold px-5 py-3 rounded-lg"
                >
                  🎤 {listening ? "Listening..." : "Start Speaking"}
                </button>

                <button
                  onClick={stopListening}
                  disabled={!listening}
                  className="bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white font-semibold px-5 py-3 rounded-lg"
                >
                  ⏹ Stop Speaking
                </button>

              </div>
            )}

            {listening && (
              <p className="text-green-700 mt-3 font-semibold">
                🔴 Microphone is active. Speak your answer now.
              </p>
            )}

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
                disabled={loading || listening}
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
