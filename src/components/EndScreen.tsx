type EndScreenProps = {
  handlePlayAgain: () => void;
};

export default function EndScreen({ handlePlayAgain }: EndScreenProps) {
  return (
    <div className="pointer-events-auto flex h-full items-center justify-center bg-black/30">
      <div className="flex max-w-2xl flex-col items-center gap-8 rounded-2xl bg-yellow-500/70 px-12 py-10 shadow-xl">
        <h1 className="text-center text-3xl font-bold text-black">
          Congratulations, you completed all the tasks, and gathered a lot of amazing photos while doing it!
        </h1>

        <button
          onClick={handlePlayAgain}
          className="rounded-lg bg-amber-500 px-10 py-3 text-xl font-semibold text-black shadow transition hover:bg-amber-400"
        >
          Play again
        </button>
      </div>
    </div>
  );
}
