'use client'

import React, { useEffect, useState, useCallback } from 'react'
import NextLink from 'next/link'
import {
  usePathname,
  useRouter,
  useParams as useNextParams,
  useSearchParams as useNextSearchParams,
} from 'next/navigation'
import { getActivePortal, resolveCanonicalPortalUrl } from '@/utils/portalDomain'

function resolvePortalHref(destination) {
  if (!destination || typeof destination !== 'string' || !destination.startsWith('/')) {
    return destination
  }
  const activePortal = getActivePortal()
  if (!activePortal) return destination
  const [pathAndSearch, hashPart = ''] = destination.split('#')
  const qIdx = pathAndSearch.indexOf('?')
  const pathPart = qIdx === -1 ? pathAndSearch : pathAndSearch.slice(0, qIdx)
  const searchPart = qIdx === -1 ? '' : pathAndSearch.slice(qIdx)
  const hash = hashPart ? `#${hashPart}` : ''
  return resolveCanonicalPortalUrl(pathPart, searchPart, hash) || destination
}

export function Link({ to, href, children, className, style, onClick, target, rel, ...props }) {
  const rawDestination = href || to || '#'
  const [destination, setDestination] = useState(rawDestination)

  useEffect(() => {
    setDestination(resolvePortalHref(rawDestination))
  }, [rawDestination])

  const isExternal = typeof destination === 'string' && /^https?:\/\//i.test(destination)
  if (isExternal) {
    return (
      <a
        href={destination}
        className={className}
        style={style}
        onClick={onClick}
        target={target}
        rel={rel}
        {...props}
      >
        {children}
      </a>
    )
  }

  return (
    <NextLink
      href={destination}
      className={className}
      style={style}
      onClick={onClick}
      target={target}
      rel={rel}
      {...props}
    >
      {children}
    </NextLink>
  )
}

export function useLocation() {
  const pathname = usePathname() || '/'
  const [resolvedPath, setResolvedPath] = useState(pathname)

  useEffect(() => {
    const host = typeof window !== 'undefined' ? window.location.hostname : ''
    const active = getActivePortal(host)
    if (
      active &&
      active !== 'master' &&
      !pathname.startsWith('/admin') &&
      !pathname.startsWith('/media-vault') &&
      !pathname.startsWith('/school/')
    ) {
      const clean = pathname === '/' ? '' : pathname
      setResolvedPath(`/school/${active}${clean}`)
    } else {
      setResolvedPath(pathname)
    }
  }, [pathname])

  return { pathname: resolvedPath, search: '', hash: '', state: null }
}

export function useParams() {
  const params = useNextParams()
  return params || {}
}

export function useNavigate() {
  const router = useRouter()
  return useCallback(
    (to, options) => {
      if (!to) return
      if (typeof to === 'number') {
        if (to === -1) router.back()
        return
      }
      const target = resolvePortalHref(to)
      if (typeof target === 'string' && /^https?:\/\//i.test(target)) {
        if (options?.replace) window.location.replace(target)
        else window.location.assign(target)
        return
      }
      if (options?.replace) {
        router.replace(target)
      } else {
        router.push(target)
      }
    },
    [router]
  )
}

export function useSearchParams() {
  const searchParams = useNextSearchParams()
  const setSearchParams = () => {}
  return [searchParams || new URLSearchParams(), setSearchParams]
}

export function Navigate({ to, replace }) {
  const router = useRouter()
  useEffect(() => {
    if (replace) router.replace(to)
    else router.push(to)
  }, [router, to, replace])
  return null
}
