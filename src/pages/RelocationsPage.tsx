import { Accessibility, ArrowLeftRight, Check, MapPin, Plus, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Modal } from '../components/Modal'
import { PageHeading } from '../components/PageHeading'
import { findAlternativeRooms, getLessonEndTime } from '../data/scheduling'
import { useAppData } from '../context/useAppData'
import type { Room } from '../types'

function formatDate(date: string): string {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' }).format(new Date(`${date}T12:00:00`))
}

function RoomLocation({ room }: { room: Room | undefined }) {
  if (!room) return <span>Sala removida</span>
  return <span>{room.id} · Bloco {room.block} · {room.floor === 0 ? 'Térreo' : `${room.floor}º andar`}</span>
}

export function RelocationsPage() {
  const { data, confirmRelocation } = useAppData()
  const [isCreating, setIsCreating] = useState(false)
  const [selectedClassId, setSelectedClassId] = useState('')
  const [selectedAlternativeId, setSelectedAlternativeId] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const availableLessons = useMemo(
    () => [...data.lessons].sort((left, right) => left.date.localeCompare(right.date) || left.start.localeCompare(right.start)),
    [data.lessons],
  )
  const selectedLesson = availableLessons.find((lesson) => lesson.id === selectedClassId)
  const alternatives = selectedLesson ? findAlternativeRooms(selectedLesson, data) : []
  const selectedRoom = alternatives.find((room) => room.id === selectedAlternativeId)

  const openNewRelocation = () => {
    const robertoLesson = availableLessons.find((lesson) => lesson.professor === 'Roberto')
    setSelectedClassId(robertoLesson?.id ?? availableLessons[0]?.id ?? '')
    setSelectedAlternativeId('')
    setReason('Elevador temporariamente indisponível')
    setError('')
    setSuccess('')
    setIsCreating(true)
  }

  const closeForm = () => {
    setIsCreating(false)
    setError('')
  }

  const handleClassChange = (lessonId: string) => {
    setSelectedClassId(lessonId)
    setSelectedAlternativeId('')
    setError('')
  }

  const handleConfirm = () => {
    if (!selectedLesson || !selectedRoom || !reason.trim()) {
      setError('Selecione uma sala alternativa e informe o motivo do remanejamento.')
      return
    }

    try {
      confirmRelocation(selectedLesson.id, selectedRoom.id, reason.trim())
      setSuccess(`A aula de ${selectedLesson.professor} foi remanejada para a sala ${selectedRoom.id}.`)
      closeForm()
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Não foi possível confirmar o remanejamento.')
    }
  }

  const getRoom = (roomId: string) => data.rooms.find((room) => room.id === roomId)

  return (
    <div className="dashboard">
      <PageHeading
        title="Remanejamentos"
        description="Encontre salas adequadas e acompanhe as alterações de aulas."
        action={(
          <button className="primary-button" type="button" onClick={openNewRelocation}>
            <Plus size={16} />
            Novo remanejamento
          </button>
        )}
      />

      {success && <p className="success-banner" role="status"><Check size={16} />{success}</p>}
      {error && !isCreating && <p className="inline-error" role="alert">{error}</p>}

      <section className="panel relocation-intro">
        <div className="relocation-intro-icon"><Accessibility size={20} /></div>
        <div>
          <h2>Remanejamento com critérios de acessibilidade</h2>
          <p>As alternativas consideram horário, capacidade, recursos, acessibilidade e prioridade por andares mais baixos.</p>
        </div>
      </section>

      <section className="panel relocation-list-panel" aria-labelledby="relocation-list-title">
        <div className="panel-heading">
          <div>
            <h2 id="relocation-list-title">Histórico de remanejamentos</h2>
            <p className="panel-description">{data.relocations.length} operação(ões) registrada(s)</p>
          </div>
        </div>

        {data.relocations.length ? (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Professor / disciplina</th>
                  <th>Sala original</th>
                  <th>Sala alternativa</th>
                  <th>Data e horário</th>
                  <th>Motivo</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {data.relocations.map((item) => {
                  const lesson = data.lessons.find((entry) => entry.id === item.classId)
                  return (
                    <tr key={item.id}>
                      <td><strong>{item.professor}</strong><small>{item.subject}{lesson ? ` · ${lesson.studentCount} estudantes` : ''}</small></td>
                      <td><RoomLocation room={getRoom(item.originalRoomId)} /></td>
                      <td><RoomLocation room={getRoom(item.alternativeRoomId)} /></td>
                      <td>{formatDate(item.date)}<small>{item.start}{lesson ? `–${getLessonEndTime(lesson)}` : ''}</small></td>
                      <td>{item.reason}</td>
                      <td><span className="room-status room-status-free">{item.status}</span></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-relocations">
            <span className="empty-relocations-icon"><ArrowLeftRight size={20} /></span>
            <h3>Nenhum remanejamento registrado</h3>
            <p>O cenário demonstrativo do professor Roberto já está preparado para você testar.</p>
            <button className="secondary-button" type="button" onClick={openNewRelocation}>
              Abrir cenário do professor Roberto
            </button>
          </div>
        )}
      </section>

      {isCreating && (
        <Modal title="Novo remanejamento" onClose={closeForm}>
          <div className="data-form relocation-form">
            {error && <p className="inline-error" role="alert">{error}</p>}
            <div className="demo-scenario">
              <strong>Cenário demonstrativo</strong>
              <span>Roberto, 62 anos · mobilidade reduzida · elevador temporariamente indisponível.</span>
            </div>

            <label>
              Aula / professor
              <select value={selectedClassId} onChange={(event) => handleClassChange(event.target.value)}>
                {availableLessons.map((lesson) => (
                  <option key={lesson.id} value={lesson.id}>
                    {lesson.professor} · {lesson.subject} · {lesson.date} · {lesson.start}
                  </option>
                ))}
              </select>
            </label>

            {selectedLesson ? (
              <>
                <div className="form-grid relocation-readonly-grid">
                  <label>
                    Professor
                    <input readOnly value={`${selectedLesson.professor}${selectedLesson.professorAge ? `, ${selectedLesson.professorAge} anos` : ''}`} />
                  </label>
                  <label>
                    Disciplina
                    <input readOnly value={selectedLesson.subject} />
                  </label>
                  <label>
                    Sala original
                    <input readOnly value={selectedLesson.roomId} />
                  </label>
                  <label>
                    Data
                    <input readOnly value={formatDate(selectedLesson.date)} />
                  </label>
                  <label>
                    Horário
                    <input readOnly value={`${selectedLesson.start}–${getLessonEndTime(selectedLesson)}`} />
                  </label>
                  <label>
                    Capacidade necessária
                    <input readOnly value={`${selectedLesson.studentCount} pessoas`} />
                  </label>
                </div>

                <label>
                  Motivo do remanejamento
                  <textarea rows={2} value={reason} onChange={(event) => setReason(event.target.value)} />
                </label>

                {selectedLesson.mobilityReduced && (
                  <p className="accessibility-callout">
                    <Accessibility size={16} />
                    Mobilidade reduzida: com o elevador indisponível, salas em andares acima do térreo são excluídas.
                  </p>
                )}

                <section className="alternative-section" aria-labelledby="alternative-title">
                  <div className="alternative-heading">
                    <h3 id="alternative-title">Salas alternativas disponíveis</h3>
                    <span>{alternatives.length} compatível(is)</span>
                  </div>
                  {alternatives.length ? (
                    <div className="alternative-list">
                      {alternatives.map((room, index) => (
                        <button
                          className={`alternative-card ${selectedAlternativeId === room.id ? 'alternative-card-selected' : ''}`}
                          type="button"
                          key={room.id}
                          onClick={() => setSelectedAlternativeId(room.id)}
                        >
                          <span className="alternative-select-indicator" aria-hidden="true">
                            {selectedAlternativeId === room.id ? <Check size={14} /> : null}
                          </span>
                          <span className="alternative-copy">
                            <strong>{room.id} · Bloco {room.block} · {room.floor === 0 ? 'Térreo' : `${room.floor}º andar`}</strong>
                            <small>
                              <Users size={12} /> {room.capacity} lugares
                              <span aria-hidden="true"> · </span>
                              <MapPin size={12} /> {room.accessible ? 'Acessível' : 'Acesso regular'}
                            </small>
                            <small>{room.resources.join(', ')}</small>
                          </span>
                          {index === 0 && <span className="best-match">Melhor opção</span>}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="empty-state">Nenhuma sala atende a todos os critérios de disponibilidade, capacidade, recursos e acessibilidade.</p>
                  )}
                </section>

                {selectedRoom && (
                  <div className="selected-room-summary">
                    <Check size={16} />
                    <span>
                      Selecionada: <strong>{selectedRoom.id}</strong> · {selectedRoom.capacity} lugares · {selectedRoom.resources.join(', ')}
                    </span>
                  </div>
                )}
              </>
            ) : (
              <p className="empty-state">Não há aulas disponíveis para remanejamento.</p>
            )}

            <div className="modal-actions">
              <button className="secondary-button" type="button" onClick={closeForm}>Cancelar</button>
              <button
                className="primary-button"
                type="button"
                onClick={handleConfirm}
                disabled={!selectedLesson || !selectedRoom || !reason.trim()}
              >
                <Check size={15} />
                Confirmar remanejamento
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
