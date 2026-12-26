'use client'

/**
 * useSiteData.js — Next.js Dynamic Backend Data Bridge
 *
 * Inside the Admin Panel, reads/writes go through the shared SiteDataProvider
 * context (single fetch per session, safe non-optimistic saves, dirty tracking).
 * Outside the Admin Panel (public website), keeps standalone fetch behavior.
 */

import { useState, useEffect, useCallback, useContext } from 'react'
import { schoolsData as defaultSchools, globalData as defaultGlobal } from '../data/siteData'
import { SiteDataContext } from '../admin/context/SiteDataContext'

function useStandaloneSiteData(enabled) {
  const [globalData, setGlobalData] = useState(defaultGlobal)
  const [schools, setSchools] = useState(defaultSchools)
  const [isLoading, setIsLoading] = useState(enabled)
  const [error, setError] = useState(null)

  const fetchData = useCallback(async () => {
    if (!enabled) return
    try {
      setIsLoading(true)
      const [secRes, schRes] = await Promise.all([
        fetch('/api/sections', { cache: 'no-store' }),
        fetch('/api/schools', { cache: 'no-store' }),
      ])

      if (secRes.ok) {
        const secJson = await secRes.json()
        if (secJson?.data) {
          setGlobalData((prev) => ({ ...prev, ...secJson.data }))
        }
      }

      if (schRes.ok) {
        const schJson = await schRes.json()
        if (schJson?.data) {
          setSchools((prev) => ({ ...prev, ...schJson.data }))
        }
      }
    } catch (err) {
      console.warn('Could not fetch from backend API, using cached/static data:', err)
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }, [enabled])

  useEffect(() => {
    if (enabled) {
      fetchData()
    }
  }, [enabled, fetchData])

  const saveGlobalSection = useCallback(async (sectionKey, data) => {
    const res = await fetch(`/api/sections/${sectionKey}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data }),
    })
    const result = await res.json().catch(() => ({}))
    if (!res.ok) {
      throw new Error(result.error || 'Failed to save section to database')
    }
    const savedData = result?.data !== undefined ? result.data : data
    setGlobalData((prev) => ({ ...prev, [sectionKey]: savedData }))
    return { ...result, data: savedData }
  }, [])

  const saveSchoolFull = useCallback(async (schoolId, fullSchoolData) => {
    const res = await fetch(`/api/schools/${schoolId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: fullSchoolData }),
    })
    const result = await res.json().catch(() => ({}))
    if (!res.ok) {
      throw new Error(result.error || 'Failed to save school to database')
    }
    const savedData = result?.data !== undefined ? result.data : fullSchoolData
    setSchools((prev) => ({ ...prev, [schoolId]: savedData }))
    return { ...result, data: savedData }
  }, [])

  const saveSchoolSection = useCallback(
    async (schoolId, sectionKey, data) => {
      const currentSchool = schools[schoolId] || defaultSchools[schoolId] || {}
      const updatedSchoolData = { ...currentSchool, [sectionKey]: data }
      return saveSchoolFull(schoolId, updatedSchoolData)
    },
    [saveSchoolFull, schools]
  )

  const resetGlobalSection = useCallback(
    async (sectionKey) => {
      const defaultData = defaultGlobal[sectionKey]
      if (defaultData !== undefined) {
        return saveGlobalSection(sectionKey, JSON.parse(JSON.stringify(defaultData)))
      }
    },
    [saveGlobalSection]
  )

  const resetSchoolFull = useCallback(
    async (schoolId) => {
      const defaultSchool = defaultSchools[schoolId]
      if (defaultSchool) {
        return saveSchoolFull(schoolId, JSON.parse(JSON.stringify(defaultSchool)))
      }
    },
    [saveSchoolFull]
  )

  const resetSchoolSection = useCallback(
    async (schoolId, sectionKey) => {
      const defaultSchool = defaultSchools[schoolId]
      if (defaultSchool && defaultSchool[sectionKey] !== undefined) {
        return saveSchoolSection(
          schoolId,
          sectionKey,
          JSON.parse(JSON.stringify(defaultSchool[sectionKey]))
        )
      }
    },
    [saveSchoolSection]
  )

  return {
    global: globalData,
    globalData,
    schools,
    isLoading,
    hasFetched: !isLoading && !error,
    error,
    loadError: error,
    dirtySections: {},
    hasUnsavedChanges: false,
    lastSavedMap: {},
    setSectionDirty: () => {},
    refresh: fetchData,
    saveGlobalSection,
    saveSchoolSection,
    saveSchoolFull,
    resetGlobalSection,
    resetSchoolSection,
    resetSchoolFull,
    saveGlobal: saveGlobalSection,
    saveSchool: saveSchoolSection,
    resetGlobal: resetGlobalSection,
    resetSchool: resetSchoolSection,
    save: saveGlobalSection,
    reset: resetGlobalSection,
  }
}

export function useSiteData() {
  const ctx = useContext(SiteDataContext)
  const standalone = useStandaloneSiteData(!ctx)
  return ctx || standalone
}
