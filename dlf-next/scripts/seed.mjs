import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'
import { globalData, schoolsData } from '../src/data/siteData.js'
import { dlf_sahibabad_blogs } from '../src/data/schools/dlps/blogsData.js'
import { dlf_greater_noida_blogs } from '../src/data/schools/dlws/blogsData.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const envLocalPath = path.resolve(__dirname, '../.env.local')
if (fs.existsSync(envLocalPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envLocalPath)
}

const MONGODB_URI = process.env.MONGODB_URI
const ADMIN_EMAIL = process.env.ADMIN_DEFAULT_EMAIL || 'admin@dlfschools.com'
const ADMIN_PASSWORD = process.env.ADMIN_DEFAULT_PASSWORD
const FORCE_RESET = process.argv.includes('--reset')

const CAMBRIDGE_FAQS = [
  {
    faqId: 'faq-dlps-cambridge-1',
    scope: 'dlf-sahibabad',
    category: 'cambridge',
    order: 1,
    question: '1. Is Cambridge accepted in India?',
    answer:
      'Yes. The Association of Indian Universities (AIU) recognises passes in five Cambridge IGCSE subjects, including English Language, as equivalent to Class X. Cambridge International A Levels are recognised as equivalent to Class XII. Students can move to CBSE, ISC, or State Boards for Class XI, subject to each board’s admission rules, and Cambridge qualifications are accepted by universities across India and abroad.',
  },
  {
    faqId: 'faq-dlps-cambridge-2',
    scope: 'dlf-sahibabad',
    category: 'cambridge',
    order: 2,
    question: '2. Can Cambridge students prepare for JEE or NEET?',
    answer:
      'Yes. Students can pursue JEE, NEET, CUET, and NDA after completing Class XII or an equivalent qualification such as Cambridge A Levels, with the right subject choices and academic planning. IGCSE alone is equivalent to Class X, so it is not sufficient for these examinations. UPSC Civil Services can be taken after graduation. Our academic team guides families on subject choices early, so that every option stays open.',
  },
  {
    faqId: 'faq-dlps-cambridge-3',
    scope: 'dlf-sahibabad',
    category: 'cambridge',
    order: 3,
    question: '3. What is the Cambridge Checkpoint?',
    answer:
      'Checkpoint is an internationally benchmarked assessment taken at the end of Classes V and VIII. It evaluates student understanding in English, Mathematics, and Science. The papers are set and marked by Cambridge in the UK, not by the school, and every child receives a personalised Statement of Achievement showing strengths and areas for growth.',
  },
  {
    faqId: 'faq-dlps-cambridge-4',
    scope: 'dlf-sahibabad',
    category: 'cambridge',
    order: 4,
    question: '4. How is Cambridge different from traditional boards?',
    answer:
      'Cambridge places strong emphasis on conceptual understanding, application, research, analysis, discussion, and real-world problem-solving. Assessments are benchmarked internationally, and students have more flexibility in choosing subjects in the senior classes. At DLF Public School, both our CBSE and Cambridge classrooms share one belief: children should learn how to think, not what to think.',
  },
  {
    faqId: 'faq-dlps-cambridge-5',
    scope: 'dlf-sahibabad',
    category: 'cambridge',
    order: 5,
    question: '5. How many subjects does a student study in IGCSE?',
    answer:
      'Typically, students opt for 7–9 subjects. These include core subjects such as English, Mathematics, and the Sciences, along with electives from Languages, Humanities, and Commerce and Technology, tailored to their interests and future goals.',
  },
  {
    faqId: 'faq-dlps-cambridge-6',
    scope: 'dlf-sahibabad',
    category: 'cambridge',
    order: 6,
    question: '6. Are Cambridge classrooms more interactive?',
    answer:
      'Yes. Students actively participate through discussions, presentations, experiments, collaborative projects, and inquiry-driven learning experiences. They are encouraged to question, not just to answer.',
  },
  {
    faqId: 'faq-dlps-cambridge-7',
    scope: 'dlf-sahibabad',
    category: 'cambridge',
    order: 7,
    question: '7. Can students shift to another board later?',
    answer:
      'Yes. After completing IGCSE, students can move to CBSE, ISC, or State Boards, or continue with Cambridge AS & A Levels. DLF Public School currently offers Cambridge from Class I to Class IX, with higher classes being added each year. Each board has its own admission rules, so we advise families to plan subject choices with our academic team in advance.',
  },
  {
    faqId: 'faq-dlps-cambridge-8',
    scope: 'dlf-sahibabad',
    category: 'cambridge',
    order: 8,
    question: '8. Is Cambridge suitable for students moving abroad?',
    answer:
      'Yes. Cambridge programmes are offered by schools in around 160 countries, and Cambridge qualifications are recognised by universities and employers worldwide. This makes it easier for children to continue their learning if the family relocates.',
  },
  {
    faqId: 'faq-dlps-cambridge-9',
    scope: 'dlf-sahibabad',
    category: 'cambridge',
    order: 9,
    question: '9. Are examinations conducted in school?',
    answer:
      'Yes. DLF Public School is an authorised Cambridge examination centre, so Cambridge examinations are conducted on our campus under international standards and protocols. Answer scripts are marked independently by Cambridge.',
  },
  {
    faqId: 'faq-dlps-cambridge-10',
    scope: 'dlf-sahibabad',
    category: 'cambridge',
    order: 10,
    question: '10. What kind of learner does Cambridge develop?',
    answer:
      'Cambridge nurtures learners who are confident, responsible, reflective, innovative, and engaged: young people prepared not only for examinations, but for life itself.',
  },
]

const DEFAULT_DISCLOSURE_ITEMS = [
  { title: 'School Certificate', code: 'DOC-REG-2026' },
  { title: 'Trust / Registration Certificate', code: 'TRUST-REG-98' },
  { title: 'No Objection Certificate (NOC)', code: 'NOC-UP-GOVT' },
  { title: 'Recognition Certificate', code: 'RECOG-CERT-112' },
  { title: 'Building Safety Certificate', code: 'BLDG-SAFE-2025' },
  { title: 'Fire Safety Certificate', code: 'FIRE-SAFE-2026' },
  { title: 'Water & Sanitation Certificate', code: 'WATER-SAN-25' },
]

const DEFAULT_ACHIEVEMENTS = [
  // DLPS Sahibabad
  { schoolId: 'dlf-sahibabad', category: 'Innovation & Science', image: '/media/achievements/Pendulum Pump.webp', caption: 'Mechanical Pendulum Pump — Amongst TOP 3 Projects at CBSE National Science Exhibition out of 447 projects from 377 schools.' },
  { schoolId: 'dlf-sahibabad', category: 'Innovation & Science', image: '/media/achievements/CSIR Innovation Award -2012.webp', caption: 'CSIR Innovation Award 2012 — Won the National CSIR Innovation Award and ₹50,000 for ADIA-COOL eco air conditioner.' },
  { schoolId: 'dlf-sahibabad', category: 'Innovation & Science', image: '/media/achievements/CSIR Jigyasa Epic Hackathon 2024.webp', caption: 'CSIR Jigyasa Epic Hackathon 2024 — Silver and ₹30,000 for DRISHYAMITRAM assisting visually impaired navigate public spaces.' },
  { schoolId: 'dlf-sahibabad', category: 'Innovation & Science', image: '/media/achievements/CREO.webp', caption: 'Project Therophonobot — Earned national recognition at INSPIRE MANAK and a USD 7,500 innovation grant from Emergent Ventures, USA.' },
  { schoolId: 'dlf-sahibabad', category: 'Innovation & Science', image: '/media/achievements/Mission Talaash.webp', caption: "Mission Talaash — Ranked among India's Top 20 innovations out of 2,512 entries for developing a Lost & Found mobile app." },
  { schoolId: 'dlf-sahibabad', category: 'Innovation & Science', image: '/media/achievements/Unique Hospital Bed.webp', caption: 'Unique Hospital Bed — 1st Position at Crossroads 2015 for creating a patient-centric bed with automated hygiene features.' },
  { schoolId: 'dlf-sahibabad', category: 'Innovation & Science', image: '/media/achievements/Project Hornbill.webp', caption: 'Project Hornbill — 2nd at World Robot Olympiad (competing against 500 teams, bagging Gold) and Top 3 at Eurekathon ($619 USD).' },
  { schoolId: 'dlf-sahibabad', category: 'Sports Excellence', image: '/media/achievements/Shreeja Singh at UP State Championship.webp', caption: 'Shreeja Singh — Won 5 Gold Medals, created 5 New State Records, and earned the title of Best Swimmer at UP State Championship.' },
  { schoolId: 'dlf-sahibabad', category: 'Sports Excellence', image: '/media/achievements/Ishika Singh cricket.webp', caption: 'Ishika Singh — Selected for Delhi Premier League (DPL) as an all-rounder representing South Delhi Superstarz.' },
  { schoolId: 'dlf-sahibabad', category: 'Sports Excellence', image: '/media/achievements/Priyanandini Thakur at CBSE North Zone.webp', caption: 'Priyanandini Thakur — Bagged 4 Gold Medals at CBSE North Zone Swimming Championship.' },
  { schoolId: 'dlf-sahibabad', category: 'Sports Excellence', image: '/media/achievements/Nandini Kansal.webp', caption: 'Nandini Kansal — Represented India @ ITF Nepal and Africa; AITA Ranking #21 in UP, #184 (U-18) in India.' },
  { schoolId: 'dlf-sahibabad', category: 'Sports Excellence', image: '/media/achievements/Uday Kaul.webp', caption: "Uday Kaul — Represented India at ITF Tournament in Kazakhstan; AITA Men's Ranking 262." },
  { schoolId: 'dlf-sahibabad', category: 'Sports Excellence', image: '/media/achievements/Suryansh Kalkande.webp', caption: 'Suryansh Kalkande — Won AITA National Ranking Tennis Tournaments in the Category of U-18 Doubles.' },
  { schoolId: 'dlf-sahibabad', category: 'Sports Excellence', image: '/media/achievements/Anirudh MM.webp', caption: 'Anirudh MM — Gold Medal at State Yogasana Sports Championship 2025.' },
  { schoolId: 'dlf-sahibabad', category: 'Sports Excellence', image: '/media/achievements/District Yogasana North East Championship.webp', caption: 'District Yogasana Championship — 1st and 2nd position in various categories at 5th District Yogasana North East Championship.' },
  { schoolId: 'dlf-sahibabad', category: 'Sports Excellence', image: '/media/achievements/2nd position at  Ghaziabad District Roll BAll Championship (1).webp', caption: 'Roll Ball Championship — Bagged 2nd position at Ghaziabad District Roll Ball Championship.' },
  { schoolId: 'dlf-sahibabad', category: 'Sports Excellence', image: '/media/achievements/District Tennis Championship 2025.webp', caption: 'District Tennis — Silver and Gold in various categories at District Tennis Championship 2025.' },
  { schoolId: 'dlf-sahibabad', category: 'Sports Excellence', image: '/media/achievements/CBSE NORTH ZONE-1 TENNIS CHAMPIONSHIP.webp', caption: 'CBSE Tennis — Bronze at CBSE North Zone-1 Tennis Championship in various categories.' },
  { schoolId: 'dlf-sahibabad', category: 'Sports Excellence', image: '/media/achievements/SHO for a day.webp', caption: 'Anushka Dhama (Class XII) — Became SHO for a day at Shalimar Garden Police Station, showcasing Nari Shakti.' },
  { schoolId: 'dlf-sahibabad', category: 'Commerce & Academics', image: '/media/achievements/University of Melbourne India Case Competition 2025.webp', caption: 'University of Melbourne Case Competition 2025 — Ranked 2nd, earned AUD 1,000 competing against 350+ teams.' },
  { schoolId: 'dlf-sahibabad', category: 'Commerce & Academics', image: '/media/achievements/Intl Commerce Olympiad 2025.webp', caption: 'International Commerce Olympiad — Gaurangi Mittal (2025) became 1st runner up; Ananya Trivedi (2024) became 2nd runner up.' },
  { schoolId: 'dlf-sahibabad', category: 'Commerce & Academics', image: '/media/achievements/Kritika Shukla in Germany.webp', caption: 'Kritika Shukla — Selected to represent India at an international student event in Germany.' },
  { schoolId: 'dlf-sahibabad', category: 'Performing Arts & Literary', image: '/media/achievements/NCERT.webp', caption: 'NCERT Educational Videos — 90+ Delfites acted in 35+ NCERT Educational Videos.' },
  { schoolId: 'dlf-sahibabad', category: 'Performing Arts & Literary', image: '/media/achievements/Nrityanjali.webp', caption: 'Nrityanjali — 1st position, showcasing classical dance excellence on stage.' },
  { schoolId: 'dlf-sahibabad', category: 'Performing Arts & Literary', image: '/media/achievements/Ramjas Extempore.webp', caption: 'Ramjas Extempore — Overall Winning Trophy at Ramjas Inter-School Extempore Competition.' },
  { schoolId: 'dlf-sahibabad', category: 'Performing Arts & Literary', image: '/media/achievements/TOI Winners.webp', caption: 'TOI School Rankings — Conferred for outstanding co-curricular and academic excellence.' },
  // DLWS Greater Noida
  { schoolId: 'dlf-greater-noida', category: 'School Accolades & Awards', image: '/media/images/dlws/dlws-school-achievements-dlws-1.webp', caption: 'Kalamanjusha Overall Rolling Trophy — DLF World School won the Overall Rolling Trophy at KC International School with 36 medalists across 15 out of 17 events.' },
  { schoolId: 'dlf-greater-noida', category: 'School Accolades & Awards', image: '/media/images/dlws/dlws-hollistic-learning-educational-excursions-1.webp', caption: 'Sustainability Superstar Award (2024 & 2025) — Conferred by Go Sharpener for 2 consecutive years for UN SDG leadership.' },
  { schoolId: 'dlf-greater-noida', category: 'School Accolades & Awards', image: '/media/images/dlws/dlws-curriculum-1.webp', caption: 'First in Math Annual Global Ranking 2025–26 — Global recognition for outstanding mathematical skills and critical thinking.' },
  { schoolId: 'dlf-greater-noida', category: 'School Accolades & Awards', image: '/media/images/dlws/dlws-curriculum-2.webp', caption: 'Project S.O.R.T. Certificate of Appreciation — Awarded by IPCA for leading waste segregation at source in the school community.' },
  { schoolId: 'dlf-greater-noida', category: 'Innovation, Robotics & STEM', image: '/media/images/dlws/dlws-hollistic-learning-educational-excursions-4.webp', caption: 'World Skill Challenge National Champions (2026) — Overall Winner Title & ₹16,000 Cash Prize in Drone X Big (Faridabad Nationals).' },
  { schoolId: 'dlf-greater-noida', category: 'Innovation, Robotics & STEM', image: '/media/images/dlws/dlws-hollistic-learning-educational-excursions-5.webp', caption: 'World Skill Challenge Mystery Makers (2026) — National Overall Winner Title & ₹5,000 Cash Prize.' },
  { schoolId: 'dlf-greater-noida', category: 'Innovation, Robotics & STEM', image: '/media/images/dlws/dlws-hollistic-learning-educational-excursions-6.webp', caption: 'Manak Inspire Awards — 1st Position & ₹10,000 Cash Prize for Smart Ambulance, Fake Plate Buster, Smart Dustbin & Smart Watch innovations.' },
  { schoolId: 'dlf-greater-noida', category: 'Innovation, Robotics & STEM', image: '/media/images/dlws/dlws-hollistic-learning-educational-excursions-7.webp', caption: 'SOARFEST 2025 Aero-modelling — 1st Position in Unique Rocketeer, Youngest Innovator, and RC Flying at Sikarpur Airport, Udaipur.' },
  { schoolId: 'dlf-greater-noida', category: 'Sports & Cultural Excellence', image: '/media/images/dlws/dlws-hollistic-learning-educational-excursions-8.webp', caption: 'UP State Swimming Championship — Amaris Patel (Class 7) won 2 Gold & 1 Silver Medal in 100m, 200m & 50m Butterfly.' },
  { schoolId: 'dlf-greater-noida', category: 'Sports & Cultural Excellence', image: '/media/images/dlws/dlws-hollistic-learning-educational-excursions-9.webp', caption: 'Krida Bharti District Skating Championship — Gayatri Ganjoo (1st), Jayditya Sharma (2nd), Hitanshi Bhati (3rd) at YMCA Greater Noida.' },
  { schoolId: 'dlf-greater-noida', category: 'Sports & Cultural Excellence', image: '/media/images/dlws/dlws-hollistic-learning-educational-excursions-10.webp', caption: 'WSC State E-Sports Champions — 1st Position in State Level E-Sports competition at Greater Noida.' },
]

async function upsertDoc(collection, filter, doc) {
  if (FORCE_RESET) {
    await collection.updateOne(
      filter,
      { $set: { ...doc, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    )
  } else {
    await collection.updateOne(
      filter,
      { $setOnInsert: { ...doc, createdAt: new Date(), updatedAt: new Date() } },
      { upsert: true }
    )
  }
}

async function seed() {
  if (!MONGODB_URI) {
    console.error('[ERROR] MONGODB_URI is not set in .env.local or environment.')
    process.exit(1)
  }
  if (!ADMIN_PASSWORD) {
    console.error('[ERROR] ADMIN_DEFAULT_PASSWORD is not set in .env.local or environment.')
    process.exit(1)
  }

  await mongoose.connect(MONGODB_URI)
  const db = mongoose.connection.db

  // 1. Seed Admin User
  const usersCollection = db.collection('adminusers')
  const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12)
  await upsertDoc(
    usersCollection,
    { email: ADMIN_EMAIL.toLowerCase() },
    {
      email: ADMIN_EMAIL.toLowerCase(),
      password: hashedPassword,
      name: 'DLF Master Admin',
      role: 'superadmin',
      schoolScope: 'all',
      isActive: true,
    }
  )

  // 2. Seed Global Sections
  const sectionsCollection = db.collection('globalsections')
  for (const [key, data] of Object.entries(globalData)) {
    await upsertDoc(sectionsCollection, { key }, { key, data, updatedBy: 'system-seed' })
  }

  // 3. Seed School Branches
  const schoolsCollection = db.collection('schools')
  for (const [schoolId, data] of Object.entries(schoolsData)) {
    await upsertDoc(
      schoolsCollection,
      { schoolId },
      { schoolId, name: data.name || schoolId, data, updatedBy: 'system-seed' }
    )
  }

  // 4. Seed FAQs
  const faqsCollection = db.collection('faqs')
  for (const faq of CAMBRIDGE_FAQS) {
    await upsertDoc(
      faqsCollection,
      { faqId: faq.faqId },
      { ...faq, isActive: true, updatedBy: 'system-seed' }
    )
  }

  // 5. Seed Blogs (DLPS + DLWS)
  const blogsCollection = db.collection('blogposts')
  for (const blog of [...dlf_sahibabad_blogs, ...dlf_greater_noida_blogs]) {
    const slug = blog.slug || blog.id
    await upsertDoc(
      blogsCollection,
      { schoolId: blog.schoolId, slug },
      {
        blogId: blog.id || slug,
        schoolId: blog.schoolId,
        slug,
        schoolName: blog.schoolName || '',
        title: blog.title,
        excerpt: blog.excerpt || '',
        date: blog.date || '',
        category: blog.category || 'General',
        author: blog.author || 'School Editorial Team',
        readTime: blog.readTime || '5 min read',
        image: blog.image || '',
        headings: blog.headings || [],
        contentHtml: blog.contentHtml || '',
        plainText: blog.plainText || '',
        status: 'published',
        updatedBy: 'system-seed',
      }
    )
  }

  // 6. Seed Statutory Disclosures per branch
  const disclosuresCollection = db.collection('disclosuredocs')
  for (const schoolId of ['dlf-sahibabad', 'dlf-greater-noida']) {
    for (let i = 0; i < DEFAULT_DISCLOSURE_ITEMS.length; i++) {
      const item = DEFAULT_DISCLOSURE_ITEMS[i]
      const docId = `disc-${schoolId}-${item.code.toLowerCase()}`
      await upsertDoc(
        disclosuresCollection,
        { docId },
        {
          docId,
          schoolId,
          title: item.title,
          code: item.code,
          category: 'Statutory Compliance',
          pdfUrl: '',
          academicYear: '2026-27',
          order: i,
          isPublished: true,
          updatedBy: 'system-seed',
        }
      )
    }
  }

  // 7. Seed Branch Student & School Achievements
  const achievementsCollection = db.collection('achievements')
  for (let i = 0; i < DEFAULT_ACHIEVEMENTS.length; i++) {
    const ach = DEFAULT_ACHIEVEMENTS[i]
    const achievementId = `ach-${ach.schoolId}-${i + 1}`
    await upsertDoc(
      achievementsCollection,
      { achievementId },
      {
        achievementId,
        schoolId: ach.schoolId,
        category: ach.category,
        title: '',
        caption: ach.caption,
        image: ach.image,
        year: '2025-26',
        order: i,
        isFeatured: i < 4,
        updatedBy: 'system-seed',
      }
    )
  }

  console.log(
    `[SUCCESS] Seed completed (${FORCE_RESET ? 'force reset' : 'insert-missing-only'} mode).`
  )
  await mongoose.disconnect()
}

seed().catch((err) => {
  console.error('Fatal seed error:', err)
  process.exit(1)
})
