import type { GenerationEngine } from './engine'

const activeEngines = new Map<string, GenerationEngine>()

export function registerEngine(datasetId: string, engine: GenerationEngine): void {
  activeEngines.set(datasetId, engine)
}

export function getEngine(datasetId: string): GenerationEngine | undefined {
  return activeEngines.get(datasetId)
}

export function unregisterEngine(datasetId: string): void {
  activeEngines.delete(datasetId)
}
