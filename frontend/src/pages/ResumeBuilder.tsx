
import { useState } from "react";

type ResumeBuilderProps = {
  onBack: () => void;
  studentName: string;
};

export default function ResumeBuilder({
  onBack,
  studentName
}: ResumeBuilderProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [github, setGithub] = useState("");
  const [portfolio, setPortfolio] = useState("");
  const [objective, setObjective] = useState("");
  const [education, setEducation] = useState("");
  const [skills, setSkills] = useState("");
  const [projects, setProjects] = useState("");
  const [experience, setExperience] = useState("");
  const [certifications, setCertifications] = useState("");
  const [achievements, setAchievements] = useState("");

  // PDF filename will use the logged-in student's name
  const handlePrint = () => {
    const originalTitle = document.title;

    const safeName = (studentName || "Student")
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");

    document.title = `${safeName || "Student"}_Resume`;

    window.print();

    document.title = originalTitle;
  };

  return (
    <div className="min-h-screen bg-slate-100 p-6">

      <style>{`
        @page {
          size: A4;
          margin: 0;
        }

        @media print {
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          body * {
            visibility: hidden;
          }

          #resume-preview,
          #resume-preview * {
            visibility: visible;
          }

          #resume-preview {
            position: absolute;
            left: 0;
            top: 0;
            width: 210mm;
            min-height: 297mm;
            margin: 0 !important;
            padding: 12mm !important;
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
            background: white !important;
            box-sizing: border-box;
            color: black !important;
            overflow: visible !important;
          }

          .no-print {
            display: none !important;
          }

          #resume-preview h2,
          #resume-preview h3 {
            color: black !important;
            break-after: avoid;
          }

          #resume-preview a {
            color: black !important;
            text-decoration: underline !important;
          }
        }
      `}</style>

      <div className="max-w-6xl mx-auto">

        {/* Application Heading */}
        <div className="no-print">
          <button
            onClick={onBack}
            className="mb-6 bg-black hover:bg-gray-800 text-white px-5 py-3 rounded-lg font-semibold"
          >
            ← Back to Dashboard
          </button>

          <h1 className="text-3xl font-bold text-black">
            AI Resume Builder 📄
          </h1>

          <p className="text-gray-600 mt-2 mb-8">
            Create your professional placement resume.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">

          {/* Resume Form */}
          <div className="no-print bg-white rounded-2xl shadow p-6 space-y-4">

            <h2 className="text-2xl font-bold text-black">
              Enter Your Details
            </h2>

            <h3 className="font-bold text-lg">Personal Information</h3>

            <input
              className="w-full border p-3 rounded-lg"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <input
              className="w-full border p-3 rounded-lg"
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <input
              className="w-full border p-3 rounded-lg"
              placeholder="Phone Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />

            <input
              className="w-full border p-3 rounded-lg"
              placeholder="City, State"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />

            <h3 className="font-bold text-lg">Online Profiles</h3>

            <input
              className="w-full border p-3 rounded-lg"
              placeholder="LinkedIn Profile URL"
              value={linkedin}
              onChange={(e) => setLinkedin(e.target.value)}
            />

            <input
              className="w-full border p-3 rounded-lg"
              placeholder="GitHub Profile URL"
              value={github}
              onChange={(e) => setGithub(e.target.value)}
            />

            <input
              className="w-full border p-3 rounded-lg"
              placeholder="Portfolio Website URL"
              value={portfolio}
              onChange={(e) => setPortfolio(e.target.value)}
            />

            <h3 className="font-bold text-lg">Career Objective</h3>

            <textarea
              className="w-full border p-3 rounded-lg"
              rows={3}
              placeholder="Write your career objective..."
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
            />

            <h3 className="font-bold text-lg">Education</h3>

            <textarea
              className="w-full border p-3 rounded-lg"
              rows={4}
              placeholder="Degree, College, University, Year, CGPA..."
              value={education}
              onChange={(e) => setEducation(e.target.value)}
            />

            <h3 className="font-bold text-lg">Technical Skills</h3>

            <textarea
              className="w-full border p-3 rounded-lg"
              rows={3}
              placeholder="Python, Java, HTML, CSS, SQL..."
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
            />

            <h3 className="font-bold text-lg">Projects</h3>

            <textarea
              className="w-full border p-3 rounded-lg"
              rows={4}
              placeholder="Project name and description..."
              value={projects}
              onChange={(e) => setProjects(e.target.value)}
            />

            <h3 className="font-bold text-lg">Internship / Experience</h3>

            <textarea
              className="w-full border p-3 rounded-lg"
              rows={3}
              placeholder="Internship or work experience..."
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
            />

            <h3 className="font-bold text-lg">Certifications</h3>

            <textarea
              className="w-full border p-3 rounded-lg"
              rows={3}
              placeholder="Your certifications..."
              value={certifications}
              onChange={(e) => setCertifications(e.target.value)}
            />

            <h3 className="font-bold text-lg">Achievements</h3>

            <textarea
              className="w-full border p-3 rounded-lg"
              rows={3}
              placeholder="Awards, competitions and achievements..."
              value={achievements}
              onChange={(e) => setAchievements(e.target.value)}
            />

            <button
              onClick={handlePrint}
              className="w-full bg-black hover:bg-gray-800 text-white font-bold p-4 rounded-lg"
            >
              📄 Download Resume as PDF
            </button>

          </div>

          {/* Professional Resume Preview */}
          <div
            id="resume-preview"
            className="bg-white rounded-xl shadow-lg overflow-hidden"
          >

            {/* Resume Header */}
            <div className="bg-white text-black p-8 border-b-2 border-black">

              <h2 className="text-3xl font-bold">
                {name || "Your Name"}
              </h2>

              <p className="mt-3 text-black text-sm">
                {email}
                {phone && ` | ${phone}`}
                {address && ` | ${address}`}
              </p>

              <div className="flex flex-wrap gap-3 mt-3 text-sm">

                {linkedin && (
                  <a
                    href={linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="text-black underline"
                  >
                    LinkedIn
                  </a>
                )}

                {github && (
                  <a
                    href={github}
                    target="_blank"
                    rel="noreferrer"
                    className="text-black underline"
                  >
                    GitHub
                  </a>
                )}

                {portfolio && (
                  <a
                    href={portfolio}
                    target="_blank"
                    rel="noreferrer"
                    className="text-black underline"
                  >
                    Portfolio
                  </a>
                )}

              </div>
            </div>

            {/* Resume Content */}
            <div className="p-8 space-y-5 text-black">

              {objective && (
                <section>
                  <h3 className="font-bold text-black border-b-2 border-black pb-2">
                    CAREER OBJECTIVE
                  </h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm">
                    {objective}
                  </p>
                </section>
              )}

              {education && (
                <section>
                  <h3 className="font-bold text-black border-b-2 border-black pb-2">
                    EDUCATION
                  </h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm">
                    {education}
                  </p>
                </section>
              )}

              {skills && (
                <section>
                  <h3 className="font-bold text-black border-b-2 border-black pb-2">
                    TECHNICAL SKILLS
                  </h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm">
                    {skills}
                  </p>
                </section>
              )}

              {projects && (
                <section>
                  <h3 className="font-bold text-black border-b-2 border-black pb-2">
                    PROJECTS
                  </h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm">
                    {projects}
                  </p>
                </section>
              )}

              {experience && (
                <section>
                  <h3 className="font-bold text-black border-b-2 border-black pb-2">
                    INTERNSHIP / EXPERIENCE
                  </h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm">
                    {experience}
                  </p>
                </section>
              )}

              {certifications && (
                <section>
                  <h3 className="font-bold text-black border-b-2 border-black pb-2">
                    CERTIFICATIONS
                  </h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm">
                    {certifications}
                  </p>
                </section>
              )}

              {achievements && (
                <section>
                  <h3 className="font-bold text-black border-b-2 border-black pb-2">
                    ACHIEVEMENTS
                  </h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm">
                    {achievements}
                  </p>
                </section>
              )}

            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
