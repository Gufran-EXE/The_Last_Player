import { STUDIO_NAME } from '@/narrative'

/** Title block: logo, studio name. The logo has a faint red/green ghost, always on, never animated. */
export function LauncherLogo() {
  return (
    <header className="select-none">
      <p className="text-lg tracking-[0.5em] text-term-dim uppercase sm:text-xl">{STUDIO_NAME} presents</p>
      <h1 className="relative mt-1 font-title text-4xl leading-none font-semibold tracking-[0.28em] text-bone uppercase sm:text-6xl lg:text-7xl">
        <span aria-hidden="true" className="absolute inset-0 -translate-x-[2px] text-blood opacity-40 mix-blend-screen">
          The Last Player
        </span>
        <span aria-hidden="true" className="absolute inset-0 translate-x-[2px] text-term opacity-30 mix-blend-screen">
          The Last Player
        </span>
        <span
          className="relative"
          style={{ textShadow: '0 0 14px rgba(95,174,110,0.3), 0 0 46px rgba(95,174,110,0.14)' }}
        >
          The Last Player
        </span>
      </h1>
      <p className="mt-3 text-xl tracking-[0.35em] text-grey uppercase">A DUSTLINE Server 04 story</p>
    </header>
  )
}
