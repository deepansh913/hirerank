// Skill normalization and matching.
// Skills are canonicalised through an alias map so that "NodeJS", "node.js"
// and "Node" all match the same canonical skill.

// Canonical skill dictionary used for resume parsing and matching.
export const SKILL_DICTIONARY: string[] = [
  "JavaScript", "TypeScript", "Python", "Java", "C++", "C#", "Go", "Rust", "Ruby", "PHP", "Swift", "Kotlin", "Scala", "R",
  "React", "Next.js", "Vue", "Angular", "Svelte", "Redux", "Node.js", "Express", "NestJS", "Django", "Flask", "FastAPI",
  "Spring", "Spring Boot", ".NET", "ASP.NET", "Laravel", "Ruby on Rails",
  "HTML", "CSS", "Tailwind CSS", "Sass", "GraphQL", "REST APIs", "gRPC", "WebSockets",
  "PostgreSQL", "MySQL", "SQLite", "MongoDB", "Redis", "Elasticsearch", "Cassandra", "DynamoDB", "Oracle", "SQL",
  "AWS", "Azure", "Google Cloud", "Docker", "Kubernetes", "Terraform", "CI/CD", "Jenkins", "GitHub Actions", "GitLab CI",
  "Linux", "Nginx", "Apache", "Serverless", "Lambda",
  "Machine Learning", "Deep Learning", "TensorFlow", "PyTorch", "scikit-learn", "NLP", "Computer Vision", "Pandas", "NumPy",
  "Data Structures", "Algorithms", "System Design", "Microservices", "Distributed Systems",
  "Testing", "Jest", "Vitest", "Cypress", "Playwright", "Selenium", "Unit Testing", "TDD",
  "Git", "Agile", "Scrum", "Kanban", "Jira", "Confluence",
  "Android", "iOS", "React Native", "Flutter",
  "Security", "OWASP", "Penetration Testing", "OAuth", "JWT",
  "Blockchain", "Solidity", "Web3",
  "Figma", "UI/UX Design", "Design Systems", "Accessibility",
  "Product Management", "Data Analysis", "Excel", "Tableau", "Power BI",
  "Communication", "Leadership", "Project Management",
];

// Alias -> canonical skill. Keys are normalised (lowercase, punctuation-stripped).
const ALIASES: Record<string, string> = {
  js: "JavaScript",
  javascript: "JavaScript",
  "java script": "JavaScript",
  ts: "TypeScript",
  typescript: "TypeScript",
  "type script": "TypeScript",
  py: "Python",
  python: "Python",
  python3: "Python",
  "c++": "C++",
  cpp: "C++",
  "c#": "C#",
  csharp: "C#",
  golang: "Go",
  go: "Go",
  "golang/go": "Go",
  node: "Node.js",
  nodejs: "Node.js",
  "node.js": "Node.js",
  react: "React",
  reactjs: "React",
  "react.js": "React",
  reactnative: "React Native",
  "react native": "React Native",
  next: "Next.js",
  nextjs: "Next.js",
  "next.js": "Next.js",
  vue: "Vue",
  vuejs: "Vue",
  "vue.js": "Vue",
  angular: "Angular",
  angularjs: "Angular",
  svelte: "Svelte",
  redux: "Redux",
  express: "Express",
  expressjs: "Express",
  nest: "NestJS",
  nestjs: "NestJS",
  "nest.js": "NestJS",
  django: "Django",
  flask: "Flask",
  fastapi: "FastAPI",
  spring: "Spring",
  springboot: "Spring Boot",
  "spring boot": "Spring Boot",
  dotnet: ".NET",
  ".net": ".NET",
  "asp.net": "ASP.NET",
  aspnet: "ASP.NET",
  laravel: "Laravel",
  rails: "Ruby on Rails",
  "ruby on rails": "Ruby on Rails",
  ror: "Ruby on Rails",
  html: "HTML",
  "html5": "HTML",
  css: "CSS",
  css3: "CSS",
  tailwind: "Tailwind CSS",
  "tailwind css": "Tailwind CSS",
  tailwindcss: "Tailwind CSS",
  sass: "Sass",
  scss: "Sass",
  graphql: "GraphQL",
  rest: "REST APIs",
  "rest api": "REST APIs",
  "rest apis": "REST APIs",
  "restful": "REST APIs",
  "restful apis": "REST APIs",
  api: "REST APIs",
  apis: "REST APIs",
  grpc: "gRPC",
  websockets: "WebSockets",
  websocket: "WebSockets",
  postgres: "PostgreSQL",
  postgresql: "PostgreSQL",
  "postgres sql": "PostgreSQL",
  pg: "PostgreSQL",
  mysql: "MySQL",
  sqlite: "SQLite",
  mongo: "MongoDB",
  mongodb: "MongoDB",
  "mongo db": "MongoDB",
  redis: "Redis",
  elasticsearch: "Elasticsearch",
  "elastic search": "Elasticsearch",
  es: "Elasticsearch",
  cassandra: "Cassandra",
  dynamodb: "DynamoDB",
  oracle: "Oracle",
  sql: "SQL",
  "sql databases": "SQL",
  aws: "AWS",
  "amazon web services": "AWS",
  azure: "Azure",
  "microsoft azure": "Azure",
  gcp: "Google Cloud",
  "google cloud": "Google Cloud",
  "google cloud platform": "Google Cloud",
  docker: "Docker",
  kubernetes: "Kubernetes",
  k8s: "Kubernetes",
  terraform: "Terraform",
  cicd: "CI/CD",
  "ci/cd": "CI/CD",
  "continuous integration": "CI/CD",
  jenkins: "Jenkins",
  "github actions": "GitHub Actions",
  githubactions: "GitHub Actions",
  "gitlab ci": "GitLab CI",
  linux: "Linux",
  ubuntu: "Linux",
  nginx: "Nginx",
  apache: "Apache",
  serverless: "Serverless",
  lambda: "Lambda",
  "aws lambda": "Lambda",
  ml: "Machine Learning",
  "machine learning": "Machine Learning",
  "deep learning": "Deep Learning",
  dl: "Deep Learning",
  tensorflow: "TensorFlow",
  pytorch: "PyTorch",
  "scikit-learn": "scikit-learn",
  scikitlearn: "scikit-learn",
  sklearn: "scikit-learn",
  nlp: "NLP",
  "natural language processing": "NLP",
  "computer vision": "Computer Vision",
  cv: "Computer Vision",
  pandas: "Pandas",
  numpy: "NumPy",
  "data structures": "Data Structures",
  "data structure": "Data Structures",
  algorithms: "Algorithms",
  "system design": "System Design",
  "systems design": "System Design",
  microservices: "Microservices",
  "micro services": "Microservices",
  "distributed systems": "Distributed Systems",
  testing: "Testing",
  jest: "Jest",
  vitest: "Vitest",
  cypress: "Cypress",
  playwright: "Playwright",
  selenium: "Selenium",
  "unit testing": "Unit Testing",
  tdd: "TDD",
  "test driven development": "TDD",
  git: "Git",
  github: "Git",
  gitlab: "Git",
  agile: "Agile",
  scrum: "Scrum",
  kanban: "Kanban",
  jira: "Jira",
  confluence: "Confluence",
  android: "Android",
  ios: "iOS",
  flutter: "Flutter",
  security: "Security",
  owasp: "OWASP",
  oauth: "OAuth",
  jwt: "JWT",
  blockchain: "Blockchain",
  solidity: "Solidity",
  web3: "Web3",
  figma: "Figma",
  "ui/ux": "UI/UX Design",
  "ui ux": "UI/UX Design",
  "ux design": "UI/UX Design",
  "ux/ui design": "UI/UX Design",
  "design systems": "Design Systems",
  accessibility: "Accessibility",
  a11y: "Accessibility",
  "product management": "Product Management",
  "data analysis": "Data Analysis",
  excel: "Excel",
  tableau: "Tableau",
  "power bi": "Power BI",
  powerbi: "Power BI",
  communication: "Communication",
  leadership: "Leadership",
  "project management": "Project Management",
};

/** Normalise a raw skill string to its canonical form (or a cleaned version). */
export function normalizeSkill(raw: string): string | null {
  const cleaned = raw.trim().replace(/\s+/g, " ");
  if (!cleaned || cleaned.length > 60) return null;
  const key = cleaned
    .toLowerCase()
    .replace(/[().]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (ALIASES[key]) return ALIASES[key];
  // Try punctuation-free single-token match (e.g. "NodeJS" -> "nodejs").
  const squashed = key.replace(/[^a-z0-9#+]/g, "");
  if (ALIASES[squashed]) return ALIASES[squashed];
  // Already canonical?
  const canonical = SKILL_DICTIONARY.find(
    (s) => s.toLowerCase() === cleaned.toLowerCase(),
  );
  return canonical ?? cleaned;
}

/** Normalise a list of skills, de-duplicating by canonical form. */
export function normalizeSkillList(skills: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of skills) {
    const n = normalizeSkill(s);
    if (!n) continue;
    const key = n.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(n);
    }
  }
  return out;
}

/** Case-insensitive canonical equality between two skill labels. */
export function skillsEqual(a: string, b: string): boolean {
  return normalizeSkill(a)?.toLowerCase() === normalizeSkill(b)?.toLowerCase();
}
