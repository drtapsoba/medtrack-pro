// ===== APP INITIALIZATION =====
async function initApp() {
  try {
    await DB.open();
    await DB.seedUsers();

    // Enter key on login
    ['login-username','login-password'].forEach(id => {
      document.getElementById(id)?.addEventListener('keydown', e => { if (e.key === 'Enter') Auth.login(); });
    });

    // Responsive: show hamburger button
    const ham = document.getElementById('ham-btn');
    if (ham) ham.style.display = '';

    // Restore session
    const restored = await Auth.restore();
    if (restored) {
      await UI.initShell();
      Router.go('dashboard');
    } else {
      document.getElementById('view-login').style.display = '';
      document.getElementById('app-shell').style.display = 'none';
    }

    // Register service worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }

  } catch (e) {
    console.error('App init error:', e);
    document.getElementById('view-login').style.display = '';
  }
}

document.addEventListener('DOMContentLoaded', initApp);
