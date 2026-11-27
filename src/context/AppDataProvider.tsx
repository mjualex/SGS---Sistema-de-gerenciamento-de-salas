import { useState, type ReactNode } from 'react'
import { createInitialData } from '../data/seedData'
import { findAlternativeRooms } from '../data/scheduling'
import { AppDataContext, type AppDataContextValue } from './AppDataTypes'
import type { Lesson, Relocation, Room, SGSData, SystemAlert } from '../types'

const STORAGE_KEY = 'sgs-datp-mvp-v1'

function readInitialData(): SGSData {
  const saved = window.localStorage.getItem(STORAGE_KEY)
  if (!saved) return createInitialData()

  const parsed: unknown = JSON.parse(saved)
  if (!isSGSData(parsed)) {
    throw new Error('Os dados salvos do SGS DATP estão inválidos. Remova a chave local sgs-datp-mvp-v1 para carregar os dados demonstrativos novamente.')
  }

  return parsed
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isRoom(value: unknown): value is Room {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.block === 'string'
    && typeof value.floor === 'number'
    && typeof value.capacity === 'number'
    && Array.isArray(value.resources)
    && value.resources.every((resource) => typeof resource === 'string')
    && typeof value.accessible === 'boolean'
    && typeof value.relocationAllowed === 'boolean'
    && (value.fixedUse === undefined || typeof value.fixedUse === 'string')
    && (value.state === 'active' || value.state === 'maintenance' || value.state === 'reserved')
    && typeof value.demo === 'boolean'
}

function isLesson(value: unknown): value is Lesson {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.professor === 'string'
    && (value.professorAge === undefined || typeof value.professorAge === 'number')
    && typeof value.mobilityReduced === 'boolean'
    && typeof value.subject === 'string'
    && typeof value.roomId === 'string'
    && typeof value.date === 'string'
    && typeof value.start === 'string'
    && typeof value.slots === 'number'
    && typeof value.studentCount === 'number'
    && Array.isArray(value.requiredResources)
    && value.requiredResources.every((resource) => typeof resource === 'string')
    && typeof value.needsAccessibleRoute === 'boolean'
    && typeof value.demo === 'boolean'
}

function isRelocation(value: unknown): value is Relocation {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.classId === 'string'
    && typeof value.originalRoomId === 'string'
    && typeof value.alternativeRoomId === 'string'
    && typeof value.date === 'string'
    && typeof value.start === 'string'
    && typeof value.reason === 'string'
    && value.status === 'Confirmado'
    && typeof value.professor === 'string'
    && typeof value.subject === 'string'
    && typeof value.createdAt === 'string'
}

function isSystemAlert(value: unknown): value is SystemAlert {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.title === 'string'
    && typeof value.detail === 'string'
    && (value.type === 'accessibility' || value.type === 'warning')
    && typeof value.active === 'boolean'
}

function isSGSData(value: unknown): value is SGSData {
  return isRecord(value)
    && Array.isArray(value.rooms)
    && value.rooms.every(isRoom)
    && Array.isArray(value.lessons)
    && value.lessons.every(isLesson)
    && Array.isArray(value.relocations)
    && value.relocations.every(isRelocation)
    && Array.isArray(value.alerts)
    && value.alerts.every(isSystemAlert)
    && typeof value.elevatorUnavailable === 'boolean'
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(readInitialData)
  const [storageError, setStorageError] = useState<string | null>(null)

  const commitData = (nextData: SGSData): boolean => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData))
    } catch (error) {
      console.error('Não foi possível persistir os dados do SGS DATP no LocalStorage.', error)
      setStorageError('Não foi possível salvar as alterações no navegador. Verifique o espaço disponível e as permissões de armazenamento.')
      return false
    }
    setStorageError(null)
    setData(nextData)
    return true
  }

  const saveRoom = (room: Room): boolean => {
    const exists = data.rooms.some((savedRoom) => savedRoom.id === room.id)
    return commitData({
      ...data,
      rooms: exists
        ? data.rooms.map((savedRoom) => savedRoom.id === room.id ? room : savedRoom)
        : [...data.rooms, room],
    })
  }

  const deleteRoom = (roomId: string): boolean => {
    if (data.lessons.some((lesson) => lesson.roomId === roomId)) {
      throw new Error('Não é possível excluir uma sala que possui aulas cadastradas.')
    }
    return commitData({ ...data, rooms: data.rooms.filter((room) => room.id !== roomId) })
  }

  const confirmRelocation = (lessonId: string, alternativeRoomId: string, reason: string) => {
    const lesson = data.lessons.find((item) => item.id === lessonId)
    if (!lesson) throw new Error('A aula selecionada não foi encontrada.')

    const alternative = findAlternativeRooms(lesson, data)
      .find((room) => room.id === alternativeRoomId)
    if (!alternative) {
      throw new Error('A sala alternativa não está mais disponível para este horário.')
    }
    const relocation: Relocation = {
      id: `relocation-${Date.now()}`,
      classId: lesson.id,
      originalRoomId: lesson.roomId,
      alternativeRoomId,
      date: lesson.date,
      start: lesson.start,
      reason,
      status: 'Confirmado',
      professor: lesson.professor,
      subject: lesson.subject,
      createdAt: new Date().toISOString(),
    }

    const saved = commitData({
      ...data,
      lessons: data.lessons.map((item) => item.id === lessonId
        ? { ...item, roomId: alternativeRoomId }
        : item),
      relocations: [relocation, ...data.relocations],
    })
    if (!saved) throw new Error('A alteração não foi salva. Confira o aviso de armazenamento antes de tentar novamente.')
  }

  const value: AppDataContextValue = {
    data,
    storageError,
    saveRoom,
    deleteRoom,
    confirmRelocation,
  }

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}
