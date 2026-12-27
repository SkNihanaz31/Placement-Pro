
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import axios from "axios";
import multer from "multer";

import { askGemini } from "./gemini.js";
import {
  supabase,
  verifyStudent,
  getAuthenticatedSupabase
} from "./supabase.js";

import { generateAptitudeQuestions } from "./aptitude.js";
import { extractPDFText } from "./services/pdfParser.js";
import { saveDocumentChunks } from "./services/documentService.js";
import { generateEmbedding } from "./services/embeddings.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

// ==========================================
// PDF UPLOAD CONFIGURATION
// ==========================================

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024
  },
  fileFilter: (req, file, callback) => {
    if (
      file.mimetype !== "application/pdf" ||
      !file.originalname.toLowerCase().endsWith(".pdf")
    ) {
      return callback(new Error("Only PDF files are allowed"));
    }

    callback(null, true);
  }
});

// ==========================================
// AUTHENTICATION HELPER
// ==========================================

function getToken(req) {
  const authHeader = req.headers.authorization || "";

  if (!authHeader.startsWith("Bearer ")) {
    return null;
  }

  return authHeader.slice(7);
}

// ==========================================
// 1. BACKEND SERVER TEST
// ==========================================

app.get("/", (req, res) => {
  res.json({
    message: "Welcome to Placement Pro Backend!",
    status: "Server is working successfully"
  });
});

// ==========================================
// 2. SUPABASE CONNECTION TEST
// ==========================================

app.get("/api/db-test", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("students")
      .select("id")
      .limit(1);

    if (error) throw error;

    res.json({
      status: "success",
      message: "Supabase database connected successfully!",
      data
    });
  } catch (error) {
    console.error("Supabase Error:", error);

    res.status(500).json({
      status: "error",
      message: "Supabase connection failed",
      error: error.message
    });
  }
});

// ==========================================
// 3. AI BUDDY WITH PDF CONTEXT (RAG)
// ==========================================

app.post("/api/ask", async (req, res) => {
  try {
    const { question } = req.body;

    if (
      typeof question !== "string" ||
      !question.trim()
    ) {
      return res.status(400).json({
        error: "Please enter a question"
      });
    }

    const token = getToken(req);

    if (!token) {
      return res.status(401).json({
        error: "Please login first to access your uploaded PDFs."
      });
    }

    await verifyStudent(token);

    const studentSupabase = getAuthenticatedSupabase(token);

    const embedding = await generateEmbedding(question);

    const { data, error } = await studentSupabase.rpc(
      "match_document_chunks",
      {
        query_embedding: embedding,
        match_threshold: 0.5,
        match_count: 5
      }
    );

    if (error) throw error;

    const retrievedChunks = data || [];

    const context = retrievedChunks
      .map((item) => item.chunk_text)
      .join("\n\n");

    const sources = [
      ...new Map(
        retrievedChunks.map((item) => [
          item.file_name,
          {
            fileName: item.file_name
          }
        ])
      ).values()
    ];

    const prompt = context
      ? `
You are Placement Pro AI Buddy.

Answer the student's question using the uploaded PDF material.

Uploaded PDF context:
${context}

Student question:
${question}

Rules:
1. Explain in simple English.
2. Give clear and useful answers.
3. Use uploaded material when relevant.
4. If the PDF does not contain the answer, say so.
5. Do not invent page numbers or information.
`
      : `
You are Placement Pro AI Buddy.

No relevant information was found in the student's uploaded PDFs.

Answer the following placement-related question using general knowledge.

Student question:
${question}

Give a clear and accurate answer in simple English.
`;

    const answer = await askGemini(prompt);

    return res.json({
      status: "success",
      question,
      answer,
      usedPDFContext: retrievedChunks.length > 0,
      sources
    });

  } catch (error) {
    console.error("AI Buddy Error:", error);

    return res.status(500).json({
      error: error.message || "Unable to generate answer"
    });
  }
});

// ==========================================
// 4. GENERATE MOCK INTERVIEW QUESTION
// ==========================================

app.post("/api/mock-interview/question", async (req, res) => {
  try {
    const { category, difficulty } = req.body;

    const validCategories = [
      "Technical",
      "HR",
      "Aptitude"
    ];

    const validDifficulties = [
      "Beginner",
      "Intermediate",
      "Advanced"
    ];

    if (!validCategories.includes(category)) {
      return res.status(400).json({
        error: "Please select a valid interview category"
      });
    }

    if (!validDifficulties.includes(difficulty)) {
      return res.status(400).json({
        error: "Please select a valid difficulty level"
      });
    }

    const prompt = `
You are a professional placement interview interviewer.

Generate exactly ONE interview question.

Interview Category: ${category}
Difficulty Level: ${difficulty}

Rules:
1. Ask only one clear question.
2. Use simple and understandable English.
3. Make the question suitable for the selected category.
4. Do not provide the answer.
5. Do not add unnecessary explanations.

Return only the interview question.
`;

    const question = await askGemini(prompt);

    res.json({
      status: "success",
      category,
      difficulty,
      question: question.trim()
    });

  } catch (error) {
    console.error("Interview Question Error:", error);

    res.status(500).json({
      error: error.message || "Unable to generate interview question"
    });
  }
});

// ==========================================
// 5. EVALUATE MOCK INTERVIEW ANSWER
// ==========================================

app.post("/api/mock-interview/evaluate", async (req, res) => {
  try {
    const {
      category,
      difficulty,
      question,
      answer
    } = req.body;

    if (
      typeof question !== "string" ||
      !question.trim() ||
      typeof answer !== "string" ||
      !answer.trim()
    ) {
      return res.status(400).json({
        error: "Question and answer are required"
      });
    }

    const validCategories = [
      "Technical",
      "HR",
      "Aptitude"
    ];

    const validDifficulties = [
      "Beginner",
      "Intermediate",
      "Advanced"
    ];

    if (
      !validCategories.includes(category) ||
      !validDifficulties.includes(difficulty)
    ) {
      return res.status(400).json({
        error: "Invalid interview category or difficulty"
      });
    }

    const prompt = `
You are an experienced placement interview evaluator.

Evaluate the student's interview answer.

Category: ${category}
Difficulty: ${difficulty}

Interview Question:
${question}

Student Answer:
${answer}

Evaluate using these headings:

Score: Give a score out of 10.

Strengths:
Mention what the student did well.

Improvements:
Explain what the student should improve.

Better Answer:
Give one simple example of a better answer.

Final Feedback:
Give short encouraging feedback.

Important rules:
1. Be fair and beginner-friendly.
2. Evaluate only the student's actual answer.
3. Do not give full marks for an irrelevant answer.
4. Use simple English.
5. Keep feedback clear and useful.
`;

    const evaluation = await askGemini(prompt);

    res.json({
      status: "success",
      evaluation
    });

  } catch (error) {
    console.error("Answer Evaluation Error:", error);

    res.status(500).json({
      error: error.message || "Unable to evaluate answer"
    });
  }
});

// ==========================================
// 6. AI APTITUDE QUESTION GENERATOR
// ==========================================

app.post("/api/aptitude/questions", async (req, res) => {
  try {
    const { category, difficulty } = req.body;

    const allowedCategories = [
      "Quantitative",
      "Reasoning",
      "Verbal"
    ];

    const allowedDifficulties = [
      "Beginner",
      "Intermediate",
      "Advanced"
    ];

    if (!allowedCategories.includes(category)) {
      return res.status(400).json({
        error: "Please select a valid aptitude category"
      });
    }

    if (!allowedDifficulties.includes(difficulty)) {
      return res.status(400).json({
        error: "Please select a valid difficulty level"
      });
    }

    const questions = await generateAptitudeQuestions(
      category,
      difficulty
    );

    return res.status(200).json({
      status: "success",
      category,
      difficulty,
      questions
    });

  } catch (error) {
    console.error("Aptitude Generation Error:", error);

    return res.status(500).json({
      error: "Unable to generate aptitude questions"
    });
  }
});

// ==========================================
// 7. AI CODING PRACTICE QUESTION GENERATOR
// ==========================================

app.post("/api/coding/questions", async (req, res) => {
  try {
    const {
      language,
      difficulty,
      previousQuestions = [],
      requestId
    } = req.body;

    const allowedLanguages = [
      "C",
      "C++",
      "Java",
      "Python"
    ];

    const allowedDifficulties = [
      "Beginner",
      "Intermediate",
      "Advanced"
    ];

    if (!allowedLanguages.includes(language)) {
      return res.status(400).json({
        error: "Please select a valid programming language"
      });
    }

    if (!allowedDifficulties.includes(difficulty)) {
      return res.status(400).json({
        error: "Please select a valid difficulty level"
      });
    }

    const previousList = Array.isArray(previousQuestions)
      ? previousQuestions
          .filter(q => typeof q === "string")
          .slice(-50)
      : [];

    const prompt = `
You are an expert coding question generator
for engineering students preparing for placements.

Generate exactly 5 fresh and different coding questions.

Programming Language: ${language}
Difficulty Level: ${difficulty}

Unique Generation ID: ${requestId || Date.now()}

PREVIOUSLY GENERATED QUESTIONS:
${
  previousList.length > 0
    ? previousList.map((q, i) => `${i + 1}. ${q}`).join("\n")
    : "No previous questions supplied."
}

STRICT RULES:

1. Generate questions different from all previous questions.
2. Do not simply change numbers or variable names in old questions.
3. Use different programming concepts and problem-solving patterns.
4. Do not repeat questions within this batch.
5. Generate exactly 5 questions.
6. Use simple and understandable English.
7. Match the selected difficulty.
8. Include a clear problem statement.
9. Include sample input and sample output.
10. Include constraints.
11. Do not provide solutions or code answers.
12. Return valid JSON only.
13. Do not add Markdown code fences.

Return this exact JSON structure:

{
  "questions": [
    {
      "title": "Question title",
      "description": "Complete problem statement",
      "sampleInput": "Example input",
      "sampleOutput": "Expected output",
      "constraints": "Input constraints"
    }
  ]
}

Generate exactly 5 questions.
`;

    const aiResponse = await askGemini(prompt);

    const cleanedResponse = aiResponse
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    const parsedResponse = JSON.parse(cleanedResponse);

    if (
      !Array.isArray(parsedResponse.questions) ||
      parsedResponse.questions.length !== 5
    ) {
      throw new Error("AI did not generate exactly 5 questions");
    }

    const questions = parsedResponse.questions.map((q, index) => {
      if (
        !q.title ||
        !q.description ||
        !q.sampleInput ||
        !q.sampleOutput ||
        !q.constraints
      ) {
        throw new Error("AI generated an incomplete question");
      }

      return {
        id: `${Date.now()}-${index}-${Math.random()}`,
        title: q.title,
        description: q.description,
        sampleInput: q.sampleInput,
        sampleOutput: q.sampleOutput,
        constraints: q.constraints,
        language,
        difficulty
      };
    });

    return res.status(200).json({
      status: "success",
      language,
      difficulty,
      questions
    });

  } catch (error) {
    console.error("Coding Question Generation Error:", error);

    return res.status(500).json({
      error: error.message || "Unable to generate coding questions"
    });
  }
});

// ==========================================
// 8. REAL CODE EXECUTION - PISTON
// ==========================================

const languageMap = {
  Python: {
    language: "python",
    version: "3.12.0",
    filename: "main.py"
  },
  C: {
    language: "c",
    version: "10.2.0",
    filename: "main.c"
  },
  "C++": {
    language: "c++",
    version: "10.2.0",
    filename: "main.cpp"
  },
  Java: {
    language: "java",
    version: "15.0.2",
    filename: "Main.java"
  }
};

app.post("/api/coding/execute", async (req, res) => {
  try {
    const { language, code, input = "" } = req.body;

    if (!languageMap[language]) {
      return res.status(400).json({
        status: "error",
        error: "Unsupported programming language"
      });
    }

    if (
      typeof code !== "string" ||
      !code.trim()
    ) {
      return res.status(400).json({
        status: "error",
        error: "Please write your code first"
      });
    }

    if (code.length > 20000) {
      return res.status(400).json({
        status: "error",
        error: "Code is too large"
      });
    }

    if (
      typeof input !== "string" ||
      input.length > 10000
    ) {
      return res.status(400).json({
        status: "error",
        error: "Invalid program input"
      });
    }

    const selected = languageMap[language];

    console.log(`Executing ${language} code through Piston`);

    const response = await axios.post(
      "http://localhost:2000/api/v2/execute",
      {
        language: selected.language,
        version: selected.version,
        files: [
          {
            name: selected.filename,
            content: code
          }
        ],
        stdin: input
      },
      {
        timeout: 15000
      }
    );

    const result = response.data;

    return res.status(200).json({
      status: "success",
      language,
      compile: result.compile || null,
      run: result.run || null,
      output: result.run?.stdout || "",
      error:
        result.compile?.stderr ||
        result.run?.stderr ||
        "",
      exitCode: result.run?.code ?? null
    });

  } catch (error) {
    console.error("Code Execution Error:", error);

    return res.status(500).json({
      status: "error",
      error:
        error.response?.data?.message ||
        error.message ||
        "Code execution failed"
    });
  }
});

// ==========================================
// 8A. SAVE CODING ATTEMPT HISTORY
// ==========================================

app.post("/api/coding/attempt", async (req, res) => {
  try {
    const token = getToken(req);

    if (!token) {
      return res.status(401).json({
        status: "error",
        error: "Please login first"
      });
    }

    const student = await verifyStudent(token);

    const {
      questionId,
      questionTitle,
      questionDescription,
      language,
      difficulty,
      submittedCode,
      customInput,
      actualOutput,
      expectedOutput,
      isCorrect
    } = req.body;

    if (
      typeof questionId !== "string" ||
      !questionId.trim() ||
      typeof questionTitle !== "string" ||
      !questionTitle.trim() ||
      typeof submittedCode !== "string" ||
      !submittedCode.trim() ||
      !["Python", "C", "C++", "Java"].includes(language) ||
      !["Beginner", "Intermediate", "Advanced"].includes(difficulty) ||
      typeof isCorrect !== "boolean" ||
      (questionDescription != null && typeof questionDescription !== "string") ||
      (customInput != null && typeof customInput !== "string") ||
      (actualOutput != null && typeof actualOutput !== "string") ||
      (expectedOutput != null && typeof expectedOutput !== "string")
    ) {
      return res.status(400).json({
        status: "error",
        error: "Invalid coding attempt details"
      });
    }

    const studentSupabase = getAuthenticatedSupabase(token);

    const { data, error } = await studentSupabase
      .from("coding_attempt_history")
      .insert({
        student_id: student.id,
        question_id: questionId,
        question_title: questionTitle,
        question_description: questionDescription || "",
        language,
        difficulty,
        submitted_code: submittedCode,
        custom_input: customInput || "",
        actual_output: actualOutput || "",
        expected_output: expectedOutput || "",
        is_correct: isCorrect
      })
      .select()
      .single();

    if (error) throw error;

    return res.status(200).json({
      status: "success",
      message: "Coding attempt saved successfully",
      attempt: data
    });

  } catch (error) {
    console.error("Coding Attempt Save Error:", error);

    return res.status(500).json({
      status: "error",
      error: error.message || "Unable to save coding attempt"
    });
  }
});

// ==========================================
// 8B. GET STUDENT CODING ATTEMPT HISTORY
// ==========================================

app.get("/api/coding/attempts", async (req, res) => {
  try {
    const token = getToken(req);

    if (!token) {
      return res.status(401).json({
        status: "error",
        error: "Please login first"
      });
    }

    await verifyStudent(token);

    const studentSupabase = getAuthenticatedSupabase(token);

    const { data, error } = await studentSupabase
      .from("coding_attempt_history")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    return res.status(200).json({
      status: "success",
      attempts: data
    });

  } catch (error) {
    console.error("Fetch Coding Attempts Error:", error);

    return res.status(500).json({
      status: "error",
      error: error.message || "Unable to load coding history"
    });
  }
});

// ==========================================
// 9. SAVE STUDENT CODING PROGRESS
// ==========================================

app.post("/api/coding/progress", async (req, res) => {
  try {
    const token = getToken(req);

    if (!token) {
      return res.status(401).json({
        status: "error",
        error: "Please login first"
      });
    }

    const student = await verifyStudent(token);

    const {
      questionId,
      questionTitle,
      language,
      difficulty,
      score,
      isCorrect
    } = req.body;

    if (
      typeof questionId !== "string" ||
      !questionId.trim() ||
      typeof questionTitle !== "string" ||
      !questionTitle.trim() ||
      !["Python", "C", "C++", "Java"].includes(language) ||
      !["Beginner", "Intermediate", "Advanced"].includes(difficulty) ||
      !Number.isInteger(score) ||
      score < 0 ||
      score > 10 ||
      typeof isCorrect !== "boolean" ||
      score !== (isCorrect ? 10 : 0)
    ) {
      return res.status(400).json({
        status: "error",
        error: "Invalid progress details"
      });
    }

    const studentSupabase = getAuthenticatedSupabase(token);

    const { data, error } = await studentSupabase
      .from("coding_progress")
      .upsert(
        {
          student_id: student.id,
          question_id: questionId,
          question_title: questionTitle,
          language,
          difficulty,
          score,
          is_correct: isCorrect
        },
        {
          onConflict: "student_id,question_id"
        }
      )
      .select()
      .single();

    if (error) throw error;

    return res.status(200).json({
      status: "success",
      message: "Coding progress saved successfully",
      progress: data
    });

  } catch (error) {
    console.error("Coding Progress Error:", error);

    return res.status(500).json({
      status: "error",
      error: error.message || "Unable to save progress"
    });
  }
});

// ==========================================
// 10. GET STUDENT CODING PROGRESS
// ==========================================

app.get("/api/coding/progress", async (req, res) => {
  try {
    const token = getToken(req);

    if (!token) {
      return res.status(401).json({
        status: "error",
        error: "Please login first"
      });
    }

    await verifyStudent(token);

    const studentSupabase = getAuthenticatedSupabase(token);

    const { data, error } = await studentSupabase
      .from("coding_progress")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    return res.status(200).json({
      status: "success",
      progress: data
    });

  } catch (error) {
    console.error("Fetch Progress Error:", error);

    return res.status(500).json({
      status: "error",
      error: error.message || "Unable to fetch progress"
    });
  }
});

// ==========================================
// 11. UPLOAD PDF AND SAVE RAG DOCUMENTS
// ==========================================

const uploadPDF = upload.single("pdf");

app.post(
  "/api/documents/upload",
  (req, res, next) => {
    uploadPDF(req, res, (error) => {
      if (error) {
        return res.status(400).json({
          status: "error",
          error: error.message
        });
      }

      next();
    });
  },
  async (req, res) => {
    try {
      const token = getToken(req);

      if (!token) {
        return res.status(401).json({
          status: "error",
          error: "Please login first"
        });
      }

      const student = await verifyStudent(token);

      if (!req.file) {
        return res.status(400).json({
          status: "error",
          error: "Please upload a PDF file"
        });
      }

      const studentSupabase = getAuthenticatedSupabase(token);

      const pdfText = await extractPDFText(req.file.buffer);

      const result = await saveDocumentChunks(
        studentSupabase,
        student.id,
        req.file.originalname,
        pdfText
      );

      return res.status(200).json({
        status: "success",
        message: "PDF uploaded and processed successfully",
        fileName: req.file.originalname,
        totalChunks: result.totalChunks
      });

    } catch (error) {
      console.error("PDF Upload Error:", error);

      return res.status(500).json({
        status: "error",
        error: error.message || "Unable to process PDF"
      });
    }
  }
);

// ==========================================
// 12. START BACKEND SERVER
// ==========================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Placement Pro server running on port ${PORT}`);
});
