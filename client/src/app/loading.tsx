/** Instant visual feedback during dynamic route transitions. */
export default function Loading() {
  return (
    <div className="w-full py-16 flex flex-col items-center justify-center gap-3 animate-fade-in">
      <div className="fixed top-0 inset-x-0 h-0.5 z-[100] bg-gradient-to-r from-indigo-500 via-cyan-400 to-purple-500 animate-pulse" />
      <div className="w-8 h-8 rounded-full border-2 border-indigo-500/30 border-t-cyan-400 animate-spin" />
    </div>
  );
}
