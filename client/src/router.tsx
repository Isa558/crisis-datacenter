import { Navigate, createBrowserRouter } from 'react-router'
import { OpsLayout } from './layouts/OpsLayout'
import { BridgePage } from './pages/BridgePage'
import { LobbyPage } from './pages/LobbyPage'
import { MonitorPage } from './pages/MonitorPage'
import { RoleIndexRedirect } from './routes/RoleIndexRedirect'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <LobbyPage />,
  },
  {
    path: '/ops',
    element: <OpsLayout />,
    children: [
      {
        index: true,
        element: <RoleIndexRedirect />,
      },
      {
        path: 'monitor',
        element: <MonitorPage />,
      },
      {
        path: 'bridge',
        element: <BridgePage />,
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
])
