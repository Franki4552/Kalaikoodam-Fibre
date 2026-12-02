const os = require('os');

function getLanIpv4Addresses() {
  const interfaces = os.networkInterfaces();
  const addresses = [];

  for (const [name, entries] of Object.entries(interfaces)) {
    if (!entries) continue;
    for (const entry of entries) {
      if (entry.family === 'IPv4' && !entry.internal) {
        addresses.push({
          interface: name,
          address: entry.address,
        });
      }
    }
  }
  return addresses;
}

function getPrimaryLanUrl(port) {
  const list = getLanIpv4Addresses();
  const preferred =
    list.find((item) => item.address.startsWith('192.168.')) ||
    list.find((item) => item.address.startsWith('10.')) ||
    list[0];
  return preferred ? `http://${preferred.address}:${port}` : `http://localhost:${port}`;
}

module.exports = {
  getLanIpv4Addresses,
  getPrimaryLanUrl,
};
