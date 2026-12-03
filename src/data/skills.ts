import type { Skill } from '@/types';

export const SKILLS: Skill[] = [
  { id: 'problem-solving', name: 'Problem solving', category: 'foundation' },
  { id: 'communication', name: 'Communication', category: 'professional' },
  { id: 'math', name: 'Basic mathematics', category: 'foundation' },
  { id: 'python', name: 'Python', category: 'technical' },
  { id: 'javascript', name: 'JavaScript', category: 'technical' },
  { id: 'html-css', name: 'HTML & CSS', category: 'technical' },
  { id: 'sql', name: 'SQL & databases', category: 'technical' },
  { id: 'git', name: 'Git & GitHub', category: 'technical' },
  { id: 'dsa', name: 'Data structures & algorithms', category: 'technical' },
  { id: 'react', name: 'React', category: 'technical' },
  { id: 'node', name: 'Node.js', category: 'technical' },
  { id: 'statistics', name: 'Statistics', category: 'foundation' },
  { id: 'data-analysis', name: 'Data analysis', category: 'technical' },
  { id: 'ml', name: 'Machine learning', category: 'technical' },
  { id: 'design-thinking', name: 'Design thinking', category: 'foundation' },
  { id: 'ui-design', name: 'UI design', category: 'technical' },
  { id: 'figma', name: 'Figma', category: 'technical' },
  { id: 'research', name: 'User research', category: 'technical' },
  { id: 'marketing', name: 'Digital marketing', category: 'technical' },
  { id: 'finance', name: 'Finance fundamentals', category: 'technical' },
  { id: 'public-speaking', name: 'Public speaking', category: 'professional' },
  { id: 'writing', name: 'Technical writing', category: 'professional' },
  { id: 'teamwork', name: 'Teamwork', category: 'professional' },
  { id: 'seo', name: 'SEO basics', category: 'technical' },
  { id: 'automation', name: 'Automation scripting', category: 'technical' },
];

export const SKILL_MAP: Record<string, Skill> = Object.fromEntries(SKILLS.map((s) => [s.id, s]));

export const skillName = (id: string): string => SKILL_MAP[id]?.name ?? id;
