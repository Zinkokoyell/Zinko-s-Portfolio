import type {
  HeroEditorialSlide,
  NavTab,
  PortfolioProject,
  QuickQueryItem,
} from "@/types/portfolio";

export const HERO_EDITORIAL_SLIDES: readonly HeroEditorialSlide[] = [
  {
    id: "portfolio-index",
    indexLabel: "01",
    microTag: "FIG. 01 // ZIN KO — PORTFOLIO INDEX",
    headlineLines: ["Zin Ko's", "Portfolio."],
    subSpec: "FULL-STACK DEVELOPER / AI SYSTEMS ENGINEER",
  },
  {
    id: "full-stack",
    indexLabel: "02",
    microTag: "FIG. 02 // END-TO-END ENGINEERING",
    headlineLines: ["Full-Stack", "Developer."],
    subSpec: "SCALABLE APIS / E-TOKEN SECURITY / MODERN UI",
  },
  {
    id: "ai-systems",
    indexLabel: "03",
    microTag: "FIG. 03 // APPLIED INTELLIGENCE",
    headlineLines: ["AI Systems", "Engineering."],
    subSpec: "LLM ORCHESTRATION / AGENTIC WORKFLOWS / EVALS",
  },
  {
    id: "full-rag",
    indexLabel: "04",
    microTag: "FIG. 04 // RETRIEVAL ARCHITECTURE",
    headlineLines: ["Full RAG", "Architectures."],
    subSpec: "VECTOR SEARCH / CONTEXT GROUNDING / LOW-LATENCY PIPELINES",
  },
];

export const NAV_ITEMS: readonly NavTab[] = ["Index", "Work", "AI Lab", "Info", "Contact"];

export const WORK_PROJECTS: readonly PortfolioProject[] = [
  {
    id: "work-mictdc-transcript-system",
    title: "Transcript Request System with E-Token Security",
    category: "Work",
    summary:
      "Academic transcript request portal with E-Token authentication, document verification workflows, and RESTful API integration. Built during a Full-Stack Web Developer internship at Myanmar ICT Development Corporation Public Company Limited (MICTDC) using Java Spring Boot and React.js.",
    stack: [
      "Java Spring Boot",
      "React.js",
      "Tailwind CSS",
      "TypeScript",
      "MySQL",
      "E-Token Security",
    ],
    year: "Internship",
  },
];

export const AI_LAB_PROJECTS: readonly PortfolioProject[] = [
  {
    id: "ailab-maritime-aerial-detection",
    title: "Maritime & Aerial Object Detection Prototype",
    category: "AI Lab",
    summary:
      "Computer vision pipeline using Ultralytics YOLOv8 to identify marine vessels and surface objects from aerial video feeds, with frame extraction, OpenCV bounding-box visualization, and an interactive Streamlit interface for video upload and inference testing.",
    stack: ["Python", "Ultralytics YOLOv8", "OpenCV", "Streamlit"],
    year: "2024",
  },
  {
    id: "ailab-water-quality-prediction",
    title: "Water Quality Prediction & Explainability Web App",
    category: "AI Lab",
    summary:
      "End-to-end binary classification web app evaluated across 20 water quality parameters (Safe vs. Unsafe). Serializes the trained Random Forest model (.pkl) for low-latency web inference with interactive Feature Importance breakdowns for transparent predictions.",
    stack: ["Python", "Scikit-learn Random Forest", "Pandas", "Streamlit"],
    year: "2024",
  },
  {
    id: "ailab-document-summarizer",
    title: "AI-Assisted Document Summarizer & Study Assistant",
    category: "AI Lab",
    summary:
      "Responsive web application integrating LLM APIs to summarize academic notes and generate structured Q&A flashcards for university students using structured system prompts.",
    stack: ["React.js", "JavaScript", "LLM APIs", "Prompt Engineering"],
    year: "2024",
  },
  {
    id: "ailab-course-student-management",
    title: "University Course & Student Management System",
    category: "AI Lab",
    summary:
      "Relational database schema and CRUD web application managing student enrollments, course schedules, and academic records with role-based access controls for administrators and students.",
    stack: ["Java", "MySQL", "HTML5", "CSS3", "JavaScript"],
    year: "2023",
  },
];

export const INFO_ITEMS: readonly PortfolioProject[] = [
  {
    id: "info-education",
    title: "University of Computer Studies, Taunggyi (UCSTGI)",
    category: "Info",
    summary:
      "Bachelor of Computer Science (B.C.Sc.) — Final Year (Awaiting Graduation). Taunggyi, Myanmar.",
    stack: ["Artificial Intelligence", "Data Structures & Algorithms", "Database Systems", "Software Engineering", "Computer Networks"],
    year: "Final Year",
  },
  {
    id: "info-capabilities-ai-cv",
    title: "AI & Computer Vision",
    category: "Info",
    summary: "Python, OpenCV, PyTorch, Scikit-learn, NumPy, Pandas",
    stack: ["Python", "OpenCV", "PyTorch", "Scikit-learn", "NumPy", "Pandas"],
    year: "Skills",
  },
  {
    id: "info-capabilities-ai-tools",
    title: "AI Tools & Workflow",
    category: "Info",
    summary: "AI Coding Agents, Cursor, GitHub Copilot, LLM APIs, Prompt Engineering",
    stack: ["AI Coding Agents", "Cursor", "GitHub Copilot", "LLM APIs", "Prompt Engineering"],
    year: "Skills",
  },
  {
    id: "info-capabilities-backend",
    title: "Backend & Security",
    category: "Info",
    summary: "Java, Spring Boot, RESTful APIs, FastAPI, E-Token Security, MySQL",
    stack: ["Java", "Spring Boot", "RESTful APIs", "FastAPI", "E-Token Security", "MySQL"],
    year: "Skills",
  },
  {
    id: "info-capabilities-frontend",
    title: "Frontend & UI",
    category: "Info",
    summary: "React.js, TypeScript, Tailwind CSS, JavaScript (ES6+), HTML5, CSS3, Streamlit",
    stack: ["React.js", "TypeScript", "Tailwind CSS", "JavaScript (ES6+)", "HTML5", "CSS3", "Streamlit"],
    year: "Skills",
  },
  {
    id: "info-capabilities-tools",
    title: "Tools & DevOps",
    category: "Info",
    summary: "Git, GitHub, Google Colab, Roboflow, Postman",
    stack: ["Git", "GitHub", "Google Colab", "Roboflow", "Postman"],
    year: "Skills",
  },
];

export const CONTACT_ITEMS: readonly PortfolioProject[] = [
  {
    id: "contact-email",
    title: "Email",
    category: "Contact",
    summary: "zinkokoyell@gmail.com",
    stack: ["Email"],
    year: "Contact",
  },
  {
    id: "contact-phone",
    title: "Phone",
    category: "Contact",
    summary: "09-966425051",
    stack: ["Phone"],
    year: "Contact",
  },
  {
    id: "contact-github",
    title: "GitHub",
    category: "Contact",
    summary: "https://github.com/Zinkokoyell",
    stack: ["GitHub"],
    year: "Contact",
  },
  {
    id: "contact-linkedin",
    title: "LinkedIn",
    category: "Contact",
    summary: "https://www.linkedin.com/in/zinkokoyell",
    stack: ["LinkedIn"],
    year: "Contact",
  },
];

export const QUERY_RESPONSES: Record<string, string> = {
  "Explain the Transcript Request System & E-Token stack":
    "A verifiable transcript platform built around signed, short-lived E-Tokens, issuer-bound claims, and replay-resistant validation.",
  "How does this portfolio's Hybrid RAG pipeline work?":
    "It combines dense vector retrieval with BM25 lexical matching via Reciprocal Rank Fusion (RRF), then streams grounded answers with source citations.",
  "What is Zin Ko's full-stack & AI engineering stack?":
    "Java Spring Boot, React.js, TypeScript, Python, FastAPI, MySQL, OpenCV, PyTorch, Scikit-learn, Streamlit, E-Token Security, Git, GitHub.",
  "What projects has Zin Ko built?":
    "Transcript Request System with E-Token Security (MICTDC internship), Maritime & Aerial Object Detection Prototype (YOLOv8), Water Quality Prediction & Explainability Web App (Random Forest), AI-Assisted Document Summarizer & Study Assistant (LLM APIs), and University Course & Student Management System (Java/MySQL).",
  "Where did Zin Ko study?":
    "University of Computer Studies, Taunggyi (UCSTGI) — Bachelor of Computer Science (B.C.Sc.), Final Year (Awaiting Graduation).",
  "How can I contact Zin Ko?":
    "Email: zinkokoyell@gmail.com | Phone: 09-966425051 | GitHub: https://github.com/Zinkokoyell | LinkedIn: https://www.linkedin.com/in/zinkokoyell | Location: Taunggyi, Myanmar",
};

export const QUICK_QUERIES: readonly QuickQueryItem[] = Object.entries(QUERY_RESPONSES).map(
  ([label, response], index) => ({
    indexLabel: `0${index + 1}`,
    label,
    response,
  }),
);

export const INITIAL_ASSISTANT_MESSAGE =
  "Ask about the E-Token system, production stack, or the work behind this portfolio.";

export const DEFAULT_TWIN_RESPONSE =
  "That sits at the intersection of system design, product judgment, and implementation. Let’s unpack the architecture.";
