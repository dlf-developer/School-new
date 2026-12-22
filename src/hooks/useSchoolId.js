import { useParams } from 'react-router-dom'
import { getDomainSchoolId } from '../utils/portalDomain'

/**
 * Returns the route schoolId parameter, falling back to the domain's bound school portal.
 */
export function useSchoolId() {
  const { schoolId } = useParams()
  return schoolId || getDomainSchoolId()
}
