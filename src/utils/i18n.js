// Los errores se escriben en español en las rutas y salen en el idioma que pide el navegador.
const EN = {
  'Demasiadas peticiones. Espera unos minutos.': 'Too many requests. Wait a few minutes.',
  'Error interno del servidor.': 'Internal server error.',
  'Error inesperado.': 'Unexpected error.',
  'API key de AbuseIPDB inválida.': 'Invalid AbuseIPDB API key.',
  'IP inválida o no analizable.': 'Invalid IP, or it cannot be analyzed.',
  'Límite de AbuseIPDB alcanzado.': 'AbuseIPDB limit reached.',
  'Timeout conectando con AbuseIPDB.': 'Timed out connecting to AbuseIPDB.',
  'Formato de IP inválido (solo IPv4 soportado por AbuseIPDB).': 'Invalid IP format (AbuseIPDB only supports IPv4).',
  'API key de VirusTotal inválida.': 'Invalid VirusTotal API key.',
  'Recurso no encontrado en VirusTotal.': 'Resource not found on VirusTotal.',
  'Límite de la API de VirusTotal alcanzado. Espera 1 minuto.': 'VirusTotal API limit reached. Wait 1 minute.',
  'Timeout conectando con VirusTotal.': 'Timed out connecting to VirusTotal.',
  'Formato de IP inválido (IPv4 o IPv6).': 'Invalid IP format (IPv4 or IPv6).',
  'Dominio inválido.': 'Invalid domain.',
  'URL no proporcionada.': 'No URL provided.',
  'Id de análisis inválido.': 'Invalid analysis id.',
  'Hash inválido. Use MD5 (32), SHA-1 (40) o SHA-256 (64) caracteres hex.': 'Invalid hash. Use MD5 (32), SHA-1 (40) or SHA-256 (64) hex characters.',
};

function translateErrors(req, res, next) {
  const json = res.json.bind(res);
  res.vary('Accept-Language');
  res.json = (body) => json(
    body?.error && req.acceptsLanguages('es', 'en') === 'en'
      ? { ...body, error: EN[body.error] ?? body.error }
      : body,
  );
  next();
}

module.exports = { EN, translateErrors };
