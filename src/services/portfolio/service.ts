// Portfolio projects service (learning/project engine).
//
// GitHub links are marked verified=true ONLY when repository metadata was
// actually fetched from the GitHub API and returned 200. We never claim a
// link is verified without having fetched it.

import { prisma } from "@/lib/db/prisma";
import { normalizeSkillList } from "@/services/ranking/skills";

export class PortfolioServiceError extends Error {
  code: "NOT_FOUND" | "VALIDATION";
  constructor(code: PortfolioServiceError["code"], message: string) {
    super(message);
    this.code = code;
  }
}

export interface GitHubRepoInfo {
  fullName: string;
  description: string | null;
  stars: number;
  language: string | null;
  pushedAt: string;
}

/** Parse a GitHub repo URL into owner/repo. Returns null if not a GitHub repo URL. */
export function parseGitHubRepoUrl(url: string): { owner: string; repo: string } | null {
  try {
    const u = new URL(url.trim());
    if (u.hostname !== "github.com" && u.hostname !== "www.github.com") return null;
    const parts = u.pathname.replace(/\.git$/, "").split("/").filter(Boolean);
    if (parts.length < 2) return null;
    return { owner: parts[0], repo: parts[1] };
  } catch {
    return null;
  }
}

/**
 * Fetch repo metadata from the public GitHub API.
 * Returns null on any failure (404, rate limit, network) — never throws.
 */
export async function fetchGitHubRepo(url: string, timeoutMs = 8000): Promise<GitHubRepoInfo | null> {
  const parsed = parseGitHubRepoUrl(url);
  if (!parsed) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}`, {
      headers: { Accept: "application/vnd.github+json", "User-Agent": "HireRank-Portfolio-Verifier" },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      full_name?: string;
      description?: string | null;
      stargazers_count?: number;
      language?: string | null;
      pushed_at?: string;
    };
    if (!data.full_name) return null;
    return {
      fullName: data.full_name,
      description: data.description ?? null,
      stars: data.stargazers_count ?? 0,
      language: data.language ?? null,
      pushedAt: data.pushed_at ?? "",
    };
  } catch {
    return null;
  }
}

export async function listProjects(candidateId: string) {
  return prisma.candidateProject.findMany({
    where: { candidateId },
    orderBy: { createdAt: "desc" },
  });
}

export async function addProject(
  candidateId: string,
  input: { title: string; description?: string; repoUrl?: string; demoUrl?: string; techStack?: string[] },
) {
  const title = input.title?.trim();
  if (!title || title.length < 2 || title.length > 120) {
    throw new PortfolioServiceError("VALIDATION", "Project title must be between 2 and 120 characters.");
  }
  if (input.repoUrl && !parseGitHubRepoUrl(input.repoUrl)) {
    throw new PortfolioServiceError("VALIDATION", "Repository link must be a github.com/<owner>/<repo> URL.");
  }
  return prisma.candidateProject.create({
    data: {
      candidateId,
      title,
      description: input.description?.trim() || null,
      repoUrl: input.repoUrl?.trim() || null,
      demoUrl: input.demoUrl?.trim() || null,
      techStack: normalizeSkillList(input.techStack ?? []),
      source: "MANUAL",
      verified: false, // never verified until actually fetched
    },
  });
}

/**
 * Verify a project's GitHub link by actually fetching the repo.
 * Sets verified=true + stars ONLY when the fetch succeeds.
 */
export async function verifyProject(candidateId: string, projectId: string) {
  const project = await prisma.candidateProject.findFirst({ where: { id: projectId, candidateId } });
  if (!project) throw new PortfolioServiceError("NOT_FOUND", "Project not found.");
  if (!project.repoUrl) {
    throw new PortfolioServiceError("VALIDATION", "This project has no repository link to verify.");
  }
  const info = await fetchGitHubRepo(project.repoUrl);
  if (!info) {
    throw new PortfolioServiceError(
      "VALIDATION",
      "Could not verify this repository (not found, private, or GitHub rate-limited). It stays marked unverified.",
    );
  }
  return prisma.candidateProject.update({
    where: { id: project.id },
    data: { verified: true, verifiedAt: new Date(), stars: info.stars },
  });
}

export async function deleteProject(candidateId: string, projectId: string) {
  const project = await prisma.candidateProject.findFirst({ where: { id: projectId, candidateId } });
  if (!project) throw new PortfolioServiceError("NOT_FOUND", "Project not found.");
  await prisma.candidateProject.delete({ where: { id: project.id } });
  return { ok: true };
}