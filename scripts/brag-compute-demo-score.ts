// One-off helper for the /brag launch video: runs the REAL production ranking
// engine on the landing page's own LiveDemo sample inputs, so the video shows a
// score that is actually computed by HireRank (not invented for the video).
import { rankResume } from "../src/services/ranking/engine";

const SAMPLE_RESUME = `Aisha Rahman — Backend Engineer
Skills: TypeScript, Node.js, PostgreSQL, Docker, REST APIs, Git
Experience: 4 years building APIs. Built a payments service that processed 2M transactions/day and reduced latency by 40%. Designed the schema and wrote the migration tooling for PostgreSQL.
Projects: order-api (Node.js, PostgreSQL, Docker) — deployed with CI/CD.`;

const SAMPLE_JOB = `Senior Backend Engineer — build and scale our payments platform. You will design REST APIs, own PostgreSQL schema design, and ship services in Docker on AWS.`;
const SAMPLE_REQUIRED = "TypeScript, Node.js, PostgreSQL, REST APIs";
const SAMPLE_PREFERRED = "Docker, AWS";

const result = rankResume({
  resumeText: SAMPLE_RESUME,
  parsed: null,
  job: {
    title: "Demo role",
    description: SAMPLE_JOB,
    requiredSkills: SAMPLE_REQUIRED.split(",").map((s) => s.trim()).filter(Boolean),
    preferredSkills: SAMPLE_PREFERRED.split(",").map((s) => s.trim()).filter(Boolean),
    minExperienceYears: 2,
    experienceLevel: "MID",
  },
});

console.log(JSON.stringify(result, null, 2));