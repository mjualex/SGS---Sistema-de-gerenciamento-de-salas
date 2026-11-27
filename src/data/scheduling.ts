import type { Lesson, Room, SGSData } from '../types'

export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

export function minutesToTime(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const remainder = minutes % 60
  return `${String(hours).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
}

export function getLessonEndTime(lesson: Lesson): string {
  return minutesToTime(timeToMinutes(lesson.start) + lesson.slots * 50)
}

function resourcesMatch(room: Room, lesson: Lesson): boolean {
  const normalizeResource = (resource: string) => resource
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/s\b/g, '')
  const roomResources = room.resources.map(normalizeResource)
  return lesson.requiredResources.every((required) => {
    const normalized = normalizeResource(required)
    return roomResources.some((resource) => resource.includes(normalized))
  })
}

function hasTimeConflict(room: Room, lesson: Lesson, data: SGSData): boolean {
  const requestedStart = timeToMinutes(lesson.start)
  const requestedEnd = requestedStart + lesson.slots * 50

  return data.lessons.some((scheduled) => {
    if (scheduled.id === lesson.id || scheduled.roomId !== room.id || scheduled.date !== lesson.date) {
      return false
    }

    const scheduledStart = timeToMinutes(scheduled.start)
    const scheduledEnd = scheduledStart + scheduled.slots * 50
    return requestedStart < scheduledEnd && scheduledStart < requestedEnd
  })
}

export function findAlternativeRooms(lesson: Lesson, data: SGSData): Room[] {
  return data.rooms
    .filter((room) => {
      if (room.id === lesson.roomId || room.state !== 'active' || !room.relocationAllowed) {
        return false
      }

      if (room.id === 'K6' || (room.block === 'K' && room.floor === 0 && room.id !== 'K4')) {
        return false
      }

      if (room.capacity < lesson.studentCount || !resourcesMatch(room, lesson)) {
        return false
      }

      if (lesson.needsAccessibleRoute && !room.accessible) {
        return false
      }

      if (lesson.mobilityReduced && data.elevatorUnavailable && room.floor > 0) {
        return false
      }

      return !hasTimeConflict(room, lesson, data)
    })
    .sort((left, right) => left.floor - right.floor
      || left.block.localeCompare(right.block)
      || left.id.localeCompare(right.id, 'pt-BR', { numeric: true }))
}

export function getRoomAvailability(room: Room, data: SGSData, date: string): string {
  if (room.state === 'maintenance') return 'Em manutenção'
  if (room.state === 'reserved') return 'Uso restrito'
  if (data.lessons.some((lesson) => lesson.roomId === room.id && lesson.date === date)) {
    return 'Ocupada hoje'
  }
  return 'Disponível hoje'
}

export function roomIsAccessibleNow(room: Room, data: SGSData): boolean {
  return room.accessible && (!data.elevatorUnavailable || room.floor === 0)
}
