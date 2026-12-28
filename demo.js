// Modo demo (?demo): respuestas inventadas con la forma de las APIs reales, sin claves ni red.
// IPs y dominios reservados para documentación (RFC 5737 y RFC 2606); el hash es el del fichero de prueba EICAR.
const DEMO_ONLY = location.hostname.endsWith('.github.io'); // en GitHub Pages no hay servidor: siempre demo
const DEMO = DEMO_ONLY || new URLSearchParams(location.search).has('demo');

const DEMO_DATA = (() => {
  const day = 86400, now = Math.floor(Date.now() / 1000);
  // n motores inventados: los primeros detectan, el resto da limpio
  const scan = (mal, sus, label, n = 70) => {
    const results = {};
    for (let i = 0; i < n; i++) {
      const category = i < mal ? 'malicious' : i < mal + sus ? 'suspicious' : 'harmless';
      results[`Demo Engine ${String(i + 1).padStart(2, '0')}`] = { category, result: category === 'harmless' ? 'clean' : label };
    }
    return { stats: { malicious: mal, suspicious: sus, harmless: n - mal - sus, undetected: 0, timeout: 0 }, results };
  };
  const vt = ({ stats, results }, attributes) => ({ data: { attributes: { last_analysis_stats: stats, last_analysis_results: results, ...attributes } } });
  const eicar = vt(scan(62, 0, 'EICAR-Test-File'), {
    meaningful_name: 'eicar.com', names: ['eicar.com', 'eicar.txt', 'antivirus-test.com'], size: 68, tags: ['test-file'],
    type_description: 'Text', magic: 'EICAR virus test files', reputation: 0,
    first_submission_date: now - 900 * day, last_analysis_date: now - day,
    md5: '44d88612fea8a8f36de82e1278abb02f', sha1: '3395856ce81f2b7382dee72602f798b642f14140',
    sha256: '275a021bbfb6489e54d471899f7db9d1663fc695ec2fe2a2c4538aabf651fd0f',
  });
  const abuse = (abuseConfidenceScore, totalReports, isTor, isp, domain, usageType) => ({ data: {
    abuseConfidenceScore, totalReports, isTor, isp, domain, usageType, countryCode: 'ZZ', numDistinctUsers: Math.ceil(totalReports / 4),
    lastReportedAt: totalReports ? new Date((now - day) * 1000).toISOString() : null,
  } });
  return {
    ip: {
      '203.0.113.66': vt(scan(17, 3, 'malware'), { country: 'ZZ', as_owner: 'Demo Bulletproof Hosting', asn: 64500, network: '203.0.113.0/24', reputation: -42 }),
      '192.0.2.45':   vt(scan(0, 4, 'suspicious'), { country: 'ZZ', as_owner: 'Demo VPN', asn: 64501, network: '192.0.2.0/24', reputation: -3 }),
      '198.51.100.7': vt(scan(0, 0, ''), { country: 'ZZ', as_owner: 'Demo Cloud', asn: 64502, network: '198.51.100.0/24', reputation: 5 }),
    },
    abuse: {
      '203.0.113.66': abuse(97, 412, true, 'Demo Bulletproof Hosting', 'hosting.example', 'Data Center/Web Hosting/Transit'),
      '192.0.2.45':   abuse(31, 9, false, 'Demo VPN', 'vpn.example', 'Data Center/Web Hosting/Transit'),
      '198.51.100.7': abuse(0, 0, false, 'Demo Cloud', 'cloud.example', 'Content Delivery Network'),
    },
    domain: {
      'banco-login.example': vt(scan(14, 2, 'phishing'), { registrar: 'Demo Registrar', reputation: -28, tld: 'example', creation_date: now - 4 * day, expiration_date: now + 361 * day, categories: { a: 'phishing', b: 'newly registered' }, tags: ['typosquatting'] }),
      'tienda.example':      vt(scan(0, 0, ''), { registrar: 'Demo Registrar', reputation: 12, tld: 'example', creation_date: now - 3200 * day, expiration_date: now + 400 * day, categories: { a: 'shopping' } }),
    },
    url: {
      'https://banco-login.example/verify': scan(19, 1, 'phishing'),
      'https://tienda.example/':            scan(0, 0, ''),
    },
    hash: Object.fromEntries(['md5', 'sha1', 'sha256'].map(k => [eicar.data.attributes[k], eicar])),
  };
})();

// Sustituye a fetch(API_BASE + url) cuando DEMO está activo; undefined = no está en la demo
function demoReply(url, opts) {
  const [, service, kind, ...rest] = url.split('/');
  const target = decodeURIComponent(rest.join('/'));
  if (service === 'abuseipdb') return DEMO_DATA.abuse[target];
  if (kind === 'url') {
    const sent = JSON.parse(opts.body).url;
    return DEMO_DATA.url[sent] && { data: { id: sent } };
  }
  if (kind === 'analysis') {
    const { stats, results } = DEMO_DATA.url[target];
    return { data: { attributes: { status: 'completed', stats, results } } };
  }
  return DEMO_DATA[kind]?.[target];
}
