export type RoomState = 'active' | 'maintenance' | 'reserved'

export interface Room {
  id: string
  block: string
  floor: number
  capacity: number
  resources: string[]
  accessible: boolean
  relocationAllowed: boolean
  fixedUse?: string
  state: RoomState
  demo: boolean
}

export interface Lesson {
  id: string
  professor: string
  professorAge?: number
  mobilityReduced: boolean
  subject: string
  roomId: string
  date: string
  start: string
  slots: number
  studentCount: number
  requiredResources: string[]
  needsAccessibleRoute: boolean
  demo: boolean
}

export interface Relocation {
  id: string
  classId: string
  originalRoomId: string
  alternativeRoomId: string
  date: string
  start: string
  reason: string
  status: 'Confirmado'
  professor: string
  subject: string
  createdAt: string
}

export interface SystemAlert {
  id: string
  title: string
  detail: string
  type: 'accessibility' | 'warning'
  active: boolean
}

export interface SGSData {
  rooms: Room[]
  lessons: Lesson[]
  relocations: Relocation[]
  alerts: SystemAlert[]
  elevatorUnavailable: boolean
}
