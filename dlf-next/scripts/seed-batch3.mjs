/**
 * Non-destructive Batch 3 MongoDB seed script.
 * Only populates MISSING nested keys inside `schools.data` and `globalsections(siteSettings)`.
 * Never overwrites existing admin edits!
 *
 * Run: node dlf-next/scripts/seed-batch3.mjs
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import mongoose from 'mongoose'

import { dlpsBoardResults2026 } from '../src/data/schools/dlps/academicResultsData.js'
import { dlwsBoardResults2026 } from '../src/data/schools/dlws/academicResultsData.js'
import {
  dlpsAdmissionDocuments,
  defaultDLPSFeeNotes,
  dlpsSponsoredScholarships,
  dlpsConcessionsList,
} from '../src/data/schools/dlps/admissionsData.js'
import {
  dlwsAdmissionDocuments,
  defaultDLWSFeeNotes,
} from '../src/data/schools/dlws/admissionsData.js'
import {
  dlpsCurriculumStats,
  kaushalBodhDomains,
  kaushalVikasCourses,
  cbseStreamsData,
  cambridgeStages,
} from '../src/data/schools/dlps/curriculumData.js'
import { dlwsCurriculumStats } from '../src/data/schools/dlws/curriculumData.js'
import {
  dlpsHolisticEthos,
  dlpsSubsectionFeatures,
  dlpsSubsectionPhotos,
  dlpsCategoryThumbnails,
  dlpsAchievementsList,
} from '../src/data/schools/dlps/holisticData.js'
import {
  dlwsHolisticEthos,
  dlwsSubsectionFeatures,
  dlwsSubsectionPhotos,
  dlwsCategoryThumbnails,
  dlwsAchievementsList,
} from '../src/data/schools/dlws/holisticData.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const envPath = path.join(__dirname, '..', '.env.local')

function loadEnvLocal() {
  if (!fs.existsSync(envPath)) return
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIdx = trimmed.indexOf('=')
    if (eqIdx === -1) continue
    const key = trimmed.slice(0, eqIdx).trim()
    let val = trimmed.slice(eqIdx + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (!process.env[key]) process.env[key] = val
  }
}

loadEnvLocal()

const uri = process.env.MONGODB_URI
if (!uri) {
  console.error('MONGODB_URI is not set in dlf-next/.env.local')
  process.exit(1)
}

const SchoolSchema = new mongoose.Schema(
  {
    schoolId: { type: String, required: true, unique: true },
    name: { type: String },
    data: { type: mongoose.Schema.Types.Mixed, required: true },
    updatedBy: { type: String },
  },
  { timestamps: true }
)

const GlobalSectionSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    data: { type: mongoose.Schema.Types.Mixed, required: true },
    updatedBy: { type: String },
  },
  { timestamps: true }
)

const School = mongoose.models.School || mongoose.model('School', SchoolSchema)
const GlobalSection =
  mongoose.models.GlobalSection || mongoose.model('GlobalSection', GlobalSectionSchema)

function isEmptyValue(val) {
  if (val === undefined || val === null) return true
  if (Array.isArray(val)) return val.length === 0
  if (typeof val === 'object') return Object.keys(val).length === 0
  return false
}

const SEED_MAP = {
  'dlf-sahibabad': {
    boardResults: dlpsBoardResults2026,
    admissionsDetails: {
      registrationUrl: 'https://dlps.edunexttechnologies.com/mvc/std/DynamicEnquiryForm',
      documents: dlpsAdmissionDocuments,
      feeNotes: defaultDLPSFeeNotes,
      scholarships: dlpsSponsoredScholarships,
      concessions: dlpsConcessionsList,
    },
    curriculumDetails: {
      stats: dlpsCurriculumStats,
      kaushalBodhDomains,
      kaushalVikasCourses,
      cbseStreamsData,
      cambridgeStages,
    },
    holisticDetails: {
      ethos: dlpsHolisticEthos,
      subsectionFeatures: dlpsSubsectionFeatures,
      subsectionPhotos: dlpsSubsectionPhotos,
      categoryThumbnails: dlpsCategoryThumbnails,
      achievementsList: dlpsAchievementsList,
    },
    contactInfo: {
      email: 'contactus@dlps.co.in',
      phone: '+91-120-2625202',
      whatsapp: '',
      address: 'Sector 2, Rajender Nagar, Sahibabad, Ghaziabad, UP 201005',
      mapUrl: '',
      registrationUrl: 'https://dlps.edunexttechnologies.com/mvc/std/DynamicEnquiryForm',
      facebook: '',
      instagram: '',
      youtube: '',
      linkedin: '',
      twitter: '',
    },
  },
  'dlf-greater-noida': {
    boardResults: dlwsBoardResults2026,
    admissionsDetails: {
      registrationUrl: 'https://dlws.edunexttechnologies.com/mvc/std/DynamicEnquiryForm',
      documents: dlwsAdmissionDocuments,
      feeNotes: defaultDLWSFeeNotes,
    },
    curriculumDetails: {
      stats: dlwsCurriculumStats,
    },
    holisticDetails: {
      ethos: dlwsHolisticEthos,
      subsectionFeatures: dlwsSubsectionFeatures,
      subsectionPhotos: dlwsSubsectionPhotos,
      categoryThumbnails: dlwsCategoryThumbnails,
      achievementsList: dlwsAchievementsList,
    },
    contactInfo: {
      email: 'admissions@dlws.edu.in',
      phone: '+91-9871034444',
      whatsapp: '',
      address: 'Sector Zeta-1, Greater Noida, Uttar Pradesh',
      mapUrl: '',
      registrationUrl: 'https://dlws.edunexttechnologies.com/mvc/std/DynamicEnquiryForm',
      facebook: '',
      instagram: '',
      youtube: '',
      linkedin: '',
      twitter: '',
    },
  },
}

const DEFAULT_MASTER_SETTINGS = {
  email: 'info@dlfoundation.co.in',
  phone: '+91-120-2625202',
  address: 'Sector 2, Rajender Nagar, Sahibabad, Ghaziabad, UP 201005',
  announcementEnabled: false,
  announcementText: '',
  announcementLink: '',
  facebook: '',
  instagram: '',
  youtube: '',
  linkedin: '',
  twitter: '',
}

async function main() {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 })
  console.log('Connected to MongoDB for non-destructive Batch 3 seed.')

  for (const [schoolId, defaults] of Object.entries(SEED_MAP)) {
    const doc = await School.findOne({ schoolId })
    if (!doc) {
      console.log(`[SKIP] School document '${schoolId}' not found.`)
      continue
    }

    const currentData = doc.data && typeof doc.data === 'object' ? { ...doc.data } : {}
    const addedKeys = []

    for (const [key, seedValue] of Object.entries(defaults)) {
      if (isEmptyValue(currentData[key])) {
        currentData[key] = seedValue
        addedKeys.push(key)
      }
    }

    if (addedKeys.length > 0) {
      doc.data = currentData
      doc.markModified('data')
      doc.updatedBy = 'seed-batch3'
      await doc.save()
      console.log(`[SEEDED] ${schoolId}: added missing keys -> ${addedKeys.join(', ')}`)
    } else {
      console.log(`[UNCHANGED] ${schoolId}: all Batch 3 keys already populated.`)
    }
  }

  const existingSiteSettings = await GlobalSection.findOne({ key: 'siteSettings' })
  if (!existingSiteSettings) {
    await GlobalSection.create({
      key: 'siteSettings',
      data: DEFAULT_MASTER_SETTINGS,
      updatedBy: 'seed-batch3',
    })
    console.log('[SEEDED] globalsections.siteSettings created with defaults.')
  } else {
    console.log('[UNCHANGED] globalsections.siteSettings already exists.')
  }

  await mongoose.disconnect()
  console.log('Done.')
}

main().catch(async (err) => {
  console.error('Seed failed:', err)
  try {
    await mongoose.disconnect()
  } catch {
    // ignore
  }
  process.exit(1)
})
