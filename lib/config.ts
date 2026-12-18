// Board, group and column ids of the DDS CRM 2.0 boards in monday.com.
// If a column is renamed in Monday nothing breaks; if one is deleted, update it here.

export const ACCOUNT_URL = 'https://ddsexpoais-team-company.monday.com';

export const B = {
  catalog: 5032924843,
  clients: 5032924844,
  projects: 5032924845,
  projectSub: 5032924886,
  worklog: 5032924846,
  employees: 5032924847,
  leads: 5032925099,
  payments: 5032925100,
  ai: 5032934991,
  aiSub: 5032935005,
  catalogSub: 5032929413,
  reminders: 5032981248,
} as const;

export const C = {
  catalog: { code: 'text_mm9znpxf', price: 'text_mm9z9c15', billing: 'color_mm9z3a9j', status: 'color_mm9z35va' },
  catalogSub: { code: 'text_mma0sde', day: 'numeric_mma0h88', workType: 'text_mma0sehp' },
  clients: {
    projects: 'board_relation_mm9z1bq2', cid: 'text_mm9ze902', contact: 'text_mm9z6dw5', phone: 'phone_mm9zcv17',
    email: 'email_mm9z3mt4', businessType: 'text_mm9zbqcx', city: 'text_mm9z7kzt', status: 'color_mm9zjtj6',
    since: 'date_mm9zkpq6', notes: 'long_text_mm9zxbqn', priority: 'color_mm9zjnac',
  },
  projects: {
    client: 'board_relation_mm9zw23', product: 'board_relation_mm9zbb19', submitted: 'board_relation_mm9zr7bv',
    pid: 'text_mm9zxvyc', status: 'color_mm9zpzg0', start: 'date_mm9zaakb', deadline: 'date_mm9znzwq',
    renewal: 'date_mm9znykk', projectType: 'dropdown_mm9zg1f1', payStatus: 'color_mm9zfgr1',
    vault: 'link_mm9zdgav', live: 'link_mm9zf1f6', scope: 'long_text_mm9zvvc7', team: 'board_relation_mm9zbyxp',
    original: 'link_mm9zepgj',
  },
  sub: {
    taskId: 'text_mm9zykjx', status: 'color_mm9z57va', workType: 'color_mm9zrf17', assignee: 'board_relation_mm9zq6vd',
    due: 'date_mm9z1fj', day: 'numeric_mm9zm277', submitted: 'board_relation_mm9zyf16', posted: 'color_mm9z8wfe',
    notes: 'text_mm9ztmn4',
  },
  wl: {
    project: 'board_relation_mm9zkyap', employee: 'board_relation_mm9z68e2', taskId: 'text_mm9zah0a',
    workType: 'color_mm9z2bng', status: 'color_mm9zdkqh', due: 'date_mm9zmwjg', workDate: 'date_mm9z88ks',
    file: 'file_mm9zwkw9', link: 'link_mm9zmnbk', token: 'numeric_mm9z47cx', changes: 'long_text_mm9z4dkk',
    duration: 'numeric_mm9zkt3f', posted: 'color_mm9zf220', postedOn: 'dropdown_mm9zvdf', revisions: 'numeric_mm9zsmsf',
    pay: 'numeric_mm9zvdzs', payout: 'color_mm9z8rgh', comments: 'long_text_mm9z2fpy', start: 'hour3np8rjcc',
    end: 'hoursgx92fcl', clientName: 'short_textf5y49h5s', deliverable: 'board_relation_mm9zdz9w',
    source: 'color_mm9zj4tc', empName: 'single_selecttafpcwe',
  },
  emp: {
    eid: 'text_mm9z23ad', phone: 'phone_mm9zexkc', email: 'email_mm9z71je', payModel: 'color_mm9zzr4t',
    status: 'color_mm9z40p4', type: 'color_mm9z1j4f', limit: 'numeric_mm9z8k32', pin: 'text_mma2emkk',
    rate: 'long_text_mm9zpwd1',
  },
  leads: {
    client: 'board_relation_mm9zbb7m', project: 'board_relation_mm9zmkc3', phone: 'phone_mm9zqtwr', city: 'text_mm9z89yp',
    source: 'color_mm9zddx6', date: 'date_mm9z44d3', status: 'color_mm9zrwvb', followUp: 'date_mm9z7xs0',
    email: 'text_mm9z56km', handledBy: 'color_mm9zqxsc', requirement: 'long_text_mm9zrzxq', notes: 'text_mm9z22db',
  },
  pay: {
    pid: 'text_mm9zpck6', date: 'date_mm9z2jfd', amount: 'numeric_mm9z9h13', type: 'color_mm9zstm9', mode: 'color_mm9zeazh',
    client: 'board_relation_mm9z1mw8', project: 'board_relation_mm9zvgc5', employee: 'board_relation_mm9zfps3',
    ref: 'text_mm9zr7dv', period: 'text_mm9z4j07', notes: 'long_text_mm9zt2kw',
  },
  ai: {
    mid: 'text_mma0hxrq', stage: 'color_mma04khx', priority: 'color_mma0bfys', contribution: 'long_text_mma0n77w',
    lead: 'board_relation_mma0xxq', team: 'board_relation_mma0gs5h', start: 'date_mma0wm1y', target: 'date_mma0gg3y',
    amount: 'numeric_mma0bmz9', tasksAmount: 'numeric_mma08822', paidOut: 'numeric_mma0e262', progress: 'numeric_mma03h01',
    tasksText: 'text_mma0z36n', tools: 'dropdown_mma0vhv4', link: 'link_mma01xve', notes: 'long_text_mma0jdg1',
  },
  aiSub: {
    taskId: 'text_mma0tkp4', assignee: 'board_relation_mma06jxj', status: 'color_mma05ran', due: 'date_mma0ay8s',
    amount: 'numeric_mma0syw2', payment: 'color_mma03960', submitted: 'board_relation_mma0798m', notes: 'text_mma027v0',
  },
  reminders: {
    due: 'date_mma3bc5m', time: 'hour_mma3nfd5', status: 'color_mma5962r', priority: 'color_mma3hyf3',
    project: 'board_relation_mma3ry4j', client: 'board_relation_mma3hana', notes: 'long_text_mma3z2qe',
  },
} as const;

/** Product groups on 3. DDS Projects, in board order. productId = the Catalog item. */
export const CATEGORIES = [
  { group: 'topics', productId: '2935554692', code: 'BK', name: 'Branding Kit' },
  { group: 'group_mm9z502h', productId: '2935554454', code: 'D360', name: '360 Design' },
  { group: 'group_mm9z7scf', productId: '2935525801', code: 'R52', name: '52 Reels' },
  { group: 'group_mm9zh3yn', productId: '2935525800', code: 'SMM', name: 'Social Media Marketing' },
  { group: 'group_mm9z591n', productId: '2935554453', code: 'ADS', name: 'Ad Campaigns' },
  { group: 'group_mm9zd926', productId: '2935554691', code: 'FLY', name: 'Flyer Design' },
  { group: 'group_mm9zf7bw', productId: '2935554661', code: 'FREEAD', name: 'Free 1-Week Ad' },
  { group: 'group_mm9zrvzz', productId: '2935529380', code: 'WEB', name: 'Website & renewals' },
  { group: 'group_mm9zvd9v', productId: '2935554464', code: 'CUST', name: 'Custom / Others' },
] as const;

export const CLIENT_GROUPS = { active: 'topics', prospects: 'group_mm9zmcn', past: 'group_mm9zf6ax' } as const;
export const PAYMENT_GROUPS = { received: 'topics', payouts: 'group_mm9zwc95', expenses: 'group_mm9zpakn' } as const;
export const EMPLOYEE_GROUPS: Record<string, string> = {
  topics: 'In-house',
  group_mm9z59yk: 'Remote',
  group_mm9zgd2: 'Intern',
  group_mm9z3qc5: 'Former / to confirm',
};
export const WORKLOG_INBOX = 'group_mm9zkyqe';
export const REMINDER_GROUP = 'topics';
export const LEADS_UNASSIGNED = 'topics';

export const AI_GROUPS = [
  { group: 'group_mma0ndag', name: 'AI content & creatives' },
  { group: 'group_mma0m8t7', name: 'AI video & reels' },
  { group: 'group_mma020vg', name: 'AI chatbots & WhatsApp automation' },
  { group: 'group_mma01pmm', name: 'AI websites & landing pages' },
  { group: 'group_mma01twb', name: 'AI ads & lead automation' },
  { group: 'group_mma04q7q', name: 'AI tools & internal automation' },
  { group: 'group_mma0k0s9', name: 'AI training & research' },
] as const;

// Status labels exactly as they are in Monday
export const L = {
  projectStatus: ['Not started', 'Running', 'On hold', 'Completed', 'Cancelled'],
  payStatus: ['Pending', 'Partly paid', 'Paid'],
  taskStatus: ['Not started', 'In progress', 'Submitted', 'Approved', 'Rework', 'Cancelled'],
  aiTaskStatus: ['Not started', 'In progress', 'Submitted', 'Approved', 'Rework', 'Stuck'],
  aiStage: ['Idea', 'Planning', 'In progress', 'Testing', 'Live', 'On hold', 'Dropped'],
  priority: ['High', 'Medium', 'Low'],
  workTypes: [
    'Flyer', 'Reel', 'Posting', 'Logo', 'Visiting card', 'Website', 'Website change', 'Landing page', 'Intro video',
    'Ad creative', 'Ad campaign', 'Campaign report', 'Facebook page', 'Instagram page', 'YouTube channel',
    'Google Business page', 'WhatsApp channel', 'Company email', 'Training', 'Other',
  ],
  posted: ['Posted', 'Scheduled', 'Not posted', 'Not applicable'],
  postedOn: ['Instagram', 'Facebook', 'YouTube', 'WhatsApp', 'Google Business', 'Website'],
  payout: ['Unpaid', 'Paid', 'No pay (salary)'],
  payType: ['Client payment in', 'Employee payout', 'Ad spend', 'Hosting / domain', 'Software / tools', 'Other expense', 'Refund'],
  payMode: ['UPI', 'Bank transfer', 'Cash', 'Card', 'Cheque'],
  employeeType: ['In-house', 'Remote', 'Intern', 'Freelancer'],
  employeeStatus: ['Active', 'Inactive'],
  payModel: ['Monthly salary', 'Per task', 'Salary + per task'],
  clientStatus: ['Active', 'On hold', 'Past client'],
  clientPriority: ['Premium', 'Medium', 'Low', 'Not Active', 'Negative'],
  leadStatus: ['New', 'Contacted', 'Interested', 'Follow-up', 'Converted', 'No response', 'Not interested', 'Junk / wrong number'],
  leadSource: ['Facebook lead form', 'Instagram', 'WhatsApp', 'Phone call', 'Website form', 'Other'],
  handledBy: ['DDS team', 'Client'],
  billing: ['One-time', 'Monthly', 'Yearly', 'Per day (ads)', 'Per order', 'Free offer', 'Custom quote'],
  productStatus: ['Active', 'Paused'],
  reminderStatus: ['Open', 'Done', 'Snoozed'],
  deliverableTypes: [
    'Payment', 'Logo', 'Visiting card', 'Google Business page', 'Facebook page', 'Instagram page', 'YouTube channel',
    'WhatsApp channel', 'Domain & hosting', 'Company email', 'Flyer', 'Reel', 'Posting', 'Intro video', 'Website',
    'Website change', 'Landing page', 'Ad creative', 'Ad campaign', 'Campaign report', 'Client feedback', 'Other',
  ],
} as const;

export const WEBSITE_TYPES = ['Website', 'Website change', 'Landing page'];
export const VIDEO_TYPES = ['Reel', 'Intro video', 'Posting'];
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
