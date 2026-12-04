import { Fragment } from 'react';

type StartScreenProps = {
  handleStart: () => void;
};

const controls = [
  { keys: 'WASD', action: 'Move' },
  { keys: 'Scroll', action: 'Zoom' },
  { keys: 'Space', action: 'Reset zoom' },
  { keys: 'P', action: 'Open the gallery and see tasks' },
  { keys: '1-4', action: 'Change filter' },
];

export default function StartScreen({ handleStart }: StartScreenProps) {
  return (
    <div className="pointer-events-auto flex h-full items-center justify-center bg-black/30">
      <div className="flex flex-col items-center gap-8 rounded-2xl bg-yellow-500/70 px-12 py-10 shadow-xl">
        <h1 className="text-5xl font-bold text-black">A Walk in the Park</h1>

        <section className="flex flex-col items-center gap-3">
          <h2 className="text-sm font-semibold uppercase text-black">Controls</h2>
          <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2">
            {controls.map(({ keys, action }) => (
              <Fragment key={keys}>
                <dt className="justify-self-end">
                  <kbd className="rounded-md border bg-white/70 px-2 py-0.5 text-sm">{keys}</kbd>
                </dt>
                <dd>{action}</dd>
              </Fragment>
            ))}
          </dl>
        </section>

        <button
          onClick={handleStart}
          className="rounded-lg bg-amber-500 px-10 py-3 text-xl font-semibold text-black shadow transition hover:bg-amber-400"
        >
          Start
        </button>
      </div>
    </div>
  );
}
