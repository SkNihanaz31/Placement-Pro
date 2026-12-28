
import { useState } from "react";
import { supabase } from "../supabase";

interface PDFUploaderProps {
  onBack: () => void;
}

export default function PDFUploader({ onBack }: PDFUploaderProps) {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleUpload = async () => {
    if (!file) {
      setError("Please select a PDF file first.");
      return;
    }

    if (
      file.type !== "application/pdf" ||
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setError("Only PDF files are allowed.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("PDF size must be less than 10 MB.");
      return;
    }

    setLoading(true);
    setMessage("");
    setError("");

    try {
      // Get logged-in student's authentication token
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        throw sessionError;
      }

      if (!session?.access_token) {
        throw new Error("Please login before uploading a PDF.");
      }

      // Prepare PDF file for backend upload
      const formData = new FormData();
      formData.append("pdf", file);

      // Send PDF to Placement Pro backend
      const response = await fetch(
        "https://placement-pro-backend-5zz0.onrender.com/api/documents/upload",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
          body: formData,
        }
      );

      // Safely read backend response
      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.error || result.message || "PDF upload failed."
        );
      }

      setMessage(
        `PDF uploaded successfully! Total chunks: ${result.totalChunks}`
      );

      setFile(null);

      // Clear selected file from the input
      const fileInput = document.querySelector<HTMLInputElement>(
        'input[type="file"]'
      );

      if (fileInput) {
        fileInput.value = "";
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-lg p-6">
      <button
        onClick={onBack}
        className="mb-5 bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-lg font-semibold"
      >
        ← Back to Dashboard
      </button>

      <h2 className="text-2xl font-bold text-gray-800 mb-2">
        Upload Study PDF
      </h2>

      <p className="text-gray-500 mb-5">
        Upload your placement preparation notes in PDF format.
        AI Buddy can use the uploaded study material to answer
        relevant questions.
      </p>

      <input
        type="file"
        accept=".pdf,application/pdf"
        onChange={(event) => {
          setFile(event.target.files?.[0] || null);
          setMessage("");
          setError("");
        }}
        className="w-full border border-gray-300 rounded-lg p-3 mb-4"
      />

      {file && (
        <p className="text-sm text-gray-600 mb-4">
          Selected file: {file.name}
        </p>
      )}

      <button
        onClick={handleUpload}
        disabled={loading || !file}
        className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold px-6 py-3 rounded-lg"
      >
        {loading ? "Uploading PDF..." : "Upload PDF"}
      </button>

      {message && (
        <p className="text-green-600 mt-4">{message}</p>
      )}

      {error && (
        <p className="text-red-600 mt-4">{error}</p>
      )}
    </div>
  );
}
