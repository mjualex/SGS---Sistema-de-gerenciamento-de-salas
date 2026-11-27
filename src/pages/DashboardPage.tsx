import { Accessibility, ArrowLeftRight, DoorOpen, Users } from 'lucide-react'
import { useMemo } from 'react'
import { PageHeading } from '../components/PageHeading'
import { useAppData } from '../context/useAppData'
import { getLocalDateKey } from '../data/seedData'
import { getLessonEndTime } from '../data/scheduling'

const TODAY_LABEL = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
}).format(new Date())

export function DashboardPage() {
  const { data } = useAppData()
  const today = getLocalDateKey()
  const occupiedToday = useMemo(
    () => new Set(data.lessons.filter((lesson) => lesson.date === today).map((lesson) => lesson.roomId)).size,
    [data.lessons, today],
  )
  const lessonsToday = data.lessons
    .filter((lesson) => lesson.date === today)
    .sort((left, right) => left.start.localeCompare(right.start))
    .slice(0, 3)
  const activeAlerts = data.alerts.filter((alert) => alert.active)
  const accessibilityAlerts = activeAlerts.filter((alert) => alert.type === 'accessibility')

  const metrics = [
    {
      label: 'Salas cadastradas',
      value: data.rooms.length,
      note: 'em todos os blocos',
      Icon: DoorOpen,
      color: 'blue',
    },
    {
      label: 'Salas ocupadas hoje',
      value: occupiedToday,
      note: 'com aulas na programação',
      Icon: Users,
      color: 'green',
    },
    {
      label: 'Alertas de acessibilidade',
      value: accessibilityAlerts.length,
      note: 'requerem atenção',
      Icon: Accessibility,
      color: 'purple',
    },
    {
      label: 'Remanejamentos',
      value: data.relocations.length,
      note: 'operações registradas',
      Icon: ArrowLeftRight,
      color: 'orange',
    },
  ]

  return (
    <div className="dashboard">
      <PageHeading
        title="Visão geral"
        description="Acompanhe a ocupação e a programação dos espaços."
      />
      <p className="current-date">{TODAY_LABEL}</p>

      <section className="metrics-grid" aria-label="Indicadores das salas">
        {metrics.map(({ label, value, note, Icon, color }) => (
          <article className="metric-card" key={label}>
            <div className="metric-heading">
              <span className="metric-label">{label}</span>
              <span className={`metric-icon metric-icon-${color}`} aria-hidden="true">
                <Icon size={16} />
              </span>
            </div>
            <p className="metric-value">{value}</p>
            <p className="metric-note">{note}</p>
          </article>
        ))}
      </section>

      <div className="dashboard-grid">
        <section className="panel schedule-panel" aria-labelledby="schedule-title">
          <div className="panel-heading">
            <div>
              <h2 id="schedule-title">Agenda de hoje</h2>
              <p className="panel-description">Aulas programadas para o dia</p>
            </div>
            <span className="panel-tag">{lessonsToday.length} próximas</span>
          </div>
          {lessonsToday.length > 0 ? (
            <ol className="schedule-list">
              {lessonsToday.map((lesson, index) => {
                const room = data.rooms.find((item) => item.id === lesson.roomId)
                return (
                  <li className="schedule-item" key={lesson.id}>
                    <div className="schedule-time">
                      <strong>{lesson.start}</strong>
                      <span>{getLessonEndTime(lesson)}</span>
                    </div>
                    <span
                      className={`schedule-marker marker-${index === 0 ? 'ongoing' : index === 1 ? 'upcoming' : 'scheduled'}`}
                      aria-hidden="true"
                    />
                    <div className="lesson-details">
                      <h3>{lesson.subject}</h3>
                      <p>{lesson.professor} · Bloco {room?.block} · Sala {room?.id}</p>
                    </div>
                    <span className={`status-badge status-${index === 0 ? 'ongoing' : index === 1 ? 'upcoming' : 'scheduled'}`}>
                      {index === 0 ? 'Programada' : index === 1 ? 'Próxima' : 'Hoje'}
                    </span>
                  </li>
                )
              })}
            </ol>
          ) : (
            <p className="empty-state">Nenhuma aula está programada para hoje.</p>
          )}
          <p className="demo-caption">Dados demonstrativos; as alterações ficam salvas neste navegador.</p>
        </section>

        <section className="panel attention-panel" aria-labelledby="attention-title">
          <div className="panel-heading">
            <div>
              <h2 id="attention-title">Atenção e recursos</h2>
              <p className="panel-description">Pontos importantes para a operação</p>
            </div>
          </div>
          {activeAlerts.map((alert) => (
            <article className="notice notice-warning" key={alert.id}>
              <span className="notice-symbol" aria-hidden="true">!</span>
              <div>
                <h3>{alert.title}</h3>
                <p>{alert.detail}</p>
              </div>
            </article>
          ))}
          <article className="notice notice-accessibility">
            <span className="notice-symbol" aria-hidden="true"><Accessibility size={16} /></span>
            <div>
              <h3>Salas acessíveis</h3>
              <p>{data.rooms.filter((room) => room.accessible).length} espaços cadastrados com acessibilidade.</p>
            </div>
          </article>
          <article className="notice notice-equipment">
            <span className="notice-symbol" aria-hidden="true"><DoorOpen size={16} /></span>
            <div>
              <h3>Recursos disponíveis</h3>
              <p>Consulte equipamentos e capacidade na página de salas.</p>
            </div>
          </article>
        </section>
      </div>

      <footer className="dashboard-footer">
        SGS DATP <span aria-hidden="true">·</span> Sistema de Gestão de Espaço Físico
      </footer>
    </div>
  )
}
