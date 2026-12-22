import React from 'react'
import { Link } from 'react-router-dom'
import { getCrossPortalHref } from '../utils/portalDomain'

/**
 * Renders a normal React Router Link within the current portal origin, or an anchor tag
 * when switching from a standalone school domain (e.g. dlps.co.in) to another portal.
 */
export default function PortalLink({
  portal = 'master',
  subPath = '',
  to,
  children,
  ...props
}) {
  const externalHref = getCrossPortalHref(portal, subPath)
  if (externalHref) {
    return (
      <a href={externalHref} {...props}>
        {children}
      </a>
    )
  }
  return (
    <Link to={to} {...props}>
      {children}
    </Link>
  )
}
