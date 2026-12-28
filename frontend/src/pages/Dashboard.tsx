
import { useEffect, useState } from "react";
import HistoryRevision from "./HistoryRevision";
import PDFUploader from "./PDFUploader";
import ResumeBuilder from "./ResumeBuilder";
import AIBuddy from "./AIBuddy";
import MockInterview from "./MockInterview";
import Aptitude from "./Aptitude";
import { supabase } from "../supabase";
import CodingPractice from "./CodingPractice";
import ProgressDashboard from "./ProgressDashboard";

type DashboardProps = {
  onLogout: () => void;
};

type DashboardStats = {
  practiceQuestions: number;
  mockInterviews: number;
  skillsImproved: number;
  preparationScore: number;
};

function Dashboard({ onLogout }: DashboardProps) {
  const [activeMenu, setActiveMenu] = useState("Dashboard");
  const [studentName, setStudentName] = useState("Student");
  const [loading, setLoading] = useState(true);
  const [logoutLoading, setLogoutLoading] = useState(false);

  const [dashboardStats, setDashboardStats] =
    useState<DashboardStats>({
      practiceQuestions: 0,
      mockInterviews: 0,
      skillsImproved: 0,
      preparationScore: 0,
    });

  const [statsLoading, setStatsLoading] = useState(true);

  // Logout student
  const handleLogout = async () => {
    if (logoutLoading) return;

    setLogoutLoading(true);

    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      onLogout();
    } catch (error) {
      console.error("Logout error:", error);
      alert("Unable to logout. Please try again.");
      setLogoutLoading(false);
    }
  };

  // Get student name
  useEffect(() => {
    const getStudentName = async () => {
      const { data, error } = await supabase.auth.getUser();

      if (error) {
        console.error("Unable to get student:", error.message);
        setLoading(false);
        return;
      }

      if (data.user) {
        const fullName = data.user.user_metadata?.full_name;

        if (fullName) {
          setStudentName(fullName);
        } else {
          setStudentName(
            data.user.email?.split("@")[0] || "Student"
          );
        }
      }

      setLoading(false);
    };

    getStudentName();
  }, []);

  // Load live dashboard statistics
  useEffect(() => {
    const loadDashboardStats = async () => {
      setStatsLoading(true);

      try {
        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError) throw authError;

        const user = authData.user;

        if (!user) {
          throw new Error("Please login again.");
        }

        const [
          aptitudeResult,
          codingResult,
          interviewResult,
        ] = await Promise.all([
          supabase
            .from("aptitude_history")
            .select("total_questions, score_percentage")
            .eq("user_id", user.id),

          supabase
            .from("coding_attempt_history")
            .select("is_correct")
            .eq("student_id", user.id),

          supabase
            .from("interview_history")
            .select("id")
            .eq("user_id", user.id),
        ]);

        if (aptitudeResult.error) throw aptitudeResult.error;
        if (codingResult.error) throw codingResult.error;
        if (interviewResult.error) throw interviewResult.error;

        const aptitude = aptitudeResult.data || [];
        const coding = codingResult.data || [];
        const interviews = interviewResult.data || [];

        const aptitudeQuestions = aptitude.reduce(
          (sum, item) =>
            sum + Number(item.total_questions || 0),
          0
        );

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

        const scoreModules = [
          ...(aptitude.length > 0 ? [aptitudeAverage] : []),
          ...(coding.length > 0 ? [codingAccuracy] : []),
          ...(interviews.length > 0 ? [100] : []),
        ];

        const preparationScore =
          scoreModules.length > 0
            ? Math.round(
                scoreModules.reduce(
                  (sum, score) => sum + score,
                  0
                ) / scoreModules.length
              )
            : 0;

        setDashboardStats({
          practiceQuestions: aptitudeQuestions + coding.length,
          mockInterviews: interviews.length,
          skillsImproved: codingSolved,
          preparationScore,
        });
      } catch (err) {
        console.error("Dashboard statistics error:", err);
      } finally {
        setStatsLoading(false);
      }
    };

    loadDashboardStats();
  }, []);

  // Sidebar menu items
  const menuItems = [
    "Dashboard",
    "Aptitude",
    "Mock Interview",
    "Resume Builder",
    "Coding Practice",
    "AI Buddy",
    "Progress",
    "PDF Upload",
    "History & Revision",
  ];

  // Dashboard feature cards
  const features = [
    {
      title: "Aptitude Preparation",
      description:
        "Practice quantitative, logical and verbal aptitude questions.",
      icon: "🧠",
      color: "bg-blue-100",
    },
    {
      title: "Mock Interview",
      description: "Prepare for technical and HR interviews.",
      icon: "🎤",
      color: "bg-purple-100",
    },
    {
      title: "Resume Builder",
      description: "Create a professional placement-ready resume.",
      icon: "📄",
      color: "bg-green-100",
    },
    {
      title: "Coding Practice",
      description:
        "Improve your programming and problem-solving skills.",
      icon: "💻",
      color: "bg-orange-100",
    },
    {
      title: "AI Buddy",
      description:
        "Ask questions and get AI-powered placement guidance.",
      icon: "🤖",
      color: "bg-pink-100",
    },
    {
      title: "Progress Tracking",
      description:
        "Track your preparation and learning progress.",
      icon: "📊",
      color: "bg-yellow-100",
    },
  ];

  // AI Buddy Page
  if (activeMenu === "AI Buddy") {
    return (
      <AIBuddy
        onBack={() => setActiveMenu("Dashboard")}
      />
    );
  }

  // Mock Interview Page
  if (activeMenu === "Mock Interview") {
    return (
      <MockInterview
        onBack={() => setActiveMenu("Dashboard")}
      />
    );
  }

  // Aptitude Page
  if (activeMenu === "Aptitude") {
    return (
      <Aptitude
        onBack={() => setActiveMenu("Dashboard")}
      />
    );
  }

  // Resume Builder Page
  if (activeMenu === "Resume Builder") {
    return (
      <ResumeBuilder
        onBack={() => setActiveMenu("Dashboard")}
        studentName={studentName}
      />
    );
  }

  // Coding Practice Page
  if (activeMenu === "Coding Practice") {
    return (
      <CodingPractice
        onBack={() => setActiveMenu("Dashboard")}
      />
    );
  }

  // Progress Dashboard Page
  if (activeMenu === "Progress") {
    return (
      <ProgressDashboard
        onBack={() => setActiveMenu("Dashboard")}
      />
    );
  }

  // PDF Upload Page
  if (activeMenu === "PDF Upload") {
    return (
      <PDFUploader
        onBack={() => setActiveMenu("Dashboard")}
      />
    );
  }

  // History & Revision Page
  if (activeMenu === "History & Revision") {
    return (
      <HistoryRevision
        onBack={() => setActiveMenu("Dashboard")}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex">

      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white p-6 hidden md:block">
        <h1 className="text-2xl font-bold mb-2">
          Placement Pro
        </h1>

        <p className="text-slate-400 text-sm mb-10">
          AI Career Assistant
        </p>

        <nav className="space-y-3">
          {menuItems.map((item) => (
            <button
              key={item}
              onClick={() => setActiveMenu(item)}
              className={`w-full text-left px-4 py-3 rounded-xl transition ${
                activeMenu === item
                  ? "bg-blue-600 text-white"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              {item === "Dashboard" && "🏠 "}
              {item === "Aptitude" && "🧠 "}
              {item === "Mock Interview" && "🎤 "}
              {item === "Resume Builder" && "📄 "}
              {item === "Coding Practice" && "💻 "}
              {item === "AI Buddy" && "🤖 "}
              {item === "Progress" && "📊 "}
              {item === "PDF Upload" && "📚 "}
              {item === "History & Revision" && "📝 "}
              {item}
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 md:p-8">

        {/* Header */}
        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">
              {activeMenu === "Dashboard"
                ? "Student Dashboard"
                : activeMenu}
            </h2>

            <p className="text-slate-500 mt-1">
              {loading
                ? "Loading..."
                : `Welcome back, ${studentName}!`}
            </p>
          </div>

          {/* Student Name and Logout */}
          <div className="flex items-center gap-3">
            <div className="bg-white px-5 py-3 rounded-xl shadow-sm">
              <span className="font-semibold text-slate-700">
                👩‍🎓 {loading ? "Loading..." : studentName}
              </span>
            </div>

            <button
              onClick={handleLogout}
              disabled={logoutLoading}
              className="bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white px-5 py-3 rounded-xl font-semibold"
            >
              {logoutLoading ? "Logging out..." : "Logout"}
            </button>
          </div>
        </div>

        {/* Welcome Section */}
        <section
          className="rounded-3xl p-7 md:p-10 text-white shadow-xl mb-8"
          style={{
            background:
              "linear-gradient(135deg, #2563eb, #4f46e5, #9333ea)",
          }}
        >
          <h1 className="text-3xl md:text-4xl font-bold">
            Welcome to Placement Pro! 🚀
          </h1>

          <p className="mt-4 text-blue-100 max-w-2xl">
            Your journey towards a successful career starts here.
            Learn, practice and prepare for your dream placement
            with the help of Artificial Intelligence.
          </p>

          <button
            onClick={() => setActiveMenu("AI Buddy")}
            className="mt-6 bg-white text-indigo-700 px-7 py-3 rounded-xl font-semibold hover:bg-blue-50"
          >
            Chat with AI Buddy →
          </button>
        </section>

        {/* Live Statistics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          {[
            {
              title: "Practice Questions",
              value: dashboardStats.practiceQuestions,
              icon: "📝",
            },
            {
              title: "Mock Interviews",
              value: dashboardStats.mockInterviews,
              icon: "🎤",
            },
            {
              title: "Coding Problems Solved",
              value: dashboardStats.skillsImproved,
              icon: "⭐",
            },
            {
              title: "Preparation Score",
              value: `${dashboardStats.preparationScore}%`,
              icon: "📈",
            },
          ].map((stat) => (
            <div
              key={stat.title}
              className="bg-white p-6 rounded-2xl shadow-sm"
            >
              <div className="text-3xl">
                {stat.icon}
              </div>

              <h3 className="text-2xl font-bold text-slate-800 mt-3">
                {statsLoading ? "..." : stat.value}
              </h3>

              <p className="text-slate-500 mt-1">
                {stat.title}
              </p>
            </div>
          ))}
        </div>

        {/* Features Heading */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-slate-800">
            Explore Your Preparation Tools
          </h2>

          <p className="text-slate-500 mt-2">
            Choose a feature to improve your placement skills.
          </p>
        </div>

        {/* Features Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
          {features.map((feature) => (
            <button
              key={feature.title}
              onClick={() =>
                setActiveMenu(
                  feature.title === "Progress Tracking"
                    ? "Progress"
                    : feature.title === "Aptitude Preparation"
                    ? "Aptitude"
                    : feature.title
                )
              }
              className="bg-white text-left p-6 rounded-2xl shadow-sm hover:shadow-lg hover:-translate-y-1 transition"
            >
              <div
                className={`${feature.color} w-14 h-14 rounded-xl flex items-center justify-center text-3xl`}
              >
                {feature.icon}
              </div>

              <h3 className="text-lg font-bold text-slate-800 mt-5">
                {feature.title}
              </h3>

              <p className="text-slate-500 mt-2 text-sm">
                {feature.description}
              </p>

              <p className="text-blue-600 font-semibold mt-5">
                Explore Feature →
              </p>
            </button>
          ))}
        </div>

        {/* AI Buddy Help Section */}
        <section className="mt-8 bg-white p-6 rounded-2xl shadow-sm flex flex-wrap justify-between items-center gap-5">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Need Help with Placement Preparation?
            </h2>

            <p className="text-slate-500 mt-2">
              Your AI Buddy is ready to answer your questions.
            </p>
          </div>

          <button
            onClick={() => setActiveMenu("AI Buddy")}
            className="bg-purple-600 hover:bg-purple-700 text-white px-7 py-3 rounded-xl font-semibold"
          >
            Chat with AI Buddy →
          </button>
        </section>

      </main>
    </div>
  );
}

export default Dashboard;
