import { Navigate } from 'react-router'
import { useMissionStore } from '../store/useMissionStore'

export function RoleIndexRedirect() {
  const role = useMissionStore((state) => state.role)

  if (role === 'monitor') {
    return <Navigate to="/ops/monitor" replace />
  }

  if (role === 'technician') {
    return <Navigate to="/ops/bridge" replace />
  }

  return <Navigate to="/" replace />
}

