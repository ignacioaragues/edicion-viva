// Contenido privado: solo se obtiene de Supabase con la sesión del titular.
import '../../account-sync.js';
const publicPoems = window.ED_DICKINSON_POEMS || {};
const account = window.EdicionVivaAccount;
const status = document.getElementById('dickinson-private-status');
let initialUser = null;
let privateCount = 0;
try {
  await account.ready;
  initialUser = account.user?.id || null;
  if (initialUser) {
    const { data, error } = await account.client.from('edition_private_poems')
      .select('poem_id,payload').eq('work_id','dickinson-poemas').eq('user_id',initialUser);
    if (error) throw error;
    if (account.user?.id !== initialUser) { location.reload(); throw new Error('La sesión cambió'); }
    const privatePoems = {};
    for (const row of data || []) {
      if (/^J\d+$/.test(row.poem_id) && row.payload?.id === row.poem_id && Array.isArray(row.payload.lines)) {
        privatePoems[row.poem_id] = { ...row.payload, private: true };
      }
    }
    privateCount = Object.keys(privatePoems).length;
    window.ED_DICKINSON_POEMS = Object.freeze({...publicPoems, ...privatePoems});
    status.textContent = privateCount ? 'Biblioteca personal · ' + privateCount + ' poemas privados incluidos.' : 'Sesión iniciada · no hay poemas privados para esta cuenta.';
  } else {
    status.textContent = 'Lectura pública · iniciá sesión para acceder a tu biblioteca personal.';
  }
} catch (err) {
  status.textContent = 'No se pudo cargar la biblioteca personal. La edición pública sigue disponible.';
  console.warn('Dickinson: acceso privado no disponible',err);
}
account?.subscribe(({user}) => {
  if ((user?.id || null) !== initialUser) {
    window.ED_DICKINSON_POEMS = publicPoems;
    document.getElementById('dickinson-poem-list')?.replaceChildren();
    document.getElementById('dickinson-poem-index')?.replaceChildren();
    location.reload();
  }
});
await import('./reader.js');
