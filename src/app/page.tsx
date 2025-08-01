'use client'

import { useEffect, useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from '@/hooks/useAuth'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Index } from '@/components/Index'

const queryClient = new QueryClient()

export default function Home() {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    if (typeof document !== 'undefined') {
      document.body.classList.add('antialiased')
    }

    return () => {
      if (typeof document !== 'undefined') {
        document.body.classList.remove('antialiased')
      }
    }
  }, [])

  if (!mounted) {
    return null
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Index />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}