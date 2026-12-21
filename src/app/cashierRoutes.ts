import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { RequireCashierRoute } from '@/app/cashierGuard'
import { CashierLayout } from '@/layouts/cashier/CashierLayout'

const CashierDashboard = lazy(() => import('@/pages/cashier/CashierDashboard'))
const CashierSalesHistory = lazy(() => import('@/pages/cashier/CashierSalesHistory'))
const CashierProfile = lazy(() => import('@/pages/cashier/CashierProfile'))

export const cashierRoutes: RouteObject[] = [
  {
    path: '/cashier',
    Component: RequireCashierRoute,
    children: [
      {
        Component: CashierLayout,
        children: [
          { index: true, Component: CashierDashboard },
          { path: 'sales', Component: CashierSalesHistory },
          { path: 'profile', Component: CashierProfile },
        ],
      },
    ],
  },
]
