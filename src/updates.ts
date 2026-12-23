/**
 * Versiones nuevas: se buscan al abrir la app, al volver a ella y cada 10 minutos.
 * La recarga espera a que no haya un formulario abierto ni una foto a medio elegir.
 */
let ready = false;
let picking = false;

const editing = () => /^#\/(nuevo|editar|ajustes)/.test(location.hash);

function apply() {
  if (ready && !picking && !editing()) {
    ready = false;
    location.reload();
  }
}

/** Se llama al abrir la cámara o la galería. Termina con el siguiente toque o cambio de pantalla. */
export function holdUpdates() {
  picking = true;
}

function release() {
  picking = false;
  apply();
}

export async function watchUpdates() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  let installed = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // La primera instalación también avisa, pero entonces ya se está viendo la última versión.
    ready = installed;
    installed = true;
    apply();
  });
  addEventListener('hashchange', release);
  addEventListener('pointerdown', () => { if (picking) release(); });

  try {
    const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
    const check = () => { if (document.visibilityState === 'visible') registration.update().catch(() => {}); };
    check();
    document.addEventListener('visibilitychange', check);
    setInterval(check, 600_000);
  } catch (reason) {
    console.warn('Encaja: sin modo instalable', reason);
  }
}
