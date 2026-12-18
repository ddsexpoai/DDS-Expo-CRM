// Sample data for trying the app without monday (MOCK_DATA=1). Names are made up.
import { CATEGORIES } from './config';
import type { AiModule, Client, Deliverable, Employee, Lead, Payment, Product, Project, Snapshot, WorkRow } from './types';
import { addDays, todayIST } from './util';

let cache: Snapshot | null = null;

function rng(seed: number) {
  return () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
}

const LISTS: Record<string, [string, string, number][]> = {
  BK: [
    ['Advance / full payment received', 'Payment', 0], ['Logo design', 'Logo', 3], ['Visiting card (softcopy)', 'Visiting card', 5],
    ['Google Business page', 'Google Business page', 5], ['Facebook business page', 'Facebook page', 5],
    ['Instagram business page', 'Instagram page', 5], ['YouTube channel setup', 'YouTube channel', 7],
    ['Domain + hosting + SSL', 'Domain & hosting', 7], ['Premium flyer 1 of 8', 'Flyer', 8], ['Premium flyer 2 of 8', 'Flyer', 10],
    ['Business intro video (60 sec)', 'Intro video', 15], ['Professional website', 'Website', 25], ['Handover + client feedback', 'Client feedback', 32],
  ],
  D360: [['Yearly payment received', 'Payment', 0], ...Array.from({ length: 10 }, (_, i) => [`Day ${i + 1} quote flyer + post`, 'Flyer', i + 1] as [string, string, number])],
  R52: [['Yearly payment received', 'Payment', 0], ...Array.from({ length: 8 }, (_, i) => [`Week ${i + 1} reel (30-40 sec) + post`, 'Reel', 7 * (i + 1)] as [string, string, number])],
  SMM: [['Monthly payment received', 'Payment', 0], ...Array.from({ length: 6 }, (_, i) => [`Flyer ${i + 1} of 12 + post`, 'Flyer', 2 + i * 3] as [string, string, number]), ['Reel 1 of 4 + post', 'Reel', 7], ['Page maintenance + monthly report', 'Campaign report', 30]],
  ADS: [['Ad budget + service charge received', 'Payment', 0], ['Ad creatives', 'Ad creative', 2], ['Campaign setup + launch', 'Ad campaign', 3], ['Week 1 report', 'Campaign report', 10], ['Final report + analytics', 'Campaign report', 31]],
  FLY: [['Payment received', 'Payment', 0], ['Flyer design (max 4 revisions)', 'Flyer', 2]],
  FREEAD: [['Ad creative', 'Ad creative', 1], ['Campaign launch (7 days)', 'Ad campaign', 2], ['1-week result report', 'Campaign report', 9]],
  WEB: [['Renewal payment received', 'Payment', 0], ['Renew domain + hosting + SSL', 'Domain & hosting', 0], ['Check site is live', 'Website', 1]],
  CUST: [['Advance payment received', 'Payment', 0], ['Scope + quote sign-off', 'Other', 0], ['Design', 'Other', 5], ['Build / development', 'Other', 15], ['Launch / delivery', 'Other', 20]],
};

export function mockSnapshot(): Snapshot {
  if (cache) return cache;
  const r = rng(42);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const today = todayIST();

  const empNames: [string, string, string][] = [
    ['Dhanunjay (Admin)', 'topics', 'In-house'], ['Monica', 'topics', 'In-house'], ['Prashanthi', 'topics', 'In-house'],
    ['Jaya', 'topics', 'In-house'], ['Bhavani', 'topics', 'In-house'], ['Triveni', 'topics', 'In-house'],
    ['Sankar', 'group_mm9z59yk', 'Remote'], ['Harsha', 'group_mm9z59yk', 'Remote'], ['Yamuna', 'group_mm9zgd2', 'Intern'],
    ['Charmitha', 'group_mm9zgd2', 'Intern'],
  ];
  const employees: Employee[] = empNames.map(([name, groupId, type], i) => ({
    id: String(9000 + i), name, eid: `DDS-E-${String(i + 1).padStart(3, '0')}`, groupId, type, status: 'Active',
    payModel: i < 6 ? 'Monthly salary' : 'Per task', dailyLimit: [8, 6, 6, 5, 6, 5, 4, 4, 3, 3][i], phone: '', email: '', pinHash: '', rate: '',
  }));

  const products: Product[] = CATEGORIES.map((c) => ({
    id: c.productId, name: c.name, code: c.code, price: '', billing: '', status: 'Active',
    deliverables: (LISTS[c.code] || []).map(([name, workType, day], i) => ({ id: `${c.productId}${i}`, name, workType, day, code: workType === 'Payment' ? 'PAY' : `T${String(i).padStart(2, '0')}` })),
  }));

  const bizNames = [
    'AVS Vastra', 'Sri Lakshmi Jewellers', 'Green Leaf Organics', 'Vizag Smile Dental', 'Royal Tiffins', 'Kiran Motors',
    'Bright Minds Academy', 'Coastal Realty', 'Annapurna Sweets', 'Pixel Fitness Studio', 'Nava Interiors', 'Sai Krishna Hospital',
    'Urban Threads', 'Sunrise Tours', 'Metro Electricals', 'Blue Lotus Spa',
  ];
  const cities = ['Visakhapatnam', 'Vijayawada', 'Hyderabad', 'Guntur', 'Kakinada'];
  const clients: Client[] = bizNames.map((name, i) => ({
    id: String(5000 + i), name, cid: `DDS-C-${String(i + 1).padStart(3, '0')}`, contact: pick(['Ravi', 'Sravani', 'Kumar', 'Lakshmi', 'Anil']),
    phone: `+91 98${String(48000000 + i * 1371).slice(0, 8)}`, email: '', businessType: pick(['Retail', 'Clinic', 'Food', 'Education', 'Services']),
    city: pick(cities), status: 'Active', since: addDays(today, -200 + i * 7), groupId: 'topics', projectIds: [], createdAt: addDays(today, -200 + i * 7), priority: i % 4 === 0 ? 'Premium' : 'Medium', notes: '',
  }));

  const projects: Project[] = [];
  let pidN = 1;
  const plan: [number, string, string, number][] = [
    [0, 'CUST', 'Completed', -120], [0, 'ADS', 'Running', -6], [1, 'BK', 'Running', -20], [1, 'R52', 'Running', -60], [2, 'SMM', 'Running', -12],
    [3, 'BK', 'Running', -28], [4, 'FLY', 'Completed', -40], [5, 'ADS', 'Running', -9], [6, 'D360', 'Running', -15], [7, 'WEB', 'Running', -340],
    [8, 'BK', 'Not started', 2], [9, 'SMM', 'Running', -25], [10, 'CUST', 'Running', -18], [11, 'FREEAD', 'Running', -4],
    [12, 'BK', 'On hold', -45], [13, 'R52', 'Running', -90], [14, 'WEB', 'Running', -350], [15, 'FLY', 'Running', -1],
  ];
  for (const [ci, code, status, startOff] of plan) {
    const cat = CATEGORIES.find((c) => c.code === code)!;
    const prod = products.find((p) => p.code === code)!;
    const id = String(7000 + projects.length);
    const pid = `DDS-P-${String(pidN++).padStart(4, '0')}`;
    const start = addDays(today, startOff);
    const deliverables: Deliverable[] = prod.deliverables.map((t, j) => {
      const due = addDays(start, t.day);
      let st = 'Not started';
      if (status === 'Completed') st = 'Approved';
      else if (due < addDays(today, -3)) st = r() < 0.8 ? 'Approved' : pick(['Submitted', 'Rework', 'In progress']);
      else if (due <= today) st = pick(['Approved', 'Submitted', 'In progress', 'Not started']);
      return {
        id: `${id}${String(j).padStart(2, '0')}`, projectId: id, name: t.name, taskId: `${pid}-${t.code}`, status: st, workType: t.workType,
        assigneeIds: t.workType === 'Payment' ? [] : [employees[1 + Math.floor(r() * 9)].id], due, dayNo: t.day, submittedIds: [], posted: '', notes: '',
      };
    });
    const deadline = deliverables.reduce((m, d) => (d.due > m ? d.due : m), start);
    const p: Project = {
      id, name: `${clients[ci].name} · ${cat.name}`, groupId: cat.group, category: cat.name, productId: cat.productId, pid, clientIds: [clients[ci].id],
      status, start, deadline, renewal: code === 'WEB' ? addDays(start, 365) : '', payStatus: pick(['Paid', 'Pending', 'Partly paid']),
      teamIds: [...new Set(deliverables.flatMap((d) => d.assigneeIds))], scope: '', liveLink: '', vault: '', projectType: code === 'CUST' ? 'E-commerce website' : '',
      migrated: false, createdAt: start, deliverables,
    };
    projects.push(p);
    clients[ci].projectIds.push(id);
  }

  const rows: WorkRow[] = [];
  let n = 0;
  for (const p of projects)
    for (const d of p.deliverables) {
      if (!['Approved', 'Submitted', 'Rework'].includes(d.status) || d.workType === 'Payment') continue;
      const e = employees.find((x) => x.id === d.assigneeIds[0])!;
      const wd = d.due > today ? today : d.due;
      const rowId = String(8000 + n++);
      d.submittedIds.push(rowId);
      rows.push({
        id: rowId, name: d.name, groupId: '', createdAt: wd, projectIds: [p.id], employeeIds: [e.id], deliverableIds: [d.id], taskId: d.taskId,
        workType: d.workType, status: d.status, due: d.due, workDate: wd, start: '10:00', end: '11:30', link: '', token: null, changes: '',
        duration: d.workType === 'Reel' ? 35 : null, posted: '', postedOn: '', revisions: null,
        pay: d.status === 'Approved' && e.payModel === 'Per task' ? pick([150, 300, 500]) : null,
        payout: d.status === 'Approved' ? (e.payModel === 'Per task' ? pick(['Unpaid', 'Paid']) : 'No pay (salary)') : '',
        comments: d.status === 'Rework' ? 'Use the client logo colours and make the phone number bigger.' : '', empName: e.name,
        clientName: p.name.split(' · ')[0], source: 'App', hasFile: true,
      });
    }

  const payments: Payment[] = [];
  let payN = 1;
  for (let i = 0; i < 14; i++) {
    const p = pick(projects);
    payments.push({
      id: String(6000 + i), name: `Payment from ${p.name.split(' · ')[0]}`, groupId: 'topics', pid: `PAY-${String(payN++).padStart(4, '0')}`,
      date: addDays(today, -Math.floor(r() * 160)), amount: pick([6500, 10000, 18000, 3500, 26000, 5000]), type: 'Client payment in', mode: pick(['UPI', 'Bank transfer']),
      clientIds: p.clientIds, projectIds: [p.id], employeeIds: [], ref: '', period: '', notes: '',
    });
  }
  for (let i = 0; i < 4; i++)
    payments.push({
      id: String(6100 + i), name: 'Payout', groupId: 'group_mm9zwc95', pid: `PAY-${String(payN++).padStart(4, '0')}`, date: addDays(today, -i * 20),
      amount: pick([2500, 4000, 1500]), type: 'Employee payout', mode: 'UPI', clientIds: [], projectIds: [], employeeIds: [employees[7].id], ref: '', period: '', notes: '',
    });
  payments.push({
    id: '6200', name: 'Meta ads top-up', groupId: 'group_mm9zpakn', pid: `PAY-${String(payN++).padStart(4, '0')}`, date: addDays(today, -3), amount: 3000,
    type: 'Ad spend', mode: 'Card', clientIds: [], projectIds: [], employeeIds: [], ref: '', period: '', notes: '',
  });

  const leads: Lead[] = Array.from({ length: 14 }, (_, i) => ({
    id: String(4000 + i), name: pick(['Ramesh', 'Swathi', 'Naveen', 'Divya', 'Suresh', 'Padma']) + ' ' + (i + 1), groupId: '',
    clientIds: [clients[pick([0, 1, 5])].id], projectIds: [], phone: '', city: pick(cities), source: pick(['Facebook lead form', 'WhatsApp', 'Instagram']),
    date: addDays(today, -Math.floor(r() * 20)), status: pick(['New', 'Contacted', 'Interested', 'Follow-up', 'Converted', 'No response']),
    followUp: r() < 0.4 ? addDays(today, -Math.floor(r() * 3)) : '', email: '', handledBy: 'DDS team', requirement: 'Wants a quote for gold chains', notes: '',
  }));

  const ai: AiModule[] = [
    { id: '3000', name: 'AI reel script + voiceover kit', groupId: 'group_mma0m8t7', mid: 'AI-001', stage: 'In progress', priority: 'High',
      contribution: 'Scripts, voiceover prompts and the edit template for client reels', leadIds: [employees[7].id], teamIds: [employees[7].id, employees[8].id],
      start: addDays(today, -20), target: addDays(today, 10), amount: 15000, tools: 'ChatGPT, ElevenLabs', link: '', notes: '', tasks: [] },
    { id: '3001', name: 'WhatsApp lead bot for clinics', groupId: 'group_mma020vg', mid: 'AI-002', stage: 'Testing', priority: 'Medium',
      contribution: 'Bot flows and lead hand-off into the CRM', leadIds: [employees[0].id], teamIds: [employees[0].id, employees[6].id],
      start: addDays(today, -40), target: addDays(today, -2), amount: 25000, tools: 'n8n', link: '', notes: '', tasks: [] },
    { id: '3002', name: 'AI flyer prompt library', groupId: 'group_mma0ndag', mid: 'AI-003', stage: 'Live', priority: 'Low',
      contribution: 'Prompt sets per business type', leadIds: [employees[2].id], teamIds: [employees[2].id], start: addDays(today, -70), target: addDays(today, -30),
      amount: 5000, tools: 'Midjourney', link: '', notes: '', tasks: [] },
  ];
  ai.forEach((m, k) => {
    for (let i = 0; i < 4 + k; i++)
      m.tasks.push({ id: `${m.id}${i}`, moduleId: m.id, name: ['Research', 'First version', 'Review with team', 'Client pilot', 'Docs', 'Launch'][i] || 'Task',
        taskId: `${m.mid}-T${String(i + 1).padStart(2, '0')}`, assigneeIds: [m.teamIds[i % m.teamIds.length]],
        status: k === 2 ? 'Approved' : pick(['Approved', 'In progress', 'Not started', 'Submitted']), due: addDays(m.start, 5 * (i + 1)),
        amount: pick([1000, 1500, 2500]), payment: pick(['Unpaid', 'Paid']), submittedIds: [], notes: '' });
  });

  const groups = [{ id: 'group_mm9zkyqe', title: 'Submissions inbox (from employee form)' }, ...employees.map((e, i) => ({ id: `g${i}`, title: e.name === 'Sankar' ? 'Shankar' : e.name }))];
  for (const row of rows) row.groupId = groups.find((g) => g.title === row.empName)?.id || 'g6';

  const reminders = [
    { id: '2000', name: 'Call AVS Vastra about next month’s ads', due: today, time: '11:00', status: 'Open', priority: 'High', projectIds: [projects[1].id], clientIds: [clients[0].id], notes: '' },
    { id: '2001', name: 'Renew hosting for Coastal Realty', due: addDays(today, -2), time: '', status: 'Open', priority: 'Medium', projectIds: [], clientIds: [clients[7].id], notes: '' },
    { id: '2002', name: 'Send December invoices', due: addDays(today, 1), time: '', status: 'Open', priority: 'Medium', projectIds: [], clientIds: [], notes: '' },
  ];
  const leadGroups = [{ id: 'topics', title: 'Unassigned leads (client not set)' }, { id: 'lg1', title: 'AVS Vastra · leads' }];
  for (const l of leads) l.groupId = 'lg1';
  const snap: Snapshot = { projects, core: { clients, employees, products }, extra: { payments, leads, ai, reminders, leadGroups }, work: { rows, groups } };
  cache = snap;
  return snap;
}
