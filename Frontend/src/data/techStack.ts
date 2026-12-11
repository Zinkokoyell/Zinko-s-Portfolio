import type { TechStackLayer } from "@/types/portfolio";

/**
 * Verified technology stack grouped into 4 engineering layers.
 * Single source of truth — future additions/edits only require updating this array.
 * Technologies strictly verified from repo, knowledge base, and project files.
 */
export const TECH_STACK_LAYERS: readonly TechStackLayer[] = [
  {
    code: "01",
    label: "AI, ML & Vision",
    items: [
      "Python",
      "PyTorch",
      "OpenCV",
      "Scikit-learn",
      "NumPy",
      "Pandas",
      "Ultralytics YOLOv8",
      "Streamlit",
      "RAG / Vector Retrieval",
    ],
  },
  {
    code: "02",
    label: "Backend & APIs",
    items: [
      "FastAPI",
      "Java Spring Boot",
      "RESTful APIs",
      "MySQL",
      "Pydantic",
      "E-Token Security",
    ],
  },
  {
    code: "03",
    label: "Frontend & 3D",
    items: [
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Three.js · React Three Fiber · Drei",
      "Vite",
      "JavaScript (ES6+)",
      "HTML5",
      "CSS3",
    ],
  },
  {
    code: "04",
    label: "Tooling & Deploy",
    items: [
      "Git",
      "GitHub",
      "Postman",
      "Roboflow",
      "Google Colab",
    ],
  },
] as const;