import { Fragment, useRef, useState, type CSSProperties } from 'react';
import { useLang } from '../i18n/lang';
import type { Feature } from '../i18n/types';
import { carry } from '../lib';
import { TOOLS, toolGroups, type ToolGroup } from '../tools';
import { WORK } from '../work';
import { Picture } from './Picture';
import { Reel } from './Reel';
import { Viewer } from './Viewer';
import './story.css';

export function Story() {
  const { t } = useLang(), s = t.story;
  const line = useRef<HTMLParagraphElement>(null), [open, setOpen] = useState<number | null>(null);
  const shots: Feature[] = (['harvest', 'payload', 'alarm', 'video'] as const).map((id) => ({ picture: WORK[id].picture, name: t.work[id].name, what: t.work[id].what }));
  const shot = (i: number) => line.current!.querySelectorAll('button')[i];
  const total = s.parts.join(' ').split(' ').length;
  let n = 0;
  const at = () => ({ '--i': n++ / total } as CSSProperties);
  return (
    <section className="part light story" id="about">
      <h2>{s.title}</h2>
      <p className="story-line" ref={line}>
        {s.parts.map((part, i) => {
          const words = part.split(' '), end = words.pop();
          return (
            <Fragment key={part}>
              {words.map((w, j) => <Fragment key={j}><span style={at()}>{w}</span> </Fragment>)}
              <span className="story-end" style={at()}>
                {end} <button aria-label={`${t.wall.large}: ${shots[i].name}`} onClick={() => void carry(shot(i), () => setOpen(i))}><Picture name={shots[i].picture} alt="" sizes="(max-width: 700px) 30vw, 14vw" /></button>
              </span>{' '}
            </Fragment>
          );
        })}
      </p>
      <div className="story-more">
        <div>{s.text.map((p) => <p key={p}>{p}</p>)}</div>
        <dl>{s.facts.map((f) => <div key={f.k}><dt>{f.k}</dt><dd>{f.v}</dd></div>)}</dl>
      </div>
      <Tools />
      {open !== null && <Viewer shots={shots} start={open} onClose={(i) => void carry(null, () => setOpen(null), () => shot(i))} />}
    </section>
  );
}

function Tools() {
  const { t } = useLang(), s = t.story;
  const [[group, tool], setTool] = useState<[ToolGroup, string]>(['language', 'TypeScript']);
  return (
    <div className="tools">
      <div className="part-head"><h3>{s.tools}</h3><p>{s.pick}</p></div>
      <div className="tool-groups">
        {toolGroups.map((g) => (
          <div key={g} role="group" aria-label={s.groups[g]}>
            <p>{s.groups[g]}</p>
            {Object.keys(TOOLS[g]).map((name) => <button key={name} aria-pressed={name === tool} onClick={() => setTool([g, name])}>{name}</button>)}
          </div>
        ))}
      </div>
      <Reel key={tool} title={tool} items={TOOLS[group][tool].map((id) => ({ picture: WORK[id].picture, name: t.work[id].name, what: t.work[id].what }))} />
    </div>
  );
}
