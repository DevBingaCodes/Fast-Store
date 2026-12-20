export default function Login() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-950 p-4">
      <section className="w-full max-w-md rounded-md border-2 border-slate-300 bg-white p-7 sm:p-9">
        <div className="mb-7 flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-sm bg-primary text-white">
            <span className="material-symbols-outlined">storefront</span>
          </span>
          <div>
            <strong className="text-xl">FastStore</strong>
            <p className="text-xs text-muted">Administrator console</p>
          </div>
        </div>
        <h1 className="text-2xl font-extrabold">
          Administrator sign-in is being updated
        </h1>
        <p className="mt-2 text-sm text-muted">
          Password and registration-key sign-in have been retired. Administrator
          access will return when the new sign-in method is ready.
        </p>
      </section>
    </main>
  );
}
