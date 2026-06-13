// ── SHARED KIT CATALOG DATA ──
// Used by kits.html (catalog/listing page) and product.html (kit detail page).
// Replace this with a fetch('/api/kits') call once the backend endpoint is ready (Next step #3).

const CATEGORIES = [
  { id: 'all',       label: 'All Kits',       icon: '🧰' },
  { id: 'explorer',  label: 'Explorer Tier',  icon: '🔰' },
  { id: 'builder',   label: 'Builder Tier',   icon: '🤖' },
  { id: 'innovator', label: 'Innovator Tier', icon: '🧠' },
];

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
  }
};