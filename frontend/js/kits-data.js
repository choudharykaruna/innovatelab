// ── SHARED KIT CATALOG DATA ──
// Used by kits.html (catalog/listing page) and product.html (kit detail page).
// Replace this with a fetch('/api/kits') call once the backend endpoint is ready (Next step #3).

const CATEGORIES = [
  { id: 'all',       label: 'All Kits',       icon: '🧰' },
  { id: 'explorer',  label: 'Explorer Tier',  icon: '🔰' },
  { id: 'builder',   label: 'Builder Tier',   icon: '🤖' },
  { id: 'innovator', label: 'Innovator Tier', icon: '🧠' },
];

// Lesson types used inside each kit's built-in tutorial:
// concept | demo | guided | challenge | quiz
const LESSON_TYPE_ICON = {
  concept:   '📖',
  demo:      '🎥',
  guided:    '🔨',
  challenge: '💪',
  quiz:      '✅',
};
const LESSON_TYPE_LABEL = {
  concept:   'Concept',
  demo:      'Demo video',
  guided:    'Guided build',
  challenge: 'Challenge build',
  quiz:      'Quiz',
};

const KITS = {
  explorer: {
    category: 'explorer',
    icon: '🔰',
    eyebrow: 'Explorer kit',
    title: 'STARTER',
    subtitle: 'Electronics & Arduino kit',
    desc: 'A beginner-friendly kit to learn electronics basics and build your first Arduino projects — no prior experience needed.',
    image: '',
    rating: '4.5',
    priceBuy: '₹1,799',
    priceRent: '₹999',
    pills: [
      { num: '6', label: 'Projects' },
      { num: '20', label: 'Hrs of Learning' },
      { num: '15+', label: 'Parts in Kit' },
    ],
    checklist: ['Beginner friendly', 'Step-by-step videos', 'Personal dashboard', 'Free online sessions', 'Certificate', 'Quiz after each module'],
    features: [
      { icon: '🔌', title: 'Plug & build', desc: 'Breadboard-based circuits — no soldering needed. Connect, code, and see it work instantly.' },
      { icon: '🎥', title: 'Guided videos', desc: 'Every project comes with a trainer-led video walking you through each step.' },
      { icon: '💻', title: 'Learn to code', desc: 'Start with simple Arduino code and build up to your own custom programs.' },
    ],
    boxItems: ['Arduino Uno', 'Breadboard', 'LEDs & resistors', 'Jumper wires', 'Buzzer', 'Sensors pack'],
    tutorial: [
      {
        title: 'Module 1 — Electronics basics',
        lessons: [
          {
            type: 'concept', title: 'What is a circuit?',
            content: {
              body: [
                "A circuit is just a loop that electricity can flow around. For current to flow, the loop has to be complete — no gaps.",
                "Every circuit needs three things: a power source (like a battery), a path for current to flow (wires), and something that uses the electricity (like an LED).",
                "If any part of the loop is broken — a missing wire, a switch turned off — the circuit is 'open' and nothing happens. When the loop is complete, the circuit is 'closed' and current flows."
              ]
            }
          },
          {
            type: 'demo', title: 'Wiring your first LED',
            content: {
              videoUrl: '',
              body: "Watch how to connect an LED to your breadboard correctly. Pay attention to the longer leg (positive) and the resistor — it protects the LED from too much current."
            }
          },
          {
            type: 'guided', title: 'Build: Traffic light circuit',
            content: {
              steps: [
                "Place a red, yellow and green LED on your breadboard, spaced a few rows apart.",
                "Connect the longer leg (positive) of each LED to its own row.",
                "Add a 220-ohm resistor in series with each LED's shorter leg, connecting to the ground rail.",
                "Connect the ground rail to the Arduino's GND pin.",
                "Connect each resistor's other end to digital pins 8, 9 and 10 on the Arduino.",
                "Upload code that turns each LED on for a few seconds in sequence: red → yellow → green."
              ]
            }
          },
          {
            type: 'quiz', title: 'Circuits quiz',
            content: {
              questions: [
                {
                  q: "What happens if a circuit has a gap in it?",
                  options: ["Current flows faster", "Nothing happens — the circuit is open", "The LED gets brighter", "The battery charges"],
                  answer: 1
                },
                {
                  q: "Why do we add a resistor in series with an LED?",
                  options: ["To make it brighter", "To change its color", "To protect it from too much current", "It's optional and does nothing"],
                  answer: 2
                },
                {
                  q: "Which leg of an LED is the positive (longer) one?",
                  options: ["Anode", "Cathode", "Neither — both are the same", "It depends on the color"],
                  answer: 0
                }
              ]
            }
          },
        ],
      },
      {
        title: 'Module 2 — Your first Arduino program',
        lessons: [
          { type: 'concept', title: 'What is a microcontroller?' },
          { type: 'demo', title: 'Uploading code with Arduino IDE' },
          { type: 'guided', title: 'Build: Blinking name badge' },
          { type: 'challenge', title: 'Make the badge respond to a button' },
          { type: 'quiz', title: 'Arduino basics quiz' },
        ],
      },
      {
        title: 'Module 3 — Sensors & final project',
        lessons: [
          { type: 'concept', title: 'How sensors read the world' },
          { type: 'demo', title: 'Reading temperature & light values' },
          { type: 'guided', title: 'Build: Smart room (auto light + buzzer)' },
          { type: 'challenge', title: 'Add your own sensor to the build' },
          { type: 'quiz', title: 'Final project quiz' },
        ],
      },
    ],
  },
  builder: {
    category: 'builder',
    icon: '🤖',
    eyebrow: 'Builder kit',
    title: 'CIRCUIT',
    subtitle: 'ESP32 & robotics kit',
    desc: 'Connect your projects to the internet and build moving robots — from smart sensors to line-following bots.',
    image: '',
    rating: '4.7',
    priceBuy: '₹3,299',
    priceRent: '₹1,799',
    pills: [
      { num: '8', label: 'Projects' },
      { num: '40', label: 'Hrs of Learning' },
      { num: '30+', label: 'Parts in Kit' },
    ],
    checklist: ['WiFi enabled', 'Mobile app control', 'Robot chassis included', 'Live dashboard', 'Certificate', 'Project review by trainer'],
    features: [
      { icon: '📶', title: 'WiFi & IoT', desc: 'Send sensor data to the cloud and control devices remotely with ESP32.' },
      { icon: '🤖', title: 'Build a robot', desc: 'Assemble a 2WD chassis with motors and make it move, sense, and react.' },
      { icon: '📊', title: 'Live dashboard', desc: 'View your sensor data in real time on your phone or laptop.' },
    ],
    boxItems: ['ESP32 board', 'DHT11 sensor', 'Soil moisture sensor', 'DC motors + chassis', 'Relay module', 'OLED display'],
    tutorial: [
      {
        title: 'Module 1 — Getting started with ESP32',
        lessons: [
          { type: 'concept', title: 'ESP32 vs Arduino' },
          { type: 'demo', title: 'Connecting ESP32 to WiFi' },
          { type: 'guided', title: 'Build: Send sensor data online' },
          { type: 'quiz', title: 'ESP32 basics quiz' },
        ],
      },
      {
        title: 'Module 2 — Build your robot',
        lessons: [
          { type: 'concept', title: 'How motors and chassis work together' },
          { type: 'demo', title: 'Assembling the 2WD chassis' },
          { type: 'guided', title: 'Build: Remote-controlled robot' },
          { type: 'challenge', title: 'Make the robot avoid obstacles' },
          { type: 'quiz', title: 'Robotics quiz' },
        ],
      },
      {
        title: 'Module 3 — Smart automation & final project',
        lessons: [
          { type: 'concept', title: 'Relays and automation logic' },
          { type: 'demo', title: 'Building a live dashboard' },
          { type: 'guided', title: 'Build: Smart plant watering system' },
          { type: 'challenge', title: 'Add a notification when soil is dry' },
          { type: 'quiz', title: 'Final project quiz' },
        ],
      },
    ],
  },
  innovator: {
    category: 'innovator',
    icon: '🧠',
    eyebrow: 'Innovator kit',
    title: 'VISION',
    subtitle: 'Raspberry Pi & AI kit',
    desc: 'Train AI models, run computer vision, and build an autonomous robot that can see, think, and move on its own.',
    image: '',
    rating: '4.8',
    priceBuy: '₹6,999',
    priceRent: '₹3,499',
    pills: [
      { num: '10', label: 'Projects' },
      { num: '60', label: 'Hrs of Learning' },
      { num: '40+', label: 'Parts in Kit' },
    ],
    checklist: ['Raspberry Pi 4', 'AI camera module', '4WD robot chassis', 'Offline AI capable', 'Capstone project', 'Certificate'],
    features: [
      { icon: '🧠', title: 'Train your own AI', desc: 'Build and train image classifiers using your own datasets.' },
      { icon: '👁️', title: 'Computer vision', desc: 'Detect faces, objects and motion in real time using OpenCV.' },
      { icon: '🚗', title: 'Autonomous robot', desc: 'Combine AI and robotics to build a maze-solving, obstacle-avoiding bot.' },
    ],
    boxItems: ['Raspberry Pi 4', 'AI camera module', '4WD chassis', 'Ultrasonic sensor', 'Gyro sensor', 'Battery pack'],
    tutorial: [
      {
        title: 'Module 1 — AI & computer vision basics',
        lessons: [
          { type: 'concept', title: 'How machines learn' },
          { type: 'demo', title: 'Training your first image classifier' },
          { type: 'guided', title: 'Build: Fruit detector app' },
          { type: 'quiz', title: 'AI basics quiz' },
        ],
      },
      {
        title: 'Module 2 — Vision on the robot',
        lessons: [
          { type: 'concept', title: 'OpenCV and face detection' },
          { type: 'demo', title: 'Connecting the AI camera module' },
          { type: 'guided', title: 'Build: Smart attendance system' },
          { type: 'challenge', title: 'Count objects in real time' },
          { type: 'quiz', title: 'Computer vision quiz' },
        ],
      },
      {
        title: 'Module 3 — Autonomous robot & capstone',
        lessons: [
          { type: 'concept', title: 'Path planning & obstacle avoidance' },
          { type: 'demo', title: 'Assembling the 4WD chassis' },
          { type: 'guided', title: 'Build: Maze-solving robot' },
          { type: 'challenge', title: 'Capstone — your own AI robot idea' },
          { type: 'quiz', title: 'Final project quiz' },
        ],
      },
    ],
  }
};