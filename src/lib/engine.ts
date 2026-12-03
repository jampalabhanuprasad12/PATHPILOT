/**
 * PathPilot's on-device reasoning engine.
 *
 * IMPORTANT: this is deterministic rule-based guidance, not a scientific aptitude test
 * and not a live AI model. Every result is a suggestion intended to start a conversation,
 * never a decision made on a student's behalf.
 */
import { CAREERS, CAREER_MAP } from '@/data/careers';
import { OPPORTUNITIES } from '@/data/opportunities';
import { PROJECTS } from '@/data/projects';
import { RESOURCE_MAP } from '@/data/resources';
import { SKILL_MAP, skillName } from '@/data/skills';
import type {
  AgentAction,
  AgentMessage,
  AgentRequest,
  AppState,
  Career,
  ChecklistItem,
  OpportunityMatch,
  Profile,
  Project,
  Recommendation,
  Roadmap,
  RoadmapProgress,
  RoadmapStage,
  WeeklyPlan,
} from '@/types';

const intersect = <T>(a: T[], b: T[]): T[] => a.filter((item) => b.includes(item));
const unique = <T>(items: T[]): T[] => [...new Set(items)];
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const round = (value: number) => Math.round(value);

export const uid = (prefix = 'id'): string =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;

export const today = (): string => new Date().toISOString();

export function profileCompleteness(profile: Profile | null): number {
  if (!profile) return 0;
  const fields = [
    Boolean(profile.name.trim()),
    Boolean(profile.stage),
    Boolean(profile.currentClass.trim()),
    Boolean(profile.stream),
    profile.interests.length > 0,
    profile.activities.length > 0,
    profile.skills.length > 0,
    profile.careerInterests.length > 0,
    Boolean(profile.learningStyle),
    profile.studyHours > 0,
    Boolean(profile.language),
  ];
  return round((fields.filter(Boolean).length / fields.length) * 100);
}

/* ----------------------------- Career discovery ----------------------------- */

export function recommendCareers(profile: Profile, limit = 6): Recommendation[] {
  const results = CAREERS.map((career) => {
    const interestHits = intersect(profile.interests, career.interestTags);
    const activityHits = intersect(profile.activities, career.activityTags);
    const skillHits = intersect(profile.skills, career.requiredSkills);
    const explicitHit = profile.careerInterests.includes(career.id);
    const stageOk = !profile.stage || career.stageFit.includes(profile.stage);
    const streamOk = !profile.stream || career.streamFit.includes(profile.stream);

    const score = clamp(
      round(
        interestHits.length * 11 +
          activityHits.length * 8 +
          skillHits.length * 9 +
          (explicitHit ? 20 : 0) +
          (stageOk ? 8 : -10) +
          (streamOk ? 4 : -4) +
          (profile.goals.trim() ? 2 : 0),
      ),
      8,
      96,
    );

    const reasons: string[] = [];
    if (explicitHit) reasons.push('You marked this as an area you want to explore.');
    if (interestHits.length) reasons.push(`Matches your interests in ${interestHits.slice(0, 3).join(', ')}.`);
    if (activityHits.length) reasons.push(`Relates to activities you enjoy: ${activityHits.slice(0, 2).join(', ')}.`);
    if (skillHits.length) reasons.push(`You already have a start with ${skillHits.slice(0, 3).map(skillName).join(', ')}.`);
    if (stageOk) reasons.push(`Fits a ${stageLabel(profile.stage || 'college')} starting point.`);
    if (!reasons.length) reasons.push('Included as a broader option so you can compare it with closer matches.');

    const gaps = career.requiredSkills.filter((skill) => !profile.skills.includes(skill)).map(skillName);
    const fit: Recommendation['fit'] = score >= 65 ? 'strong' : score >= 42 ? 'good' : 'exploratory';
    return { career, score, reasons, gaps, fit };
  });

  return results.sort((a, b) => b.score - a.score).slice(0, limit);
}

export const stageLabel = (stage: Profile['stage'] | string): string =>
  ({ class10: 'Class 10', intermediate: 'Intermediate / Class 12', college: 'College' })[stage] ?? stage;

/* --------------------------------- Roadmap --------------------------------- */

interface StageTemplate {
  title: string;
  objective: string;
  skills: string[];
  resourceIds: string[];
  assignments: string[];
  projectIdea: string;
  weeks: number;
}

function templatesFor(career: Career): StageTemplate[] {
  const core = career.requiredSkills;
  const commonFinish: StageTemplate[] = [
    {
      title: 'Share your work on GitHub',
      objective: 'Publish clean, well-documented work so others can understand and verify what you built.',
      skills: ['git', 'writing', 'communication'],
      resourceIds: ['git-skills', 'git-docs', 'writing-docs'],
      assignments: ['Write a README with setup steps and screenshots', 'Add a short note on what you learned and what failed', 'Ask one peer to review your README'],
      projectIdea: 'Publish your strongest project with a clear problem statement and honest limitations.',
      weeks: 1,
    },
    {
      title: 'Prepare for real opportunities',
      objective: 'Practise explaining your work, apply to suitable opportunities and reflect on feedback.',
      skills: ['communication', 'problem-solving'],
      resourceIds: ['public-speaking', 'opportunity-hub'],
      assignments: ['Write a 90-second introduction about your project', 'Complete one timed practice challenge', 'Track one real application or open contribution'],
      projectIdea: 'Create a one-page portfolio describing your best project, skill gaps and current goal.',
      weeks: 2,
    },
  ];

  if (career.track === 'engineering') {
    const language = career.id === 'web-developer' ? ['html-css', 'javascript'] : ['python'];
    return [
      { title: 'Programming foundations', objective: 'Learn to break a problem into inputs, steps and outputs before writing code.', skills: ['problem-solving', 'math', ...language.slice(0, 1)], resourceIds: ['cs50', 'dsa-roadmap'], assignments: ['Solve 10 small logic problems and write your reasoning', 'Explain one algorithm in plain language'], projectIdea: 'Build a command-line tool that solves a repeatable daily task.', weeks: 2 },
      { title: career.id === 'web-developer' ? 'Web fundamentals' : 'Python fundamentals', objective: 'Become comfortable with the core syntax, data types and control flow of your main language.', skills: language, resourceIds: career.id === 'web-developer' ? ['mdn-html', 'mdn-js'] : ['fcc-py', 'py-docs'], assignments: ['Complete one guided lesson', 'Write 3 scripts from scratch without copying'], projectIdea: 'Create a small personal tool using only the language basics.', weeks: 3 },
      { title: 'Data structures & algorithms', objective: 'Choose appropriate data structures and reason about simple algorithms.', skills: ['dsa'], resourceIds: ['dsa-visual', 'cs50'], assignments: ['Practise arrays, dictionaries and sorting', 'Solve 5 beginner problems and note the approach'], projectIdea: 'Build a small app that uses a non-trivial data structure.', weeks: 3 },
      { title: 'Databases and SQL', objective: 'Store, query and reason about structured data.', skills: ['sql'], resourceIds: ['sql-tutorial'], assignments: ['Write queries with joins and aggregates', 'Design a schema for your project'], projectIdea: 'Add persistent storage to your project.', weeks: 2 },
      { title: 'Version control and collaboration', objective: 'Track changes, write useful commits and collaborate safely.', skills: ['git'], resourceIds: ['git-skills', 'git-docs'], assignments: ['Create a repository with a clear README', 'Make 10 meaningful commits'], projectIdea: 'Invite a peer to open one issue on your repository.', weeks: 1 },
      { title: 'Build a practical project', objective: 'Apply several skills together to solve a real problem.', skills: unique([...core, ...language]), resourceIds: ['web-fundamentals', 'dsa-roadmap'], assignments: ['Write a problem statement before coding', 'Ship a working version', 'Document limitations honestly'], projectIdea: 'Build a tool used by at least one real person and collect feedback.', weeks: 3 },
      ...commonFinish,
    ];
  }

  if (career.track === 'data') {
    return [
      { title: 'Quantitative foundations', objective: 'Build enough maths and statistics to interpret data correctly.', skills: ['math', 'statistics'], resourceIds: ['stats-khan'], assignments: ['Practise descriptive statistics', 'Explain the difference between correlation and causation'], projectIdea: 'Summarise a small dataset with honest caveats.', weeks: 2 },
      { title: 'Python for data', objective: 'Use Python to clean, explore and visualise data.', skills: ['python', 'data-analysis'], resourceIds: ['fcc-py', 'data-analysis'], assignments: ['Load a public CSV', 'Create 3 charts that answer a question'], projectIdea: 'Publish a short data story with reproducible steps.', weeks: 3 },
      { title: 'SQL and data modelling', objective: 'Query relational data and design tables that make sense.', skills: ['sql'], resourceIds: ['sql-tutorial'], assignments: ['Write joins and grouped queries', 'Design a small schema'], projectIdea: 'Build a queryable dataset for your analysis.', weeks: 2 },
      { title: 'Core techniques', objective: 'Understand the main methods used in this path and their limitations.', skills: ['ml'], resourceIds: ['ml-course'], assignments: ['Train a simple model on a public dataset', 'Write what the model cannot do'], projectIdea: 'Compare two approaches and explain the trade-offs.', weeks: 3 },
      { title: 'Version control and communication', objective: 'Present findings clearly and keep your work reproducible.', skills: ['git', 'communication', 'writing'], resourceIds: ['git-skills', 'writing-docs'], assignments: ['Publish your notebook and data sources', 'Write a one-page findings memo'], projectIdea: 'Turn your analysis into a shareable portfolio piece.', weeks: 2 },
      ...commonFinish,
    ];
  }

  if (career.track === 'design') {
    return [
      { title: 'Design foundations', objective: 'Learn to observe users and frame problems before drawing solutions.', skills: ['design-thinking', 'research'], resourceIds: ['design-thinking'], assignments: ['Observe one real user task', 'Write 5 questions you would ask'], projectIdea: 'Create a one-page problem framing document.', weeks: 2 },
      { title: 'Interface and visual craft', objective: 'Understand layout, typography, colour and accessible contrast.', skills: ['ui-design', 'figma'], resourceIds: ['figma-learn'], assignments: ['Recreate a screen you like', 'Check contrast ratios'], projectIdea: 'Design a screen for a real user with a short rationale.', weeks: 3 },
      { title: 'Prototyping and testing', objective: 'Turn ideas into testable prototypes and learn from feedback.', skills: ['figma', 'research', 'communication'], resourceIds: ['figma-learn'], assignments: ['Build a clickable prototype', 'Run 3 short usability tests'], projectIdea: 'Revise your design based on what you observed.', weeks: 3 },
      { title: 'Accessibility and inclusive design', objective: 'Design for keyboard, screen reader and low-vision users from the start.', skills: ['ui-design', 'communication'], resourceIds: ['mdn-html'], assignments: ['Audit one screen for focus and contrast', 'Document three fixes'], projectIdea: 'Publish an annotated accessible design.', weeks: 2 },
      ...commonFinish,
    ];
  }

  return [
    { title: 'Domain foundations', objective: 'Understand the basic ideas and vocabulary of this field.', skills: core.slice(0, 3), resourceIds: career.id === 'finance-analyst' ? ['finance-basics', 'stats-khan'] : ['writing-docs'], assignments: ['Summarise one concept in your own words', 'Find one real example'], projectIdea: 'Write a one-page explanation for a beginner.', weeks: 2 },
    { title: 'Working with evidence', objective: 'Collect and interpret information without overstating conclusions.', skills: ['data-analysis', 'research', 'statistics'], resourceIds: ['stats-khan', 'data-analysis'], assignments: ['Gather data from two public sources', 'List three limitations'], projectIdea: 'Produce a short evidence-based brief.', weeks: 3 },
    { title: 'Communication that persuades', objective: 'Present ideas clearly to different audiences.', skills: ['communication', 'writing', 'public-speaking'], resourceIds: ['public-speaking', 'writing-docs'], assignments: ['Write a 300-word brief', 'Present it in 3 minutes'], projectIdea: 'Record a short explanation and review it critically.', weeks: 2 },
    { title: 'Practise with a real scenario', objective: 'Apply your skills to a realistic problem with constraints.', skills: core, resourceIds: ['opportunity-hub'], assignments: ['Define success measures first', 'Complete the scenario', 'Reflect on the outcome'], projectIdea: 'Create a case study with decisions and trade-offs.', weeks: 3 },
    ...commonFinish,
  ];
}

export function generateRoadmap(profile: Profile, career: Career): Roadmap {
  const scale = clamp(2 / Math.max(1, profile.studyHours), 0.5, 2);
  const stages: RoadmapStage[] = templatesFor(career).map((template, index) => {
    const id = `${career.id}-s${index + 1}`;
    const checklist: ChecklistItem[] = [
      ...template.assignments.map((label, i) => ({ id: `${id}-c${i + 1}`, label })),
      { id: `${id}-c0`, label: 'Review what I learned and note one uncertainty' },
    ];
    return {
      id,
      title: template.title,
      objective: template.objective,
      durationWeeks: Math.max(1, round(template.weeks * scale)),
      skills: unique(template.skills),
      resourceIds: template.resourceIds.filter((r) => RESOURCE_MAP[r]),
      assignments: template.assignments,
      projectIdea: template.projectIdea,
      checklist,
    };
  });
  return { id: uid('roadmap'), profileId: profile.id, careerId: career.id, createdAt: today(), stages };
}

export function completedChecklistCount(roadmap: Roadmap | null, progress: RoadmapProgress): number {
  if (!roadmap) return 0;
  const all = roadmap.stages.flatMap((s) => s.checklist.map((c) => c.id));
  return intersect(all, progress.completedChecklistIds).length;
}

export function totalChecklistCount(roadmap: Roadmap | null): number {
  return roadmap?.stages.reduce((sum, s) => sum + s.checklist.length, 0) ?? 0;
}

export function stageStatus(stage: RoadmapStage, index: number, roadmap: Roadmap, progress: RoadmapProgress): 'done' | 'active' | 'locked' {
  if (progress.completedStageIds.includes(stage.id)) return 'done';
  const completed = stage.checklist.filter((c) => progress.completedChecklistIds.includes(c.id)).length;
  if (completed >= Math.max(2, stage.checklist.length - 1)) return 'done';
  if (index === 0) return 'active';
  const prev = roadmap.stages[index - 1];
  if (!prev) return 'active';
  const prevCompleted = prev.checklist.filter((c) => progress.completedChecklistIds.includes(c.id)).length;
  return prevCompleted >= Math.max(1, prev.checklist.length - 1) ? 'active' : 'locked';
}

/* -------------------------- Skills, gaps, readiness -------------------------- */

export interface SkillProgress {
  id: string;
  name: string;
  level: 0 | 1 | 2 | 3;
}

export function skillProgress(profile: Profile, roadmap: Roadmap | null, progress: RoadmapProgress, career: Career): SkillProgress[] {
  const completedStages = roadmap?.stages.filter((s) => progress.completedStageIds.includes(s.id)) ?? [];
  const completedSkills = unique(completedStages.flatMap((s) => s.checklist.map((c) => c.id)));
  return career.requiredSkills.map((id) => {
    const inProfile = profile.skills.includes(id);
    const stageSkill = Boolean(roadmap?.stages.some((s) => s.skills.includes(id) && s.checklist.some((c) => completedSkills.includes(c.id))));
    const level: SkillProgress['level'] = stageSkill ? 3 : inProfile && stageSkill ? 3 : inProfile ? 2 : SKILL_MAP[id] ? 0 : 1;
    return { id, name: skillName(id), level };
  });
}

export function skillGaps(profile: Profile, roadmap: Roadmap | null, progress: RoadmapProgress, career: Career): SkillProgress[] {
  return skillProgress(profile, roadmap, progress, career).filter((s) => s.level < 3);
}

export function careerReadiness(profile: Profile, roadmap: Roadmap | null, progress: RoadmapProgress, career: Career): number {
  const skills = skillProgress(profile, roadmap, progress, career);
  const skillPoints = skills.reduce((sum, s) => sum + s.level / 3, 0) / Math.max(1, skills.length);
  const checklistPoints = totalChecklistCount(roadmap) ? completedChecklistCount(roadmap, progress) / totalChecklistCount(roadmap) : 0;
  return clamp(round(skillPoints * 65 + checklistPoints * 35), 0, 100);
}

/* ------------------------------- Projects ----------------------------------- */

export function recommendProjects(profile: Profile, career: Career, gaps: SkillProgress[], limit = 4): Project[] {
  const relevant = new Set([...career.requiredSkills, ...gaps.map((g) => g.id)]);
  return PROJECTS.map((project) => {
    const overlap = intersect(project.skills, profile.skills).length;
    const relevance = intersect(project.skills, [...relevant]).length;
    const stagePenalty = project.difficulty === 'advanced' && profile.stage === 'class10' ? 2 : 0;
    return { project, score: overlap * 5 + relevance * 8 - stagePenalty };
  })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.project);
}

/* ----------------------------- Opportunities -------------------------------- */

export function matchOpportunities(profile: Profile, career: Career, gaps: SkillProgress[]): OpportunityMatch[] {
  const gapIds = gaps.map((g) => g.id);
  return OPPORTUNITIES.map((opportunity) => {
    const skillHits = intersect(profile.skills, opportunity.skillTags);
    const wanted = intersect([...career.requiredSkills, ...gapIds], opportunity.skillTags);
    const stageOk = opportunity.stageFit.includes(profile.stage || 'college');
    const score = clamp(round(12 + skillHits.length * 9 + wanted.length * 6 + (stageOk ? 10 : -12)), 5, 95);
    const reasons: string[] = [];
    if (skillHits.length) reasons.push(`Uses skills you already have: ${skillHits.slice(0, 3).map(skillName).join(', ')}.`);
    if (wanted.length) reasons.push(`Covers skills on your roadmap: ${wanted.slice(0, 3).map(skillName).join(', ')}.`);
    if (stageOk) reasons.push(`Lists eligibility suitable for a ${stageLabel(profile.stage || 'college')} student.`);
    if (!reasons.length) reasons.push('Relevant to explore, but check the eligibility rules before investing time.');

    const cautions = ['Match score reflects profile overlap only — it is not a selection probability.'];
    if (!stageOk) cautions.push('Your current education stage may not fit this listing.');
    if (opportunity.source === 'sample') cautions.push('This is labelled sample data, not a real listing.');
    if (opportunity.deadline) cautions.push('Verify the deadline with the organiser.');
    return { opportunity, score, reasons, cautions };
  }).sort((a, b) => b.score - a.score);
}

/* ------------------------------ Weekly plan --------------------------------- */

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function generateWeeklyPlan(profile: Profile, roadmap: Roadmap | null, progress: RoadmapProgress): WeeklyPlan {
  const hours = clamp(profile.studyHours || 2, 0.5, 20);
  const minutesPerDay = Math.max(20, round((hours * 60) / 5));
  const tasks: string[] = [];

  if (roadmap) {
    const index = roadmap.stages.findIndex((s) => stageStatus(s, roadmap.stages.indexOf(s), roadmap, progress) === 'active');
    const stage = roadmap.stages[index < 0 ? 0 : index] ?? roadmap.stages[0];
    if (stage) {
      tasks.push(`Study: ${stage.title} — read one curated resource and take notes.`);
      stage.assignments.slice(0, 2).forEach((a) => tasks.push(`Practice: ${a}`));
      tasks.push(`Project: ${stage.projectIdea}`);
      tasks.push(`Review: update your checklist and write one thing you are unsure about.`);
    }
  }
  if (!tasks.length) tasks.push('Complete onboarding so PathPilot can build a plan around your goal.', 'Explore two career paths and note what appeals to you.');

  return {
    id: uid('week'),
    createdAt: today(),
    weekOf: new Date().toISOString().slice(0, 10),
    hoursAvailable: hours,
    days: DAYS.map((day, i) => ({
      id: `day-${i}`,
      day,
      task: i > 4 ? 'Rest or light review — protect your energy' : (tasks[i] ?? 'Review your notes for 20 minutes'),
      minutes: i > 4 ? 0 : minutesPerDay,
      done: false,
    })),
  };
}

/* ------------------------------ Next best action ----------------------------- */

export interface NextAction {
  title: string;
  detail: string;
  why: string;
  kind: AgentAction['kind'];
  targetId?: string;
}

export function nextBestAction(state: AppState, career: Career | null): NextAction {
  const { profile, roadmap, progress, projects } = state;
  if (!profile) return { title: 'Create your student profile', detail: 'Answer a few short questions to unlock personalised guidance.', why: 'Recommendations need your stage, interests and available time.', kind: 'plan' };
  if (!profile.onboarded) return { title: 'Finish onboarding', detail: 'A few more answers will make your roadmap more accurate.', why: 'Your current profile is incomplete.', kind: 'plan' };
  if (!profile.targetCareerId || !career) return { title: 'Choose a career direction to explore', detail: 'Pick a suggestion in Career Discovery — you can change it any time.', why: 'A goal makes every other recommendation more useful.', kind: 'plan' };
  if (!roadmap) return { title: `Generate your ${career.title} roadmap`, detail: 'Create a staged plan with resources, assignments and checklists.', why: 'You have a goal but no active roadmap yet.', kind: 'plan' };
  const activeIndex = roadmap.stages.findIndex((s, i) => stageStatus(s, i, roadmap, progress) === 'active');
  const stage = activeIndex >= 0 ? roadmap.stages[activeIndex] : undefined;
  if (stage) {
    const nextChecklist = stage.checklist.find((c) => !progress.completedChecklistIds.includes(c.id));
    if (nextChecklist) return { title: nextChecklist.label, detail: `Part of stage ${activeIndex + 1}: ${stage.title}.`, why: 'This is the next unfinished step in your active roadmap stage.', kind: 'milestone', targetId: nextChecklist.id };
  }
  if (!projects.length) return { title: 'Start a real project', detail: 'Choose a project that uses your current skills and solves a visible problem.', why: 'Projects turn learning into evidence you can show.', kind: 'project' };
  if (!state.weeklyPlans.length) return { title: 'Create this week’s action plan', detail: 'Turn your goal into five small tasks that fit your study time.', why: 'A weekly plan converts intention into scheduled work.', kind: 'plan' };
  return { title: 'Track one real opportunity', detail: 'Save a live listing and note the next step — never rely on unverified deadlines.', why: 'Regular exposure to real opportunities compounds over time.', kind: 'opportunity' };
}

/* ------------------------------- Agent reply -------------------------------- */

function actionFrom(kind: AgentAction['kind'], label: string, detail: string, targetId?: string): AgentAction {
  return { id: uid('action'), label, detail, kind, targetId, status: 'suggested' };
}

export function buildAgentReply(request: AgentRequest, state: AppState): AgentMessage {
  const { question, profile, career, roadmap, progress } = request;
  const q = question.toLowerCase();
  const gaps = career ? skillGaps(profile, roadmap, progress, career) : [];
  const actions: AgentAction[] = [];
  let text: string;

  if (!career) {
    text = `You haven’t chosen a direction yet, ${profile.name}. Based on "${profile.interests.slice(0, 2).join(' and ') || 'your interests'}", I would compare ${recommendCareers(profile, 2).map((r) => r.career.title).join(' and ')}. These are starting points, not a decision — read the reasons and pick what feels worth trying.`;
    actions.push(actionFrom('plan', 'Open Career Discovery', 'Review your suggestions and reasons.', 'discover'));
  } else if (/project|build|ship|portfolio/.test(q)) {
    const picks = recommendProjects(profile, career, gaps, 2);
    text = `For ${career.title}, the highest-value project right now solves a real problem with skills you can almost use. I’d start with “${picks[0]?.title ?? 'a small tool'}” because it connects ${career.requiredSkills.slice(0, 2).map(skillName).join(' and ')} to something you can show a person or a reviewer.`;
    picks.forEach((p) => actions.push(actionFrom('project', p.title, p.problem, p.id)));
  } else if (/opportunit|hackathon|intern|scholar|competition|open.source/.test(q)) {
    const matches = matchOpportunities(profile, career, gaps).slice(0, 3);
    text = `I found ${matches.length} useful starting points. Remember: these match your profile, not your chance of selection — check the source page for current dates and rules.`;
    matches.forEach((m) => actions.push(actionFrom('opportunity', m.opportunity.title, m.reasons[0] ?? '', m.opportunity.id)));
  } else if (/week|plan|schedule|next step|what next|stuck|don't know|dont know/.test(q)) {
    const plan = generateWeeklyPlan(profile, roadmap, progress);
    text = `With about ${plan.hoursAvailable} hours a day, keep the week small and specific: ${plan.days.slice(0, 3).map((d) => d.task.split('—')[0]?.trim()).join('; ')}. Finish one checklist item before adding more.`;
    actions.push(actionFrom('plan', 'Open this week’s plan', 'Review all seven days and mark tasks complete.', 'dashboard'));
  } else if (/skill|learn|gap|roadmap/.test(q) || roadmap) {
    const next = nextBestAction(state, career);
    text = `For ${career.title}, your next useful step is “${next.title}”. ${next.why} Your largest gaps are ${gaps.slice(0, 3).map((g) => g.name).join(', ') || 'small — focus on depth now'}.`;
    actions.push(actionFrom('milestone', next.title, next.detail, next.targetId));
    if (gaps[0]) actions.push(actionFrom('learn', `Study ${gaps[0].name}`, 'Use a curated resource from your roadmap.', gaps[0].id));
  } else {
    const next = nextBestAction(state, career);
    text = `Here is what I can say with confidence: ${next.title}. ${next.why} I can help you compare paths, but I won’t decide your future for you.`;
    actions.push(actionFrom('plan', next.title, next.detail, next.targetId));
  }

  return { id: uid('msg'), role: 'pilot', text, createdAt: today(), source: 'engine', suggestions: actions };
}

/* ------------------------------ Demo profile -------------------------------- */

export function createDemoProfile(): Profile {
  return {
    id: 'demo-arjun',
    name: 'Arjun',
    stage: 'college',
    currentClass: '1st year',
    stream: 'Science',
    interests: ['coding', 'technology', 'problem-solving', 'apps'],
    activities: ['building', 'tinkering', 'puzzles'],
    skills: ['python', 'problem-solving', 'math'],
    careerInterests: ['python-developer', 'data-analyst'],
    learningStyle: 'practice',
    studyHours: 2,
    goals: 'Become a Python Developer and ship useful projects',
    language: 'English',
    onboarded: true,
    isDemo: true,
    createdAt: today(),
    targetCareerId: 'python-developer',
  };
}

export function careerById(id: string | null): Career | null {
  return id ? CAREER_MAP[id] ?? null : null;
}
