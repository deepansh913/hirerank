// Seed data for local development and demos.
// Run with: npm run db:seed   (tsx prisma/seed.ts)
//
// Creates 2 companies with HR accounts, 2 candidates with real (generated)
// PDF resumes, 4 jobs, and a set of scored applications in various pipeline
// stages. Wipes existing data first — do NOT run against production data.

import "../scripts/load-env";
import { prisma } from "../src/lib/db/prisma";
import { hashPassword } from "../src/lib/auth/password";
import { storeResumeFile } from "../src/lib/storage/files";
import { parseResumeText } from "../src/services/resume/parsing/parse";
import { submitApplication, scoreApplication, changeApplicationStatus } from "../src/services/applications/service";
import { createRoadmapFromJob, updateTaskStatus } from "../src/services/roadmap/service";
import type { ParsedResume } from "../src/lib/types";

// ── Minimal valid single-page PDF generator (ASCII text only) ──────────

function escapePdfText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function makePdf(lines: string[]): Buffer {
  const content = [
    "BT",
    "/F1 11 Tf",
    "14 TL",
    "50 760 Td",
    ...lines.map((l, i) => (i === 0 ? `(${escapePdfText(l)}) Tj` : `T* (${escapePdfText(l)}) Tj`)),
    "ET",
  ].join("\n");

  const objects: Record<number, string> = {
    1: "<< /Type /Catalog /Pages 2 0 R >>",
    2: "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    3: "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    4: "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    5: `<< /Length ${Buffer.byteLength(content, "latin1")} >>\nstream\n${content}\nendstream`,
  };

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (let i = 1; i <= 5; i++) {
    offsets[i] = Buffer.byteLength(pdf, "latin1");
    pdf += `${i} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefStart = Buffer.byteLength(pdf, "latin1");
  pdf += "xref\n0 6\n0000000000 65535 f \n";
  for (let i = 1; i <= 5; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}

// ── Demo resume texts ──────────────────────────────────────────────────

const ALICE_RESUME_LINES = [
  "Alice Johnson",
  "alice@example.com | +1 555 010 2030 | Bengaluru, India",
  "Summary",
  "Backend engineer with 6 years of experience building distributed systems and REST APIs.",
  "Skills",
  "TypeScript, Node.js, PostgreSQL, Redis, Docker, Kubernetes, AWS, GraphQL, REST APIs, Git, CI/CD, System Design",
  "Experience",
  "Senior Software Engineer | TechNova Labs | 2021 - Present",
  "- Built and scaled REST APIs serving 2M requests per day using Node.js and PostgreSQL.",
  "- Designed event-driven microservices with Redis and Kubernetes on AWS.",
  "Software Engineer | CloudPeak Systems | 2018 - 2021",
  "- Developed customer-facing dashboards with React and TypeScript.",
  "- Implemented CI/CD pipelines with GitHub Actions and Docker.",
  "Education",
  "B.Tech Computer Science, Indian Institute of Technology Delhi, 2014 - 2018",
  "Projects",
  "- HireRank: open-source resume ranking tool built with Node.js, PostgreSQL and Docker.",
  "- Realtime Chat: WebSockets based chat app with Redis and Kubernetes.",
  "Certifications",
  "- AWS Certified Solutions Architect, 2023",
  "Languages",
  "- English (fluent), Hindi (native)",
];

const BOB_RESUME_LINES = [
  "Bob Smith",
  "bob@example.com | +1 555 010 9988 | Remote",
  "Summary",
  "Frontend engineer with 4 years of experience building web apps with React and TypeScript.",
  "Skills",
  "JavaScript, TypeScript, React, HTML, CSS, Tailwind CSS, Redux, Jest, Git, Figma",
  "Experience",
  "Frontend Developer | CloudPeak Systems | 2020 - Present",
  "- Built accessible dashboards with React, TypeScript and Tailwind CSS.",
  "- Improved page load performance by 40 percent.",
  "Junior Developer | Freelance | 2019 - 2020",
  "- Developed landing pages and small business websites.",
  "Education",
  "B.Sc Computer Science, University of Mumbai, 2015 - 2019",
  "Projects",
  "- ShopFront: e-commerce UI built with React and Redux.",
  "Languages",
  "- English (fluent)",
];

// ── Seed ───────────────────────────────────────────────────────────────

const DEMO_PASSWORD = "Password123"; // meets the password policy; demo only

async function main() {
  console.log("[seed] Wiping existing data…");
  await prisma.$transaction([
    prisma.chatMessage.deleteMany(),
    prisma.chatConversation.deleteMany(),
    prisma.learningResource.deleteMany(),
    prisma.roadmapProgress.deleteMany(),
    prisma.roadmapTask.deleteMany(),
    prisma.roadmapPhase.deleteMany(),
    prisma.careerRoadmap.deleteMany(),
    prisma.candidateSkill.deleteMany(),
    prisma.candidateProject.deleteMany(),
    prisma.aIUsageLog.deleteMany(),
    prisma.applicationScore.deleteMany(),
    prisma.candidateNote.deleteMany(),
    prisma.applicationStatusHistory.deleteMany(),
    prisma.interview.deleteMany(),
    prisma.application.deleteMany(),
    prisma.savedJob.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.resume.deleteMany(),
    prisma.job.deleteMany(),
    prisma.hRProfile.deleteMany(),
    prisma.candidateProfile.deleteMany(),
    prisma.company.deleteMany(),
    prisma.auditLog.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  console.log("[seed] Creating companies, HR users and candidates…");
  const passwordHash = await hashPassword(DEMO_PASSWORD);

  const hrNova = await prisma.user.create({
    data: {
      name: "Priya Sharma",
      email: "hr@technova.io",
      passwordHash,
      role: "HR",
      hrProfile: {
        create: {
          jobTitle: "Head of Talent",
          company: {
            create: {
              name: "TechNova Labs",
              description:
                "TechNova Labs builds developer tools and cloud infrastructure for startups. We are a remote-first team of 120 engineers across 9 countries.",
              website: "https://technova.example.com",
              industry: "Developer Tools",
              location: "Bengaluru, India",
              size: "101-200 employees",
              contactEmail: "careers@technova.io",
            },
          },
        },
      },
    },
    include: { hrProfile: { include: { company: true } } },
  });

  const hrPeak = await prisma.user.create({
    data: {
      name: "Daniel Reyes",
      email: "hr@cloudpeak.io",
      passwordHash,
      role: "HR",
      hrProfile: {
        create: {
          jobTitle: "Recruiter",
          company: {
            create: {
              name: "CloudPeak Systems",
              description:
                "CloudPeak Systems provides managed cloud and DevOps services to mid-size companies. Offices in Bengaluru and Austin.",
              website: "https://cloudpeak.example.com",
              industry: "Cloud Services",
              location: "Bengaluru, India",
              size: "201-500 employees",
              contactEmail: "jobs@cloudpeak.io",
            },
          },
        },
      },
    },
    include: { hrProfile: { include: { company: true } } },
  });

  const alice = await prisma.user.create({
    data: {
      name: "Alice Johnson",
      email: "alice@example.com",
      passwordHash,
      role: "CANDIDATE",
      candidateProfile: {
        create: {
          phone: "+1 555 010 2030",
          location: "Bengaluru, India",
          headline: "Senior Backend Engineer",
          summary: "Backend engineer with 6 years of experience in distributed systems, APIs and cloud infrastructure.",
          skills: ["TypeScript", "Node.js", "PostgreSQL", "Redis", "Docker", "Kubernetes", "AWS", "GraphQL"],
          preferredJobTitles: ["Backend Engineer", "Senior Software Engineer"],
          preferredLocations: ["Bengaluru", "Remote"],
          preferredEmploymentTypes: ["FULL_TIME"],
          expectedSalaryMin: 120000,
          expectedSalaryMax: 200000,
        },
      },
    },
    include: { candidateProfile: true },
  });

  const bob = await prisma.user.create({
    data: {
      name: "Bob Smith",
      email: "bob@example.com",
      passwordHash,
      role: "CANDIDATE",
      candidateProfile: {
        create: {
          phone: "+1 555 010 9988",
          location: "Remote",
          headline: "Frontend Engineer",
          summary: "Frontend engineer focused on accessible, fast web apps with React and TypeScript.",
          skills: ["JavaScript", "TypeScript", "React", "HTML", "CSS", "Tailwind CSS", "Redux", "Jest"],
          preferredJobTitles: ["Frontend Engineer", "Frontend Developer"],
          preferredLocations: ["Remote"],
          preferredEmploymentTypes: ["FULL_TIME", "CONTRACT"],
          expectedSalaryMin: 70000,
          expectedSalaryMax: 130000,
        },
      },
    },
    include: { candidateProfile: true },
  });

  const novaCompanyId = hrNova.hrProfile!.companyId;
  const peakCompanyId = hrPeak.hrProfile!.companyId;

  console.log("[seed] Creating jobs…");
  const futureDeadline = new Date(Date.now() + 60 * 86400000);
  const pastDeadline = new Date(Date.now() - 10 * 86400000);

  const jobBackend = await prisma.job.create({
    data: {
      companyId: novaCompanyId,
      createdById: hrNova.id,
      title: "Senior Backend Engineer",
      department: "Engineering",
      description:
        "Own the design and development of our core API platform. You will build distributed services, data pipelines and integrations used by thousands of customers.",
      responsibilities:
        "Design and ship backend services and APIs\nOwn system reliability and performance\nMentor engineers and drive code review culture\nCollaborate with product on roadmap",
      requirements:
        "5+ years of backend experience\nStrong TypeScript and Node.js skills\nExperience with PostgreSQL and caching (Redis)\nDocker and Kubernetes in production\nSolid understanding of system design",
      benefits: "Competitive salary, ESOPs, remote-first, health insurance, learning budget",
      requiredSkills: ["TypeScript", "Node.js", "PostgreSQL", "Docker"],
      preferredSkills: ["Kubernetes", "AWS", "GraphQL", "Redis"],
      employmentType: "FULL_TIME",
      workplaceType: "REMOTE",
      experienceLevel: "SENIOR",
      minExperienceYears: 5,
      location: "Remote (India)",
      salaryMin: 140000,
      salaryMax: 190000,
      currency: "USD",
      salaryVisible: true,
      openings: 2,
      deadline: futureDeadline,
      status: "PUBLISHED",
    },
  });

  const jobFrontend = await prisma.job.create({
    data: {
      companyId: novaCompanyId,
      createdById: hrNova.id,
      title: "Frontend Engineer",
      department: "Engineering",
      description:
        "Build delightful, accessible user interfaces for our developer dashboard. You will work closely with design and backend teams.",
      responsibilities:
        "Develop and maintain React applications\nOwn UI performance and accessibility\nCollaborate with designers on design systems",
      requirements:
        "2+ years of frontend experience\nStrong React and TypeScript skills\nExperience with HTML, CSS and modern tooling\nEye for UX details",
      benefits: "Competitive salary, hybrid office in Bengaluru, health insurance",
      requiredSkills: ["React", "TypeScript", "HTML", "CSS"],
      preferredSkills: ["Tailwind CSS", "Redux", "Jest"],
      employmentType: "FULL_TIME",
      workplaceType: "HYBRID",
      experienceLevel: "MID",
      minExperienceYears: 2,
      location: "Bengaluru, India",
      salaryMin: 80000,
      salaryMax: 120000,
      currency: "USD",
      salaryVisible: true,
      openings: 1,
      deadline: futureDeadline,
      status: "PUBLISHED",
    },
  });

  const jobDevOps = await prisma.job.create({
    data: {
      companyId: peakCompanyId,
      createdById: hrPeak.id,
      title: "DevOps Engineer",
      department: "Infrastructure",
      description:
        "Help our customers run reliable infrastructure on AWS. You will automate deployments, manage Kubernetes clusters and improve observability.",
      responsibilities:
        "Manage Kubernetes clusters on AWS\nAutomate CI/CD pipelines\nImprove monitoring and incident response",
      requirements:
        "3+ years in DevOps/SRE roles\nDocker, Kubernetes and AWS hands-on\nCI/CD tooling (GitHub Actions, Jenkins)\nLinux administration",
      benefits: "Remote contract, flexible hours, top-of-market rate",
      requiredSkills: ["Docker", "Kubernetes", "AWS", "CI/CD", "Linux"],
      preferredSkills: ["Terraform", "Nginx", "Serverless"],
      employmentType: "CONTRACT",
      workplaceType: "REMOTE",
      experienceLevel: "MID",
      minExperienceYears: 3,
      location: "Remote",
      salaryMin: 90,
      salaryMax: 130,
      currency: "USD",
      salaryVisible: true,
      openings: 3,
      deadline: futureDeadline,
      status: "PUBLISHED",
    },
  });

  await prisma.job.create({
    data: {
      companyId: peakCompanyId,
      createdById: hrPeak.id,
      title: "Product Designer",
      department: "Design",
      description: "Design simple, useful experiences for our cloud console. Draft — not yet published.",
      requiredSkills: ["Figma", "UI/UX Design"],
      preferredSkills: ["Design Systems", "Accessibility"],
      employmentType: "FULL_TIME",
      workplaceType: "ONSITE",
      experienceLevel: "MID",
      minExperienceYears: 3,
      location: "Bengaluru, India",
      currency: "USD",
      salaryVisible: false,
      openings: 1,
      status: "DRAFT",
    },
  });

  await prisma.job.create({
    data: {
      companyId: novaCompanyId,
      createdById: hrNova.id,
      title: "Machine Learning Engineer (closed)",
      department: "AI",
      description: "Work on ranking and recommendation models. This posting is closed.",
      requiredSkills: ["Python", "Machine Learning", "PyTorch"],
      preferredSkills: ["NLP", "TensorFlow"],
      employmentType: "FULL_TIME",
      workplaceType: "HYBRID",
      experienceLevel: "SENIOR",
      minExperienceYears: 4,
      location: "Bengaluru, India",
      currency: "USD",
      salaryVisible: true,
      openings: 1,
      deadline: pastDeadline,
      status: "CLOSED",
    },
  });

  console.log("[seed] Generating PDF resumes and parsing them…");
  async function createResume(
    candidateProfileId: string,
    filename: string,
    lines: string[],
  ) {
    const pdf = makePdf(lines);
    const storagePath = await storeResumeFile("pdf", pdf);
    const text = lines.join("\n");
    const parsed = parseResumeText(text);
    return prisma.resume.create({
      data: {
        candidateId: candidateProfileId,
        originalFilename: filename,
        storagePath,
        fileType: "pdf",
        fileSize: pdf.length,
        extractedText: text,
        parsedData: parsed as unknown as import("@prisma/client").Prisma.InputJsonValue,
        parsingStatus: "COMPLETED",
        isDefault: true,
      },
    });
  }

  const aliceResume = await createResume(alice.candidateProfile!.id, "alice-johnson-resume.pdf", ALICE_RESUME_LINES);
  const bobResume = await createResume(bob.candidateProfile!.id, "bob-smith-resume.pdf", BOB_RESUME_LINES);

  console.log("[seed] Creating applications and scores…");
  const aliceProfileId = alice.candidateProfile!.id;
  const bobProfileId = bob.candidateProfile!.id;

  const appAliceBackend = await submitApplication({
    candidateId: aliceProfileId,
    candidateUserId: alice.id,
    jobId: jobBackend.id,
    resumeId: aliceResume.id,
    coverLetter: "I have built and scaled Node.js APIs at TechNova-scale traffic and would love to contribute to your platform.",
  });
  const appAliceFrontend = await submitApplication({
    candidateId: aliceProfileId,
    candidateUserId: alice.id,
    jobId: jobFrontend.id,
    resumeId: aliceResume.id,
    coverLetter: "",
  });
  const appBobFrontend = await submitApplication({
    candidateId: bobProfileId,
    candidateUserId: bob.id,
    jobId: jobFrontend.id,
    resumeId: bobResume.id,
    coverLetter: "I am a frontend engineer with 4 years of experience building React dashboards.",
  });
  const appBobBackend = await submitApplication({
    candidateId: bobProfileId,
    candidateUserId: bob.id,
    jobId: jobBackend.id,
    resumeId: bobResume.id,
  });

  // Scores are computed at submission; rescore explicitly to be sure.
  for (const id of [appAliceBackend.applicationId, appAliceFrontend.applicationId, appBobFrontend.applicationId, appBobBackend.applicationId]) {
    await scoreApplication(id, alice.id);
  }

  console.log("[seed] Moving applications through the pipeline…");
  await changeApplicationStatus({
    applicationId: appAliceBackend.applicationId,
    newStatus: "UNDER_REVIEW",
    actorId: hrNova.id,
    note: "Strong backend background.",
    scope: "HR",
  });
  await changeApplicationStatus({
    applicationId: appAliceBackend.applicationId,
    newStatus: "SHORTLISTED",
    actorId: hrNova.id,
    note: "Shortlisted for technical interview.",
    scope: "HR",
  });
  await changeApplicationStatus({
    applicationId: appBobFrontend.applicationId,
    newStatus: "INTERVIEW",
    actorId: hrNova.id,
    note: "Interview scheduled.",
    scope: "HR",
  });
  await changeApplicationStatus({
    applicationId: appBobBackend.applicationId,
    newStatus: "REJECTED",
    actorId: hrNova.id,
    note: "Missing required backend skills (Node.js, PostgreSQL).",
    scope: "HR",
  });

  await prisma.candidateNote.create({
    data: {
      applicationId: appAliceBackend.applicationId,
      authorId: hrNova.id,
      content: "Alice's system design answers were excellent. Recommend fast-tracking to final round.",
    },
  });

  await prisma.interview.create({
    data: {
      applicationId: appBobFrontend.applicationId,
      scheduledAt: new Date(Date.now() + 3 * 86400000),
      locationOrLink: "https://meet.example.com/bob-frontend-interview",
      notes: "Technical round: React, TypeScript, accessibility.",
    },
  });

  await prisma.savedJob.createMany({
    data: [
      { candidateId: aliceProfileId, jobId: jobDevOps.id },
      { candidateId: bobProfileId, jobId: jobBackend.id },
    ],
  });

  console.log("[seed] Creating career-ecosystem demo data…");
  // A roadmap generated from the Senior Backend Engineer job (real generator).
  const roadmap = await createRoadmapFromJob(aliceProfileId, jobBackend.id);
  // Mark the first two tasks done so the demo shows progress.
  const firstTasks = await prisma.roadmapTask.findMany({
    where: { phase: { roadmapId: roadmap.id } },
    orderBy: [{ phase: { order: "asc" } }, { order: "asc" }],
    take: 2,
  });
  for (const t of firstTasks) {
    await updateTaskStatus(aliceProfileId, roadmap.id, t.key, "DONE");
  }

  // A portfolio project (unverified until the user clicks Verify, which really fetches GitHub).
  await prisma.candidateProject.create({
    data: {
      candidateId: aliceProfileId,
      title: "HireRank — open-source resume ranking tool",
      description: "Explainable resume ranking with evidence snippets. Node.js, PostgreSQL, Docker.",
      repoUrl: "https://github.com/donnemartin/system-design-primer",
      techStack: ["TypeScript", "Node.js", "PostgreSQL", "Docker"],
      source: "MANUAL",
      verified: false,
    },
  });

  // A Career Copilot conversation (offline fallback reply — honest, not fake AI).
  const conversation = await prisma.chatConversation.create({
    data: {
      candidateId: aliceProfileId,
      title: "Which of my applications looks strongest?",
      mode: "JOB_MATCH",
      messages: {
        create: [
          { role: "USER", content: "Which of my applications looks strongest and why?", mode: "JOB_MATCH" },
          {
            role: "ASSISTANT",
            mode: "JOB_MATCH",
            provider: "FALLBACK",
            content:
              "> ⚠️ **AI is offline right now** — this demo conversation shows the honest rule-based fallback.\n\nYour Senior Backend Engineer application is the strongest: 4 of 4 required skills are evidenced with action verbs in your resume (TypeScript, Node.js, PostgreSQL, Docker).",
          },
        ],
      },
    },
  });
  await prisma.aIUsageLog.create({
    data: {
      candidateId: aliceProfileId,
      feature: "CHAT",
      mode: "JOB_MATCH",
      provider: "FALLBACK",
      status: "FALLBACK",
      latencyMs: 12,
    },
  });
  void conversation;

  const scores = await prisma.applicationScore.findMany({
    include: { application: { include: { job: true, candidate: { include: { user: true } } } } },
  });
  console.log("[seed] Done. Summary:");
  console.log(`  HR:      hr@technova.io / hr@cloudpeak.io  (password: ${DEMO_PASSWORD})`);
  console.log(`  Candidates: alice@example.com / bob@example.com  (password: ${DEMO_PASSWORD})`);
  for (const s of scores) {
    console.log(
      `  ${s.application.candidate.user.name.padEnd(14)} -> ${s.application.job.title.padEnd(32)} score ${s.overallScore.toFixed(1)}/100 (${s.application.status})`,
    );
  }
  const parsed = aliceResume.parsedData as unknown as ParsedResume;
  console.log(`  Alice's parsed resume: name=${parsed.name}, yoe=${parsed.yearsOfExperience}, skills=${parsed.skills.length}`);
}

main()
  .catch((err) => {
    console.error("[seed] FAILED:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
