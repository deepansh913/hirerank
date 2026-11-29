// Shared report data (TOC, figure/table lists, abbreviations, references)
// used by both the PDF and DOCX builders so the two editions stay identical.

export const TOC = [
  ["CERTIFICATE", "2"], ["DECLARATION", "3"], ["ACKNOWLEDGEMENT", "4"], ["ABSTRACT", "5"],
  ["TABLE OF CONTENTS", "6"], ["LIST OF FIGURES, TABLES AND ABBREVIATIONS", "7"],
  ["CHAPTER 1 — INTRODUCTION", "8", "1.1 Introduction to the Project (8) · 1.2 Background of the Problem (8) · 1.3 Problem Statement (9) · 1.4 Motivation (9) · 1.5 Project Objectives (9) · 1.6 Scope of the Project (10) · 1.7 Significance of the Project (10) · 1.8 Proposed Solution (10) · 1.9 Organisation of the Report (10)"],
  ["CHAPTER 2 — LITERATURE REVIEW AND EXISTING SYSTEMS", "11", "2.1 Introduction (11) · 2.2 Background Research (11) · 2.3 Existing Approaches (11) · 2.4 Limitations of Traditional Systems (12) · 2.5 Review of Related Technologies (12) · 2.6 Comparison of Existing and Proposed Systems (12) · 2.7 Research Gap (13) · 2.8 Summary (13) · 2.9 Analysis of Design Precedents (14)"],
  ["CHAPTER 3 — REQUIREMENTS ANALYSIS AND FEASIBILITY STUDY", "15", "3.1 Introduction (15) · 3.2 Functional Requirements (15) · 3.3 Non-Functional Requirements (16) · 3.4 Hardware Requirements (16) · 3.5 Software Requirements (16) · 3.6 Development Environment (17) · 3.7 User Requirements (17) · 3.8 System Constraints (17) · 3.9 Feasibility Analysis (17) · 3.10 Use Cases (18)"],
  ["CHAPTER 4 — SYSTEM ANALYSIS AND DESIGN", "19", "4.1 System Overview (19) · 4.2 System Architecture (19) · 4.3 Architectural Design (20) · 4.4 Frontend Architecture (20) · 4.5 Backend Architecture (20) · 4.6 Database Design (21) · 4.7 API Design (22) · 4.8 Data Flow (23) · 4.9 User Interface Design (24) · 4.10 UML Diagrams (24) · 4.11 Module Interaction (26)"],
  ["CHAPTER 5 — SYSTEM IMPLEMENTATION", "27", "5.1 Introduction (27) · 5.2 Development Environment (27) · 5.3 Technology Stack (27) · 5.4 Frontend Implementation (27) · 5.5 Backend Implementation (28) · 5.6 Database Implementation (28) · 5.7 API Integration (28) · 5.8 AI/ML Implementation (29) · 5.9 Authentication and Authorization (30) · 5.10 Module-Wise Implementation (30) · 5.11 Error Handling (31) · 5.12 Security Considerations (31) · 5.13 Integration of Modules (31)"],
  ["CHAPTER 6 — TESTING AND VALIDATION", "32", "6.1 Introduction (32) · 6.2 Testing Objectives (32) · 6.3 Testing Methodology (32) · 6.4 Unit Testing (32) · 6.5 Integration Testing (33) · 6.6 System and Functional Testing (33) · 6.7 UI, API, Security and Performance Testing (33) · 6.8 Test Results (34)"],
  ["CHAPTER 7 — RESULTS AND DISCUSSION", "35", "7.1 Introduction (35) · 7.2 Application Output (35) · 7.3 Functional Results (35) · 7.4 User Interface Results (36) · 7.5 System Performance (36) · 7.6 Limitations (36)"],
  ["CHAPTER 8 — CONCLUSION AND FUTURE SCOPE", "37", "8.1 Conclusion (37) · 8.2 Project Achievements (37) · 8.3 Current Limitations (38) · 8.4 Future Enhancements (38) · 8.5 Scalability (38) · 8.6 Opportunities for Improvement (38)"],
  ["REFERENCES", "39"], ["APPENDICES", "40"],
];

export const FIGURES = [
  "Figure 4.1  HireRank system architecture",
  "Figure 4.2  Use case diagram",
  "Figure 4.3  Data flow diagram (Level 0)",
  "Figure 4.4  Data flow diagram (Level 1)",
  "Figure 4.5  Activity diagram — apply and prepare flows",
  "Figure 4.6  Sequence diagram — scored application submission",
  "Figure 4.7  Class diagram — core domain model",
  "Figure 4.8  Entity–relationship diagram (core tables)",
];

export const TABLES = [
  "Table 2.1  Comparison of existing approaches and HireRank",
  "Table 3.1  Functional requirements",
  "Table 3.2  Software stack (versions from package.json)",
  "Table 4.1  API route summary",
  "Table 6.1  Test suites and coverage focus",
  "Table 7.1  Measured performance (production mode, warm)",
];

export const ABBR = [
  ["API", "Application Programming Interface"],
  ["ATS", "Applicant Tracking System"],
  ["CRUD", "Create, Read, Update, Delete"],
  ["CSV", "Comma-Separated Values"],
  ["DFD", "Data Flow Diagram"],
  ["ER", "Entity–Relationship"],
  ["FR", "Functional Requirement"],
  ["HTTP", "Hypertext Transfer Protocol"],
  ["JSON", "JavaScript Object Notation"],
  ["JWT", "JSON Web Token"],
  ["LLM", "Large Language Model"],
  ["ORM", "Object-Relational Mapping"],
  ["RSC", "React Server Components"],
  ["SSE", "Server-Sent Events"],
  ["SQL", "Structured Query Language"],
  ["UML", "Unified Modeling Language"],
];

export const REFS = [
  "[1] Vercel, “Next.js Documentation — App Router,” 2026. [Online]. Available: https://nextjs.org/docs",
  "[2] Meta, “React Documentation,” 2026. [Online]. Available: https://react.dev/learn",
  "[3] Prisma, “Prisma ORM Documentation,” 2026. [Online]. Available: https://www.prisma.io/docs",
  "[4] Zod, “Zod Documentation,” 2026. [Online]. Available: https://zod.dev",
  "[5] jose Contributors, “jose — JSON Web Token library,” 2026. [Online]. Available: https://github.com/panva/jose",
  "[6] Mozilla, “PDF.js — PDF parsing in JavaScript,” 2026. [Online]. Available: https://mozilla.github.io/pdf.js/",
  "[7] Mammoth.js Contributors, “Mammoth — Convert .docx to HTML,” 2026. [Online]. Available: https://github.com/mwilliamson/mammoth.js",
  "[8] Vitest Contributors, “Vitest — Blazing Fast Unit Test Framework,” 2026. [Online]. Available: https://vitest.dev",
  "[9] Tailwind Labs, “Tailwind CSS Documentation,” 2026. [Online]. Available: https://tailwindcss.com/docs",
  "[10] Recharts Contributors, “Recharts — Composed Charting Library,” 2026. [Online]. Available: https://recharts.org",
  "[11] remark Contributors, “react-markdown,” 2026. [Online]. Available: https://remarkjs.github.io/react-markdown/",
  "[12] Ashby, “Ashby Product Documentation and Fairness Policy,” 2026. [Online]. Available: https://www.ashbyhq.com",
  "[13] Greenhouse Software, “Greenhouse — Structured Hiring and Interview Kits,” 2026. [Online]. Available: https://www.greenhouse.io",
  "[14] Lever, “Lever — Talent Acquisition Suite,” 2026. [Online]. Available: https://www.lever.co",
  "[15] Teal, “Teal — Resume Match Score and Job Tracker,” 2026. [Online]. Available: https://www.tealhq.com",
  "[16] Jobscan, “Jobscan — ATS Resume Optimization,” 2026. [Online]. Available: https://www.jobscan.co",
  "[17] LinkedIn Learning, “Role Guides and Skill Evaluations,” 2026. [Online]. Available: https://www.linkedin.com/learning/",
  "[18] Kamran Ahmed, “developer-roadmap — roadmap.sh,” 2026. [Online]. Available: https://roadmap.sh",
  "[19] Linear, “Linear Design System and Engineering Blog,” 2026. [Online]. Available: https://linear.app",
  "[20] Stripe, “Stripe — Design and Engineering Writing,” 2026. [Online]. Available: https://stripe.com",
  "[21] Ollama, “Ollama — Run Large Language Models Locally,” 2026. [Online]. Available: https://ollama.com",
  "[22] Google, “Gemini API Documentation,” 2026. [Online]. Available: https://ai.google.dev/gemini-api/docs",
  "[23] Open Web Application Security Project, “OWASP Top Ten,” 2026. [Online]. Available: https://owasp.org/www-project-top-ten/",
  "[24] U.S. Department of Labor, “O*NET OnLine — Occupational Information,” 2026. [Online]. Available: https://www.onetonline.org",
];