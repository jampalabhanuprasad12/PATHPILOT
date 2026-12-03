import type { Resource } from '@/types';

/**
 * Hand-curated, stable public learning resources. No affiliate links, no invented content.
 * `verified: true` means the URL points to a well-known provider's public learning page;
 * always check availability before relying on an external link.
 */
export const RESOURCES: Resource[] = [
  { id: 'cs50', title: 'CS50: Introduction to Computer Science', provider: 'Harvard / edX', url: 'https://cs50.harvard.edu/x/', kind: 'course', skillIds: ['problem-solving', 'python', 'dsa'], verified: true },
  { id: 'fcc-py', title: 'Scientific Computing with Python', provider: 'freeCodeCamp', url: 'https://www.freecodecamp.org/learn/scientific-computing-with-python/', kind: 'course', skillIds: ['python'], verified: true },
  { id: 'py-docs', title: 'Python Official Tutorial', provider: 'Python Software Foundation', url: 'https://docs.python.org/3/tutorial/', kind: 'docs', skillIds: ['python'], verified: true },
  { id: 'automate', title: 'Automate the Boring Stuff with Python', provider: 'Al Sweigart (free web edition)', url: 'https://automatetheboringstuff.com/', kind: 'reading', skillIds: ['python', 'automation'], verified: true },
  { id: 'mdn-html', title: 'HTML and CSS basics', provider: 'MDN Web Docs', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Your_first_website', kind: 'docs', skillIds: ['html-css'], verified: true },
  { id: 'mdn-js', title: 'JavaScript fundamentals', provider: 'MDN Web Docs', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide', kind: 'docs', skillIds: ['javascript'], verified: true },
  { id: 'react-docs', title: 'Learn React', provider: 'React', url: 'https://react.dev/learn', kind: 'docs', skillIds: ['react'], verified: true },
  { id: 'web-fundamentals', title: 'Web Development Learning Path', provider: 'roadmap.sh', url: 'https://roadmap.sh/frontend', kind: 'reading', skillIds: ['html-css', 'javascript', 'react'], verified: true },
  { id: 'sql-tutorial', title: 'SQL Tutorial', provider: 'W3Schools', url: 'https://www.w3schools.com/sql/', kind: 'course', skillIds: ['sql'], verified: true },
  { id: 'git-skills', title: 'GitHub Skills', provider: 'GitHub', url: 'https://skills.github.com/', kind: 'practice', skillIds: ['git'], verified: true },
  { id: 'git-docs', title: 'Git Handbook', provider: 'GitHub', url: 'https://guides.github.com/introduction/git-handbook/', kind: 'docs', skillIds: ['git'], verified: true },
  { id: 'dsa-visual', title: 'Visualising Algorithms', provider: 'VisuAlgo', url: 'https://visualgo.net/en', kind: 'practice', skillIds: ['dsa'], verified: true },
  { id: 'dsa-roadmap', title: 'Computer Science Study Plan', provider: 'roadmap.sh', url: 'https://roadmap.sh/computer-science', kind: 'reading', skillIds: ['dsa', 'problem-solving'], verified: true },
  { id: 'stats-khan', title: 'Statistics and probability', provider: 'Khan Academy', url: 'https://www.khanacademy.org/math/statistics-probability', kind: 'course', skillIds: ['statistics', 'math'], verified: true },
  { id: 'data-analysis', title: 'Data Analysis with Python', provider: 'freeCodeCamp', url: 'https://www.freecodecamp.org/learn/data-analysis-with-python/', kind: 'course', skillIds: ['data-analysis', 'python', 'statistics'], verified: true },
  { id: 'ml-course', title: 'Machine Learning Specialization', provider: 'Stanford / Coursera (audit free)', url: 'https://www.coursera.org/learn/machine-learning', kind: 'course', skillIds: ['ml', 'statistics', 'python'], verified: true },
  { id: 'figma-learn', title: 'Figma Learn', provider: 'Figma', url: 'https://www.figma.com/learn/', kind: 'course', skillIds: ['figma', 'ui-design'], verified: true },
  { id: 'design-thinking', title: 'Design Thinking', provider: 'Interaction Design Foundation (free introductions)', url: 'https://www.interaction-design.org/literature/topics/design-thinking', kind: 'reading', skillIds: ['design-thinking', 'research'], verified: true },
  { id: 'writing-docs', title: 'Documentation writing guide', provider: 'Google developer documentation style guide', url: 'https://developers.google.com/style', kind: 'reading', skillIds: ['writing', 'communication'], verified: true },
  { id: 'marketing-basics', title: 'SEO Starter Guide', provider: 'Google Search Central', url: 'https://developers.google.com/search/docs/fundamentals/seo-starter-guide', kind: 'docs', skillIds: ['seo', 'marketing'], verified: true },
  { id: 'finance-basics', title: 'Personal finance basics', provider: 'Khan Academy', url: 'https://www.khanacademy.org/college-careers-more/personal-finance', kind: 'course', skillIds: ['finance'], verified: true },
  { id: 'public-speaking', title: 'Public speaking basics', provider: 'Toastmasters (public resources)', url: 'https://www.toastmasters.org/resources', kind: 'reading', skillIds: ['public-speaking', 'communication'], verified: true },
  { id: 'opportunity-hub', title: 'Curated opportunity directories', provider: 'PathPilot research notes', url: 'https://devpost.com/hackathons', kind: 'reading', skillIds: [], verified: true },
];

export const RESOURCE_MAP: Record<string, Resource> = Object.fromEntries(RESOURCES.map((r) => [r.id, r]));

/** Engine-generated prompts are clearly not external verified links. */
export const practicePrompt = (skill: string, hours: number): Resource => ({
  id: `prompt-${skill}-${hours}`,
  title: `Practice ${skill} for ${hours} focused minutes`,
  provider: 'PathPilot engine (generated study prompt — not an external link)',
  url: '',
  kind: 'practice',
  skillIds: [skill],
  verified: false,
});
