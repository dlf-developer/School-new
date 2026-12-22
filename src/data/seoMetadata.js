/**
 * Route-level SEO Metadata Registry for Master Group (Darbari Lal Foundation),
 * DLPS Sahibabad, and DLWS Greater Noida.
 * Kept strictly separated per website portal under Workspace Rule 1.
 */
import { getBlogBySlug } from './schools/blogsData.js'

export const masterRouteMetadata = {
  '/': {
    title: 'DLF Schools | Darbari Lal Foundation, Delhi-NCR',
    description:
      'Darbari Lal Foundation runs DLF Public School, Sahibabad and DLF World School, Greater Noida. 30+ years of learning excellence. Admissions 2026-27.',
    keywords:
      'dlf schools, darbari lal foundation, dlf public school sahibabad, dlf world school greater noida, best school in delhi ncr, admissions 2026-27',
  },
  '/thinking-school': {
    title: 'A Thinking School with a Soul | DLF Schools',
    description:
      "Discover DLF's Thinking School approach: Thinkrooms, Thinkline questions and values-led learning that teaches children how to think.",
    keywords:
      'thinking school, dlf thinking school, experiential learning, value based education, thinkrooms, darbari lal foundation',
  },
  '/vision-mission': {
    title: 'Vision and Mission | Darbari Lal Foundation',
    description:
      'Read the vision and mission of Darbari Lal Foundation: nurturing thinkers with a scientific temperament, strong values and a global outlook.',
    keywords:
      'dlf vision and mission, school vision, darbari lal foundation, school values, scientific temperament, ethical leadership',
  },
  '/management': {
    title: 'Our Management | Darbari Lal Foundation School',
    description:
      'Meet the leadership of Darbari Lal Foundation and read the genesis and legacy behind DLF Public School and DLF World School since 1996.',
    keywords:
      'dlf school management, darbari lal foundation leadership, dlf school legacy, dlf school history, school management team',
  },
  '/parent-partners': {
    title: 'Why Parents as Partners Matters Most | DLF School',
    description:
      'At DLF, parents are partners in learning. Explore Cambridge Day, induction sessions and the ways families stay connected with the school.',
    keywords:
      'parents as partners, parent involvement in school, dlf parent partnership, parent engagement, school parent communication',
  },
  '/awards': {
    title: 'School Awards and Achievements | DLF Schools',
    description:
      'See the rankings, sustainability honours and national recognition earned by DLF Schools, including British Council and Wipro Earthian awards.',
    keywords:
      'dlf school awards, school achievements, british council international school award, wipro earthian award, plastic neutral school, best school ghaziabad award',
  },
  '/pedagogy': {
    title: 'Our Pedagogy | Experiential, NEP-Aligned Learning',
    description:
      "DLF's stage-wise pedagogy, from Early Years to Senior Years, follows NEP 2020 with experiential, child-centric learning and thoughtful assessment.",
    keywords:
      'dlf pedagogy, nep 2020 school, experiential learning, child centric education, stage wise curriculum, school assessment',
  },
  '/pedagogy/early-years': {
    title: 'Early Years Foundational Stage | DLF Schools',
    description:
      'Play-based Early Years at DLF follow NEP 2020 and NCF-FS, with storytelling, toy-based discovery and sensory learning for young children.',
    keywords:
      'early years school, foundational stage, play based learning, nep 2020 foundational stage, nursery admission, preschool Ghaziabad, preschool greater noida',
  },
  '/pedagogy/primary-years': {
    title: 'Primary Years Education: Building Foundations | DLF School',
    description:
      "DLF's Primary Years pedagogy builds literacy, numeracy and curiosity through experiential, activity-based learning in the primary stage.",
    keywords:
      'primary school, primary years, activity based learning, primary stage nep 2020, primary school ghaziabad, primary school greater noida',
  },
  '/pedagogy/middle-years': {
    title: 'Middle Years Education for Young Minds | DLF School',
    description:
      'The Middle Years stage at DLF builds critical thinking, projects and subject depth, preparing students for Class X in line with NEP 2020.',
    keywords:
      'middle school, middle years, middle stage education, critical thinking, project based learning, middle school ghaziabad',
  },
  '/pedagogy/senior-years': {
    title: 'Senior Years Secondary Education | DLF Schools',
    description:
      "DLF's Senior Years prepare students for Class X and XII with strong academics, skill building and career guidance in a supportive setting.",
    keywords:
      'senior secondary school, senior years, secondary stage, class 10 and 12, career guidance, senior school ghaziabad',
  },
  '/what-sets-us-apart': {
    title: 'What Sets DLF Schools Apart | Character and Impact',
    description:
      'Plastic-neutral campus, global exchanges, student enterprise wins and the Happy Fridge: see what makes DLF Schools different.',
    keywords:
      'what sets dlf apart, best school delhi ncr, plastic neutral school, school enterprise challenge, global exchange programme, happy fridge',
  },
  '/contact': {
    title: 'Contact DLF Schools | Sahibabad and Greater Noida',
    description:
      'Contact DLF Public School, Sahibabad and DLF World School, Greater Noida for admissions, curriculum and campus queries. Phones, emails, addresses.',
    keywords:
      'contact dlf schools, dlf public school contact, dlf world school contact, dlf school address, dlf admission phone number',
  },
  '/admission-enquiry': {
    title: 'Online Admission Enquiry 2026-27 | DLF Schools',
    description:
      "Start your child's journey with DLF. Fill the online admission enquiry for DLF Public School Sahibabad or DLF World School Greater Noida.",
    keywords:
      'dlf admission enquiry, online admission form, school admission 2026-27, dlf school admissions, apply dlf school',
  },
  '/mandatory-disclosures': {
    title: 'CBSE Mandatory Public Disclosures | DLF Schools',
    description:
      'Access CBSE mandatory public disclosures, statutory documents, regulatory certificates and trust registration details for DLF Schools.',
    keywords:
      'cbse mandatory disclosure, school public disclosure, school affiliation documents, dlf school certificates, statutory documents',
  },
  '/alumni': {
    title: 'Alumni Network | DLF Schools',
    description:
      'Connect with the DLF alumni community of Delfites worldwide. Reach the Alumni Secretariat for mentorship, reunions and network updates.',
    keywords:
      'dlf alumni, alumni network, delfites, school alumni association, dlf public school alumni, dlf world school alumni',
  },
  '/counselling': {
    title: 'Best Counselling and Wellness at DLF School',
    description:
      'Student counselling, emotional wellness and career navigation resources at DLF Schools. Reach the counselling desk for guidance and support.',
    keywords:
      'school counselling, student wellness, emotional wellbeing, career counselling for students, dlf counselling, school counsellor',
  },
  '/news': {
    title: 'School in News and Media Room | DLF Schools',
    description:
      'Press releases, newspaper coverage and institutional accolades of DLF Public School and DLF World School, together in one media room.',
    keywords:
      'dlf school news, school in news, press releases, media coverage, school achievements news, dlf Public School news',
  },
  '/careers': {
    title: 'Careers at DLF Schools | Teaching Jobs in NCR',
    description:
      'Explore careers and teaching jobs at DLF Public School Sahibabad and DLF World School Greater Noida. Join a thinking school with a soul.',
    keywords:
      'dlf careers, teaching jobs ghaziabad, teaching jobs greater noida, school jobs delhi ncr, teacher vacancy, school careers',
  },
  '/useful-links': {
    title: 'Useful Links & School Portals | DLF School',
    description:
      'Quick links for DLF families and staff: alumni network, careers, mandatory disclosures, admissions and campus resources in one place.',
    keywords:
      'dlf useful links, school quick links, dlf parent resources, dlf school portals, school information links',
  },
}

export const dlpsRouteMetadata = {
  '/school/dlf-sahibabad': {
    title: 'Best Schools in Ghaziabad | DLF Public School',
    description:
      'DLF Public School, among the best schools in Ghaziabad, offers a CBSE curriculum and modern facilities for students from Pre-Nursery to Class XII.',
    keywords:
      'best schools in ghaziabad, schools in ghaziabad, top schools in ghaziabad, best schools of ghaziabad, schools in rajendra nagar ghaziabad, best school of ghaziabad',
  },
  '/school/dlf-sahibabad/campus': {
    title: 'Our Campus | DLF Public School Sahibabad',
    description:
      'Tour the DLF Public School campus in Sahibabad, Ghaziabad: inspiring learning spaces, facilities and a visual portfolio of school life.',
    keywords:
      'dlf public school campus, school campus sahibabad, school infrastructure ghaziabad, campus tour, school facilities',
  },
  '/school/dlf-sahibabad/leadership': {
    title: 'Leadership and Faculty | DLF Public School Sahibabad',
    description:
      'Meet the leadership of DLF Public School, Sahibabad and the faculty behind it, backed by 160 hours of teacher training every year.',
    keywords:
      'dlf public school leadership, school principal Sahibabad, faculty excellence, teacher training, school faculty ghaziabad',
  },
  '/school/dlf-sahibabad/admissions': {
    title: 'Admission in Ghaziabad Schools | Enquire Now',
    description:
      "Looking for admission in Ghaziabad schools? Fill DLF Public School's enquiry form to secure your child's future with top-quality CBSE education.",
    keywords: 'admission in ghaziabad schools',
  },
  '/school/dlf-sahibabad/curriculum': {
    title: 'CBSE Curriculum | DLF Public School Sahibabad',
    description:
      'CBSE-affiliated curriculum at DLF Public School, Sahibabad, with clear academic progression and a strong skill core for every stage.',
    keywords:
      'cbse curriculum, dlf public school curriculum, cbse school, academic progression, skill based learning',
  },
  '/school/dlf-sahibabad/curriculum/cambridge': {
    title: 'Cambridge Pathway | DLF Public School Sahibabad',
    description:
      'DLF Public School, Sahibabad offers the Cambridge Pathway, an internationally recognised curriculum for future-ready global leaders.',
    keywords:
      'cambridge curriculum, cambridge pathway school, cambridge school ghaziabad, international curriculum, cambridge international',
  },
  '/school/dlf-sahibabad/curriculum/academic-results': {
    title: 'Academic Results | DLF Public School Sahibabad',
    description:
      'See the board exam toppers and results of DLF Public School, Sahibabad, a record of consistent academic excellence year after year.',
    keywords:
      'dlf public school results, cbse board results, board toppers, academic results ghaziabad, school toppers, class 10 and 12 results',
  },
  '/school/dlf-sahibabad/holistic-learning': {
    title: 'Student Life | DLF Public School Sahibabad',
    description:
      'Performing arts, sports and scholastic inquiry at DLF Public School, Sahibabad shape confident, well-rounded students beyond the classroom.',
    keywords:
      'student life, holistic learning, performing arts school, school sports, co-curricular activities, dlf public school sahibabad',
  },
  '/school/dlf-sahibabad/holistic-learning/performing-arts': {
    title: 'Performing Arts | DLF Public School Sahibabad',
    description:
      'Dance, music, theatre and stagecraft at DLF Public School, Sahibabad help students build confidence, creativity and artistic expression.',
    keywords:
      'performing arts school, dance and music classes, school theatre, stagecraft, arts education, dlf public school sahibabad',
  },
  '/school/dlf-sahibabad/holistic-learning/sports-development': {
    title: 'Sports Development | DLF Public School Sahibabad',
    description:
      'Athletic facilities and structured sports training at DLF Public School, Sahibabad build stamina, teamwork and champions on and off the field.',
    keywords:
      'school sports, sports development, athletic facilities, sports school ghaziabad, school sports training',
  },
  '/school/dlf-sahibabad/holistic-learning/visual-arts': {
    title: 'Visual Arts and Design Studio | DLF Public School',
    description:
      'Visual arts, clay modelling and a design studio at DLF Public School, Sahibabad give students room to create, experiment and express ideas.',
    keywords:
      'visual arts school, clay modelling, design studio, art education, school art programme',
  },
  '/school/dlf-sahibabad/holistic-learning/scholastic': {
    title: 'Labs and Library | DLF Public School Sahibabad',
    description:
      'Scholastic learning spaces, labs and a library at DLF Public School, Sahibabad support inquiry, research and a love of reading.',
    keywords:
      'school labs, school library, scholastic learning, science labs, learning spaces',
  },
  '/school/dlf-sahibabad/holistic-learning/school-excursions': {
    title: 'School Excursions | DLF Public School Sahibabad',
    description:
      'Experiential excursions and learning journeys from DLF Public School, Sahibabad take students beyond classrooms into real-world discovery.',
    keywords:
      'school excursions, school trips, educational tours, experiential learning journeys',
  },
  '/school/dlf-sahibabad/holistic-learning/student-achievements': {
    title: 'Student Achievements | DLF Public School Sahibabad',
    description:
      'Celebrate the Delfite trailblazers of DLF Public School, Sahibabad: sports podiums, scholastic wins and national and global recognition.',
    keywords:
      'student achievements, delfite trailblazers, school sports medals, student awards, dlf public school achievements',
  },
  '/school/dlf-sahibabad/virtual-tour': {
    title: 'Virtual Tour | DLF Public School Sahibabad',
    description:
      'Take a virtual tour of DLF Public School, Sahibabad, Ghaziabad and explore the campus and facilities from home before you visit.',
    keywords:
      'school virtual tour, dlf public school virtual tour, campus tour online, school tour ghaziabad, 360 campus tour',
  },
  '/school/dlf-sahibabad/useful-links': {
    title: 'Useful Links | DLF Public School Sahibabad',
    description:
      'Quick access for DLF Public School families: Edunext parent and student portal, Office 365 email login, assessments and school resources.',
    keywords:
      'edunext parent portal, student portal login, school email login, dlf public school links, parent resources',
  },
  '/school/dlf-sahibabad/blogs': {
    title: 'Blogs and Insights | DLF Public School Sahibabad',
    description:
      'Read parenting, admissions and school life insights on the DLF Public School blog, a trusted destination for quality educational content.',
    keywords:
      'dlf public school blog, school blog, parenting tips, admission guidance, education insights, ghaziabad school',
  },
  '/school/dlf-sahibabad/contact': {
    title: 'Contact DLF Public School | Sahibabad, Ghaziabad',
    description:
      'Contact DLF Public School, Sector-II, Rajendra Nagar, Sahibabad. Call +91-8130971400 or email contactus@dlps.co.in for admissions.',
    keywords:
      'dlf public school contact, dlf public school address, sahibabad school phone, contactus@dlps.co.in, rajendra nagar school',
  },
  '/school/dlf-sahibabad/knowledge-centre': {
    title: 'Knowledge Centre | DLF Public School Sahibabad',
    description:
      'Explore parent guides, learning methods, child development, career guidance, board exam tips, and educational resources at DLF Public School.',
    keywords:
      'dlf public school knowledge centre, parent guides, learning methods, board exam preparation, child development, dlps',
  },
}

export const dlwsRouteMetadata = {
  '/school/dlf-greater-noida': {
    title: 'Best School in Greater Noida | CBSE Schools in Noida | DLWS',
    description:
      'Explore DLF World School, the best school in Greater Noida for academic excellence, holistic learning, and future-ready education for your child.',
    keywords:
      'best school in greater noida, best school in noida, best schools in greater noida, greater noida best school, best school in greater noida west, school in greater noida, good schools in greater noida, top cbse schools in noida',
  },
  '/school/dlf-greater-noida/campus': {
    title: 'Our Campus | DLF World School Greater Noida',
    description:
      'Explore the 5-acre eco-campus of DLF World School, Greater Noida, built for design thinking, creativity and future-ready learning.',
    keywords:
      'dlf world school campus, eco campus school, school campus greater noida, school infrastructure, campus tour',
  },
  '/school/dlf-greater-noida/leadership': {
    title: 'Leadership and Faculty | DLF World School',
    description:
      'Meet the leadership and mentors of DLF World School, Greater Noida, supported by 160 hours of teacher training every year.',
    keywords:
      'dlf world school leadership, school principal greater noida, faculty excellence, teacher training, school mentors',
  },
  '/school/dlf-greater-noida/admissions': {
    title: 'School Admission in Noida – Darbari Lal Foundation World School',
    description:
      'Explore school admission in Noida at Darbari Lal Foundation World School—where quality education meets innovation and all-round development.',
    keywords: 'school admission in noida, schools in greater noida with fee structure',
  },
  '/school/dlf-greater-noida/curriculum': {
    title: 'Curriculum | DLF World School Greater Noida',
    description:
      'Explore the DLF World School curriculum with THOTS cognitive labs, design thinking and robotics for every stage of learning.',
    keywords:
      'dlf world school curriculum, thots cognitive labs, design thinking, robotics school, school curriculum greater noida',
  },
  '/school/dlf-greater-noida/curriculum/academic-results': {
    title: 'Academic Results | DLF World School Greater Noida',
    description:
      'See the board exam toppers and results of DLF World School, Greater Noida, a record of consistent academic excellence year after year.',
    keywords:
      'dlf world school results, board results, board toppers, academic results greater noida',
  },
  '/school/dlf-greater-noida/holistic-learning': {
    title: 'Student Life | DLF World School Greater Noida',
    description:
      'Arts, sports and leadership programmes at DLF World School, Greater Noida nurture creative, confident and future-ready students.',
    keywords:
      'student life, holistic learning, school sports, leadership programmes, co-curricular activities, dlf world school',
  },
  '/school/dlf-greater-noida/holistic-learning/performing-arts': {
    title: 'Performing Arts | DLF World School Greater Noida',
    description:
      'Dance, music, theatre and stagecraft at DLF World School, Greater Noida help students build confidence, creativity and expression.',
    keywords:
      'performing arts school, dance and music classes, school theatre, stagecraft, arts education',
  },
  '/school/dlf-greater-noida/holistic-learning/sports-development': {
    title: 'Sports Development | DLF World School Greater Noida',
    description:
      'Athletic facilities and structured sports training at DLF World School, Greater Noida build stamina, teamwork and champions.',
    keywords:
      'school sports, sports development, athletic facilities, sports school greater noida, school sports training',
  },
  '/school/dlf-greater-noida/holistic-learning/visual-arts': {
    title: 'Visual Arts and Design Studio | DLF World School',
    description:
      'Visual arts, clay modelling and a design studio at DLF World School, Greater Noida give students room to create and experiment.',
    keywords:
      'visual arts school, clay modelling, design studio, art education, school art programme',
  },
  '/school/dlf-greater-noida/holistic-learning/scholastic': {
    title: 'Labs and Library | DLF World School Greater Noida',
    description:
      'Scholastic learning spaces, labs and a library at DLF World School, Greater Noida support inquiry, research and a love of reading.',
    keywords:
      'school labs, school library, scholastic learning, science labs, learning spaces',
  },
  '/school/dlf-greater-noida/holistic-learning/school-excursions': {
    title: 'School Excursions | DLF World School Greater Noida',
    description:
      'Experiential excursions and learning journeys from DLF World School, Greater Noida take students beyond classrooms into discovery.',
    keywords:
      'school excursions, school trips, educational tours, experiential learning journeys',
  },
  '/school/dlf-greater-noida/holistic-learning/student-achievements': {
    title: 'Student Achievements | DLF World School Greater Noida',
    description:
      'Celebrate the Delfite trailblazers of DLF World School, Greater Noida: sports podiums, scholastic wins and national and global recognition.',
    keywords:
      'student achievements, delfite trailblazers, school sports medals, student awards, dlf world school achievements',
  },
  '/school/dlf-greater-noida/virtual-tour': {
    title: 'Virtual Tour | DLF World School Greater Noida',
    description:
      'Take a virtual tour of DLF World School, Greater Noida and explore the eco-campus and facilities from home before you visit.',
    keywords:
      'school virtual tour, dlf world school virtual tour, campus tour online, school tour greater noida, 360 campus tour',
  },
  '/school/dlf-greater-noida/useful-links': {
    title: 'Useful Links | DLF World School Greater Noida',
    description:
      'Quick access for DLF World School families: Edunext parent and student login, Office 365 email login, assessments and school resources.',
    keywords:
      'edunext parent login, student portal login, school email login, dlf world school links, parent resources',
  },
  '/school/dlf-greater-noida/blogs': {
    title: 'Blogs and Insights | DLF World School | Greater Noida',
    description:
      'Read parenting, admissions and school life insights from DLF World School, Greater Noida on learning, growth and student success.',
    keywords:
      'dlf world school blog, school blog, parenting tips, admission guidance, education insights, greater noida school',
  },
  '/school/dlf-greater-noida/contact': {
    title: 'Contact DLF World School | Greater Noida',
    description:
      'Contact DLF World School, HS-31, Sector Zeta-1, Greater Noida. Call +91 9910966700 or email contact@dlws.edu.in for admissions.',
    keywords:
      'dlf world school contact, dlf world school address, greater noida school phone number, contact@dlws.edu.in, zeta-1 school',
  },
  '/school/dlf-greater-noida/knowledge-centre': {
    title: 'Knowledge Centre | DLF World School Greater Noida',
    description:
      'Explore parent guides, admission guides, learning methods, child development, career guidance, and student success stories at DLF World School.',
    keywords:
      'dlf world school knowledge centre, greater noida parent guides, admission guides, board exam tips, dlws',
  },
}

/**
 * Resolves route SEO metadata cleanly across Master, DLPS, and DLWS portals.
 */
export function resolveRouteMetadata(pathname, knowledgeCentreTopicMeta = null) {
  const cleanPath = pathname.replace(/\/+$/, '') || '/'

  if (cleanPath.startsWith('/school/')) {
    return resolveSchoolRouteMetadata(cleanPath, knowledgeCentreTopicMeta)
  }

  if (masterRouteMetadata[cleanPath]) {
    return masterRouteMetadata[cleanPath]
  }

  if (cleanPath.startsWith('/pedagogy/')) {
    return masterRouteMetadata['/pedagogy']
  }

  return null
}

/**
 * Resolves school branch SEO metadata for exact and sub-route paths.
 * Returns null for non-school routes.
 */
export function resolveSchoolRouteMetadata(pathname, knowledgeCentreTopicMeta = null) {
  const cleanPath = pathname.replace(/\/+$/, '') || '/'
  if (!cleanPath.startsWith('/school/')) return null

  if (knowledgeCentreTopicMeta) {
    return knowledgeCentreTopicMeta
  }

  const allSchoolMeta = { ...dlpsRouteMetadata, ...dlwsRouteMetadata }
  if (allSchoolMeta[cleanPath]) {
    return allSchoolMeta[cleanPath]
  }

  // Fallback for school sub-routes such as /curriculum/cbse, /holistic-learning/:id, /blogs/:slug
  if (cleanPath.startsWith('/school/dlf-sahibabad/curriculum')) {
    return dlpsRouteMetadata['/school/dlf-sahibabad/curriculum']
  }
  if (cleanPath.startsWith('/school/dlf-sahibabad/holistic-learning')) {
    return dlpsRouteMetadata['/school/dlf-sahibabad/holistic-learning']
  }
  if (cleanPath.startsWith('/school/dlf-sahibabad/blogs/')) {
    const slug = cleanPath.slice('/school/dlf-sahibabad/blogs/'.length)
    const blog = getBlogBySlug('dlf-sahibabad', slug)
    const listingMeta = dlpsRouteMetadata['/school/dlf-sahibabad/blogs']
    if (blog && (blog.metaTitle || blog.metaDescription || blog.metaKeywords)) {
      return {
        title: blog.metaTitle || blog.title || listingMeta.title,
        description: blog.metaDescription || blog.excerpt || listingMeta.description,
        keywords: blog.metaKeywords || listingMeta.keywords,
      }
    }
    return listingMeta
  }
  if (cleanPath.startsWith('/school/dlf-sahibabad')) {
    return dlpsRouteMetadata['/school/dlf-sahibabad']
  }

  if (cleanPath.startsWith('/school/dlf-greater-noida/curriculum')) {
    return dlwsRouteMetadata['/school/dlf-greater-noida/curriculum']
  }
  if (cleanPath.startsWith('/school/dlf-greater-noida/holistic-learning')) {
    return dlwsRouteMetadata['/school/dlf-greater-noida/holistic-learning']
  }
  if (cleanPath.startsWith('/school/dlf-greater-noida/blogs/')) {
    const slug = cleanPath.slice('/school/dlf-greater-noida/blogs/'.length)
    const blog = getBlogBySlug('dlf-greater-noida', slug)
    const listingMeta = dlwsRouteMetadata['/school/dlf-greater-noida/blogs']
    if (blog && (blog.metaTitle || blog.metaDescription || blog.metaKeywords)) {
      return {
        title: blog.metaTitle || blog.title || listingMeta.title,
        description: blog.metaDescription || blog.excerpt || listingMeta.description,
        keywords: blog.metaKeywords || listingMeta.keywords,
      }
    }
    return listingMeta
  }
  if (cleanPath.startsWith('/school/dlf-greater-noida')) {
    return dlwsRouteMetadata['/school/dlf-greater-noida']
  }

  return null
}
