// Signs the update files of a build (see update-key.js):
//   node build/sign-update.js dist/latest.yml [dist/latest-mac.yml …]
//     → dist/latest.yml.sig  (the private key comes from the environment variable UPDATE_SIGNING_KEY, PEM text)
//   node build/sign-update.js --new-key <folder>
//     → a new key pair in <folder>: put the private key in the GitHub secret UPDATE_SIGNING_KEY and the public
//       key in update-key.js (apps already installed then only accept releases signed with the new key once they
//       have a version that has it: change the key only if the old one was lost or leaked)
// The build stops when the key is missing or doesn't belong to the public key in update-key.js: a release the
// installed apps can't check would not update them by itself.
'use strict';
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const updateKey = require('../update-key');

const args = process.argv.slice(2);
if (args[0] === '--new-key') {
  const dir = args[1];
  if (!dir) { console.error('usage: node build/sign-update.js --new-key <folder>'); process.exit(1); }
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'update-signing-key.pem');
  if (fs.existsSync(file)) { console.error(`${file} exists already: not replaced`); process.exit(1); }
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  fs.writeFileSync(file, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 });
  const pub = publicKey.export({ type: 'spki', format: 'der' }).toString('base64');
  fs.writeFileSync(path.join(dir, 'update-public-key.txt'), pub + '\n');
  console.log(`private key: ${file}\npublic key (for update-key.js): ${pub}`);
  process.exit(0);
}

const pem = process.env.UPDATE_SIGNING_KEY;
if (!pem || !pem.trim()) {
  console.error('::error::Missing secret UPDATE_SIGNING_KEY (the private key that signs latest.yml / latest-mac.yml)');
  process.exit(1);
}
let key;
try { key = crypto.createPrivateKey(pem); } catch (e) { console.error('::error::UPDATE_SIGNING_KEY is not a valid private key: ' + e.message); process.exit(1); }
const files = args.filter(Boolean);
if (!files.length) { console.error('usage: node build/sign-update.js dist/latest.yml'); process.exit(1); }
for (const f of files) {
  const text = fs.readFileSync(f, 'utf8');
  const sig = crypto.sign(null, Buffer.from(text, 'utf8'), key).toString('base64');
  if (!updateKey.verify(text, sig)) {
    console.error(`::error::UPDATE_SIGNING_KEY does not belong to the public key in update-key.js — ${path.basename(f)} not signed`);
    process.exit(1);
  }
  fs.writeFileSync(f + '.sig', sig + '\n');
  console.log(`signed ${f} → ${path.basename(f)}.sig`);
}
