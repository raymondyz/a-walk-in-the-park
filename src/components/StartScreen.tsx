
type StartScreenProps = {
  handleStart: () => void;
}

export default function StartScreen({ handleStart }: StartScreenProps) {
  return (
    <div className="pointer-events-auto flex-1 h-full min-h-0 min-w-0 flex justify-center items-center">
      <button onClick={handleStart} className="h-20 w-20 bg-amber-500"></button>
    </div>
  )
}