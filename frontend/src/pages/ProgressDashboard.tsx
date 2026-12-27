
import { useEffect, useState } from "react";
import { supabase } from "../supabase";

type ProgressData = {
  aptitudeTests: number;
  aptitudeAverage: number;
  codingAttempts: number;
  codingSolved: number;
  codingAccuracy: number;
  interviews: number;
  totalQuestions: number;
  weeklyActivity: number[];
};

function ProgressDashboard({ onBack }: { onBack: () => void }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [progress, setProgress] = useState<ProgressData>({
    aptitudeTests: 0,
    aptitudeAverage: 0,
    codingAttempts: 0,
    codingSolved: 0,
    codingAccuracy: 0,
    interviews: 0,
    totalQuestions: 0,
    weeklyActivity: [0, 0, 0, 0, 0, 0, 0],
  });

  useEffect(() => {
    const loadProgress = async () => {
      setLoading(true);
      setError("");

      try {
        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError) throw authError;

        const user = authData.user;
        if (!user) throw new Error("Please login again.");

        const [aptitudeResult, codingResult, interviewResult] =
          await Promise.all([
            supabase
              .from("aptitude_history")
              .select("total_questions, score_percentage, created_at")
              .eq("user_id", user.id),

            supabase
              .from("coding_attempt_history")
              .select("is_correct, created_at")
              .eq("student_id", user.id),

            supabase
              .from("interview_history")
              .select("created_at")
              .eq("user_id", user.id),
          ]);

        if (aptitudeResult.error) throw aptitudeResult.error;
        if (codingResult.error) throw codingResult.error;
        if (interviewResult.error) throw interviewResult.error;

        const aptitude = aptitudeResult.data || [];
        const coding = codingResult.data || [];
        const interviews = interviewResult.data || [];

        const aptitudeAverage =
          aptitude.length > 0
            ? aptitude.reduce(
                (sum, item) =>
                  sum + Number(item.score_percentage || 0),
                0
              ) / aptitude.length
            : 0;

        const codingSolved = coding.filter(
          (item) => item.is_correct === true
        ).length;

        const codingAccuracy =
          coding.length > 0
            ? (codingSolved / coding.length) * 100
            : 0;

        const aptitudeQuestions = aptitude.reduce(
          (sum, item) =>
            sum + Number(item.total_questions || 0),
          0
        );

        const weeklyActivity = Array(7).fill(0);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const allDates = [
          ...aptitude.map((item) => item.created_at),
          ...coding.map((item) => item.created_at),
          ...interviews.map((item) => item.created_at),
        ];

        allDates.forEach((date) => {
          const activityDate = new Date(date);
          activityDate.setHours(0, 0, 0, 0);

          const difference = Math.floor(
            (today.getTime() - activityDate.getTime()) /
              (1000 * 60 * 60 * 24)
          );

          if (difference >= 0 && difference < 7) {
            weeklyActivity[6 - difference]++;
          }
        });

        setProgress({
          aptitudeTests: aptitude.length,
          aptitudeAverage: Math.round(aptitudeAverage),
          codingAttempts: coding.length,
          codingSolved,
          codingAccuracy: Math.round(codingAccuracy),
          interviews: interviews.length,
          totalQuestions: aptitudeQuestions + coding.length,
          weeklyActivity,
        });
      } catch (err) {
        console.error("Progress loading error:", err);
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load progress."
        );
      } finally {
        setLoading(false);
      }
    };

    loadProgress();
  }, []);

  // Overall Preparation Score
  const scoreModules = [
    ...(progress.aptitudeTests > 0
      ? [progress.aptitudeAverage]
      : []),
    ...(progress.codingAttempts > 0
      ? [progress.codingAccuracy]
      : []),
    ...(progress.interviews > 0 ? [100] : []),
  ];

  const overallScore =
    scoreModules.length > 0
      ? Math.round(
          scoreModules.reduce((sum, score) => sum + score, 0) /
            scoreModules.length
        )
      : 0;

  const cards = [
    {
      title: "Aptitude Tests",
      value: progress.aptitudeTests,
      icon: "🧠",
      color: "bg-blue-100",
    },
    {
      title: "Aptitude Average",
      value: `${progress.aptitudeAverage}%`,
      icon: "📊",
      color: "bg-green-100",
    },
    {
      title: "Coding Attempts",
      value: progress.codingAttempts,
      icon: "💻",
      color: "bg-orange-100",
    },
    {
      title: "Coding Accuracy",
      value: `${progress.codingAccuracy}%`,
      icon: "🎯",
      color: "bg-purple-100",
    },
    {
      title: "Mock Interviews",
      value: progress.interviews,
      icon: "🎤",
      color: "bg-pink-100",
    },
    {
      title: "Practice Questions",
      value: progress.totalQuestions,
      icon: "📝",
      color: "bg-yellow-100",
    },
  ];

  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const maxActivity = Math.max(...progress.weeklyActivity, 1);

  return (
    <div className="min-h-screen bg-slate-100 p-5 md:p-8">
      <div className="max-w-6xl mx-auto">

        <button
          onClick={onBack}
          className="mb-6 bg-white px-5 py-2 rounded-lg shadow-sm text-blue-700 font-semibold"
        >
          ← Back to Dashboard
        </button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800">
            My Progress Dashboard 📊
          </h1>
          <p className="text-slate-500 mt-2">
            Track your placement preparation and performance.
          </p>
        </div>

        {loading ? (
          <div className="bg-white p-10 rounded-2xl text-center">
            Loading your progress...
          </div>
        ) : error ? (
          <div className="bg-red-50 text-red-700 p-5 rounded-xl">
            {error}
          </div>
        ) : (
          <>
            {/* Overall Preparation Score */}
            <div className="bg-white p-7 rounded-3xl shadow-sm mb-8">
              <div className="flex flex-col md:flex-row items-center gap-8">

                <div>
                  <h2 className="text-2xl font-bold text-slate-800">
                    Overall Preparation Score
                  </h2>

                  <p className="text-slate-500 mt-2">
                    Your combined placement preparation performance.
                  </p>

                  <p className="text-sm text-slate-500 mt-4">
                    Based on completed Aptitude, Coding and Mock Interview modules.
                  </p>
                </div>

                <div className="shrink-0">
                  <div
                    className="w-44 h-44 rounded-full flex items-center justify-center"
                    style={{
                      background: `conic-gradient(#4f46e5 ${overallScore * 3.6}deg, #e2e8f0 0deg)`,
                    }}
                  >
                    <div className="w-36 h-36 bg-white rounded-full flex flex-col items-center justify-center">
                      <span className="text-4xl font-bold text-indigo-700">
                        {overallScore}%
                      </span>
                      <span className="text-sm text-slate-500">
                        Overall Score
                      </span>
                    </div>
                  </div>
                </div>

              </div>

              <p className="mt-5 text-sm text-slate-500">
                {scoreModules.length === 0
                  ? "Complete a practice activity to calculate your score."
                  : overallScore >= 80
                  ? "Excellent preparation! Keep up the good work. 🌟"
                  : overallScore >= 60
                  ? "Good progress! Continue practising. 👍"
                  : "Keep learning and practising to improve your score. 💪"}
              </p>
            </div>

            {/* Statistics Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {cards.map((card) => (
                <div
                  key={card.title}
                  className="bg-white p-6 rounded-2xl shadow-sm"
                >
                  <div className={`${card.color} w-14 h-14 rounded-xl flex items-center justify-center text-3xl`}>
                    {card.icon}
                  </div>

                  <h2 className="text-3xl font-bold text-slate-800 mt-4">
                    {card.value}
                  </h2>

                  <p className="text-slate-500 mt-1">
                    {card.title}
                  </p>
                </div>
              ))}
            </div>

            {/* Weekly Activity Chart */}
            <div className="bg-white p-6 rounded-2xl shadow-sm mt-8">
              <h2 className="text-xl font-bold text-slate-800">
                Weekly Preparation Activity
              </h2>

              <p className="text-slate-500 text-sm mt-1 mb-6">
                Your recorded activities over the last 7 days.
              </p>

              <div className="flex items-end justify-between gap-3 h-48">
                {progress.weeklyActivity.map((value, index) => (
                  <div
                    key={index}
                    className="flex-1 flex flex-col items-center justify-end h-full"
                  >
                    <span className="text-sm font-semibold text-slate-600 mb-2">
                      {value}
                    </span>

                    <div
                      className="w-full max-w-12 bg-blue-500 rounded-t-lg"
                      style={{
                        height: `${Math.max(
                          (value / maxActivity) * 130,
                          5
                        )}px`,
                      }}
                    />

                    <span className="text-xs text-slate-500 mt-2">
                      {days[(new Date().getDay() - 6 + index + 7) % 7]}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Performance Details */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-8">

              <div className="bg-blue-50 p-6 rounded-2xl">
                <h3 className="font-bold text-blue-800">
                  Aptitude Performance
                </h3>
                <p className="text-blue-700 text-2xl font-bold mt-3">
                  {progress.aptitudeAverage}%
                </p>
                <p className="text-sm text-blue-700 mt-1">
                  Average score across completed tests
                </p>
              </div>

              <div className="bg-purple-50 p-6 rounded-2xl">
                <h3 className="font-bold text-purple-800">
                  Coding Performance
                </h3>
                <p className="text-purple-700 text-2xl font-bold mt-3">
                  {progress.codingSolved}
                </p>
                <p className="text-sm text-purple-700 mt-1">
                  Correct coding attempts
                </p>
              </div>

              <div className="bg-green-50 p-6 rounded-2xl">
                <h3 className="font-bold text-green-800">
                  Interview Practice
                </h3>
                <p className="text-green-700 text-2xl font-bold mt-3">
                  {progress.interviews}
                </p>
                <p className="text-sm text-green-700 mt-1">
                  Interview answers evaluated
                </p>
              </div>

            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default ProgressDashboard;
