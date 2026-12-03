/** Core domain model. Everything shown in the UI is derived from these records. */

export type EducationStage = 'class10' | 'intermediate' | 'college';
export type LearningStyle = 'visual' | 'reading' | 'practice' | 'discussion';
export type Difficulty = 'beginner' | 'intermediate' | 'advanced';
export type Track = 'engineering' | 'data' | 'design' | 'product' | 'business';

export interface Skill {
  id: string;
  name: string;
  category: 'foundation' | 'technical' | 'professional';
}

export interface Resource {
  id: string;
  title: string;
  provider: string;
  url: string;
  kind: 'course' | 'docs' | 'video' | 'practice' | 'reading';
  skillIds: string[];
  /** true = hand-curated, stable public URL; false = engine-generated study prompt (not a link). */
  verified: boolean;
}

export interface Career {
  id: string;
  title: string;
  tagline: string;
  summary: string;
  track: Track;
  stageFit: EducationStage[];
  streamFit: string[];
  interestTags: string[];
  activityTags: string[];
  requiredSkills: string[];
  qualifications: string[];
  alternatives: string[];
  firstSteps: string[];
}

export interface Profile {
  id: string;
  name: string;
  stage: EducationStage | '';
  currentClass: string;
  stream: string;
  interests: string[];
  activities: string[];
  skills: string[];
  careerInterests: string[];
  learningStyle: LearningStyle | '';
  studyHours: number;
  goals: string;
  language: string;
  onboarded: boolean;
  isDemo: boolean;
  createdAt: string;
  targetCareerId: string | null;
}

export interface ChecklistItem {
  id: string;
  label: string;
}

export interface RoadmapStage {
  id: string;
  title: string;
  objective: string;
  durationWeeks: number;
  skills: string[];
  resourceIds: string[];
  assignments: string[];
  projectIdea: string;
  checklist: ChecklistItem[];
}

export interface Roadmap {
  id: string;
  profileId: string;
  careerId: string;
  createdAt: string;
  stages: RoadmapStage[];
}

export interface Project {
  id: string;
  title: string;
  problem: string;
  difficulty: Difficulty;
  skills: string[];
  technologies: string[];
  objectives: string[];
  features: string[];
  milestones: string[];
  githubGuidance: string;
}

export interface Opportunity {
  id: string;
  title: string;
  category: 'hackathon' | 'internship' | 'buildathon' | 'competition' | 'workshop' | 'scholarship' | 'fellowship' | 'open-source';
  provider: string;
  url: string;
  mode: 'online' | 'offline' | 'hybrid' | 'varies';
  location: string;
  eligibility: string[];
  skillTags: string[];
  stageFit: EducationStage[];
  /** 'live-directory' = link to a real external listings directory. 'sample' = labelled demo record. */
  source: 'live-directory' | 'sample';
  verifiedOn: string | null;
  deadline: string | null;
  description: string;
}

export interface OpportunityMatch {
  opportunity: Opportunity;
  score: number;
  reasons: string[];
  cautions: string[];
}

export interface Recommendation {
  career: Career;
  score: number;
  reasons: string[];
  gaps: string[];
  fit: 'strong' | 'good' | 'exploratory';
}

export interface RoadmapProgress {
  completedStageIds: string[];
  completedChecklistIds: string[];
}

export interface UserProject {
  id: string;
  projectId: string;
  status: 'planned' | 'in-progress' | 'completed';
  createdAt: string;
  repoUrl: string;
}

export interface Application {
  id: string;
  opportunityId: string;
  status: 'saved' | 'applied' | 'interview' | 'offer' | 'closed';
  updatedAt: string;
  note: string;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'pilot';
  text: string;
  createdAt: string;
  source: 'engine' | 'gemini' | 'demo';
  suggestions?: AgentAction[];
}

export interface AgentAction {
  id: string;
  label: string;
  detail: string;
  kind: 'learn' | 'project' | 'opportunity' | 'plan' | 'milestone';
  targetId?: string;
  status: 'suggested' | 'accepted' | 'rejected' | 'modified';
}

export interface TimelineEvent {
  id: string;
  title: string;
  detail: string;
  kind: 'milestone' | 'project' | 'skill' | 'application' | 'plan' | 'profile';
  createdAt: string;
}

export interface WeeklyPlan {
  id: string;
  createdAt: string;
  weekOf: string;
  hoursAvailable: number;
  days: { day: string; task: string; minutes: number; done: boolean; id: string }[];
}

export interface AppState {
  version: number;
  profile: Profile | null;
  roadmap: Roadmap | null;
  progress: RoadmapProgress;
  projects: UserProject[];
  applications: Application[];
  messages: AgentMessage[];
  timeline: TimelineEvent[];
  weeklyPlans: WeeklyPlan[];
  selectedCareerIds: string[];
  rejectedActionIds: string[];
}

export interface AgentRequest {
  question: string;
  profile: Profile;
  career: Career | null;
  roadmap: Roadmap | null;
  progress: RoadmapProgress;
  recentRecommendations: string[];
}
