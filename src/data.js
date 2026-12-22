export const TABS = [
    {
      id: "E", label: "English", note: "Counts in both exams. Grammar and vocabulary first, then comprehension and cloze.",
      s: [
        ["Grammar and usage", "B", "Tenses|Subject-verb agreement|Articles|Prepositions|Modals|Conditionals|Pronouns|Adjectives and adverbs|Active and passive voice|Direct and indirect speech|Non-finite verbs|Transformation of sentences|Simple, compound and complex sentences|Determiners|Parts of speech and word classes"],
        ["Vocabulary", "B", "Synonyms|Antonyms|One-word substitution|Idioms and phrases|Phrasal verbs|Foreign and Latin phrases|Spelling|Homonyms, homophones and confusables|Analogy and word relationships|Usage of paired words and confusable homophones|Word derivations and match-the-column vocabulary"],
        ["Error spotting and sentence improvement", "B", "Spot the error|Sentence improvement|Sentence completion|Ordering of words|Parallelism|Redundancy and common confusions|Sentence synthesis|Ordering of words in a sentence (PQRS)"],
        ["Comprehension and cloze", "B", "Unseen passages|Inference and tone questions|Cloze test|Fill in the blanks|Sentence and paragraph ordering|S1–S6 paragraph sequencing|Sentence relationships and discourse markers (S1–S2)"]
      ]
    },
    {
      id: "G", label: "GK", note: "Mostly shared by both exams (world history and computer science are CDS only). Finish static topics first; start current affairs about three months before the exam.",
      s: [
<<<<<<< HEAD
        ["Indian history and culture", "B", "Ancient: IVC and Vedic age|Mauryas and Guptas|Medieval: Sultanate and Mughals|Marathas, Bhakti and Sufi|1857 and the INC|Gandhian era|Constitutional developments|Partition and independence|Art and architecture", [0,1,2,4,5]],
        ["World history", "C", "French, American and Russian revolutions|Industrial Revolution|World Wars|League of Nations and UN|Cold War|Decolonisation"],
        ["Geography: India and world", "B", "Earth motions, latitudes and time|Landforms|Atmosphere and winds|Oceans|Indian rivers and mountains|Soils, climate and crops|Minerals and ports|World map locations|Census and population|Irrigation projects and dams|Industries and industrial regions|Transport networks|Vegetation and natural resources|Straits and canals|World rivers and lakes|World mountains and deserts|International boundaries", [3,4,5,9]],
        ["Polity and constitution", "B", "Preamble|Fundamental rights and duties|DPSP|President, PM and Parliament|Judiciary|Federalism|Amendments|Panchayati Raj|Constitutional bodies|Citizenship|Emergency provisions|Schedules of the Constitution|Governor and Chief Minister|Municipalities and urban local bodies", [0,1,2,3,4]],
        ["Economy", "B", "Basic concepts, GDP and GNP|Inflation|Banking and RBI|Budget and taxes|Planning and NITI Aayog|Government schemes|IMF, World Bank and WTO|Fiscal and monetary policy|Balance of payments|Forex reserves|Poverty and unemployment|Public and private sector|Financial inclusion|SEBI and financial institutions"],
        ["General science: physics", "B", "Motion and laws|Work and energy|Heat|Light|Sound|Electricity and magnetism|Modern physics basics|Units", [0,1,3,5]],
        ["General science: chemistry", "B", "Atomic structure|Periodic table|Acids, bases and salts|Metals and non-metals|Carbon compounds|Polymers|Everyday chemistry", [2,3]],
        ["General science: biology and health", "B", "Cell|Human body systems|Nutrition and vitamins|Diseases|Plant and animal kingdom|Genetics basics", [0,1,2,3]],
=======
        ["Indian history and culture", "B", "Ancient: IVC and Vedic age|Mauryas and Guptas|Medieval: Sultanate and Mughals|Marathas, Bhakti and Sufi|1857 and the INC|Gandhian era|Constitutional developments|Partition and independence|Art and architecture|Buddhism, Jainism and the Mahajanapadas|Socio-religious reform movements|Governors-General, Viceroys and Acts (1773–1947)|European arrival, Plassey and Buxar|Revolutionaries, INA and Subhas Chandra Bose", [0,1,2,4,5,9,10,11]],
        ["World history", "C", "French, American and Russian revolutions|Industrial Revolution|World Wars|League of Nations and UN|Cold War|Decolonisation"],
        ["Geography: India and world", "B", "Earth motions, latitudes and time|Landforms|Atmosphere and winds|Oceans|Indian rivers and mountains|Soils, climate and crops|Minerals and ports|World map locations|Census and population|Irrigation projects and dams|Industries and industrial regions|Transport networks|Vegetation and natural resources|Straits and canals|World rivers and lakes|World mountains and deserts|International boundaries|Indian monsoon, cyclones, jet streams and El Niño|Passes, peaks, plateaus, lakes and waterfalls of India|Agriculture: crop seasons, top states and revolutions|Power plants and energy resources|Plate tectonics, earthquakes, volcanoes and rocks|Solar system, planets, Moon and eclipses", [3,4,5,9,17,18,19]],
        ["Polity and constitution", "B", "Preamble|Fundamental rights and duties|DPSP|President, PM and Parliament|Judiciary|Federalism|Amendments|Panchayati Raj|Constitutional bodies|Citizenship|Emergency provisions|Schedules of the Constitution|Governor and Chief Minister|Municipalities and urban local bodies|Making of the Constitution and historical background|Salient features and sources of the Constitution|Basic structure doctrine and landmark cases|NHRC, CIC, Lokpal, Lokayukta and CVC", [0,1,2,3,4,14,15]],
        ["Economy", "B", "Basic concepts, GDP and GNP|Inflation|Banking and RBI|Budget and taxes|Planning and NITI Aayog|Government schemes|IMF, World Bank and WTO|Fiscal and monetary policy|Balance of payments|Forex reserves|Poverty and unemployment|Public and private sector|Financial inclusion|SEBI and financial institutions"],
        ["General science: physics", "B", "Motion and laws|Work and energy|Heat|Light|Sound|Electricity and magnetism|Modern physics basics|Units|Gravitation, satellites and fluids (Archimedes, Bernoulli)", [0,1,3,5]],
        ["General science: chemistry", "B", "Atomic structure|Periodic table|Acids, bases and salts|Metals and non-metals|Carbon compounds|Polymers|Everyday chemistry|Chemical reactions: types, rusting and combustion|Chemical bonding, states of matter and mixtures|Alloys and common chemical names", [2,3,7,9]],
        ["General science: biology and health", "B", "Cell|Human body systems|Nutrition and vitamins|Diseases|Plant and animal kingdom|Genetics basics|Plant physiology and reproduction|Evolution and animal reproduction", [0,1,2,3]],
>>>>>>> 6b9e14fbee88972b991d244bc145bcb93527b3c3
        ["Environment and ecology", "B", "Ecosystems|Biodiversity|Climate change|National parks and sanctuaries|Treaties: Paris, CBD, Ramsar|Ecological succession|Types of pollution|Wildlife protection laws|Renewable energy"],
        ["Current affairs", "B", "National events|International events and summits|Appointments|Awards|Sports|Science and technology|Schemes and indices|Books and authors|Government reports|National and international days"],
        ["Sports, awards, art and culture", "B", "Sports events, venues and trophies|Bharat Ratna and Padma awards|Dances and music|Festivals|UNESCO sites|Books and authors (classical and modern)|Countries, capitals, currencies and parliaments|Important days and themes|Inventions, discoveries and superlatives"],
        ["Science and technology", "B", "Space technology and ISRO missions|Biotechnology|Nanotechnology|Information technology|Artificial intelligence|Nuclear energy"],
        ["International organisations and personalities", "B", "United Nations agencies|WHO|UNICEF|NATO|ASEAN|G20|BRICS|Important national and international personalities"],
        ["Computer science basics", "C", "Computer types and generations|Hardware: CPU, memory and storage units|Input and output devices|Software: system, application and operating systems|Number systems, bits and bytes|Networking, internet and email|Cyber security, malware and cyber law|MS Office and keyboard shortcuts|Programming languages and databases|Computer abbreviations and pioneers"]
      ]
    },
    {
      id: "D", label: "Defence", note: "Small syllabus, high return. Learn the static facts once, then keep current affairs fresh (covered to Dec 2026).",
      s: [
        ["Defence 1: structure, ranks and static facts", "B", "MoD and Department of Military Affairs|CDS and Chiefs of Staff Committee|17 single-service commands|Ranks and equivalents|Army, Navy and Air Force Day dates|Regiments|Gallantry awards in order|Sena, Nau Sena and Vayu Sena medals|NDA, IMA, OTA, AFA, INA|Wars: 1947–48, 1962, 1965, 1971, Kargil|Operations: Meghdoot, Pawan, Cactus|Evacuations: Ganga, Kaveri, Ajay|Nuclear doctrine and the triad|CAPFs and Coast Guard|Military terminology|Indian military bases|Defence agreements|International military organisations"],
        ["Defence 2: weapons and platforms", "B", "Missiles: Agni, Prithvi, Akash|Missiles: BrahMos, Astra, Nag, K-series|Fighters: Tejas, Su-30MKI, Rafale|Helicopters and transport: Prachand, Apache, Chinook, C-295|Ships and submarines: Vikrant, Arihant, Kalvari|Army: Arjun, K9 Vajra, Pinaka|DRDO, HAL, BEL, BDL, MDL|DPSUs formed from the Ordnance Factory Board|iDEX and indigenisation lists"],
        ["Defence 3: military exercises", "B", "Types: domestic, bilateral, multilateral|USA: Yudh Abhyas, Vajra Prahar|France: Shakti, Varuna, Garuda|Indra (Russia) and Malabar (Quad)|Mitra Shakti, Maitree, Nomadic Elephant|Dharma Guardian, Garuda Shakti, VINBAX|Tarang Shakti and MILAN|2026: Pragati, Yudh Abhyas (22nd edition)|Harimau Shakti (Malaysia), Surya Kiran (Nepal), Sampriti (Bangladesh)|Kazind, Dustlik, Konkan and JIMEX|Pitch Black and Cope India"],
        ["Defence 4: current affairs to Dec 2026", "B", "Service chiefs: Subramani (CDS), Seth (Army), Swaminathan (Navy), Dixit (IAF)|Operation Sindoor, May 2025|DAC approvals and the 114 Rafale deal|Defence budget 2026–27: ₹7.85 lakh crore|INS Aridaman commissioned, April 2026|DRDO 2026 tests: BMD Phase II, RudraM-II, NASM-MR|Theatre commands plan (17 commands into 3–4)|Draft DAP 2026 and AMCA prototype consortium|IAF Nov 2026 Central Sector LAC exercise|Exercises Harimau Shakti and Mitra Shakti (Nov–Dec 2026)|DRDO late-2026 tests: SFDR and MPATGM|Rare earth permanent magnet plant, Hyderabad (Dec 2026)|Aero India 2027 preparations (Feb 2027)"]
      ]
    },
    {
      id: "M", label: "Maths", note: "Arithmetic is shared. Algebra to trigonometry is CDS only (IMA, INA, AFA). The last section is AFCAT only and covers basic algebra and mensuration.",
      s: [
        ["Arithmetic 1: numbers and simplification", "B", "Number system|HCF and LCM|Divisibility|Decimals and fractions|Surds and indices|Roots|Simplification and approximation|Euclidean algorithm|Unitary method|Division algorithm, primes and factorisation theorem"],
        ["Arithmetic 2: commercial maths", "B", "Percentage|Ratio and proportion|Profit and loss|Discount|Simple and compound interest|Averages|Alligation|Ages|Partnership|Variation"],
        ["Arithmetic 3: time, work and speed", "B", "Time and work|Pipes and cisterns|Time, speed and distance|Trains|Boats and streams|Races|Clock and calendar: angles, gain or loss, odd days (CDS Maths)"],
        ["Statistics and probability", "C", "Tabulation|Bar charts and pie charts|Histograms and frequency polygons|Mean, median and mode|Cumulative frequency and ogives|Standard deviation|Data interpretation|Probability|Counting principles|Collection and classification of statistical data"],
        ["Algebra", "C", "Polynomials and factorisation|Remainder theorem|Linear and simultaneous equations|Quadratics|Rational expressions|Graphs of linear equations|Logarithms|Sets and Venn diagrams|Linear inequalities|Nature of roots|Roots and coefficients|Sequences and series|Practical problems on linear equations and inequations"],
        ["Geometry", "C", "Lines and angles|Triangles|Circles|Quadrilaterals and polygons|Pythagoras|Congruence and similarity|Loci|Concurrence of medians and altitudes|Tangents and normals to circles|Parallelograms, rhombuses and cyclic quadrilaterals"],
        ["Mensuration", "C", "Area and perimeter|Cube and cuboid|Cylinder and cone|Sphere and hemisphere|Composite solids|Frustum of a cone|Field book (splitting composite plane figures)"],
        ["Trigonometry, heights and distances", "C", "Ratios and standard values|Identities|Complementary angles|Heights and distances"],
        ["AFCAT numerical: extras", "A", "Probability|Number series|Data interpretation|Basic algebra and equations|Basic mensuration: area, volume and cost problems"]
      ]
    },
    {
      id: "R", label: "Reasoning", note: "AFCAT only. Not part of CDS.",
      s: [
<<<<<<< HEAD
        ["Verbal reasoning", "A", "Analogy|Classification|Number and alphabet series|Coding-decoding|Blood relations|Directions|Ranking|Syllogism|Venn diagrams|Clocks and calendars|Mathematical operations|Missing numbers", [0,1,2,3,4,5]],
        ["Non-verbal and spatial reasoning", "A", "Figure series|Odd one out|Mirror and water images|Embedded figures|Paper folding and cutting|Cubes and dice|Pattern completion|Rotation|Figure analogy|Visual memory|Dot situation", [0,1,2,8]],
=======
        ["Verbal reasoning", "A", "Analogy|Classification|Number and alphabet series|Coding-decoding|Blood relations|Directions|Ranking|Syllogism|Venn diagrams|Clocks and calendars|Mathematical operations|Missing numbers|Seating arrangement and arithmetical reasoning|Word formation and dictionary order", [0,1,2,3,4,5]],
        ["Non-verbal and spatial reasoning", "A", "Figure series|Odd one out|Mirror and water images|Embedded figures|Paper folding and cutting|Cubes and dice|Pattern completion|Rotation|Figure analogy|Visual memory|Dot situation|Counting of figures", [0,1,2,8]],
>>>>>>> 6b9e14fbee88972b991d244bc145bcb93527b3c3
        ["Military aptitude and spatial orientation", "A", "Spatial orientation and visualisation|Directions and map reading|Mental speed and accuracy drills|Mixed reasoning sets"]
      ]
    },
    {
      id: "K", label: "EKT (Legacy)", note: "Officially discontinued from AFCAT 01/2023 onwards; technical candidates now write only the standard AFCAT paper. Toggle 'Legacy EKT' off in the toolbar to exclude it from progress.",
      s: [
        ["EKT: Computer Science and IT", "A", "Data structures and algorithms|Operating systems|DBMS|Computer networks|Programming: C, C++, Java|Digital logic|Computer organisation|Software engineering"],
        ["EKT: Mechanical", "A", "Thermodynamics|Fluid mechanics|Engineering mechanics|Materials|Manufacturing"],
        ["EKT: Electrical and Electronics", "A", "Circuits|Machines|Power systems|Control systems|Analog and digital electronics|Measurements"]
      ]
    },
    {
      id: "S", label: "SSB", note: "Interview stage for both exams. AFCAT candidates go to the Air Force Selection Board (AFSB). It follows the written exam, but reading and fitness habits take months to build.",
      s: [
        ["SSB overview and OLQs", "B", "Five-day process and stage-wise screening|Stage 1 and Stage 2 explained|15 Officer Like Qualities (OLQs)|Four factors: planning, social adjustment, social effectiveness, dynamic|Conference and final recommendation|Common reasons for rejection"],
        ["Stage 1: screening", "B", "OIR: verbal and non-verbal tests|PPDT: picture observation|PPDT: story writing|PPDT: group discussion and narration|Positive, action-oriented story themes"],
        ["Stage 2: psychology tests", "B", "TAT: Thematic Apperception Test|WAT: Word Association Test|SRT: Situation Reaction Test|SD: Self Description|Consistency across all four tests"],
        ["Stage 2: GTO tasks", "B", "Group discussion|Group planning exercise (GPE)|Progressive group task (PGT)|Half group task (HGT)|Lecturette|Individual obstacles (IO)|Command task|Final group task (FGT)|Group obstacle race (GOR / Snake race)"],
        ["Personal interview", "B", "Personal data sheet (PIQ) preparation|Self, family, school and college questions|Hobbies, interests and current affairs|Why defence and why this service|Strengths, weaknesses and situation questions|Rapid-fire questioning technique|PIQ achievements, extra-curriculars and PORs"],
        ["Flying aptitude: CPSS (formerly PABT)", "B", "Flying branch only, taken at the AFSB|CPSS replaced PABT (psychomotor & multi-limb coordination)|Instrument, dial reading and spatial orientation|Reaction speed and cognitive capacity|Only one CPSS/PABT lifetime attempt allowed"],
        ["Preparation habits and fitness", "B", "Daily newspaper and opinion reading|Practice PPDT, TAT, WAT and SRT sets|Group practice for GD and GTO tasks|Mock interviews with feedback|Running, stamina and basic fitness|Communication, posture and dress|Academy fitness targets: 2.4 km run, push-ups, sit-ups, chin-ups|Rope climbing (3–4 m) and basic swimming|Height, weight (BMI), chest expansion and LASIK/vision norms"],
        ["Reporting, documents and medical", "B", "Documents to carry and Day 0 reporting|Chest numbers and test schedule|Medical examination after recommendation|Common medical rejections: vision, ENT, dental, flat feet, tattoos|Review medical board|Call letter, original & attested certificates, NCC/service docs|Risk certificate and indemnity bond"]
      ]
    }
  ];

  /*
  META[sectionId] = [blended stars, stage, CDS stars, AFCAT stars]. Stars run 1-5.
  - CDS stars come from the share of the CDS GK paper (20 Qs = 5, 15 = 4, 10 = 3, 5 = 2) and the
    High / Medium / Low labels in the CDS Maths PDF.
  - AFCAT stars come from the midpoint of the questions per subject out of 25 (5+ = 5, 4 = 4, 3 = 3, under 3 = 2),
    and the AFCAT Numerical and Reasoning PDFs for those papers.
  - Blended stars = average of the CDS and AFCAT stars, rounded up. Sections that belong to one exam repeat the same value.
  - English and SSB have no weightage PDF, so their stars are unchanged.
  Item ids are section id + "-" + item position, and saved progress is keyed by them. Only ever append new
  sections to the end of a tab and new items to the end of a section; never reorder or delete.
  A section's optional 4th element lists the positions of high-yield items; they get an "HY" badge.
*/
export const META = {
    E0:[5,1,5,5], E1:[5,1,5,5], E2:[5,2,5,5], E3:[5,2,5,5],
<<<<<<< HEAD
    G0:[4,2,5,3], G1:[2,3,2,2], G2:[5,2,4,5], G3:[4,2,4,3], G4:[3,2,3,2], G5:[3,2,3,2], G6:[3,2,3,2], G7:[3,2,4,2], G8:[2,3,3,1], G9:[5,3,5,4], G10:[3,3,2,3], G11:[3,2,3,2], G12:[3,2,3,2],
=======
    G0:[4,2,5,3], G1:[2,3,2,2], G2:[5,2,4,5], G3:[4,2,4,3], G4:[3,2,3,2], G5:[3,2,3,2], G6:[3,2,3,2], G7:[3,2,4,2], G8:[2,3,3,1], G9:[5,3,5,4], G10:[3,3,2,3], G11:[3,2,3,2], G12:[3,2,3,2], G13:[2,3,2,2],
>>>>>>> 6b9e14fbee88972b991d244bc145bcb93527b3c3
    D0:[4,2,3,4], D1:[4,2,3,4], D2:[4,3,3,4], D3:[4,3,4,4],
    M0:[5,1,5,4], M1:[5,2,4,5], M2:[5,2,4,5], M3:[3,2,3,3], M4:[3,2,3,3], M5:[5,2,5,5], M6:[4,2,4,4], M7:[4,2,4,4], M8:[3,2,3,3],
    R0:[5,1,5,5], R1:[4,2,4,4], R2:[4,3,4,4],
    K0:[3,3,3,3], K1:[3,3,3,3], K2:[3,3,3,3],
    S0:[3,1,3,3], S1:[5,1,5,5], S2:[5,2,5,5], S3:[5,2,5,5], S4:[5,3,5,5], S5:[3,3,3,3], S6:[4,1,4,4], S7:[3,3,3,3]
  };
