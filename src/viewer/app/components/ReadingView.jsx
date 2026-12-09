import { PointLinks } from './LinkActions.jsx';
import { Prose } from './Prose.jsx';
import { StatusIcon } from './StatusIcon.jsx';

export function ReadingView({ data, t, onOpenPoint }) {
  const scrollTo = id => document.getElementById('lesen-' + id)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  return (
    <div id="reading" className="mx-auto w-full max-w-[calc(800px*var(--vm-wide,1))] px-6 pt-10 pb-28 sm:px-10">
      <h1 tabIndex={-1} className="text-[30px] leading-tight font-semibold tracking-[-0.02em] outline-none">{data.title}</h1>
      <nav aria-label={t.contents} className="mt-6 space-y-4 border-b border-border pb-6">
        {data.topics.map(topic => (
          <div key={topic}>
            <p className="mb-1 text-xs font-medium text-muted-foreground">{topic}</p>
            <ul>
              {data.points.filter(point => point.topic === topic).map(point => (
                <li key={point.id}>
                  <button type="button" onClick={() => scrollTo(point.id)} className="flex h-7 items-center gap-2 text-left text-[13px] text-foreground hover:text-primary">
                    <StatusIcon workflow={point.workflow} />{point.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      {data.points.map(point => (
        <section key={point.id} id={'lesen-' + point.id} className="scroll-mt-4 border-b border-border py-8 last:border-0">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 className="text-[20px] font-semibold tracking-[-0.01em]">{point.title}</h2>
            <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
              <StatusIcon workflow={point.workflow} />{point.status}
            </span>
          </div>
          {(point.component || point.links?.length > 0) && (
            <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              {point.component && <span>{point.component}</span>}
              <PointLinks links={point.links} />
            </div>
          )}
          <Prose html={point.html} onOpenPoint={onOpenPoint} />
        </section>
      ))}
    </div>
  );
}
