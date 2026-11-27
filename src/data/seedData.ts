import type { Lesson, Room, SGSData } from '../types'

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const sideIResources = [
  'Ar-condicionado',
  '2 quadros brancos',
  'TV',
  'Projetor',
  'Mesas grandes',
]

function createRooms(): Room[] {
  const sideIRooms: Room[] = Array.from({ length: 14 }, (_, index) => {
    const number = index + 1
    return {
      id: `I${number}`,
      block: 'I',
      floor: number === 8 || number === 9 || number > 10 ? 2 : 1,
      capacity: 60,
      resources: number === 8 || number === 9
        ? sideIResources
        : sideIResources.filter((resource) => resource !== 'Mesas grandes'),
      accessible: true,
      relocationAllowed: true,
      state: 'active',
      demo: true,
    }
  })

  const sideKRooms: Room[] = Array.from({ length: 15 }, (_, index) => {
    const number = index + 1
    const isGroundFloor = number <= 5
    const isK4 = number === 4
    const isRoboticsLab = number === 6
    return {
      id: `K${number}`,
      block: 'K',
      floor: isGroundFloor ? 0 : number <= 10 ? 1 : 2,
      capacity: isK4 ? 40 : isRoboticsLab ? 28 : 36,
      resources: isK4
        ? ['Ar-condicionado', 'Projetor', 'Quadro branco', 'Computadores']
        : isRoboticsLab
          ? ['Computadores', 'Bancadas de robótica', 'Projetor']
          : ['Quadro branco', 'Projetor'],
      accessible: isK4,
      relocationAllowed: isK4 || (!isGroundFloor && !isRoboticsLab),
      fixedUse: isRoboticsLab
        ? 'Laboratório fixo da equipe de robótica Carranca'
        : isGroundFloor && !isK4
          ? 'Espaço térreo não disponível para remanejamentos'
          : undefined,
      state: isK4 ? 'active' : isGroundFloor || isRoboticsLab ? 'reserved' : 'active',
      demo: true,
    }
  })

  const otherRooms: Room[] = Array.from({ length: 16 }, (_, index) => {
    const number = index + 1
    return {
      id: `B${number}`,
      block: 'B',
      floor: number <= 6 ? 1 : number <= 12 ? 2 : 3,
      capacity: 40 + (number % 3) * 5,
      resources: ['Quadro branco', 'Projetor'],
      accessible: number <= 6,
      relocationAllowed: true,
      state: 'active',
      demo: true,
    }
  })

  return [...sideIRooms, ...sideKRooms, ...otherRooms]
}

function createLessons(rooms: Room[], date: string): Lesson[] {
  const roomIds = rooms
    .filter((room) => room.state === 'active' && room.id !== 'K4')
    .slice(0, 38)
    .map((room) => room.id)
  const startTimes = [
    '07:10', '08:00', '08:50', '09:40', '10:30', '11:20',
    '12:10', '13:00', '13:50', '14:40', '15:30', '16:20',
    '17:10', '18:00', '18:50', '19:40', '20:30', '21:20',
  ]

  return roomIds.map((roomId, index) => {
    if (roomId === 'I8') {
      return {
        id: 'class-roberto-gp',
        professor: 'Roberto',
        professorAge: 62,
        mobilityReduced: true,
        subject: 'Gerência de Projetos',
        roomId,
        date,
        start: '09:40',
        slots: 2,
        studentCount: 32,
        requiredResources: ['Projetor', 'Quadro branco'],
        needsAccessibleRoute: true,
        demo: true,
      }
    }

    return {
      id: `class-demo-${roomId.toLowerCase()}`,
      professor: `Professor(a) demonstrativo ${index + 1}`,
      mobilityReduced: false,
      subject: ['Administração', 'Sistemas de Informação', 'Metodologia Científica'][
        index % 3
      ],
      roomId,
      date,
      start: startTimes[(index * 3) % startTimes.length],
      slots: index % 4 === 0 ? 2 : 1,
      studentCount: 24 + (index % 17),
      requiredResources: ['Quadro branco'],
      needsAccessibleRoute: false,
      demo: true,
    }
  })
}

export function createInitialData(): SGSData {
  const rooms = createRooms()
  const date = getLocalDateKey()

  return {
    rooms,
    lessons: createLessons(rooms, date),
    relocations: [],
    alerts: [
      {
        id: 'elevator-maintenance',
        title: 'Elevador temporariamente indisponível',
        detail: 'Priorize salas no térreo para pessoas com mobilidade reduzida.',
        type: 'accessibility',
        active: true,
      },
    ],
    elevatorUnavailable: true,
  }
}
