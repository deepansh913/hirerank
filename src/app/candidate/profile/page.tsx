import { prisma } from "@/lib/db/prisma";
import { requireCandidateProfile } from "@/lib/auth/guards";
import { PageHeader } from "@/components/shared";
import { ProfileForm } from "@/components/candidate/profile-form";
import { PortfolioSection } from "@/components/candidate/portfolio-section";
import { listProjects } from "@/services/portfolio/service";
import type {
  ProfileCertification,
  ProfileEducation,
  ProfileExperience,
  ProfileLanguage,
  ProfileProject,
} from "@/lib/types";

export const metadata = { title: "Profile" };
export const dynamic = "force-dynamic";

function asArray<T>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}

export default async function CandidateProfilePage() {
  const { session, candidateId } = await requireCandidateProfile();
  const profile = await prisma.candidateProfile.findUniqueOrThrow({ where: { id: candidateId } });
  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.userId } });
  const projects = await listProjects(candidateId);

  const join = (v: unknown) => asArray<string>(v).join(", ");

  return (
    <div>
      <PageHeader
        title="Your profile"
        description="This information powers job recommendations. Only you can see it — recruiters see it only when you apply."
      />
      <div className="space-y-6">
        <ProfileForm
        initial={{
          name: user.name,
          phone: profile.phone ?? "",
          location: profile.location ?? "",
          headline: profile.headline ?? "",
          summary: profile.summary ?? "",
          linkedinUrl: profile.linkedinUrl ?? "",
          githubUrl: profile.githubUrl ?? "",
          portfolioUrl: profile.portfolioUrl ?? "",
          skills: join(profile.skills),
          preferredJobTitles: join(profile.preferredJobTitles),
          preferredLocations: join(profile.preferredLocations),
          preferredEmploymentTypes: join(profile.preferredEmploymentTypes),
          expectedSalaryMin: profile.expectedSalaryMin?.toString() ?? "",
          expectedSalaryMax: profile.expectedSalaryMax?.toString() ?? "",
          experience: asArray<ProfileExperience>(profile.experience),
          education: asArray<ProfileEducation>(profile.education),
          projects: asArray<ProfileProject>(profile.projects),
          certifications: asArray<ProfileCertification>(profile.certifications),
          languages: asArray<ProfileLanguage>(profile.languages),
          achievements: join(profile.achievements),
        }}
        />
        <PortfolioSection projects={projects} />
      </div>
    </div>
  );
}
