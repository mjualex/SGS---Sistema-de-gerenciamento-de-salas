import { Accessibility, Clock3, MapPin } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Modal } from '../components/Modal'
import { PageHeading } from '../components/PageHeading'
import { useAppData } from '../context/useAppData'
import { getLocalDateKey } from '../data/seedData'
import { getLessonEndTime, minutesToTime, roomIsAccessibleNow, timeToMinutes } from '../data/scheduling'
import type { Lesson, Room } from '../types'

const DAY_START = 7 * 60 + 10
const SLOT_MINUTES = 50
const TIME_SLOTS = Array.from({ length: 18 }, (_, index) => minutesToTime(DAY_START + index * SLOT_MINUTES))

type Shift = 'all' | 'morning' | 'afternoon' | 'evening'

function slotMatchesShift(time: string, shift: Shift): boolean {
  const minutes = timeToMinutes(time)
  if (shift === 'morning') return minutes < 12 * 60 + 10
  if (shift === 'afternoon') return minutes >= 12 * 60 + 10 && minutes < 18 * 60
  if (shift === 'evening') return minutes >= 18 * 60
  return true
}

function formatDate(date: string): string {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(new Date(`${date}T12:00:00`))
}

export function SchedulePage() {
  const { data } = useAppData()
  const [date, setDate] = useState(getLocalDateKey())
  const [shift, setShift] = useState<Shift>('all')
  const [block, setBlock] = useState('all')
  const [floor, setFloor] = useState('all')
  const [resource, setResource] = useState('all')
  const [accessibility, setAccessibility] = useState('all')
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null)
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null)

  const blocks = useMemo(() => [...new Set(data.rooms.map((room) => room.block))].sort(), [data.rooms])
  const floors = useMemo(
    () => [...new Set(data.rooms.map((room) => room.floor))].sort((a, b) => a - b),
    [data.rooms],
  )
  const resources = useMemo(
    () => [...new Set(data.rooms.flatMap((room) => room.resources))].sort(),
    [data.rooms],
  )
  const visibleSlots = TIME_SLOTS.filter((slot) => slotMatchesShift(slot, shift))
  const visibleRooms = data.rooms
    .filter((room) => block === 'all' || room.block === block)
    .filter((room) => floor === 'all' || String(room.floor) === floor)
    .filter((room) => resource === 'all' || room.resources.includes(resource))
    .filter((room) => accessibility === 'all'
      || (accessibility === 'accessible' ? roomIsAccessibleNow(room, data) : !roomIsAccessibleNow(room, data)))
    .sort((left, right) => left.block.localeCompare(right.block)
      || left.floor - right.floor
      || left.id.localeCompare(right.id, 'pt-BR', { numeric: true }))

  const getLessonAtSlot = (roomId: string, slot: string) => {
    const minute = timeToMinutes(slot)
    return data.lessons.find((lesson) => {
      if (lesson.roomId !== roomId || lesson.date !== date) return false
      const start = timeToMinutes(lesson.start)
      return minute >= start && minute < start + lesson.slots * SLOT_MINUTES
    })
  }

  const getSlotClassName = (room: Room, lesson: Lesson | undefined) => {
    if (lesson) return 'matrix-cell matrix-cell-occupied'
    if (room.state !== 'active') return 'matrix-cell matrix-cell-restricted'
    if (!roomIsAccessibleNow(room, data)) return 'matrix-cell matrix-cell-accessibility'
    return 'matrix-cell matrix-cell-free'
  }

  return (
    <div className="dashboard">
      <PageHeading
        title="Horários"
        description="Visualize a ocupação das salas por dia e faixa horária."
      />

      <section className="panel schedule-filters" aria-label="Filtros da matriz de horários">
        <label className="filter-field">
          <span>Data</span>
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </label>
        <label className="filter-field">
          <span>Turno</span>
          <select
            value={shift}
            onChange={(event) => {
              const selectedShift = event.target.value
              if (selectedShift === 'all' || selectedShift === 'morning' || selectedShift === 'afternoon' || selectedShift === 'evening') {
                setShift(selectedShift)
              }
            }}
          >
            <option value="all">Todos</option>
            <option value="morning">Manhã</option>
            <option value="afternoon">Tarde</option>
            <option value="evening">Noite</option>
          </select>
        </label>
        <label className="filter-field">
          <span>Bloco</span>
          <select value={block} onChange={(event) => setBlock(event.target.value)}>
            <option value="all">Todos</option>
            {blocks.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="filter-field">
          <span>Andar</span>
          <select value={floor} onChange={(event) => setFloor(event.target.value)}>
            <option value="all">Todos</option>
            {floors.map((item) => (
              <option key={item} value={item}>{item === 0 ? 'Térreo' : `${item}º`}</option>
            ))}
          </select>
        </label>
        <label className="filter-field">
          <span>Recurso</span>
          <select value={resource} onChange={(event) => setResource(event.target.value)}>
            <option value="all">Todos</option>
            {resources.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="filter-field">
          <span>Acessibilidade</span>
          <select value={accessibility} onChange={(event) => setAccessibility(event.target.value)}>
            <option value="all">Todas</option>
            <option value="accessible">Acessível agora</option>
            <option value="restricted">Acesso limitado</option>
          </select>
        </label>
      </section>

      <section className="panel matrix-panel">
        <div className="matrix-heading">
          <div>
            <h2>Matriz de ocupação</h2>
            <p className="panel-description">
              {formatDate(date)} · Aulas em períodos de 50 minutos, das 07:10 às 22:10
            </p>
          </div>
          <div className="matrix-legend" aria-label="Legenda">
            <span><i className="legend-free" />Disponível</span>
            <span><i className="legend-occupied" />Ocupada</span>
            <span><i className="legend-accessibility" />Restrição de acesso</span>
          </div>
        </div>

        {visibleRooms.length > 0 ? (
          <div className="matrix-scroll">
            <table className="occupancy-matrix">
              <thead>
                <tr>
                  <th className="room-column" scope="col">Sala / bloco / andar</th>
                  {visibleSlots.map((slot) => <th scope="col" key={slot}>{slot}</th>)}
                </tr>
              </thead>
              <tbody>
                {visibleRooms.map((room) => (
                  <tr key={room.id}>
                    <th className="room-column" scope="row">
                      <button className="matrix-room-button" type="button" onClick={() => setSelectedRoom(room)}>
                        <span>{room.id}</span>
                        <small>Bloco {room.block} · {room.floor === 0 ? 'Térreo' : `${room.floor}º andar`}</small>
                        {!roomIsAccessibleNow(room, data) && (
                          <span className="room-access-flag"><Accessibility size={12} /> Acesso limitado</span>
                        )}
                      </button>
                    </th>
                    {visibleSlots.map((slot) => {
                      const lesson = getLessonAtSlot(room.id, slot)
                      const label = lesson
                        ? `${lesson.subject}, ${lesson.professor}, ${lesson.start} às ${getLessonEndTime(lesson)}`
                        : `${room.id}, ${slot}, ${roomIsAccessibleNow(room, data) ? 'disponível' : 'acesso limitado'}`
                      return (
                        <td key={slot}>
                          <button
                            className={getSlotClassName(room, lesson)}
                            type="button"
                            title={label}
                            aria-label={label}
                            onClick={() => lesson && setSelectedLesson(lesson)}
                            disabled={!lesson}
                          >
                            {lesson
                              ? lesson.start === slot ? lesson.subject : 'Continuação'
                              : room.state === 'active' ? 'Livre' : 'Restrita'}
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty-state">Nenhuma sala corresponde aos filtros.</p>
        )}
        <p className="demo-caption">Selecione uma sala para ver sua agenda ou uma aula ocupada para consultar os detalhes.</p>
      </section>

      {selectedLesson && (
        <Modal title={selectedLesson.subject} onClose={() => setSelectedLesson(null)}>
          <div className="detail-list">
            <p><strong>Professor</strong><span>{selectedLesson.professor}{selectedLesson.professorAge ? ` · ${selectedLesson.professorAge} anos` : ''}</span></p>
            <p><strong>Disciplina</strong><span>{selectedLesson.subject}</span></p>
            <p><strong>Data e horário</strong><span>{formatDate(selectedLesson.date)} · {selectedLesson.start}–{getLessonEndTime(selectedLesson)}</span></p>
            <p><strong>Sala</strong><span>{selectedLesson.roomId}</span></p>
            <p><strong>Turma</strong><span>{selectedLesson.studentCount} estudantes</span></p>
            <p><strong>Recursos</strong><span>{selectedLesson.requiredResources.join(', ')}</span></p>
            {selectedLesson.mobilityReduced && <p className="detail-alert"><Accessibility size={15} /> Requer rota acessível.</p>}
          </div>
        </Modal>
      )}

      {selectedRoom && (
        <Modal title={`Sala ${selectedRoom.id}`} onClose={() => setSelectedRoom(null)}>
          <div className="detail-list">
            <p><strong>Localização</strong><span>Bloco {selectedRoom.block} · {selectedRoom.floor === 0 ? 'Térreo' : `${selectedRoom.floor}º andar`}</span></p>
            <p><strong>Capacidade</strong><span>{selectedRoom.capacity} pessoas</span></p>
            <p><strong>Recursos</strong><span>{selectedRoom.resources.join(', ') || 'Não cadastrados'}</span></p>
            <p><strong>Acessibilidade</strong><span>{roomIsAccessibleNow(selectedRoom, data) ? 'Acessível no momento' : 'Acesso limitado no momento'}</span></p>
            <div className="room-day-lessons">
              <h3>Aulas em {formatDate(date)}</h3>
              {data.lessons.filter((lesson) => lesson.roomId === selectedRoom.id && lesson.date === date).length
                ? data.lessons
                  .filter((lesson) => lesson.roomId === selectedRoom.id && lesson.date === date)
                  .map((lesson) => (
                    <p key={lesson.id}>
                      <Clock3 size={14} /> {lesson.start}–{getLessonEndTime(lesson)} · {lesson.subject} · {lesson.professor}
                    </p>
                  ))
                : <p><MapPin size={14} /> Sem aulas cadastradas nesta data.</p>}
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
