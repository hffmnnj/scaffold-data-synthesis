'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, CheckCircle, Database, Plug, Sparkles } from 'lucide-react'

import { Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui'

type WizardStep = 'welcome' | 'connect' | 'ready'

const STEPS: WizardStep[] = ['welcome', 'connect', 'ready']

export function FirstLaunchWizard() {
  const [step, setStep] = useState<WizardStep>('welcome')

  const currentIndex = STEPS.indexOf(step)

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4">
      {/* Step indicators */}
      <div className="mb-8 flex items-center gap-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium ${
                i <= currentIndex
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              {i < currentIndex ? (
                <CheckCircle className="h-4 w-4" />
              ) : (
                i + 1
              )}
            </div>
            {i < STEPS.length - 1 && (
              <div
                className={`h-0.5 w-8 ${
                  i < currentIndex ? 'bg-primary' : 'bg-muted'
                }`}
              />
            )}
          </div>
        ))}
      </div>

      {/* Step content */}
      <Card className="w-full max-w-lg">
        {step === 'welcome' && (
          <>
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                <Sparkles className="h-8 w-8 text-primary" />
              </div>
              <CardTitle className="text-2xl">Welcome to Scaffold</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-center">
              <p className="text-muted-foreground">
                Scaffold is your local-first synthetic dataset generation harness.
                Connect to Claude, GPT-4, or local LLMs — then describe your task,
                lock your config, and let Scaffold generate high-quality training data.
              </p>
              <div className="grid gap-3 pt-2 text-left text-sm">
                <div className="flex items-start gap-3">
                  <Plug className="mt-0.5 h-4 w-4 text-primary" />
                  <span>Connect cloud or local LLM providers</span>
                </div>
                <div className="flex items-start gap-3">
                  <Database className="mt-0.5 h-4 w-4 text-primary" />
                  <span>Configure datasets with domain, format, and size</span>
                </div>
                <div className="flex items-start gap-3">
                  <Sparkles className="mt-0.5 h-4 w-4 text-primary" />
                  <span>Generate, review, and export in multiple formats</span>
                </div>
              </div>
              <Button
                className="mt-4 w-full"
                onClick={() => setStep('connect')}
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Button>
            </CardContent>
          </>
        )}

        {step === 'connect' && (
          <>
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                <Plug className="h-8 w-8 text-primary" />
              </div>
              <CardTitle className="text-2xl">Connect a Provider</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-center">
              <p className="text-muted-foreground">
                To generate synthetic data, you need at least one LLM provider.
                Add an API key for Anthropic or OpenAI, or detect a local LLM
                like Ollama or LM Studio.
              </p>
              <div className="flex flex-col gap-3 pt-2">
                <Link href="/dashboard/providers" className="w-full">
                  <Button className="w-full">
                    <Plug className="h-4 w-4" />
                    Go to Providers
                  </Button>
                </Link>
                <Button
                  variant="ghost"
                  onClick={() => setStep('ready')}
                  className="text-muted-foreground"
                >
                  Skip for now
                </Button>
              </div>
            </CardContent>
          </>
        )}

        {step === 'ready' && (
          <>
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/10">
                <CheckCircle className="h-8 w-8 text-success" />
              </div>
              <CardTitle className="text-2xl">You&apos;re All Set!</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-center">
              <p className="text-muted-foreground">
                Create your first dataset to start generating synthetic training
                data. You can always connect more providers later.
              </p>
              <div className="flex flex-col gap-3 pt-2">
                <Link href="/dashboard/datasets/new" className="w-full">
                  <Button className="w-full">
                    <Database className="h-4 w-4" />
                    Create Your First Dataset
                  </Button>
                </Link>
                <Link href="/dashboard/providers" className="w-full">
                  <Button variant="outline" className="w-full">
                    <Plug className="h-4 w-4" />
                    Connect a Provider First
                  </Button>
                </Link>
              </div>
            </CardContent>
          </>
        )}
      </Card>
    </div>
  )
}
