import { Accessibility, DoorOpen, Pencil, Plus, Search, Trash2, Users } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Modal } from '../components/Modal'
import { PageHeading } from '../components/PageHeading'
import { useAppData } from '../context/useAppData'
import { getLocalDateKey } from '../data/seedData'
import { getRoomAvailability, roomIsAccessibleNow } from '../data/scheduling'
import type { Room, RoomState } from '../types'

type RoomFormValues = {
  id: string
  block: string
  floor: string
  capacity: string
  resources: string
  accessible: boolean
  relocationAllowed: boolean
  fixedUse: string
  state: RoomState
}

const EMPTY_FORM: RoomFormValues = {
  id: '',
  block: 'A',
  floor: '1',
  capacity: '30',
  resources: '',
  accessible: false,
  relocationAllowed: true,
  fixedUse: '',
  state: 'active',
}

function roomToForm(room: Room): RoomFormValues {
  return {
    id: room.id,
    block: room.block,
    floor: String(room.floor),
    capacity: String(room.capacity),
    resources: room.resources.join(', '),
    accessible: room.accessible,
    relocationAllowed: room.relocationAllowed,
    fixedUse: room.fixedUse ?? '',
    state: room.state,
  }
}

export function RoomsPage() {
  const { data, saveRoom, deleteRoom } = useAppData()
  const [search, setSearch] = useState('')
  const [blockFilter, setBlockFilter] = useState('all')
  const [floorFilter, setFloorFilter] = useState('all')
  const [availabilityFilter, setAvailabilityFilter] = useState('all')
  const [editingRoom, setEditingRoom] = useState<Room | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')

  const blocks = useMemo(
    () => [...new Set(data.rooms.map((room) => room.block))].sort(),
    [data.rooms],
  )
  const floors = useMemo(
    () => [...new Set(data.rooms.map((room) => room.floor))].sort((a, b) => a - b),
    [data.rooms],
  )
  const filteredRooms = useMemo(() => data.rooms
    .filter((room) => room.id.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
    .filter((room) => blockFilter === 'all' || room.block === blockFilter)
    .filter((room) => floorFilter === 'all' || String(room.floor) === floorFilter)
    .filter((room) => {
      if (availabilityFilter === 'all') return true
      const availability = getRoomAvailability(room, data, getLocalDateKey())
      if (availabilityFilter === 'available') return availability === 'Disponível hoje'
      if (availabilityFilter === 'occupied') return availability === 'Ocupada hoje'
      return availability === 'Uso restrito' || availability === 'Em manutenção'
    })
    .sort((left, right) => left.block.localeCompare(right.block)
      || left.floor - right.floor
      || left.id.localeCompare(right.id, 'pt-BR', { numeric: true })),
  [data, search, blockFilter, floorFilter, availabilityFilter])

  const openNewRoomForm = () => {
    setEditingRoom(null)
    setForm(EMPTY_FORM)
    setFormError('')
    setIsCreating(true)
  }

  const openEditRoomForm = (room: Room) => {
    setEditingRoom(room)
    setForm(roomToForm(room))
    setFormError('')
    setIsCreating(false)
  }

  const closeForm = () => {
    setIsCreating(false)
    setEditingRoom(null)
    setFormError('')
  }

  const handleSaveRoom = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const id = form.id.trim().toUpperCase()
    const capacity = Number(form.capacity)
    const floor = Number(form.floor)
    const duplicate = data.rooms.some((room) => room.id.toUpperCase() === id && room.id !== editingRoom?.id)
    if (!id || !form.block.trim() || !Number.isInteger(capacity) || capacity < 1 || !Number.isInteger(floor) || floor < 0) {
      setFormError('Informe identificação, bloco, andar válido e capacidade maior que zero.')
      return
    }
    if (duplicate) {
      setFormError('Já existe uma sala com essa identificação.')
      return
    }

    const saved = saveRoom({
      id,
      block: form.block.trim().toUpperCase(),
      floor,
      capacity,
      resources: form.resources.split(',').map((resource) => resource.trim()).filter(Boolean),
      accessible: form.accessible,
      relocationAllowed: form.relocationAllowed,
      fixedUse: form.fixedUse.trim() || undefined,
      state: form.state,
      demo: false,
    })
    if (saved) closeForm()
  }

  const handleDeleteRoom = (room: Room) => {
    const hasLessons = data.lessons.some((lesson) => lesson.roomId === room.id)
    if (hasLessons) {
      setFormError(`A sala ${room.id} não pode ser excluída enquanto possuir aulas cadastradas.`)
      return
    }
    if (!window.confirm(`Excluir a sala ${room.id}? Esta ação não pode ser desfeita.`)) return
    deleteRoom(room.id)
  }

  const isFormOpen = isCreating || editingRoom !== null

  return (
    <div className="dashboard">
      <PageHeading
        title="Salas"
        description="Consulte e mantenha os espaços e seus recursos."
        action={(
          <button className="primary-button" type="button" onClick={openNewRoomForm}>
            <Plus size={16} />
            Cadastrar sala
          </button>
        )}
      />

      <section className="panel room-toolbar" aria-label="Pesquisa e filtros de salas">
        <label className="search-field">
          <Search size={16} aria-hidden="true" />
          <span className="sr-only">Pesquisar por identificação da sala</span>
          <input
            type="search"
            placeholder="Pesquisar sala..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label className="filter-field">
          <span>Bloco</span>
          <select value={blockFilter} onChange={(event) => setBlockFilter(event.target.value)}>
            <option value="all">Todos</option>
            {blocks.map((block) => <option key={block} value={block}>{block}</option>)}
          </select>
        </label>
        <label className="filter-field">
          <span>Andar</span>
          <select value={floorFilter} onChange={(event) => setFloorFilter(event.target.value)}>
            <option value="all">Todos</option>
            {floors.map((floor) => (
              <option key={floor} value={floor}>{floor === 0 ? 'Térreo' : `${floor}º`}</option>
            ))}
          </select>
        </label>
        <label className="filter-field">
          <span>Disponibilidade</span>
          <select value={availabilityFilter} onChange={(event) => setAvailabilityFilter(event.target.value)}>
            <option value="all">Todas</option>
            <option value="available">Disponíveis hoje</option>
            <option value="occupied">Ocupadas hoje</option>
            <option value="restricted">Restritas</option>
          </select>
        </label>
      </section>

      <div className="list-summary">
        <strong>{data.rooms.length} salas cadastradas</strong>
        <span>Exibindo {filteredRooms.length} resultado(s)</span>
      </div>

      {formError && !isFormOpen && <p className="inline-error" role="alert">{formError}</p>}

      {filteredRooms.length ? (
        <section className="room-grid" aria-label="Salas cadastradas">
          {filteredRooms.map((room) => {
            const availability = getRoomAvailability(room, data, getLocalDateKey())
            const accessibleNow = roomIsAccessibleNow(room, data)
            const hasLessons = data.lessons.some((lesson) => lesson.roomId === room.id)
            return (
              <article className="room-card" key={room.id}>
                <div className="room-card-heading">
                  <div className="room-title">
                    <span className="room-icon" aria-hidden="true"><DoorOpen size={17} /></span>
                    <div>
                      <h2>{room.id}</h2>
                      <p>Bloco {room.block} · {room.floor === 0 ? 'Térreo' : `${room.floor}º andar`}</p>
                    </div>
                  </div>
                  <span className={`room-status ${availability === 'Disponível hoje' ? 'room-status-free' : availability === 'Ocupada hoje' ? 'room-status-occupied' : 'room-status-restricted'}`}>
                    {availability}
                  </span>
                </div>

                <div className="room-capacity">
                  <Users size={14} aria-hidden="true" />
                  <span>Capacidade</span>
                  <strong>{room.capacity} pessoas</strong>
                </div>

                <div className="room-detail">
                  <strong>Recursos</strong>
                  <div className="chip-list">
                    {room.resources.length
                      ? room.resources.map((resource) => <span className="resource-chip" key={resource}>{resource}</span>)
                      : <span className="muted-copy">Nenhum recurso cadastrado</span>}
                  </div>
                </div>

                <div className="room-accessibility">
                  <Accessibility size={15} aria-hidden="true" />
                  <span>
                    {room.accessible
                      ? accessibleNow ? 'Acessível no momento' : 'Acesso limitado: elevador indisponível'
                      : 'Sem condição de acessibilidade cadastrada'}
                  </span>
                </div>

                {room.fixedUse && <p className="room-restriction">{room.fixedUse}</p>}

                <div className="room-card-actions">
                  <button className="secondary-button" type="button" onClick={() => openEditRoomForm(room)}>
                    <Pencil size={14} />
                    Editar
                  </button>
                  <button
                    className="danger-button"
                    type="button"
                    onClick={() => handleDeleteRoom(room)}
                    disabled={hasLessons}
                    title={hasLessons ? 'Remova ou remaneje as aulas antes de excluir esta sala.' : 'Excluir sala'}
                  >
                    <Trash2 size={14} />
                    Excluir
                  </button>
                </div>
              </article>
            )
          })}
        </section>
      ) : (
        <section className="panel empty-state">
          <DoorOpen size={24} />
          <p>Nenhuma sala corresponde aos filtros selecionados.</p>
        </section>
      )}

      {isFormOpen && (
        <Modal title={isCreating ? 'Cadastrar sala' : `Editar sala ${editingRoom?.id}`} onClose={closeForm}>
          <form className="data-form" onSubmit={handleSaveRoom}>
            {formError && <p className="inline-error" role="alert">{formError}</p>}
            <div className="form-grid">
              <label>
                Identificação
                <input
                  required
                  value={form.id}
                  onChange={(event) => setForm({ ...form, id: event.target.value })}
                  readOnly={!isCreating}
                  placeholder="Ex.: A12"
                />
              </label>
              <label>
                Bloco
                <input required value={form.block} onChange={(event) => setForm({ ...form, block: event.target.value })} />
              </label>
              <label>
                Andar (0 = térreo)
                <input required min="0" type="number" value={form.floor} onChange={(event) => setForm({ ...form, floor: event.target.value })} />
              </label>
              <label>
                Capacidade
                <input required min="1" type="number" value={form.capacity} onChange={(event) => setForm({ ...form, capacity: event.target.value })} />
              </label>
              <label className="form-wide">
                Recursos (separados por vírgula)
                <input value={form.resources} onChange={(event) => setForm({ ...form, resources: event.target.value })} placeholder="Projetor, quadro branco..." />
              </label>
              <label className="form-wide">
                Uso fixo ou restrição
                <input value={form.fixedUse} onChange={(event) => setForm({ ...form, fixedUse: event.target.value })} placeholder="Opcional" />
              </label>
              <label>
                Situação
                <select
                  value={form.state}
                  onChange={(event) => {
                    const selectedState = event.target.value
                    if (selectedState === 'active' || selectedState === 'maintenance' || selectedState === 'reserved') {
                      setForm({ ...form, state: selectedState })
                    }
                  }}
                >
                  <option value="active">Ativa</option>
                  <option value="maintenance">Em manutenção</option>
                  <option value="reserved">Uso restrito</option>
                </select>
              </label>
              <label className="check-field">
                <input type="checkbox" checked={form.accessible} onChange={(event) => setForm({ ...form, accessible: event.target.checked })} />
                Possui acessibilidade
              </label>
              <label className="check-field">
                <input type="checkbox" checked={form.relocationAllowed} onChange={(event) => setForm({ ...form, relocationAllowed: event.target.checked })} />
                Pode receber remanejamentos
              </label>
            </div>
            <div className="modal-actions">
              <button className="secondary-button" type="button" onClick={closeForm}>Cancelar</button>
              <button className="primary-button" type="submit">Salvar sala</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
