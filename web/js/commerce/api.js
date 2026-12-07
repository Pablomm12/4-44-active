// Comunicación con la Store API de WooCommerce y datos guardados del navegador.
A444.api = (() => {
  const base = window.ACTIVE444?.apiBase || '/store-api/';
  const tokenKey = 'active444-cart-token-v1';
  const pendingKey = 'active444-payment-v1';
  const pendingTTL = 60 * 60 * 1000;
  const paymentHosts = [
    'pay.pagos.crezcamos.com',
    'pay.crezcapay.probamos.co',
    'tienda3.tiendascrezcapay.com',
  ];

  const getStored = (key) => {
    try {
      return sessionStorage.getItem(key) || '';
    } catch {
      return '';
    }
  };
  const putStored = (key, value) => {
    try {
      if (value) sessionStorage.setItem(key, value);
      else sessionStorage.removeItem(key);
    } catch {}
  };
  let token = getStored(tokenKey);
  const hasToken = () => !!token;

  // Intento de pago en curso. Se guarda en localStorage para que lo vean todas las pestañas
  // y caduca para no bloquear el navegador. native.php usa la misma clave para liberarlo.
  // No cubre otros dispositivos: eso solo se puede garantizar en el servidor.
  function getPending() {
    try {
      const pending = JSON.parse(localStorage.getItem(pendingKey) || 'null');
      if (pending && Date.now() - pending.started < pendingTTL) return pending;
      if (pending) localStorage.removeItem(pendingKey);
    } catch {}
    return null;
  }
  function setPending(value) {
    try {
      if (value) {
        localStorage.setItem(pendingKey, JSON.stringify({ ...value, started: Date.now() }));
      } else localStorage.removeItem(pendingKey);
    } catch {}
  }
  // El evento «storage» solo llega a las demás pestañas.
  function onPendingChange(callback) {
    window.addEventListener('storage', (event) => {
      if (event.key === pendingKey || event.key === null) callback();
    });
  }

  // Devuelve la URL solo si es HTTPS y de un destino de pago conocido.
  function safePaymentURL(value) {
    try {
      const url = new URL(value);
      const safe =
        url.protocol === 'https:' &&
        !url.username &&
        !url.password &&
        !url.port &&
        paymentHosts.includes(url.hostname);
      return safe ? url : null;
    } catch {
      return null;
    }
  }

  // Lee solo el texto del fragmento inerte. El HTML recibido queda fuera de la página.
  const plain = (value) => {
    const template = document.createElement('template');
    template.innerHTML = value || '';
    return template.content.textContent;
  };

  // «uncertain» marca los errores en los que no sabemos si la tienda procesó la solicitud.
  const uncertainError = (message) => {
    const error = Error(message);
    error.uncertain = true;
    return error;
  };

  async function request(path, body) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), path === 'checkout' ? 100000 : 30000);
    try {
      const headers = { Accept: 'application/json' };
      if (token) headers['Cart-Token'] = token;
      if (body) headers['Content-Type'] = 'application/json';

      let response;
      try {
        response = await fetch(base + path, {
          method: body ? 'POST' : 'GET',
          headers,
          body: body ? JSON.stringify(body) : undefined,
          credentials: 'omit',
          signal: controller.signal,
        });
      } catch {
        throw uncertainError('No se pudo confirmar la respuesta de la tienda. Revisa tu conexión.');
      }

      const fresh = response.headers.get('Cart-Token');
      if (fresh) {
        token = fresh;
        putStored(tokenKey, token);
      }

      let data;
      try {
        data = await response.json();
      } catch {
        throw uncertainError('La tienda devolvió una respuesta que no pudimos confirmar.');
      }

      if (!response.ok) {
        const error = Error(plain(data.message) || 'No pudimos completar la solicitud.');
        error.code = data.code;
        error.uncertain = response.status >= 500;
        throw error;
      }
      return data;
    } finally {
      clearTimeout(timeout);
    }
  }

  return {
    request,
    hasToken,
    getPending,
    setPending,
    onPendingChange,
    safePaymentURL,
    plain,
    uncertainError,
  };
})();
