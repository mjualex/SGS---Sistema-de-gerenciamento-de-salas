import { createContext } from 'react'
import type { Room, SGSData } from '../types'

export interface AppDataContextValue {
  data: SGSData
  storageError: string | null
  saveRoom: (room: Room) => boolean
  deleteRoom: (roomId: string) => boolean
  confirmRelocation: (lessonId: string, alternativeRoomId: string, reason: string) => void
}

export const AppDataContext = createContext<AppDataContextValue | null>(null)
