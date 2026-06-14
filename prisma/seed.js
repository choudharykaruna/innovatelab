// prisma/seed.js
// Run once: node prisma/seed.js
// Populates Kit, KitModule, KitLesson tables from your kits-data.js content

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const KITS = [
  {
    category:  'explorer',
    icon:      '🔰',
    eyebrow:   'Explorer kit',
    title:     'STARTER',
    subtitle:  'Electronics & Arduino kit',
    desc:      'A beginner-friendly kit to learn electronics basics and build your first Arduino projects — no prior experience needed.',
    image:     '',
    rating:    4.5,
    priceBuy:  1799,
    priceRent: 999,
    order:     1,
    isPublished: true,
    pills:     JSON.stringify([{ num:'6', label:'Projects' }, { num:'20', label:'Hrs of Learning' }, { num:'15+', label:'Parts in Kit' }]),
    checklist: JSON.stringify(['Beginner friendly','Step-by-step videos','Personal dashboard','Free online sessions','Certificate','Quiz after each module']),
    features:  JSON.stringify([
      { icon:'🔌', title:'Plug & build',    desc:'Breadboard-based circuits — no soldering needed. Connect, code, and see it work instantly.' },
      { icon:'🎥', title:'Guided videos',   desc:'Every project comes with a trainer-led video walking you through each step.' },
      { icon:'💻', title:'Learn to code',   desc:'Start with simple Arduino code and build up to your own custom programs.' },
    ]),
    boxItems:  JSON.stringify(['Arduino Uno','Breadboard','LEDs & resistors','Jumper wires','Buzzer','Sensors pack']),
    modules: [
      {
        title: 'Module 1 — Electronics basics',
        order: 1,
        lessons: [
          {
            type: 'concept', title: 'What is a circuit?', order: 1,
            content: JSON.stringify({ body: [
              "A circuit is just a loop that electricity can flow around. For current to flow, the loop has to be complete — no gaps.",
              "Every circuit needs three things: a power source (like a battery), a path for current to flow (wires), and something that uses the electricity (like an LED).",
              "If any part of the loop is broken — a missing wire, a switch turned off — the circuit is 'open' and nothing happens. When the loop is complete, the circuit is 'closed' and current flows."
            ]})
          },
          {
            type: 'demo', title: 'Wiring your first LED', order: 2,
            content: JSON.stringify({ videoUrl: '', body: "Watch how to connect an LED to your breadboard correctly. Pay attention to the longer leg (positive) and the resistor — it protects the LED from too much current." })
          },
          {
            type: 'guided', title: 'Build: Traffic light circuit', order: 3,
            content: JSON.stringify({ steps: [
              "Place a red, yellow and green LED on your breadboard, spaced a few rows apart.",
              "Connect the longer leg (positive) of each LED to its own row.",
              "Add a 220-ohm resistor in series with each LED's shorter leg, connecting to the ground rail.",
              "Connect the ground rail to the Arduino's GND pin.",
              "Connect each resistor's other end to digital pins 8, 9 and 10 on the Arduino.",
              "Upload code that turns each LED on for a few seconds in sequence: red → yellow → green."
            ]})
          },
          {
            type: 'quiz', title: 'Circuits quiz', order: 4,
            content: JSON.stringify({ questions: [
              { q: "What happens if a circuit has a gap in it?", options: ["Current flows faster","Nothing happens — the circuit is open","The LED gets brighter","The battery charges"], answer: 1 },
              { q: "Why do we add a resistor in series with an LED?", options: ["To make it brighter","To change its color","To protect it from too much current","It's optional and does nothing"], answer: 2 },
              { q: "Which leg of an LED is the positive (longer) one?", options: ["Anode","Cathode","Neither — both are the same","It depends on the color"], answer: 0 },
            ]})
          },
        ]
      },
      {
        title: 'Module 2 — Your first Arduino program', order: 2,
        lessons: [
          { type: 'concept',   title: 'What is a microcontroller?',        order: 1, content: JSON.stringify({ body: ["Coming soon."] }) },
          { type: 'demo',      title: 'Uploading code with Arduino IDE',    order: 2, content: JSON.stringify({ videoUrl: '', body: "Trainer walkthrough coming soon." }) },
          { type: 'guided',    title: 'Build: Blinking name badge',         order: 3, content: JSON.stringify({ steps: ["Coming soon."] }) },
          { type: 'challenge', title: 'Make the badge respond to a button', order: 4, content: JSON.stringify({ prompt: "Challenge coming soon.", hint: "" }) },
          { type: 'quiz',      title: 'Arduino basics quiz',                order: 5, content: JSON.stringify({ questions: [{ q: "Coming soon", options: ["A","B","C","D"], answer: 0 }] }) },
        ]
      },
      {
        title: 'Module 3 — Sensors & final project', order: 3,
        lessons: [
          { type: 'concept',   title: 'How sensors read the world',              order: 1, content: JSON.stringify({ body: ["Coming soon."] }) },
          { type: 'demo',      title: 'Reading temperature & light values',       order: 2, content: JSON.stringify({ videoUrl: '', body: "Trainer walkthrough coming soon." }) },
          { type: 'guided',    title: 'Build: Smart room (auto light + buzzer)',  order: 3, content: JSON.stringify({ steps: ["Coming soon."] }) },
          { type: 'challenge', title: 'Add your own sensor to the build',         order: 4, content: JSON.stringify({ prompt: "Challenge coming soon.", hint: "" }) },
          { type: 'quiz',      title: 'Final project quiz',                       order: 5, content: JSON.stringify({ questions: [{ q: "Coming soon", options: ["A","B","C","D"], answer: 0 }] }) },
        ]
      },
    ]
  },
  {
    category:  'builder',
    icon:      '🤖',
    eyebrow:   'Builder kit',
    title:     'CIRCUIT',
    subtitle:  'ESP32 & robotics kit',
    desc:      'Connect your projects to the internet and build moving robots — from smart sensors to line-following bots.',
    image:     '',
    rating:    4.7,
    priceBuy:  3299,
    priceRent: 1799,
    order:     2,
    isPublished: true,
    pills:     JSON.stringify([{ num:'8', label:'Projects' }, { num:'40', label:'Hrs of Learning' }, { num:'30+', label:'Parts in Kit' }]),
    checklist: JSON.stringify(['WiFi enabled','Mobile app control','Robot chassis included','Live dashboard','Certificate','Project review by trainer']),
    features:  JSON.stringify([
      { icon:'📶', title:'WiFi & IoT',     desc:'Send sensor data to the cloud and control devices remotely with ESP32.' },
      { icon:'🤖', title:'Build a robot',  desc:'Assemble a 2WD chassis with motors and make it move, sense, and react.' },
      { icon:'📊', title:'Live dashboard', desc:'View your sensor data in real time on your phone or laptop.' },
    ]),
    boxItems:  JSON.stringify(['ESP32 board','DHT11 sensor','Soil moisture sensor','DC motors + chassis','Relay module','OLED display']),
    modules: [
      {
        title: 'Module 1 — Getting started with ESP32', order: 1,
        lessons: [
          { type: 'concept', title: 'ESP32 vs Arduino',                order: 1, content: JSON.stringify({ body: ["Coming soon."] }) },
          { type: 'demo',    title: 'Connecting ESP32 to WiFi',        order: 2, content: JSON.stringify({ videoUrl: '', body: "Trainer walkthrough coming soon." }) },
          { type: 'guided',  title: 'Build: Send sensor data online',  order: 3, content: JSON.stringify({ steps: ["Coming soon."] }) },
          { type: 'quiz',    title: 'ESP32 basics quiz',               order: 4, content: JSON.stringify({ questions: [{ q: "Coming soon", options: ["A","B","C","D"], answer: 0 }] }) },
        ]
      },
      {
        title: 'Module 2 — Build your robot', order: 2,
        lessons: [
          { type: 'concept',   title: 'How motors and chassis work together', order: 1, content: JSON.stringify({ body: ["Coming soon."] }) },
          { type: 'demo',      title: 'Assembling the 2WD chassis',           order: 2, content: JSON.stringify({ videoUrl: '', body: "Coming soon." }) },
          { type: 'guided',    title: 'Build: Remote-controlled robot',       order: 3, content: JSON.stringify({ steps: ["Coming soon."] }) },
          { type: 'challenge', title: 'Make the robot avoid obstacles',        order: 4, content: JSON.stringify({ prompt: "Challenge coming soon.", hint: "" }) },
          { type: 'quiz',      title: 'Robotics quiz',                        order: 5, content: JSON.stringify({ questions: [{ q: "Coming soon", options: ["A","B","C","D"], answer: 0 }] }) },
        ]
      },
      {
        title: 'Module 3 — Smart automation & final project', order: 3,
        lessons: [
          { type: 'concept',   title: 'Relays and automation logic',           order: 1, content: JSON.stringify({ body: ["Coming soon."] }) },
          { type: 'demo',      title: 'Building a live dashboard',             order: 2, content: JSON.stringify({ videoUrl: '', body: "Coming soon." }) },
          { type: 'guided',    title: 'Build: Smart plant watering system',    order: 3, content: JSON.stringify({ steps: ["Coming soon."] }) },
          { type: 'challenge', title: 'Add a notification when soil is dry',   order: 4, content: JSON.stringify({ prompt: "Challenge coming soon.", hint: "" }) },
          { type: 'quiz',      title: 'Final project quiz',                    order: 5, content: JSON.stringify({ questions: [{ q: "Coming soon", options: ["A","B","C","D"], answer: 0 }] }) },
        ]
      },
    ]
  },
  {
    category:  'innovator',
    icon:      '🧠',
    eyebrow:   'Innovator kit',
    title:     'VISION',
    subtitle:  'Raspberry Pi & AI kit',
    desc:      'Train AI models, run computer vision, and build an autonomous robot that can see, think, and move on its own.',
    image:     '',
    rating:    4.8,
    priceBuy:  6999,
    priceRent: 3499,
    order:     3,
    isPublished: true,
    pills:     JSON.stringify([{ num:'10', label:'Projects' }, { num:'60', label:'Hrs of Learning' }, { num:'40+', label:'Parts in Kit' }]),
    checklist: JSON.stringify(['Raspberry Pi 4','AI camera module','4WD robot chassis','Offline AI capable','Capstone project','Certificate']),
    features:  JSON.stringify([
      { icon:'🧠', title:'Train your own AI',  desc:'Build and train image classifiers using your own datasets.' },
      { icon:'👁️', title:'Computer vision',    desc:'Detect faces, objects and motion in real time using OpenCV.' },
      { icon:'🚗', title:'Autonomous robot',   desc:'Combine AI and robotics to build a maze-solving, obstacle-avoiding bot.' },
    ]),
    boxItems:  JSON.stringify(['Raspberry Pi 4','AI camera module','4WD chassis','Ultrasonic sensor','Gyro sensor','Battery pack']),
    modules: [
      {
        title: 'Module 1 — AI & computer vision basics', order: 1,
        lessons: [
          { type: 'concept', title: 'How machines learn',                    order: 1, content: JSON.stringify({ body: ["Coming soon."] }) },
          { type: 'demo',    title: 'Training your first image classifier',  order: 2, content: JSON.stringify({ videoUrl: '', body: "Coming soon." }) },
          { type: 'guided',  title: 'Build: Fruit detector app',             order: 3, content: JSON.stringify({ steps: ["Coming soon."] }) },
          { type: 'quiz',    title: 'AI basics quiz',                        order: 4, content: JSON.stringify({ questions: [{ q: "Coming soon", options: ["A","B","C","D"], answer: 0 }] }) },
        ]
      },
      {
        title: 'Module 2 — Vision on the robot', order: 2,
        lessons: [
          { type: 'concept',   title: 'OpenCV and face detection',          order: 1, content: JSON.stringify({ body: ["Coming soon."] }) },
          { type: 'demo',      title: 'Connecting the AI camera module',    order: 2, content: JSON.stringify({ videoUrl: '', body: "Coming soon." }) },
          { type: 'guided',    title: 'Build: Smart attendance system',     order: 3, content: JSON.stringify({ steps: ["Coming soon."] }) },
          { type: 'challenge', title: 'Count objects in real time',         order: 4, content: JSON.stringify({ prompt: "Challenge coming soon.", hint: "" }) },
          { type: 'quiz',      title: 'Computer vision quiz',               order: 5, content: JSON.stringify({ questions: [{ q: "Coming soon", options: ["A","B","C","D"], answer: 0 }] }) },
        ]
      },
      {
        title: 'Module 3 — Autonomous robot & capstone', order: 3,
        lessons: [
          { type: 'concept',   title: 'Path planning & obstacle avoidance', order: 1, content: JSON.stringify({ body: ["Coming soon."] }) },
          { type: 'demo',      title: 'Assembling the 4WD chassis',         order: 2, content: JSON.stringify({ videoUrl: '', body: "Coming soon." }) },
          { type: 'guided',    title: 'Build: Maze-solving robot',          order: 3, content: JSON.stringify({ steps: ["Coming soon."] }) },
          { type: 'challenge', title: 'Capstone — your own AI robot idea',  order: 4, content: JSON.stringify({ prompt: "Design and build your own AI robot project.", hint: "Start with a problem you want to solve." }) },
          { type: 'quiz',      title: 'Final project quiz',                 order: 5, content: JSON.stringify({ questions: [{ q: "Coming soon", options: ["A","B","C","D"], answer: 0 }] }) },
        ]
      },
    ]
  }
];

async function main() {
  console.log('🌱 Seeding kits...');

  for (const kitData of KITS) {
    const { modules, ...kitFields } = kitData;

    // Skip if already exists
    const existing = await prisma.kit.findFirst({ where: { title: kitFields.title } });
    if (existing) {
      console.log(`  ⏭  Kit "${kitFields.title}" already exists — skipping`);
      continue;
    }

    const kit = await prisma.kit.create({ data: kitFields });
    console.log(`  ✅ Created kit: ${kit.title}`);

    for (const modData of modules) {
      const { lessons, ...modFields } = modData;
      const mod = await prisma.kitModule.create({
        data: { kitId: kit.id, ...modFields }
      });

      for (const lesData of lessons) {
        await prisma.kitLesson.create({
          data: { moduleId: mod.id, ...lesData }
        });
      }

      console.log(`     📦 Module: ${mod.title} (${lessons.length} lessons)`);
    }
  }

  console.log('\n✅ Seeding complete!');
  console.log('Test it: http://localhost:4000/api/kits');
}

main()
  .catch(e => { console.error('❌ Seed failed:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());