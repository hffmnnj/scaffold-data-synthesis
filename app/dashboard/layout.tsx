import { Sidebar } from '@/components/layout/sidebar'
import { Header } from '@/components/layout/header'
import { Content } from '@/components/layout/content'
import { ToastProvider } from '@/components/ui/toast'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <ToastProvider>
      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex flex-1 flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto">
            <Content>{children}</Content>
          </main>
        </div>
      </div>
    </ToastProvider>
  )
}
