import { AnimatedNumber, AreaChart, BarChart, Donut, HBarList, Sparkline, T } from '../charts'
import { ActivityList, Card, Trend, type DesignProps } from '../parts'
import { kpisOf } from '../banners'
import CommandBanner from '../CommandBanner'

// Option 1: Hero. Dark brown greeting banner with KPIs inside, chart grid below
function Design1({ d, now, greeting }: DesignProps) {
  const spark = d.messagesByDay.map((x) => x.value)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <CommandBanner d={d} now={now} greeting={greeting} />

      {/* KPI row for banners that don't show KPIs themselves */}
      {(
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
          {kpisOf(d).map((k, i) => (
            <Card key={k.label} delay={0.15 + i * 0.08} style={{ padding: 16, gap: 8, position: 'relative', overflow: 'hidden' }}>
              <span aria-hidden="true" style={{ position: 'absolute', right: -24, top: -24, width: 80, height: 80, borderRadius: '50%', backgroundColor: 'rgba(var(--c-accent-soft-rgb),.08)' }} />
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 12, color: T.muted, fontWeight: 600 }}>{k.label}</span>
                <span style={{ width: 34, height: 34, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.orange, backgroundColor: 'rgba(var(--c-accent-soft-rgb),.1)' }}>{k.icon}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ fontSize: 30, fontWeight: 800, lineHeight: 1, color: T.brown }}>
                  <AnimatedNumber value={k.value} duration={1600} />
                </span>
                <Sparkline values={spark} width={80} height={28} color={i % 2 ? T.brown2 : T.orange} />
              </div>
              <span style={{ fontSize: 12, color: T.muted, display: 'flex', alignItems: 'center', gap: 6 }}>
                {k.trend !== undefined && <Trend value={k.trend} />}
                {k.sub}
              </span>
            </Card>
          ))}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: 20 }}>
        <Card title="Messages over time" subtitle="Questions asked to your agents, last 14 days" delay={0.2} right={<Trend value={d.messageTrend} />}>
          <AreaChart data={d.messagesByDay} height={220} />
        </Card>
        <Card title="Knowledge mix" subtitle="What your knowledge base is made of" delay={0.28}>
          <Donut data={d.knowledgeMix} centerLabel="sources" />
        </Card>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 20 }}>
        <Card title="Top agents" subtitle="By messages" delay={0.32}>
          {d.agentUsage.length ? <HBarList data={d.agentUsage.slice(0, 5).map((a) => ({ label: a.name, value: a.messages }))} /> : <span style={{ fontSize: 13, color: T.muted }}>No agents yet.</span>}
        </Card>
        <Card title="Sources used by agents" subtitle="How many links each type has" delay={0.38}>
          <BarChart data={d.sourceUsage} height={170} />
        </Card>
        <Card title="Recent activity" delay={0.44} style={{ maxHeight: 340, overflow: 'hidden' }}>
          <ActivityList items={d.activity.slice(0, 5)} />
        </Card>
      </div>
    </div>
  )
}

export default Design1
