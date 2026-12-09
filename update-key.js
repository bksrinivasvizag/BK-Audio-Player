// BK Audio Player — checking that a new version really comes from this project
//
// Every release carries latest.yml (Windows) and latest-mac.yml (Mac): the version, the installer's name, size and
// checksum. The build signs each with the project's private key (the GitHub secret UPDATE_SIGNING_KEY, see
// build/sign-update.js) and adds latest.yml.sig / latest-mac.yml.sig. The app installs a new version by itself only
// when that signature matches the public key below and the downloaded installer matches the signed checksum. Someone
// who can upload files to the releases page, but doesn't have the private key, can't make the app install anything.
// A release without a valid signature is only offered as a download page.
'use strict';
const crypto = require('crypto');

// Ed25519, SPKI (DER) in base64. A new key pair: node build/sign-update.js --new-key
const PUBLIC_KEY = 'MCowBQYDK2VwAyEA+k1w/oJCWYQ2yT7QtjCkKVUZlbaB0E4QkZSF1Vx+MNA=';

const publicKey = () => crypto.createPublicKey({ key: Buffer.from(PUBLIC_KEY, 'base64'), format: 'der', type: 'spki' });

// text: the .yml exactly as downloaded; sig: the .sig file (base64)
function verify(text, sig) {
  try {
    const s = Buffer.from(String(sig || '').trim(), 'base64');
    if (s.length !== 64) return false;
    return crypto.verify(null, Buffer.from(text, 'utf8'), publicKey(), s);
  } catch { return false; }
}

module.exports = { PUBLIC_KEY, publicKey, verify };
