export type Student = {
  id: string;
  name: string;
  college: string;
  year: string;
  gender: 'F' | 'M';
  interests: string[];
  color: string;
  firstTimer?: boolean;
  handle: string;
  age: number;
  bio: string;
  eventsAttended: number;
  hackathons: number;
  socials: { linkedin: string; instagram: string; github?: string };
};

export type EventItem = {
  id: string;
  title: string;
  category: string;
  emoji: string;
  date: string;
  time: string;
  venue: string;
  area: string;
  price: number;
  interests: string[];
  going: number;
  fromCollege: number;
  solo: number;
  gradient: [string, string];
  organizer: string;
  rating: number;
  crowd: string;
  soloLastTime: number;
  endsAt: string;
  desc: string;
  quotes: { by: string; text: string }[];
};

export type Msg = { id: string; from: string; text: string; at: number };

export type Group = {
  id: string;
  eventId: string;
  name: string;
  meetPoint: string;
  area: string;
  collegeOnly?: string;
  interests: string[];
  meetTime: string;
  returnTo: string;
  filters: ('girls' | 'college' | 'first')[];
  maxSize: number;
  hostId: string;
  memberIds: string[];
  note: string;
  messages: Msg[];
};

export const ME: Student = {
  id: 'me',
  name: 'Anoop Reddy',
  college: 'CMRCET',
  year: '2nd year',
  gender: 'M',
  interests: ['Tech', 'Music', 'Startups'],
  color: '#E53935',
  firstTimer: false,
  handle: 'anoop',
  age: 20,
  bio: 'I\'m Just a "Jack of all trades" guy trying to be a "Polymath"',
  eventsAttended: 0,
  hackathons: 1,
  socials: { linkedin: 'https://www.linkedin.com/', instagram: 'https://www.instagram.com/' },
};

export const COLLEGES = ['CMRCET', 'CBIT', 'VNR', 'JNTU', 'Osmania', 'Vasavi'];
export const AREAS = ['Ameerpet', 'KPHB', 'Medchal', 'Dilsukhnagar', 'Madhapur', 'Hitech City', 'Raidurg', 'Gachibowli'];

export const INTERESTS = ['Music', 'Tech', 'Comedy', 'Startups', 'Art', 'Dance', 'Films', 'Fitness', 'Gaming'];

const colors = ['#E53935', '#7C5CFF', '#3B82F6', '#EC4899', '#D4A24C', '#2ECC71', '#FF6B00', '#14B8A6', '#F43F5E', '#8B5CF6'];

const raw: [string, string, string, 'F' | 'M', string[], boolean?][] = [
  ['Sneha Kulkarni', 'CBIT', '2nd year', 'F', ['Music', 'Art'], false],
  ['Ananya Rao', 'VNR', '1st year', 'F', ['Music', 'Dance'], true],
  ['Harika Naidu', 'CBIT', '3rd year', 'F', ['Tech', 'Startups']],
  ['Meghana S', 'Osmania', '2nd year', 'F', ['Comedy', 'Films'], true],
  ['Divya Teja', 'JNTU', '1st year', 'F', ['Music', 'Comedy'], true],
  ['Lasya Priya', 'Vasavi', '2nd year', 'F', ['Art', 'Music']],
  ['Keerthi M', 'CMRCET', '1st year', 'F', ['Tech', 'Gaming'], true],
  ['Nikhila V', 'VNR', '3rd year', 'F', ['Fitness', 'Music']],
  ['Sravya K', 'JNTU', '2nd year', 'F', ['Dance', 'Music']],
  ['Pooja Sharma', 'Osmania', '1st year', 'F', ['Films', 'Art'], true],
  ['Rahul Varma', 'CMRCET', '2nd year', 'M', ['Music', 'Tech']],
  ['Arjun Reddy', 'JNTU', '3rd year', 'M', ['Startups', 'Tech']],
  ['Karthik S', 'VNR', '1st year', 'M', ['Gaming', 'Tech'], true],
  ['Sai Teja', 'Vasavi', '2nd year', 'M', ['Comedy', 'Music']],
  ['Vamsi Krishna', 'Osmania', '3rd year', 'M', ['Fitness', 'Music']],
  ['Rohith P', 'CMRCET', '1st year', 'M', ['Films', 'Comedy'], true],
  ['Abhinav G', 'JNTU', '2nd year', 'M', ['Tech', 'Music']],
  ['Manoj Kumar', 'VNR', '3rd year', 'M', ['Startups', 'Comedy']],
  ['Charan T', 'Vasavi', '1st year', 'M', ['Music', 'Dance'], true],
  ['Nithin Raj', 'Osmania', '2nd year', 'M', ['Gaming', 'Films']],
  ['Bhavana L', 'CMRCET', '2nd year', 'F', ['Comedy', 'Music']],
  ['Tejaswini B', 'Vasavi', '1st year', 'F', ['Tech', 'Art'], true],
  ['Aditya N', 'CMRCET', '3rd year', 'M', ['Music', 'Startups']],
  ['Yashwanth R', 'JNTU', '1st year', 'M', ['Comedy', 'Fitness'], true],
];

const BIOS = [
  'Gig hopper, chai lover, always down for live music 🎶',
  'Building things on weekends. Ask me about my side projects 🚀',
  'First-year, new to Hyderabad, trying to say yes to everything ✨',
  'Sketchbook in my bag, playlist on loop 🎨',
  'Stand-up comedy fan. Will laugh at your jokes 😄',
  'Hackathon addict. 3 wins, 12 losses, 100% fun 💻',
];

export const STUDENTS: Student[] = raw.map((r, i) => {
  const handle = r[0].toLowerCase().split(' ')[0] + (i + 7);
  return {
    id: 's' + (i + 1),
    name: r[0],
    college: r[1],
    year: r[2],
    gender: r[3],
    interests: r[4],
    firstTimer: !!r[5],
    color: colors[i % colors.length],
    handle,
    age: 18 + (i % 4),
    bio: BIOS[i % BIOS.length],
    eventsAttended: r[5] ? i % 3 : 4 + ((i * 7) % 15),
    hackathons: r[4].includes('Tech') || r[4].includes('Startups') ? 1 + (i % 5) : i % 2,
    socials: {
      linkedin: 'https://www.linkedin.com/in/' + handle,
      instagram: 'https://www.instagram.com/' + handle,
      github: 'https://github.com/' + handle,
    },
  };
});

export const EVENTS: EventItem[] = [
  {
    id: 'e1',
    title: 'Stage & Strings: Indie Night',
    category: 'Concert',
    emoji: '🎸',
    date: 'Today',
    time: '7:00 PM',
    venue: 'Prism Club Arena',
    area: 'Gachibowli',
    price: 299,
    interests: ['Music'],
    going: 214,
    fromCollege: 12,
    solo: 38,
    gradient: ['#7C3AED', '#E53935'],
    organizer: 'Student Tribe',
    rating: 4.7,
    crowd: '~400 · mostly 1st–3rd years',
    soloLastTime: 31,
    endsAt: '10:30 PM',
    desc: 'Four indie bands from Hyderabad, one open stage, and a crowd that sings along. Student-friendly prices, all ages welcome.',
    quotes: [
      { by: '2nd year, VNR', text: 'Came alone last time, left with a whole gang. Crowd is super chill.' },
      { by: '3rd year, JNTU', text: 'Ends late, so plan your ride back. Totally worth it.' },
    ],
  },
  {
    id: 'e2',
    title: 'Open Mic: Comedy Nights',
    category: 'Comedy',
    emoji: '🎤',
    date: 'Sat, 26 Dec',
    time: '6:30 PM',
    venue: 'The Hub Café',
    area: 'Madhapur',
    price: 99,
    interests: ['Comedy'],
    going: 86,
    fromCollege: 5,
    solo: 17,
    gradient: ['#FF6B00', '#E53935'],
    organizer: 'Laugh Tribe',
    rating: 4.5,
    crowd: '~120 · small and cosy',
    soloLastTime: 22,
    endsAt: '9:00 PM',
    desc: 'Ten new comics, five minutes each. Sign up to perform or just come and laugh.',
    quotes: [{ by: '1st year, CBIT', text: 'Small crowd, easy to talk to people in the break.' }],
  },
  {
    id: 'e3',
    title: 'Build with AI: Weekend Workshop',
    category: 'Tech',
    emoji: '🤖',
    date: 'Sun, 27 Dec',
    time: '11:00 AM',
    venue: 'T-Hub',
    area: 'Raidurg',
    price: 0,
    interests: ['Tech', 'Startups'],
    going: 162,
    fromCollege: 19,
    solo: 44,
    gradient: ['#3B82F6', '#14B8A6'],
    organizer: 'Techsnap',
    rating: 4.8,
    crowd: '~200 · beginners welcome',
    soloLastTime: 40,
    endsAt: '4:00 PM',
    desc: 'Hands-on session: build and ship your first AI app in a day. Bring a laptop.',
    quotes: [{ by: '2nd year, Osmania', text: 'Beginner friendly. Teams are formed on the spot.' }],
  },
  {
    id: 'e4',
    title: 'Sunburn Campus Fest',
    category: 'Concert',
    emoji: '🎧',
    date: 'Wed, 30 Dec',
    time: '5:00 PM',
    venue: 'Hitex Grounds',
    area: 'Hitech City',
    price: 499,
    interests: ['Music', 'Dance'],
    going: 940,
    fromCollege: 41,
    solo: 126,
    gradient: ['#EC4899', '#7C3AED'],
    organizer: 'Sunburn',
    rating: 4.4,
    crowd: '~3000 · big and loud',
    soloLastTime: 18,
    endsAt: '11:00 PM',
    desc: 'The biggest student party of the year. Six DJs, one massive night.',
    quotes: [{ by: '3rd year, Vasavi', text: 'Go in a group, it is huge. Getting back late needs a plan.' }],
  },
  {
    id: 'e5',
    title: 'Sketch Walk: Old City',
    category: 'Art',
    emoji: '🎨',
    date: 'Sat, 2 Jan',
    time: '7:00 AM',
    venue: 'Charminar',
    area: 'Old City',
    price: 49,
    interests: ['Art', 'Films'],
    going: 48,
    fromCollege: 3,
    solo: 21,
    gradient: ['#D4A24C', '#FF6B00'],
    organizer: 'Hyderabad Sketchers',
    rating: 4.9,
    crowd: '~50 · calm, mixed ages',
    soloLastTime: 52,
    endsAt: '10:00 AM',
    desc: 'Walk, sketch and eat Irani chai. No skill needed, just a pencil.',
    quotes: [{ by: '1st year, JNTU', text: 'Half of us came alone. Everyone was so welcoming.' }],
  },
  {
    id: 'e6',
    title: 'Startup Mixer: Founders x Students',
    category: 'Startups',
    emoji: '🚀',
    date: 'Mon, 4 Jan',
    time: '5:30 PM',
    venue: 'st. Headquarters',
    area: 'Madhapur',
    price: 0,
    interests: ['Startups', 'Tech'],
    going: 120,
    fromCollege: 9,
    solo: 35,
    gradient: ['#14B8A6', '#3B82F6'],
    organizer: 'Student Tribe',
    rating: 4.6,
    crowd: '~150 · founders + students',
    soloLastTime: 45,
    endsAt: '8:30 PM',
    desc: 'Meet founders hiring interns. Speed networking rounds included.',
    quotes: [{ by: '3rd year, CBIT', text: 'Got an internship lead here. Go even if you are shy.' }],
  },
];

const t0 = Date.now() - 1000 * 60 * 40;
const m = (from: string, text: string, i: number): Msg => ({ id: 'm' + from + i, from, text, at: t0 + i * 60000 });

export const GROUPS: Group[] = [
  {
    id: 'g1',
    eventId: 'e1',
    name: 'Ameerpet girls gang',
    meetPoint: 'Ameerpet Metro · Gate 2',
    area: 'Ameerpet',
    interests: ['Music', 'Dance'],
    meetTime: '6:00 PM',
    returnTo: 'Ameerpet / Kukatpally',
    filters: ['girls', 'first'],
    maxSize: 5,
    hostId: 's1',
    memberIds: ['s1', 's2', 's5'],
    note: 'Taking the metro to Hitech City, then a shared auto. Coming back together too!',
    messages: [
      m('s1', 'Hey everyone! Meeting at Gate 2, I will be in a red hoodie 👋', 1),
      m('s2', 'Yay, first concert in Hyd for me 😅', 2),
      m('s5', 'Same! Can we leave together at 10:30?', 3),
    ],
  },
  {
    id: 'g2',
    eventId: 'e1',
    name: 'CMR crew',
    meetPoint: 'CMRCET Main Gate',
    area: 'Medchal',
    collegeOnly: 'CMRCET',
    interests: ['Music', 'Tech'],
    meetTime: '5:15 PM',
    returnTo: 'Kandlakoya / Medchal',
    filters: ['college'],
    maxSize: 6,
    hostId: 's11',
    memberIds: ['s11', 's21', 's23'],
    note: 'Splitting a cab from campus. ₹80 each approx.',
    messages: [
      m('s11', 'Cab booked for 5:20 from main gate, be on time folks 🚕', 1),
      m('s21', 'Coming 🙌 can someone save me a window seat', 2),
      m('s23', 'We come back together at 10:30, no one leaves alone', 3),
    ],
  },
  {
    id: 'g8',
    eventId: 'e1',
    name: 'Ameerpet first-timers',
    meetPoint: 'Ameerpet Metro · Gate 1',
    area: 'Ameerpet',
    interests: ['Music', 'Comedy'],
    meetTime: '6:00 PM',
    returnTo: 'Ameerpet / SR Nagar',
    filters: ['first'],
    maxSize: 5,
    hostId: 's14',
    memberIds: ['s14', 's19'],
    note: 'First concert for both of us, join in!',
    messages: [m('s14', 'Anyone else first time at a concert? 😅', 1), m('s19', 'Me! Let’s go together', 2)],
  },
  {
    id: 'g3',
    eventId: 'e1',
    name: 'KPHB metro squad',
    meetPoint: 'KPHB Metro Station',
    area: 'KPHB',
    interests: ['Music', 'Gaming'],
    meetTime: '5:50 PM',
    returnTo: 'KPHB / Miyapur',
    filters: ['first'],
    maxSize: 5,
    hostId: 's17',
    memberIds: ['s17', 's13', 's9', 's12', 's20'],
    note: 'Full squad, see you there!',
    messages: [m('s17', 'Squad full! 🎸', 1)],
  },
  {
    id: 'g4',
    eventId: 'e1',
    name: 'Dilsukhnagar side',
    meetPoint: 'Dilsukhnagar Bus Stop',
    area: 'Dilsukhnagar',
    interests: ['Music', 'Fitness'],
    meetTime: '5:15 PM',
    returnTo: 'Dilsukhnagar / LB Nagar',
    filters: [],
    maxSize: 4,
    hostId: 's15',
    memberIds: ['s15', 's8'],
    note: 'Bus to Mehdipatnam then cab.',
    messages: [m('s15', 'Anyone else from this side?', 1)],
  },
  {
    id: 'g5',
    eventId: 'e2',
    name: 'Laugh buddies',
    meetPoint: 'Madhapur Metro',
    area: 'Madhapur',
    interests: ['Comedy'],
    meetTime: '6:10 PM',
    returnTo: 'Madhapur',
    filters: ['first'],
    maxSize: 5,
    hostId: 's14',
    memberIds: ['s14', 's4'],
    note: 'Walk to the café together.',
    messages: [m('s14', 'Front row seats, let’s go early 😂', 1)],
  },
  {
    id: 'g6',
    eventId: 'e3',
    name: 'First-time builders',
    meetPoint: 'Raidurg Metro',
    area: 'Raidurg',
    interests: ['Tech', 'Startups'],
    meetTime: '10:40 AM',
    returnTo: 'Ameerpet',
    filters: ['first'],
    maxSize: 6,
    hostId: 's3',
    memberIds: ['s3', 's7', 's13'],
    note: 'We can form a team together for the workshop.',
    messages: [m('s3', 'Bring laptops + chargers!', 1)],
  },
  {
    id: 'g7',
    eventId: 'e4',
    name: 'Hitech City crew',
    meetPoint: 'Hitech City Metro',
    area: 'Hitech City',
    interests: ['Music', 'Dance'],
    meetTime: '4:30 PM',
    returnTo: 'Ameerpet / Begumpet',
    filters: [],
    maxSize: 6,
    hostId: 's9',
    memberIds: ['s9', 's6', 's22'],
    note: 'Big crowd, let’s stay together inside too.',
    messages: [m('s9', 'We stick together the whole night 💃', 1)],
  },
];

export const AUTO_REPLIES = [
  'Haha same 😄',
  'See you there!',
  'Super, welcome to the group 🙌',
  'I will share live location when I leave',
  'Let’s click a group pic at the entry 📸',
  'Nice! Which song are you most excited for?',
];

export const MEET_POINTS: { label: string; area: string }[] = [
  { label: 'Ameerpet Metro', area: 'Ameerpet' },
  { label: 'KPHB Metro', area: 'KPHB' },
  { label: 'CMRCET Main Gate', area: 'Medchal' },
  { label: 'Hitech City Metro', area: 'Hitech City' },
  { label: 'Madhapur Metro', area: 'Madhapur' },
  { label: 'Dilsukhnagar Bus Stop', area: 'Dilsukhnagar' },
];
export const MEET_TIMES = ['5:00 PM', '5:30 PM', '6:00 PM', '6:30 PM'];

export const student = (id: string): Student => (id === 'me' ? ME : STUDENTS.find((s) => s.id === id) || STUDENTS[0]);
export const eventById = (id: string) => EVENTS.find((e) => e.id === id) || EVENTS[0];
