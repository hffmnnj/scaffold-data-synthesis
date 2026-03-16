import type { Provider } from '@prisma/client'

import { enableWalMode, prisma } from './client'

export type ProviderType = 'anthropic' | 'openai' | 'ollama' | 'lmstudio' | 'vllm'
export type ProviderStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'error'

export interface CreateProviderInput {
  type: ProviderType
  name: string
  baseUrl?: string
  modelId?: string
}

export type UpdateProviderInput = Partial<{
  type: ProviderType
  name: string
  status: ProviderStatus
  baseUrl: string | null
  modelId: string | null
}>

export const createProvider = async (
  data: CreateProviderInput,
): Promise<Provider> => {
  await enableWalMode()

  return prisma.provider.create({
    data: {
      type: data.type,
      name: data.name,
      baseUrl: data.baseUrl,
      modelId: data.modelId,
    },
  })
}

export const getProvider = async (id: string): Promise<Provider | null> => {
  await enableWalMode()
  return prisma.provider.findUnique({ where: { id } })
}

export const getProviderByType = async (
  type: ProviderType,
): Promise<Provider | null> => {
  await enableWalMode()
  return prisma.provider.findFirst({ where: { type } })
}

export const listProviders = async (): Promise<Provider[]> => {
  await enableWalMode()
  return prisma.provider.findMany({ orderBy: { createdAt: 'desc' } })
}

export const updateProvider = async (
  id: string,
  data: UpdateProviderInput,
): Promise<Provider> => {
  await enableWalMode()
  return prisma.provider.update({ where: { id }, data })
}

export const deleteProvider = async (id: string): Promise<void> => {
  await enableWalMode()
  await prisma.provider.delete({ where: { id } })
}
