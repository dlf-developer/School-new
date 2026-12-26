'use client'

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react'
import { schoolsData as defaultSchools, globalData as defaultGlobal } from '../../data/siteData'

export const SiteDataContext = createContext(null)

function formatHttpError(res, fallbackMessage, body) {
  if (res.status === 401) {
    return 'Your session expired. Please sign in again in another tab before retrying so your edits are not lost.'
  }
  if (res.status === 403) {
    return body?.error || 'You do not have permission to modify this section.'
  }
  return body?.error || fallbackMessage
}

export function SiteDataProvider({ children }) {
  const [globalData, setGlobalData] = useState(defaultGlobal)
  const [schools, setSchools] = useState(defaultSchools)
  const [isLoading, setIsLoading] = useState(true)
  const [hasFetched, setHasFetched] = useState(false)
  const [loadError, setLoadError] = useState(null)
  const [dirtySections, setDirtySections] = useState({})
  const [lastSavedMap, setLastSavedMap] = useState({})
  const inFlightRef = useRef(new Set())

  const fetchData = useCallback(async (signal) => {
    try {
      setIsLoading(true)
      setLoadError(null)
      const [secRes, schRes] = await Promise.all([
        fetch('/api/sections', { cache: 'no-store', signal }),
        fetch('/api/schools', { cache: 'no-store', signal }),
      ])

      if (!secRes.ok || !schRes.ok) {
        const failed = !secRes.ok ? 'global sections' : 'branch schools'
        throw new Error(`Failed to load live ${failed} from database.`)
      }

      const [secJson, schJson] = await Promise.all([secRes.json(), schRes.json()])
      if (secJson?.data) {
        setGlobalData((prev) => ({ ...prev, ...secJson.data }))
      }
      if (schJson?.data) {
        setSchools((prev) => ({ ...prev, ...schJson.data }))
      }
      setHasFetched(true)
    } catch (err) {
      if (err?.name === 'AbortError') return
      console.error('Admin SiteDataProvider fetch error:', err)
      setLoadError(err.message || 'Unable to connect to MongoDB.')
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    fetchData(controller.signal)
    return () => controller.abort()
  }, [fetchData])

  const setSectionDirty = useCallback((sectionKey, isDirty) => {
    setDirtySections((prev) => {
      const currentlyDirty = Boolean(prev[sectionKey])
      if (currentlyDirty === Boolean(isDirty)) return prev
      const next = { ...prev }
      if (isDirty) {
        next[sectionKey] = true
      } else {
        delete next[sectionKey]
      }
      return next
    })
  }, [])

  const hasUnsavedChanges = useMemo(
    () => Object.keys(dirtySections).length > 0,
    [dirtySections]
  )

  const recordSaved = useCallback((key) => {
    const now = new Date()
    setLastSavedMap((prev) => ({ ...prev, [key]: now }))
    return now
  }, [])

  const saveGlobalSection = useCallback(
    async (sectionKey, data) => {
      if (loadError && !hasFetched) {
        throw new Error(
          'Live database content failed to load. Retry the connection before saving to avoid overwriting stored data.'
        )
      }
      const lockKey = `global:${sectionKey}`
      if (inFlightRef.current.has(lockKey)) {
        throw new Error('A save is already in progress for this section.')
      }
      inFlightRef.current.add(lockKey)

      try {
        const res = await fetch(`/api/sections/${sectionKey}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data }),
        })
        const result = await res.json().catch(() => ({}))
        if (!res.ok) {
          throw new Error(
            formatHttpError(res, `Failed to save '${sectionKey}' to database.`, result)
          )
        }
        const savedData = result?.data !== undefined ? result.data : data
        setGlobalData((prev) => ({ ...prev, [sectionKey]: savedData }))
        const savedAt = recordSaved(lockKey)
        return { ...result, data: savedData, savedAt }
      } finally {
        inFlightRef.current.delete(lockKey)
      }
    },
    [hasFetched, loadError, recordSaved]
  )

  const saveSchoolFull = useCallback(
    async (schoolId, fullSchoolData) => {
      if (loadError && !hasFetched) {
        throw new Error(
          'Live database content failed to load. Retry the connection before saving to avoid overwriting stored data.'
        )
      }
      const lockKey = `school:${schoolId}`
      if (inFlightRef.current.has(lockKey)) {
        throw new Error('A save is already in progress for this school.')
      }
      inFlightRef.current.add(lockKey)

      try {
        const res = await fetch(`/api/schools/${schoolId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: fullSchoolData }),
        })
        const result = await res.json().catch(() => ({}))
        if (!res.ok) {
          throw new Error(
            formatHttpError(res, `Failed to save '${schoolId}' to database.`, result)
          )
        }
        const savedData = result?.data !== undefined ? result.data : fullSchoolData
        setSchools((prev) => ({ ...prev, [schoolId]: savedData }))
        const savedAt = recordSaved(lockKey)
        return { ...result, data: savedData, savedAt }
      } finally {
        inFlightRef.current.delete(lockKey)
      }
    },
    [hasFetched, loadError, recordSaved]
  )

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
      if (defaultData === undefined) {
        throw new Error(`No default data found for section '${sectionKey}'.`)
      }
      return saveGlobalSection(sectionKey, JSON.parse(JSON.stringify(defaultData)))
    },
    [saveGlobalSection]
  )

  const resetSchoolFull = useCallback(
    async (schoolId) => {
      const defaultSchool = defaultSchools[schoolId]
      if (!defaultSchool) {
        throw new Error(`No default data found for school '${schoolId}'.`)
      }
      return saveSchoolFull(schoolId, JSON.parse(JSON.stringify(defaultSchool)))
    },
    [saveSchoolFull]
  )

  const resetSchoolSection = useCallback(
    async (schoolId, sectionKey) => {
      const defaultSchool = defaultSchools[schoolId]
      if (!defaultSchool || defaultSchool[sectionKey] === undefined) {
        throw new Error(`No default data found for '${schoolId}.${sectionKey}'.`)
      }
      return saveSchoolSection(
        schoolId,
        sectionKey,
        JSON.parse(JSON.stringify(defaultSchool[sectionKey]))
      )
    },
    [saveSchoolSection]
  )

  const refresh = useCallback(() => fetchData(), [fetchData])

  const value = useMemo(
    () => ({
      global: globalData,
      globalData,
      schools,
      isLoading,
      hasFetched,
      error: loadError,
      loadError,
      dirtySections,
      hasUnsavedChanges,
      lastSavedMap,
      setSectionDirty,
      refresh,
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
    }),
    [
      globalData,
      schools,
      isLoading,
      hasFetched,
      loadError,
      dirtySections,
      hasUnsavedChanges,
      lastSavedMap,
      setSectionDirty,
      refresh,
      saveGlobalSection,
      saveSchoolSection,
      saveSchoolFull,
      resetGlobalSection,
      resetSchoolSection,
      resetSchoolFull,
    ]
  )

  return <SiteDataContext.Provider value={value}>{children}</SiteDataContext.Provider>
}

export function useSiteDataContext() {
  return useContext(SiteDataContext)
}
