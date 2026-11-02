// Everything the room says lives here. Scene code reads from this module, so a
// résumé update never touches 3D code.

export const profile = {
  name: 'Brandon Apol',
  role: 'Fullstack / Site Reliability Engineer',
  location: 'Dayton, OH',
  bio: [
    'I am a self-taught programmer who quit teaching music in 2021 after I started learning JavaScript during lockdowns. Halfway through a bootcamp I was offered a job teaching there, and wound up inventing their self-paced coursework.',
    'In 2023 I joined Radiance Technologies as a fullstack engineer, became tech lead of a project where we removed around 50,000 lines of code and went from about seven microservices to two, and then co-founded the Site Reliability Engineering practice. Along with two friends I mentor a team of about twelve engineers, and I have spent a lot of the last two years piloting and coaching agentic programming.',
  ],
};

export const links = {
  resume: { label: 'résumé', href: './resume.html' },
  autobutler: { label: 'autobutler.org', href: 'https://autobutler.org' },
  quark: { label: 'quark', href: 'https://github.com/autobutler-org/quark' },
  birchwood: { label: 'birchwood.lol', href: 'https://birchwood.lol' },
  vibecheck: { label: 'vibecheck', href: 'https://github.com/brandonapol/vibecheck' },
  github: { label: 'github', href: 'https://github.com/brandonapol' },
  linkedin: { label: 'linkedin', href: 'https://linkedin.com/in/brandonapol' },
};

export const projects = [
  { id: 'autobutler', name: 'AutoButler', text: 'A faster, safer way to do cloud storage. I am the product owner / designer / marketing / second engineer half.', href: links.autobutler.href },
  { id: 'quark', name: 'Quark', text: 'Another AutoButler project.', href: links.quark.href },
  { id: 'vibecheck', name: 'VibeCheck', text: 'A TDD npm package that stops agents from "cheating" on unit tests via CI.', href: links.vibecheck.href },
  { id: 'birchwood', name: 'birchwood.lol', text: 'My recipe site, "underengineered" on purpose to run for free.', href: links.birchwood.href },
];

export const experience = [
  { title: 'Senior Site Reliability Engineer', org: 'Radiance Technologies', dates: '2025 – present', text: 'Co-founded the SRE practice. Ran the first on-call rotation; release cadence went from biannual to weekly.' },
  { title: 'Tech Lead, Workflows', org: 'Radiance Technologies', dates: '2024 – 2025', text: 'Led 6 engineers and a platform serving ~30. Cut several microservices and tens of thousands of lines of code.' },
  { title: 'Fullstack Engineer', org: 'Radiance Technologies', dates: '2023 – present', text: 'Helm, Kubernetes, Jenkins pipelines, auth integrations, Scrum master.' },
  { title: 'Senior Research Lead', org: 'Coding Temple', dates: '2022 – 2023', text: 'Prototyped TypeScript curriculum for the self-paced front-end course.' },
  { title: 'Software Instructor', org: 'Coding Temple', dates: '2021 – 2022', text: 'Invented an asynchronous course that became a $1.1M ARR product.' },
  { title: 'Music teacher', org: 'B.M.E., Cedarville University', dates: '2017 – 2021', text: 'Where the patience for teaching came from.' },
];

// Each station's card. `embed` and `links` are optional.
export const stations = {
  computer: { name: 'The computer', hint: 'résumé, projects, contact' },

  keyboard: {
    name: 'Split keyboard',
    hint: 'a hot take',
    kicker: 'Desk',
    title: 'The split keyboard',
    body: ['Yes, it is a split keyboard. No, I will not be taking questions. Prime explains it better than I can.'],
    links: [{ label: 'Read the post ↗', href: 'https://x.com/ThePrimeagen/status/1952838755288793106' }],
  },

  cooler: {
    name: 'The cooler',
    hint: 'recipes',
    kicker: 'Kitchen, sort of',
    title: 'birchwood.lol',
    body: [
      'My recipe site. It is deliberately "underengineered": static, automated with CI, and free to run, as a counterweight to the overengineered Kubernetes blog I built before it.',
    ],
    links: [{ label: 'Get cooking ↗', href: links.birchwood.href }],
  },

  guitar: {
    name: 'Epiphone Casino',
    hint: 'my college band',
    kicker: 'Music',
    title: 'Noticing Icarus',
    body: [
      'A blonde Epiphone Casino, the model John Lennon played. This is the band I played in during college. I was one of the songwriters.',
    ],
    embed: {
      src: 'https://w.soundcloud.com/player/?url=https%3A//soundcloud.com/noticing-icarus-363880582&color=%23a78bfa&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&visual=false',
      height: 300,
      title: 'Noticing Icarus on SoundCloud',
    },
    links: [{ label: 'Open on SoundCloud ↗', href: 'https://soundcloud.com/noticing-icarus-363880582' }],
  },

  records: {
    name: 'Record player',
    hint: 'what I’m listening to',
    kicker: 'Music',
    title: 'Brandon’s Record Collection',
    // A clean track sits on top, so the first thing anyone plays has no explicit lyrics.
    featuredEmbed: 'https://open.spotify.com/embed/track/4XosapYiYaXGcxc83p3DD9?utm_source=generator&theme=0',
    spotifyEmbed: 'https://open.spotify.com/embed/playlist/4ADWxA6WITqPaPIm6dq8TO?utm_source=generator&theme=0',
    body: ['Now spinning: Bon Iver, “Everything Is Peaceful Love”. The full collection is below.'],
    note: 'If you’re not logged in to Spotify, you’ll only hear 30-second previews.',
  },

  library: {
    name: 'Bookshelf',
    hint: 'a few favorites',
    kicker: 'Library',
    title: 'Off the shelf',
    body: ['A few books from my shelves. The rest are on Goodreads.'],
    list: [
      { title: 'Endure, Alex Hutchinson', text: 'The science of endurance and how far the limits really are.', href: 'https://www.goodreads.com/book/show/41014339-endure' },
      { title: 'How to Lie with Statistics, Darrell Huff', text: 'Required reading for anyone who builds dashboards or reads SLO reports.', href: 'https://www.goodreads.com/book/show/51291.How_to_Lie_with_Statistics' },
      { title: 'Mountaineering: The Freedom of the Hills', text: 'The climber’s textbook. It lives next to the ice axes.', href: 'https://www.goodreads.com/book/show/118565.Mountaineering' },
      { title: 'On Food and Cooking, Harold McGee', text: 'The science behind the kitchen, and behind birchwood.lol.', href: 'https://www.goodreads.com/book/show/101255.On_Food_and_Cooking' },
      { title: 'The Wee Free Men, Terry Pratchett', text: 'Discworld, Tiffany Aching, and the Nac Mac Feegle.', href: 'https://www.goodreads.com/book/show/34494.The_Wee_Free_Men' },
      { title: 'The Screwtape Letters, C.S. Lewis', text: 'Lewis’s letters from a senior demon to his nephew.', href: 'https://www.goodreads.com/book/show/8130077-the-screwtape-letters' },
    ],
    links: [{ label: 'My Goodreads ↗', href: 'https://www.goodreads.com/user/show/172350326-brandon-apol' }],
  },

  climbs: {
    name: 'Gear wall',
    hint: 'biggest climbs at work',
    kicker: 'Gear wall',
    title: 'Biggest climbs at work',
    body: ['Ice axes are for the hard pitches. These are mine.'],
    list: [
      { title: 'Seven services down to two', text: 'As tech lead on Workflows, simplified the platform by removing several microservices and around 50,000 lines of code, cutting operational burden for the whole team.' },
      { title: 'Founding the SRE practice', text: 'Co-founded SRE at Radiance, ran the first on-call rotation, and helped compress releases from biannual to weekly.' },
      { title: 'Shipping where nobody can help', text: 'Deployed and validated software in air-gapped environments and trained operators on networks with zero remote support.' },
      { title: 'Mentoring a dozen engineers', text: 'With two friends, mentor a team of about twelve engineers.' },
      { title: 'Piloting agentic programming', text: 'Helped pilot and coach agentic programming across the company for two years.' },
      { title: 'A $1.1M asynchronous course', text: 'Invented the self-paced format at Coding Temple, a hybrid of recorded lessons, office hours and a community Slack.' },
    ],
  },

  topo: {
    name: 'Chugach Mountains',
    hint: 'how I got here',
    kicker: 'Topo map · Chugach Mountains, Alaska',
    title: 'The route so far',
    body: ['Every route has a few switchbacks. The pins on the map follow this one.'],
    list: [
      { title: '1 · Music teacher', text: 'Bachelor of Music Education from Cedarville University, then teaching music.' },
      { title: '2 · Lockdown JavaScript', text: 'Started learning JavaScript during lockdowns, then enrolled in a bootcamp.' },
      { title: '3 · Bootcamp instructor', text: 'Hired to teach halfway through the bootcamp, then wrote the self-paced curriculum.' },
      { title: '4 · Fullstack engineer', text: 'Joined Radiance Technologies in 2023, working in Angular and NodeJS.' },
      { title: '5 · Tech lead', text: 'Led the Workflows team through a big simplification.' },
      { title: '6 · SRE', text: 'Co-founded the Site Reliability Engineering practice.' },
    ],
  },

  poster: {
    name: 'Merge Cop poster',
    hint: 'skill issue',
    kicker: 'Photo wall',
    title: 'Merge Cop',
    body: ['Fan art of the one and only Merge Cop. Every office needs someone keeping main honest.'],
    links: [{ label: 'ThePrimeagen on YouTube ↗', href: 'https://www.youtube.com/@ThePrimeTimeagen' }],
  },

  photos: {
    name: 'Photo wall',
    hint: 'photos I’m proud of',
    kicker: 'Photo wall',
    title: 'Photos I’m proud of',
    body: ['A few moments from outside the terminal.'],
    // Wall layout (wall-local meters, right of the window): u, v, and frame width.
    gallery: [
      { src: 'photos/bikepacking-wv.webp', w: 1223, h: 917, at: [0.97, 2.1, 0.28], caption: 'Bikepacking in West Virginia: over 100 miles and two nights of camping with my good friend Jacob.', alt: 'Two loaded bikepacking bikes at an overlook above a forested West Virginia valley' },
      { src: 'photos/climbing-alaska.webp', w: 688, h: 917, at: [1.27, 2.1, 0.17], caption: 'Climbing hard in Alaska with my friend PJ.', alt: 'Brandon in an orange beanie bouldering a granite block below snowy Alaska peaks' },
      { src: 'photos/moose-hunt.webp', w: 1223, h: 917, at: [1.57, 2.1, 0.28], caption: 'Successful hunt!', alt: 'Brandon packing out moose antlers on a frame pack across autumn tundra' },
      { src: 'photos/arctic-teaching.webp', w: 688, h: 917, at: [0.9, 1.76, 0.17], caption: 'Teaching in the Arctic.', alt: 'Brandon teaching outdoors on a gray Arctic beach' },
      { src: 'photos/autobutler-james.webp', w: 1223, h: 917, at: [1.18, 1.76, 0.28], caption: 'Started autobutler.org with one of my best friends, James.', alt: 'Brandon and James smiling in a city park' },
      { src: 'photos/ski-marathon.webp', w: 688, h: 917, at: [1.46, 1.76, 0.17], caption: 'Skied a marathon north of Fairbanks.', alt: 'Frosted selfie of Brandon with ice in his beard and eyebrows' },
      { src: 'photos/bursa-mom.webp', w: 688, h: 917, at: [1.68, 1.76, 0.17], caption: 'My mom and me in Bursa, Turkey.', alt: 'Brandon and his mom under a decorated arch with Bursa written across it' },
      { src: 'photos/always-wild.webp', w: 1508, h: 917, at: [1.12, 1.45, 0.32], caption: 'I’ve always been wild.', alt: 'Four kids covered in mud in a backyard, Brandon grinning in the middle' },
    ],
  },

  pad: {
    name: 'Practice pad',
    hint: 'press play',
    kicker: 'Music',
    title: 'Paradiddle',
    body: [
      'Before code I taught music. A practice pad is the most honest feedback loop I know: you either kept time or you didn’t. That is basically on-call.',
    ],
  },

  lavalamp: {
    name: 'Lava lamp',
    hint: 'entropy',
    kicker: 'Bookshelf',
    title: 'A wall of entropy',
    body: [
      'Cloudflare keeps a wall of about a hundred lava lamps in its San Francisco lobby. A camera films them, and the unpredictable blobs feed the randomness behind encryption keys. That system is called LavaRand.',
      'This one only feeds a hash. Below is SHA-256 of this lamp’s blob positions at the moment you clicked:',
    ],
    links: [{ label: 'How LavaRand works ↗', href: 'https://www.cloudflare.com/learning/ssl/lava-lamp-encryption/' }],
  },

  doorway: {
    name: 'Doorway',
    hint: 'coming soon',
    kicker: 'Out the door',
    title: 'Bikepacking (coming soon)',
    body: [
      'Through this door is a bikepacking game. Ride the route, and eat enough to keep going, or you bonk. It is still being built.',
    ],
  },

  lights: { name: 'Light switch', hint: 'day / night' },
};

export const finale = {
  kicker: 'Quest complete',
  title: 'You found everything',
  body: ['Thanks for poking around my office. Want to talk SRE, agentic programming, or anything in this room? Let’s hang.'],
  links: [
    { label: 'Connect on LinkedIn ↗', href: links.linkedin.href },
    { label: 'Open an issue ↗', href: 'https://github.com/brandonapol/brandonapol/issues/new' },
    { label: 'Read the résumé', href: links.resume.href },
  ],
};
