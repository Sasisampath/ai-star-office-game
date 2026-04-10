export const GAME_ROLES = [
  'Sales Executive',
  'Product Manager',
  'Founder',
  'Support Specialist',
] as const;

export type GameRole = (typeof GAME_ROLES)[number];

export interface Scenario {
  id: number;
  npcRole: string;
  playerRoles: GameRole[];
  problem: string;
  options: [string, string, string];
  correctAnswer: number;
  reward: number;
  penalty: number;
}

export const STARTER_SCENARIOS: Scenario[] = [
  {
    id: 1,
    npcRole: 'Sales',
    playerRoles: ['Sales Executive', 'Founder'],
    problem: 'I have a demo call recording. What is the fastest way to send the client a useful recap?',
    options: [
      'Transcribe it with Whisper, then turn it into a summary and follow-up email draft with ChatGPT',
      'Rewatch the full video and type everything manually',
      'Skip the recap and hope the client remembers the details',
    ],
    correctAnswer: 0,
    reward: 10,
    penalty: -10,
  },
  {
    id: 2,
    npcRole: 'Sales',
    playerRoles: ['Sales Executive', 'Founder'],
    problem: 'I have 120 new leads from an event. How should I prep outreach fastest?',
    options: [
      'Use AI to segment leads by industry and generate personalized first-touch drafts',
      'Send the exact same generic message to all 120 contacts',
      'Wait until next month so the list feels less overwhelming',
    ],
    correctAnswer: 0,
    reward: 10,
    penalty: -10,
  },
  {
    id: 3,
    npcRole: 'Marketing',
    playerRoles: ['Sales Executive', 'Founder', 'Product Manager'],
    problem: 'We need three LinkedIn posts from one webinar by the end of the day.',
    options: [
      'Use AI to extract key moments, draft three angles, and then edit for brand voice',
      'Write one post and duplicate it three times',
      'Ignore the webinar and publish nothing this week',
    ],
    correctAnswer: 0,
    reward: 10,
    penalty: -10,
  },
  {
    id: 4,
    npcRole: 'Product',
    playerRoles: ['Product Manager', 'Founder'],
    problem: 'I have 40 customer interview notes. What is the best AI workflow to find repeated feature requests?',
    options: [
      'Cluster the notes with AI and ask for recurring themes with supporting quotes',
      'Read all 40 notes again from scratch every time',
      'Pick the loudest customer and build only what they asked for',
    ],
    correctAnswer: 0,
    reward: 10,
    penalty: -10,
  },
  {
    id: 5,
    npcRole: 'Product',
    playerRoles: ['Product Manager', 'Founder'],
    problem: 'Design handed over a spec. Engineering needs a cleaner ticket set by lunch.',
    options: [
      'Turn the spec into structured user stories with AI, then review acceptance criteria before sending',
      'Paste the whole spec into one giant ticket',
      'Wait for engineering to rewrite everything themselves',
    ],
    correctAnswer: 0,
    reward: 10,
    penalty: -10,
  },
  {
    id: 6,
    npcRole: 'Support',
    playerRoles: ['Support Specialist', 'Founder'],
    problem: 'A customer wrote a long angry ticket. How can I respond quickly without sounding robotic?',
    options: [
      'Use AI to summarize the issue, draft an empathetic reply, and then personalize it before sending',
      'Copy the policy article and send it with no context',
      'Close the ticket because the message is too long',
    ],
    correctAnswer: 0,
    reward: 10,
    penalty: -10,
  },
  {
    id: 7,
    npcRole: 'Support',
    playerRoles: ['Support Specialist', 'Product Manager'],
    problem: 'We have repeated bug complaints across chat, email, and tickets. What should I do first?',
    options: [
      'Use AI to combine the conversations into one incident summary with frequency and impact',
      'Handle every complaint separately and never compare them',
      'Ignore the trend unless a customer threatens to churn',
    ],
    correctAnswer: 0,
    reward: 10,
    penalty: -10,
  },
  {
    id: 8,
    npcRole: 'Founder',
    playerRoles: ['Founder'],
    problem: 'I need a board update tonight. What is the smartest AI workflow?',
    options: [
      'Feed KPI notes and team updates into AI for a first draft, then fact-check and tighten the narrative',
      'Start with a blank page at 11 PM',
      'Skip the board update and send raw screenshots instead',
    ],
    correctAnswer: 0,
    reward: 10,
    penalty: -10,
  },
  {
    id: 9,
    npcRole: 'Founder',
    playerRoles: ['Founder', 'Sales Executive'],
    problem: 'I need to prep for an investor call using scattered notes from Slack and Notion.',
    options: [
      'Ask AI to merge the notes into a brief with traction, risks, and likely follow-up questions',
      'Open every document during the call and improvise',
      'Tell the investor you forgot your prep materials',
    ],
    correctAnswer: 0,
    reward: 10,
    penalty: -10,
  },
  {
    id: 10,
    npcRole: 'Marketing',
    playerRoles: ['Founder', 'Product Manager', 'Sales Executive'],
    problem: 'We need landing page copy for a new feature before launch tomorrow.',
    options: [
      'Use AI to generate headline, proof points, and objections, then refine with product context',
      'Reuse copy from an unrelated old campaign',
      'Launch the page with placeholder text',
    ],
    correctAnswer: 0,
    reward: 10,
    penalty: -10,
  },
  {
    id: 11,
    npcRole: 'Sales Ops',
    playerRoles: ['Sales Executive', 'Founder'],
    problem: 'My CRM is full of messy call notes. I need the next steps cleaned up before pipeline review.',
    options: [
      'Use AI to turn raw notes into action items, owners, and follow-up dates',
      'Delete the oldest half of the notes',
      'Leave the CRM untouched and explain it live in the meeting',
    ],
    correctAnswer: 0,
    reward: 10,
    penalty: -10,
  },
  {
    id: 12,
    npcRole: 'Product',
    playerRoles: ['Product Manager', 'Support Specialist'],
    problem: 'I have a long bug reproduction video. How can I hand engineering something useful quickly?',
    options: [
      'Transcribe the narration, summarize the repro steps with AI, and attach the cleaned issue report',
      'Send only the raw video with no explanation',
      'Ask engineering to guess what happened',
    ],
    correctAnswer: 0,
    reward: 10,
    penalty: -10,
  },
  {
    id: 13,
    npcRole: 'Customer Success',
    playerRoles: ['Support Specialist', 'Sales Executive'],
    problem: 'I need a QBR deck from six months of call notes and usage stats.',
    options: [
      'Use AI to summarize outcomes, risks, and expansion opportunities from notes plus metrics',
      'Build the deck from memory only',
      'Send a blank template to the customer',
    ],
    correctAnswer: 0,
    reward: 10,
    penalty: -10,
  },
  {
    id: 14,
    npcRole: 'Founder',
    playerRoles: ['Founder', 'Product Manager'],
    problem: 'We need to decide next quarter priorities with too many ideas in the roadmap.',
    options: [
      'Use AI to cluster ideas by impact, urgency, and dependency before leadership review',
      'Choose the ideas with the most exciting names',
      'Promise every idea will ship next quarter',
    ],
    correctAnswer: 0,
    reward: 10,
    penalty: -10,
  },
  {
    id: 15,
    npcRole: 'Support',
    playerRoles: ['Support Specialist'],
    problem: 'A teammate wants an answer bank for common tickets by tomorrow morning.',
    options: [
      'Use AI on solved tickets to draft macros, then review them for accuracy and tone',
      'Reply to every common issue from scratch forever',
      'Tell customers to search the docs themselves',
    ],
    correctAnswer: 0,
    reward: 10,
    penalty: -10,
  },
  {
    id: 16,
    npcRole: 'Marketing',
    playerRoles: ['Product Manager', 'Founder'],
    problem: 'We have launch notes, demo quotes, and screenshots. How do I turn that into a launch brief fast?',
    options: [
      'Use AI to convert the inputs into messaging, FAQs, and a launch checklist draft',
      'Throw everything into a folder and hope the team figures it out',
      'Delay the launch because organizing files is hard',
    ],
    correctAnswer: 0,
    reward: 10,
    penalty: -10,
  },
  {
    id: 17,
    npcRole: 'Sales',
    playerRoles: ['Sales Executive'],
    problem: 'I need to prep for a renewal call and the account has months of scattered history.',
    options: [
      'Use AI to summarize past calls, product usage, open risks, and expansion signals',
      'Ask the customer to remind you what happened',
      'Go into the renewal call without context',
    ],
    correctAnswer: 0,
    reward: 10,
    penalty: -10,
  },
  {
    id: 18,
    npcRole: 'Product',
    playerRoles: ['Product Manager'],
    problem: 'I have five competitive teardown docs. What is the best AI workflow before my strategy meeting?',
    options: [
      'Ask AI for a comparison matrix, repeated gaps, and concise strategic takeaways',
      'Skim only the newest doc and ignore the rest',
      'Copy a competitor feature list directly into the roadmap',
    ],
    correctAnswer: 0,
    reward: 10,
    penalty: -10,
  },
  {
    id: 19,
    npcRole: 'Founder',
    playerRoles: ['Founder'],
    problem: 'Recruiting updates are scattered across emails and notes. I need a hiring snapshot now.',
    options: [
      'Use AI to condense candidate status, blockers, and next actions into one dashboard summary',
      'Schedule another meeting just to read every note aloud',
      'Stop tracking hiring until the next month',
    ],
    correctAnswer: 0,
    reward: 10,
    penalty: -10,
  },
  {
    id: 20,
    npcRole: 'Support',
    playerRoles: ['Support Specialist', 'Founder'],
    problem: 'We have a long incident timeline in Slack. I need a clean customer-facing postmortem.',
    options: [
      'Use AI to draft a timeline, root-cause summary, and next steps, then verify accuracy before posting',
      'Paste the raw Slack thread publicly',
      'Say nothing and hope customers forget',
    ],
    correctAnswer: 0,
    reward: 10,
    penalty: -10,
  },
];

export function getScenariosForRole(role: GameRole): Scenario[] {
  return STARTER_SCENARIOS.filter((scenario) => scenario.playerRoles.includes(role));
}

export function shuffleScenarios(scenarios: Scenario[]): Scenario[] {
  const next = [...scenarios];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
  }
  return next;
}
