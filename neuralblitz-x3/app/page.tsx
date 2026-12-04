export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center gap-8 px-6 py-16">
      <header className="space-y-3">
        <p className="text-sm font-semibold uppercase tracking-widest text-zinc-500">DevMate / NeuralBlitz</p>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">Developer operations workspace</h1>
        <p className="max-w-2xl text-lg text-zinc-500">Explore DevMate&apos;s local command-line tools, provider integrations, terminal interface, and source code.</p>
      </header>
      <section className="grid gap-4 sm:grid-cols-2" aria-label="Workspace resources">
        <a className="rounded-xl border p-6 hover:border-zinc-500" href="https://github.com/NeuralBlitz/DevMate">
          <h2 className="text-xl font-semibold">Source repository</h2>
          <p className="mt-2 text-sm text-zinc-500">Review implementation, installation instructions and development history.</p>
        </a>
        <a className="rounded-xl border p-6 hover:border-zinc-500" href="https://github.com/NeuralBlitz/DevMate/actions">
          <h2 className="text-xl font-semibold">Build validation</h2>
          <p className="mt-2 text-sm text-zinc-500">Inspect CI jobs and current test results.</p>
        </a>
      </section>
      <aside className="rounded-xl border p-4 text-sm text-zinc-500">
        This page is a project landing page, not a remote shell. Commands run locally through the DevMate CLI; no hosted execution or provider credentials are configured here.
      </aside>
    </main>
  );
}
