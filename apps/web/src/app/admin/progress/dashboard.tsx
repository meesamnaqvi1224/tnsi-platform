import './progress.css';
import { buildView, DEVICES, STAGES, syncedLabel } from '@/lib/progress-dashboard/calc';
import type { DashboardView } from '@/lib/progress-dashboard/calc';
import type { FeatureRow, ProgressData } from '@/lib/progress-dashboard/types';

const NOTION_PAGE = 'https://app.notion.com/p/42f8aab153be81a1b6cdf5c84a522276';

/** The whole dashboard, drawn from the data and "today" (YYYY-MM-DD, London). */
export function Dashboard({
  data,
  stale,
  today,
}: {
  data: ProgressData;
  stale: boolean;
  today: string;
}) {
  const view = buildView(data, today);
  return (
    <div className="pd">
      <Header syncedAt={data.syncedAt} stale={stale} />
      <Hero view={view} />
      <main className="wrap" id="main-content">
        <FeatureTracker view={view} />
        <div className="g3">
          <Testing view={view} />
          <ContentCard view={view} />
          <Checklist view={view} />
        </div>
        <div className="g2">
          <Timeline view={view} />
          <Decisions view={view} />
        </div>
        <div className="g2">
          <Changes view={view} />
          <Members view={view} />
        </div>
      </main>
      <p className="foot">
        Data comes from Notion: <a href={NOTION_PAGE}>TNSI — App Progress Dashboard (data)</a>. Edit
        it there; this page refreshes every 15 minutes.
      </p>
    </div>
  );
}

export function Unavailable() {
  return (
    <div className="pd">
      <main className="wrap" id="main-content" style={{ paddingTop: 64, paddingBottom: 64 }}>
        <section className="card">
          <p className="eyebrow">TNSI App · Development progress</p>
          <h1 style={{ fontSize: 32, marginTop: 8 }}>Progress is not available right now</h1>
          <p style={{ marginTop: 12, color: 'var(--stone)' }}>
            Notion could not be reached and there is no earlier copy to show. Try again in a few
            minutes.
          </p>
        </section>
      </main>
    </div>
  );
}

function Header({ syncedAt, stale }: { syncedAt: string; stale: boolean }) {
  return (
    <div className="top">
      <div className="wrap">
        <div className="logo">
          <span className="mark">N</span>
          <b>
            The
            <br />
            Nervous System Institute
          </b>
        </div>
        <div className="meta">
          <span className="sync">
            <i />
            <span>
              {stale
                ? `Notion unavailable, showing data from ${syncedLabel(syncedAt)}`
                : `Synced from Notion · ${syncedLabel(syncedAt)}`}
            </span>
          </span>
          <span className="who">Private · Caroline &amp; Sanmesh</span>
        </div>
      </div>
    </div>
  );
}

function Hero({ view }: { view: DashboardView }) {
  const { count, total } = view;
  return (
    <section className="hero">
      <div className="wrap">
        <p className="eyebrow">TNSI App · Development progress</p>
        <h1>{view.title}</h1>
        <div className="kpis">
          <div className="kpi">
            <svg className="pdring" viewBox="0 0 100 100" aria-hidden="true">
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke="oklch(100% 0 0 / .12)"
                strokeWidth="9"
              />
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke="oklch(76% .06 65)"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={view.ringDash}
                transform="rotate(-90 50 50)"
              />
            </svg>
            <div>
              <div className="n">{view.pct}%</div>
              <div className="l">
                Overall progress
                <br />
                {total} features tracked
              </div>
            </div>
          </div>
          <div className="kpi">
            <div>
              <div className="n">
                {view.daysLeft > 0 ? view.daysLeft : view.daysLeft === 0 ? 'Today' : 'Live'}
              </div>
              <div className="l">
                {view.daysLeft > 0 ? (
                  <>
                    {`day${view.daysLeft > 1 ? 's' : ''} to launch`}
                    <br />
                  </>
                ) : null}
                {view.launchLine}
              </div>
            </div>
          </div>
          <div className="kpi">
            <div>
              <span className={`badge ${view.statusClass}`}>● {view.status}</span>
              <div className="why">{view.why}</div>
            </div>
          </div>
          <div className="kpi">
            <div>
              <div className="n">
                {count.Live}
                <small> / {total}</small>
              </div>
              <div className="l">
                features live
                <br />
                {count.Tested} tested · {count.Built} built · {count['Being built'] + count.Planned}{' '}
                to go
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const stageClass = (s: string) => `s-${s.split(' ')[0]}`;

function FeatureTracker({ view }: { view: DashboardView }) {
  const { count, total } = view;
  const reversed = STAGES.slice().reverse();
  return (
    <section className="card">
      <div className="head">
        <div>
          <p className="eyebrow">Feature tracker</p>
          <h2>What&apos;s been built</h2>
        </div>
        <p>
          Progress = average of all features (Planned 0 · Being built 25 · Built 50 · Tested 75 ·
          Live 100). <span className="crit" /> launch-critical
        </p>
      </div>
      <div className="stagebar">
        {reversed.map((s) => (
          <span
            key={s}
            className={stageClass(s)}
            style={{ width: `${total ? (count[s] / total) * 100 : 0}%` }}
          />
        ))}
      </div>
      <div className="legend">
        {reversed.map((s) => (
          <span key={s}>
            <i className={stageClass(s)} />
            {s} · {count[s]}
          </span>
        ))}
      </div>
      <div className="tbl">
        <table id="features">
          <thead>
            <tr>
              <th>Feature</th>
              <th>Stage</th>
              <th>Tested on</th>
              <th>Test result</th>
              <th>Note</th>
            </tr>
          </thead>
          <tbody>
            {view.featureGroups.map((g) => (
              <FeatureGroup key={g.area} area={g.area} live={g.live} features={g.features} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function FeatureGroup({
  area,
  live,
  features,
}: {
  area: string;
  live: number;
  features: FeatureRow[];
}) {
  return (
    <>
      <tr className="area">
        <td colSpan={5}>
          {area}
          <span>
            {live} of {features.length} live
          </span>
        </td>
      </tr>
      {features.map((f) => {
        const k = STAGES.indexOf(f.s);
        return (
          <tr key={f.o + f.f}>
            <td>
              {f.f}
              {f.c ? <span className="crit" title="Launch-critical" /> : null}
            </td>
            <td>
              <div className="steps">
                {[0, 1, 2, 3, 4].map((i) => (
                  <i key={i} className={i <= k ? (f.s === 'Live' ? 'lv' : 'on') : ''} />
                ))}
                <b>{f.s}</b>
              </div>
            </td>
            <td>
              <span className="dev">
                {DEVICES.map((d) => (
                  <span key={d} className={f.t.includes(d) ? 'y' : ''}>
                    {d}
                  </span>
                ))}
              </span>
            </td>
            <td>
              {f.r === 'Passed' ? (
                <span className="pill ok">Passed</span>
              ) : f.r === 'Issue found' ? (
                <span className="pill bad">Issue found</span>
              ) : (
                <span className="pill na">Not yet</span>
              )}
            </td>
            <td className="note">{f.n}</td>
          </tr>
        );
      })}
    </>
  );
}

function Testing({ view }: { view: DashboardView }) {
  return (
    <section className="card">
      <div className="head">
        <div>
          <p className="eyebrow">Testing</p>
          <h2>Tested on each device</h2>
        </div>
      </div>
      <div className="tbl" style={{ margin: 0 }}>
        <table className="matrix">
          <thead>
            <tr>
              <th>Area</th>
              <th>Web</th>
              <th>Android</th>
              <th>iPhone</th>
            </tr>
          </thead>
          <tbody>
            {view.matrix.map((row) => (
              <tr key={row.area}>
                <td>{row.area}</td>
                {row.cells.map((cell, i) => (
                  <td key={DEVICES[i]}>
                    {cell === 'bad' ? (
                      <span className="pill bad" title="Must-fix problem open">
                        ✗
                      </span>
                    ) : cell === 'ok' ? (
                      <span className="pill ok">✓</span>
                    ) : (
                      <span className="pill na">–</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="prob">
        <div>
          <b style={{ color: 'var(--red)' }}>{view.must.length}</b>
          <span>Must fix before launch</span>
          <ul>
            {view.must.map((i) => (
              <li key={i.i}>{i.i}</li>
            ))}
          </ul>
        </div>
        <div>
          <b>{view.canWait}</b>
          <span>Can wait until after launch</span>
        </div>
      </div>
    </section>
  );
}

function ContentCard({ view }: { view: DashboardView }) {
  return (
    <section className="card">
      <div className="head">
        <div>
          <p className="eyebrow">Content</p>
          <h2>Ready for the app</h2>
        </div>
      </div>
      <div className="bars">
        {view.content.map((c) => (
          <div className="bar" key={c.c}>
            <div className="t">
              <b>{c.c}</b>
              <span>
                {c.d}
                {c.hasTotal ? ` / ${c.t}` : ''}
              </span>
            </div>
            {c.hasTotal ? (
              <div className="track">
                <div className="fill" style={{ width: `${c.widthPct}%` }} />
              </div>
            ) : null}
            <small>{c.n}</small>
          </div>
        ))}
      </div>
    </section>
  );
}

function Checklist({ view }: { view: DashboardView }) {
  return (
    <section className="card">
      <div className="head">
        <div>
          <p className="eyebrow">Launch checklist</p>
          <h2>{view.checklistTitle}</h2>
        </div>
      </div>
      <ul className="check">
        {view.checklist.map((c) => (
          <li key={c.o + c.i} className={c.d ? 'done' : ''}>
            <span className={`box ${c.d ? 'y' : ''}`}>{c.d ? '✓' : ''}</span>
            <span className="tx">{c.i}</span>
            <em>{c.w}</em>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Timeline({ view }: { view: DashboardView }) {
  const t = view.timeline;
  return (
    <section className="card">
      <div className="head">
        <div>
          <p className="eyebrow">Timeline</p>
          <h2>Milestones to launch</h2>
        </div>
        <p>{t.nextLabel}</p>
      </div>
      <div className="tlw">
        <div className="tl">
          <div className="axis" />
          <div className="past" style={{ width: t.pastWidth }} />
          {t.items.map((m) => (
            <div key={m.milestone + m.left}>
              <div
                className={`dot ${m.done ? 'done' : ''}${m.isLaunch ? 'big' : ''}${m.isNext ? 'next' : ''}`}
                style={{ left: m.left }}
              />
              <div className={`ms ${m.up ? 'up' : 'dn'}`} style={{ left: m.left }}>
                <div className="d">{m.label}</div>
                <div className="x">{m.milestone}</div>
              </div>
            </div>
          ))}
          {t.todayLeft ? (
            <div className="today" style={{ left: t.todayLeft }}>
              <span>TODAY</span>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function Decisions({ view }: { view: DashboardView }) {
  return (
    <section className="card">
      <div className="head">
        <div>
          <p className="eyebrow">Waiting on decisions</p>
          <h2>{view.decisionsTitle}</h2>
        </div>
        <p>Days waiting</p>
      </div>
      <ul className="dec">
        {view.decisions.length ? (
          view.decisions.map((x) => (
            <li key={x.q}>
              {x.q}
              <span className={`days ${x.cls}`}>
                {x.age} day{x.age === 1 ? '' : 's'}
              </span>
            </li>
          ))
        ) : (
          <li>Nothing waiting.</li>
        )}
      </ul>
    </section>
  );
}

function Changes({ view }: { view: DashboardView }) {
  return (
    <section className="card">
      <div className="head">
        <div>
          <p className="eyebrow">Recent changes</p>
          <h2>What changed</h2>
        </div>
      </div>
      <ul className="week">
        {view.changes.map((c) => (
          <li key={c.date + c.text}>
            <time>{c.date}</time>
            <span>{c.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Members({ view }: { view: DashboardView }) {
  const m = view.members;
  const live = m.live;
  return (
    <section className={`card after${live ? '' : 'off'}`}>
      <div className="head">
        <div>
          <p className="eyebrow">{m.eyebrow}</p>
          <h2>Members</h2>
        </div>
      </div>
      <div className="kp">
        <div>
          <b>{live && m.summary.trials != null ? m.summary.trials : '–'}</b>
          <span>Trials started</span>
        </div>
        <div>
          <b>{live && m.summary.conversion != null ? `${m.summary.conversion}%` : '–'}</b>
          <span>Trial to paid</span>
        </div>
        <div>
          <b>{live && m.summary.active != null ? m.summary.active : '–'}</b>
          <span>Active this week</span>
        </div>
      </div>
    </section>
  );
}
