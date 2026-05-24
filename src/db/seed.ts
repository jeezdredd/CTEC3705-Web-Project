import { migrate } from "./migrate.ts";
import { db } from "./client.ts";
import * as Users from "../models/user.ts";
import * as Staff from "../models/staff.ts";
import * as Programmes from "../models/programme.ts";
import * as Modules from "../models/module.ts";
import { config } from "../config.ts";

async function seed() {
  migrate();

  if (db().prepare("SELECT COUNT(*) AS c FROM users").get<{ c: number }>()?.c === 0) {
    await Users.create(config.adminEmail, config.adminPassword, "admin");
    await Users.create("staff@example.com", "staff123", "staff");
    console.log(`[seed] admin user: ${config.adminEmail} / ${config.adminPassword}`);
  }

  if (db().prepare("SELECT COUNT(*) AS c FROM staff").get<{ c: number }>()?.c !== 0) {
    console.log("[seed] data already present, skipping");
    return;
  }

  const s = {
    abrahams: Staff.create("Dr Anika Abrahams", "Programme Leader, Cyber Security", "Researches network intrusion detection and applied cryptography. PhD from Imperial College.", null),
    bell:     Staff.create("Prof Marcus Bell", "Head of Software Engineering", "Twenty years in distributed systems; teaches our final-year capstone.", null),
    chen:     Staff.create("Dr Lin Chen", "Senior Lecturer, AI", "Works on responsible machine learning and explainability. NeurIPS reviewer.", null),
    duffy:    Staff.create("Dr Eoin Duffy", "Lecturer, Web Technologies", "Specialises in accessible front-end engineering and progressive enhancement.", null),
    edwards:  Staff.create("Dr Priya Edwards", "Lecturer, Data Science", "Statistical learning and large-scale data pipelines. Ex-DeepMind.", null),
    farouk:   Staff.create("Dr Hadi Farouk", "Reader, Game Development", "Real-time graphics and procedural content generation. Worked on AAA titles.", null),
    grant:    Staff.create("Dr Iona Grant", "Lecturer, Human-Computer Interaction", "Mixed-methods research on accessible design and assistive technology.", null),
    holst:    Staff.create("Prof Niels Holst", "Chair of Computing", "Formal methods, type systems, and the long arc of programming languages.", null),
    ito:      Staff.create("Dr Kenji Ito", "Senior Lecturer, Robotics", "Bio-inspired robotics, control theory, swarm coordination.", null),
    jansen:   Staff.create("Dr Mara Jansen", "Lecturer, Mobile Computing", "Cross-platform mobile, edge computing, energy-aware systems.", null),
    kowal:    Staff.create("Dr Tomas Kowalczyk", "Reader, Cloud & Systems", "Distributed databases, consensus protocols, and chaos engineering.", null),
    lin:      Staff.create("Dr Mei Lin", "Lecturer, Quantitative Methods", "Probability, statistics, optimisation. Industry placement coordinator.", null),
    moss:     Staff.create("Dr Oliver Moss", "Lecturer, Software Security", "Application security, fuzzing, secure SDLC. Bug bounty hall-of-famer.", null),
    nair:     Staff.create("Prof Renu Nair", "Director of Postgraduate Studies", "Computational biology, bioinformatics pipelines, reproducible research.", null),
    okoye:    Staff.create("Dr Adaeze Okoye", "Lecturer, Computer Vision", "Image segmentation, medical imaging, low-light vision.", null),
    petrov:   Staff.create("Dr Sergei Petrov", "Senior Lecturer, Networks", "SDN, programmable forwarding, network telemetry.", null),
    quinn:    Staff.create("Dr Saoirse Quinn", "Lecturer, Theory of Computation", "Complexity theory, algorithms, combinatorial optimisation.", null),
    rao:      Staff.create("Dr Vikram Rao", "Lecturer, Business Computing", "Information systems, ERP, enterprise architecture.", null),
  };

  const m = (code: string, title: string, desc: string, leader: number) =>
    Modules.create({ code, title, description: desc, image_url: null, leader_staff_id: leader });

  const mods = {
    intro_prog:    m("CTEC1001", "Introduction to Programming",            "Foundations of imperative programming in Python: variables, control flow, functions, and data structures.", s.bell),
    web_dev:       m("CTEC1101", "Web Development Foundations",            "HTML, CSS, and accessible front-end basics. Semantic markup, responsive layout, and form fundamentals.", s.duffy),
    discrete:      m("CTEC1201", "Discrete Mathematics",                   "Logic, set theory, graph theory, combinatorics, and proof techniques for computing.", s.quinn),
    stats:         m("CTEC1301", "Statistics for Computing",               "Descriptive and inferential statistics, probability distributions, hypothesis testing.", s.lin),
    hci_intro:     m("CTEC1401", "Foundations of HCI",                     "Usability heuristics, prototyping, and user research basics.", s.grant),

    db:            m("CTEC2001", "Databases",                              "Relational design, normal forms, SQL, and transactions. Indexes and query plans.", s.edwards),
    networks:      m("CTEC2002", "Computer Networks",                      "TCP/IP, routing, and network security primitives. Wireshark and packet analysis.", s.petrov),
    swe:           m("CTEC2101", "Software Engineering",                   "Process models, testing pyramid, version control, and refactoring.", s.bell),
    algos:         m("CTEC2201", "Algorithms & Data Structures",           "Sorting, searching, trees, graphs, hash tables; asymptotic analysis.", s.quinn),
    os:            m("CTEC2301", "Operating Systems",                      "Processes, scheduling, virtual memory, filesystems, concurrency primitives.", s.holst),
    mobile_dev:    m("CTEC2401", "Mobile Application Development",         "Cross-platform mobile development, offline-first design, platform constraints.", s.jansen),
    arch:          m("CTEC2501", "Computer Architecture",                  "Pipelining, caches, memory hierarchy, and ISA fundamentals.", s.holst),

    adv_web:       m("CTEC3705", "Advanced Web Development",               "Server-side rendering, accessibility, and security on the web. Coursework module.", s.duffy),
    crypto:        m("CTEC3201", "Applied Cryptography",                   "Symmetric, asymmetric, and authenticated encryption in practice.", s.abrahams),
    ml:            m("CTEC3301", "Machine Learning",                       "Supervised and unsupervised methods with Python. Linear models to gradient boosting.", s.chen),
    eth_hack:      m("CTEC3210", "Ethical Hacking",                        "Offensive testing techniques in isolated lab environments. Capture-the-flag exercises.", s.abrahams),
    games:         m("CTEC3401", "Real-Time Graphics",                     "Rendering pipelines, shader programming, performance budgets.", s.farouk),
    sw_sec:        m("CTEC3211", "Software Security",                      "Memory corruption, fuzzing, exploit mitigation, secure coding patterns.", s.moss),
    distributed:   m("CTEC3601", "Distributed Systems",                    "Consensus, replication, partitioning, and eventual consistency.", s.kowal),
    compilers:     m("CTEC3501", "Compilers & Interpreters",               "Lexing, parsing, AST design, type checking, code generation.", s.holst),
    vision:        m("CTEC3801", "Computer Vision",                        "Image processing, classical features, modern deep vision pipelines.", s.okoye),
    robotics:      m("CTEC3901", "Robotics",                               "Kinematics, sensing, planning, control. Lab work with mobile platforms.", s.ito),
    deep_learn:    m("CTEC3302", "Deep Learning",                          "Backpropagation, CNNs, transformers; practical training and evaluation.", s.chen),
    cloud:         m("CTEC3602", "Cloud Engineering",                      "IaC, container orchestration, observability, cost-aware design.", s.kowal),
    game_design:   m("CTEC3402", "Game Design",                            "Game feel, mechanics, level design, and playtesting methodology.", s.farouk),
    enterprise:    m("CTEC3701", "Enterprise Systems",                     "ERP, CRM, integration patterns; case-study driven.", s.rao),
    capstone:      m("CTEC3999", "Individual Project",                     "Year-long supervised independent project with dissertation.", s.bell),

    pg_research:   m("CTEC7100", "Research Methods",                       "Designing and presenting empirical research; ethics; reproducibility.", s.nair),
    pg_secure_sw:  m("CTEC7201", "Secure Software Development",            "Threat modelling, secure design, and code review for postgraduates.", s.abrahams),
    pg_advanced_ml:m("CTEC7301", "Advanced Machine Learning",              "Probabilistic models, reinforcement learning, generative models.", s.chen),
    pg_big_data:   m("CTEC7302", "Big Data Engineering",                   "Distributed compute, streaming pipelines, lakehouse architectures.", s.edwards),
    pg_diss:       m("CTEC7999", "MSc Dissertation",                       "Independent research project, supervised, with thesis defence.", s.nair),
    pg_hci_adv:    m("CTEC7401", "Advanced HCI",                           "Critical evaluation methods, inclusive design, qualitative analysis.", s.grant),
    pg_bioinf:     m("CTEC7501", "Bioinformatics",                         "Sequence analysis, structure prediction, reproducible pipelines.", s.nair),
    pg_robotics:   m("CTEC7601", "Autonomous Systems",                     "SLAM, sensor fusion, control under uncertainty.", s.ito),
    pg_finance:    m("CTEC7701", "Computational Finance",                  "Time series, risk modelling, derivative pricing.", s.lin),
  };

  const programmes = [
    {
      slug: "bsc-computer-science", title: "BSc Computer Science", level: "UG" as const,
      summary: "The core degree: algorithms, systems, theory, and a final-year project.",
      description: "Three years grounded in algorithms, formal methods, systems, and the long arc of computing. Year three opens into a specialisation track with a substantial supervised project.",
      leader: s.holst,
      mods: [
        [mods.intro_prog, 1], [mods.discrete, 1], [mods.stats, 1], [mods.web_dev, 1],
        [mods.algos, 2], [mods.db, 2], [mods.os, 2], [mods.swe, 2], [mods.arch, 2],
        [mods.compilers, 3], [mods.distributed, 3], [mods.adv_web, 3], [mods.capstone, 3],
      ],
    },
    {
      slug: "bsc-cyber-security", title: "BSc Cyber Security", level: "UG" as const,
      summary: "Defend systems from real-world attacks. GCHQ-recognised pathway.",
      description: "Practical degree blending networks, cryptography, and offensive security in our dedicated lab. Industry-aligned curriculum with hands-on red-team exercises.",
      leader: s.abrahams,
      mods: [
        [mods.intro_prog, 1], [mods.web_dev, 1], [mods.discrete, 1],
        [mods.networks, 2], [mods.db, 2], [mods.swe, 2], [mods.os, 2],
        [mods.crypto, 3], [mods.eth_hack, 3], [mods.sw_sec, 3], [mods.adv_web, 3], [mods.capstone, 3],
      ],
    },
    {
      slug: "bsc-software-engineering", title: "BSc Software Engineering", level: "UG" as const,
      summary: "Build robust software for industry. Optional placement year.",
      description: "Strong foundations in programming, design, and the full software lifecycle. Capstone is industry-mentored; placement year sandwiched between Y2 and Y3.",
      leader: s.bell,
      mods: [
        [mods.intro_prog, 1], [mods.web_dev, 1], [mods.discrete, 1],
        [mods.db, 2], [mods.swe, 2], [mods.networks, 2], [mods.algos, 2],
        [mods.adv_web, 3], [mods.distributed, 3], [mods.cloud, 3], [mods.capstone, 3],
      ],
    },
    {
      slug: "bsc-computer-science-ai", title: "BSc Computer Science with AI", level: "UG" as const,
      summary: "Algorithms with modern machine learning.",
      description: "Core computer science fused with applied artificial intelligence. Strong in maths, ML pipelines, and ethical AI.",
      leader: s.chen,
      mods: [
        [mods.intro_prog, 1], [mods.stats, 1], [mods.discrete, 1],
        [mods.algos, 2], [mods.db, 2], [mods.swe, 2],
        [mods.ml, 3], [mods.deep_learn, 3], [mods.adv_web, 3], [mods.capstone, 3],
      ],
    },
    {
      slug: "bsc-game-development", title: "BSc Game Development", level: "UG" as const,
      summary: "Make games from engines to graphics.",
      description: "Hands-on real-time graphics, gameplay programming, and creative pipelines. Final-year team project shipped to itch.io.",
      leader: s.farouk,
      mods: [
        [mods.intro_prog, 1], [mods.web_dev, 1], [mods.discrete, 1],
        [mods.swe, 2], [mods.algos, 2], [mods.arch, 2],
        [mods.games, 3], [mods.game_design, 3], [mods.capstone, 3],
      ],
    },
    {
      slug: "bsc-data-science", title: "BSc Data Science", level: "UG" as const,
      summary: "From raw data to decisions.",
      description: "Statistics-first programme covering data engineering, modelling, and visualisation. Includes a domain dissertation in Y3.",
      leader: s.edwards,
      mods: [
        [mods.intro_prog, 1], [mods.stats, 1], [mods.discrete, 1],
        [mods.db, 2], [mods.algos, 2], [mods.swe, 2],
        [mods.ml, 3], [mods.adv_web, 3], [mods.capstone, 3],
      ],
    },
    {
      slug: "bsc-web-mobile", title: "BSc Web & Mobile Development", level: "UG" as const,
      summary: "Build for the open web and every pocket.",
      description: "Accessible front-end engineering, mobile cross-platform, and progressive web apps. Strong portfolio focus.",
      leader: s.duffy,
      mods: [
        [mods.intro_prog, 1], [mods.web_dev, 1], [mods.hci_intro, 1],
        [mods.swe, 2], [mods.db, 2], [mods.mobile_dev, 2],
        [mods.adv_web, 3], [mods.capstone, 3],
      ],
    },
    {
      slug: "bsc-robotics", title: "BSc Robotics & Autonomous Systems", level: "UG" as const,
      summary: "Machines that sense, plan, and act.",
      description: "Kinematics, control, perception, and embedded systems. Lab modules use real platforms.",
      leader: s.ito,
      mods: [
        [mods.intro_prog, 1], [mods.discrete, 1], [mods.stats, 1],
        [mods.algos, 2], [mods.arch, 2], [mods.os, 2],
        [mods.robotics, 3], [mods.vision, 3], [mods.capstone, 3],
      ],
    },
    {
      slug: "bsc-business-computing", title: "BSc Business Computing", level: "UG" as const,
      summary: "Computing in the enterprise.",
      description: "Information systems, enterprise integration, and project delivery. Strong industry partnerships.",
      leader: s.rao,
      mods: [
        [mods.intro_prog, 1], [mods.web_dev, 1], [mods.stats, 1],
        [mods.db, 2], [mods.swe, 2], [mods.networks, 2],
        [mods.enterprise, 3], [mods.cloud, 3], [mods.capstone, 3],
      ],
    },

    {
      slug: "msc-computer-science", title: "MSc Computer Science (Conversion)", level: "PG" as const,
      summary: "Computer science for non-CS graduates.",
      description: "Intensive one-year programme. Covers programming, algorithms, databases, and a substantive dissertation.",
      leader: s.holst,
      mods: [
        [mods.pg_research, 1], [mods.intro_prog, 1], [mods.algos, 1], [mods.db, 1], [mods.swe, 1], [mods.pg_diss, 1],
      ],
    },
    {
      slug: "msc-cyber-security", title: "MSc Cyber Security", level: "PG" as const,
      summary: "Advanced cyber defence for graduates.",
      description: "Deepens cryptographic and offensive-security skills with a research project. Accredited by industry bodies.",
      leader: s.abrahams,
      mods: [
        [mods.pg_research, 1], [mods.pg_secure_sw, 1], [mods.crypto, 1], [mods.eth_hack, 1], [mods.sw_sec, 1], [mods.pg_diss, 1],
      ],
    },
    {
      slug: "msc-data-science", title: "MSc Data Science", level: "PG" as const,
      summary: "Turn data into insight.",
      description: "Statistical learning, scalable pipelines, and ethical analytics. Industry-mentored dissertation.",
      leader: s.edwards,
      mods: [
        [mods.pg_research, 1], [mods.ml, 1], [mods.pg_big_data, 1], [mods.db, 1], [mods.pg_diss, 1],
      ],
    },
    {
      slug: "msc-artificial-intelligence", title: "MSc Artificial Intelligence", level: "PG" as const,
      summary: "Foundations and frontiers of AI.",
      description: "Probabilistic methods, deep learning, and reinforcement learning, with a research project.",
      leader: s.chen,
      mods: [
        [mods.pg_research, 1], [mods.pg_advanced_ml, 1], [mods.deep_learn, 1], [mods.vision, 1], [mods.pg_diss, 1],
      ],
    },
    {
      slug: "msc-software-engineering", title: "MSc Software Engineering", level: "PG" as const,
      summary: "Engineering practice at scale.",
      description: "Architecture, distributed systems, and team-scale process. Capstone with industry partner.",
      leader: s.bell,
      mods: [
        [mods.pg_research, 1], [mods.distributed, 1], [mods.cloud, 1], [mods.pg_secure_sw, 1], [mods.pg_diss, 1],
      ],
    },
    {
      slug: "msc-hci", title: "MSc Human-Computer Interaction", level: "PG" as const,
      summary: "Design technology that works for people.",
      description: "Mixed-methods user research, prototyping, and evaluation. Inclusive design at the centre.",
      leader: s.grant,
      mods: [
        [mods.pg_research, 1], [mods.pg_hci_adv, 1], [mods.adv_web, 1], [mods.pg_diss, 1],
      ],
    },
    {
      slug: "msc-bioinformatics", title: "MSc Bioinformatics", level: "PG" as const,
      summary: "Computing for the life sciences.",
      description: "Sequence analysis, structural biology, and reproducible analysis pipelines.",
      leader: s.nair,
      mods: [
        [mods.pg_research, 1], [mods.pg_bioinf, 1], [mods.pg_big_data, 1], [mods.ml, 1], [mods.pg_diss, 1],
      ],
    },
    {
      slug: "msc-robotics", title: "MSc Robotics", level: "PG" as const,
      summary: "Autonomous machines, end-to-end.",
      description: "Sensing, control, planning, and learning for embodied systems.",
      leader: s.ito,
      mods: [
        [mods.pg_research, 1], [mods.pg_robotics, 1], [mods.vision, 1], [mods.deep_learn, 1], [mods.pg_diss, 1],
      ],
    },
    {
      slug: "msc-fintech", title: "MSc Financial Technology", level: "PG" as const,
      summary: "Software for modern finance.",
      description: "Quantitative methods, distributed ledgers, and regulatory-aware engineering.",
      leader: s.lin,
      mods: [
        [mods.pg_research, 1], [mods.pg_finance, 1], [mods.distributed, 1], [mods.pg_secure_sw, 1], [mods.pg_diss, 1],
      ],
    },
  ];

  for (const p of programmes) {
    const id = Programmes.create({
      slug: p.slug,
      title: p.title,
      level: p.level,
      summary: p.summary,
      description: p.description,
      image_url: null,
      leader_staff_id: p.leader,
      published: true,
    });
    for (const [moduleId, year] of p.mods) Modules.assign(id, moduleId, year);
  }

  console.log(`[seed] inserted ${programmes.length} programmes, ${Object.keys(mods).length} modules, ${Object.keys(s).length} staff`);
}

if (import.meta.main) {
  await seed();
}
