import type { CalendarState } from './types'
import type { PlanV2 } from './plan/types'
import { toPlanV2 } from './plan/migrate'
import { authFetch } from './auth'

export interface CloudBoard {
  id: string
  name: string
  updatedAt: string
}

export interface CloudBoardWithState extends CloudBoard {
  /** Always v2: older boards are converted when loaded. */
  state: PlanV2
}

export async function fetchCloudBoards(): Promise<CloudBoard[]> {
  const resp = await authFetch('/api/boards', {
    method: 'GET',
  })
  if (!resp.ok) {
    const data = await resp.json().catch(() => ({}))
    throw new Error(data.error || 'Failed to load boards')
  }
  const data = await resp.json()
  return (data.boards || []).map((b: { id: string; name: string; updatedAt?: string; updated_at?: string }) => ({ id: b.id, name: b.name, updatedAt: b.updatedAt || b.updated_at || '' }))
}

export async function saveCloudBoard(name: string, state: PlanV2 | CalendarState): Promise<CloudBoard> {
  const resp = await authFetch('/api/boards', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, state }),
  })
  if (!resp.ok) {
    const data = await resp.json().catch(() => ({}))
    throw new Error(data.error || 'Failed to save board')
  }
  const data = await resp.json()
  return data.board
}

export async function fetchCloudBoard(id: string): Promise<CloudBoardWithState> {
  const resp = await authFetch(`/api/boards/${encodeURIComponent(id)}`, {
    method: 'GET',
  })
  if (!resp.ok) {
    const data = await resp.json().catch(() => ({}))
    throw new Error(data.error || 'Failed to load board')
  }
  const data = await resp.json()
  return { ...data.board, state: toPlanV2(data.board.state) }
}

export async function deleteCloudBoard(id: string): Promise<void> {
  const resp = await authFetch(`/api/boards/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
  if (!resp.ok) {
    const data = await resp.json().catch(() => ({}))
    throw new Error(data.error || 'Failed to delete board')
  }
}

/** Delete the signed-in account and every plan saved to it. */
export async function deleteAccount(): Promise<{ identityDeleted: boolean }> {
  const resp = await authFetch('/api/me', { method: 'DELETE' })
  const data = await resp.json().catch(() => ({}))
  if (!resp.ok) throw new Error(data.error || 'Failed to delete account')
  return { identityDeleted: !!data.identityDeleted }
}
