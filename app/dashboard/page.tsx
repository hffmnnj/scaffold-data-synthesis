import Link from 'next/link'
import { Plug, Database, Sparkles } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

const stats = [
  {
    title: 'Providers Connected',
    value: '0',
    icon: Plug,
    description: 'Cloud & local LLM providers',
  },
  {
    title: 'Datasets',
    value: '0',
    icon: Database,
    description: 'Created dataset configurations',
  },
  {
    title: 'Examples Generated',
    value: '0',
    icon: Sparkles,
    description: 'Total synthetic examples',
  },
]

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Welcome to Scaffold</h2>
        <p className="mt-1 text-muted-foreground">
          Your local-first synthetic dataset generation harness for fine-tuning AI models.
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  {stat.description}
                </p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Get Started */}
      <Card>
        <CardHeader>
          <CardTitle>Get Started</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Connect a provider to start generating synthetic datasets. Scaffold supports
            Anthropic, OpenAI, Ollama, LM Studio, and vLLM.
          </p>
          <Link href="/dashboard/providers">
            <Button>
              <Plug className="h-4 w-4" />
              Connect a Provider
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}
