'use strict';
// Local, user-selected files only. No crawling, globs, document links or remote fetches.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {TextDecoder} = require('util');

function requireValue(ok, message) {
  if (!ok) throw Object.assign(new Error(message), {audit:true});
}
function label(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 256 &&
    value.trim() === value && !/[\u0000-\u001f\u007f]/.test(value);
}
const reserved = /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i;
const sensitive = /(?:^|[._ -])(?:secrets?|tokens?|passwd|passwords?|credentials?|private|privacy|id_rsa|id_ed25519|id_ecdsa|id_dsa|pem|pfx|key|apikey|bearer|api[-_]?key|cookies?|auth|keychain|personal|confidential|privkey|keyfile|keyring|ssn|login|session|sessions|隐私|私人|密码|密钥|凭据|个人信息|ssh|env)(?:$|[._ -])/i;
function validatePath(file) {
  requireValue(label(file) && file.split('/').every(part =>
    part && !/^[. ]|[. ]$|[\\:*?"<>|%~]/.test(part) &&
    !reserved.test(part) && !sensitive.test(part)), 'unsafe, hidden or sensitive path');
}
function digest(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex');
}
function readScope(root) {
  requireValue(typeof root === 'string' && root.trim() && !/^[\\/]{2}/.test(root), 'local root required');
  const base = path.resolve(root);
  requireValue(!/^[\\/]{2}/.test(base),'network root forbidden');
  let ancestor = path.parse(base).root;
  for (const part of base.slice(ancestor.length).split(path.sep).filter(Boolean)) {
    ancestor = path.join(ancestor,part);
    requireValue(!fs.lstatSync(ancestor).isSymbolicLink(), 'root contains a link');
  }
  const rootStat = fs.lstatSync(base);
  requireValue(rootStat.isDirectory() && !rootStat.isSymbolicLink(), 'root must be a local directory');
  const actualRoot = fs.realpathSync.native(base);
  const seen = new Set();
  let remaining = 32 * 1024 * 1024;
  function reserve(file) {
    validatePath(file);
    const key = file.normalize('NFC').toLowerCase();
    requireValue(!seen.has(key), 'duplicate or case-colliding path');
    seen.add(key);
  }
  function read(file, extensions) {
    validatePath(file);
    if (!extensions.includes(path.extname(file).toLowerCase())) return {status:'unsupported'};
    const parts = file.split('/');
    let current = actualRoot, stat;
    for (let i=0; i<parts.length; i++) {
      current = path.join(current, parts[i]);
      try { stat = fs.lstatSync(current, {bigint:true}); }
      catch (e) { if (e.code === 'ENOENT') return {status:'missing'}; throw e; }
      requireValue(!stat.isSymbolicLink(), 'links are forbidden');
      requireValue(i === parts.length-1 ? stat.isFile() && stat.nlink === 1n : stat.isDirectory(),
        'expected an unlinked regular file or directory');
    }
    const real = fs.realpathSync.native(current);
    requireValue(path.relative(actualRoot,real).split(path.sep).join('/') === file, 'unexpected file alias');
    const size = Number(stat.size);
    requireValue(size <= 8 * 1024 * 1024 && size <= remaining, 'file size budget exceeded');
    remaining -= size;
    const fd = fs.openSync(current, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
    try {
      function unchanged() {
        const s = fs.fstatSync(fd, {bigint:true});
        requireValue(s.isFile() && s.nlink===1n && s.dev===stat.dev && s.ino===stat.ino &&
          s.size===stat.size && s.mtimeNs===stat.mtimeNs && s.ctimeNs===stat.ctimeNs,
          'file changed during audit');
      }
      unchanged();
      const bytes = Buffer.alloc(size);
      for (let n=0; n<size;) {
        const got = fs.readSync(fd,bytes,n,size-n,null);
        requireValue(got>0,'short read');
        n+=got;
      }
      unchanged();
      const hash = digest(bytes);
      let text;
      try { text = new TextDecoder('utf-8',{fatal:true}).decode(bytes); }
      catch (_) { return {status:'non-text',hash}; }
      if (text.includes('\0')) return {status:'non-text',hash};
      return {status:'present',text,hash};
    } finally { fs.closeSync(fd); }
  }
  function config(file) {
    reserve(file);
    const data = read(file,['.json']);
    requireValue(data.status==='present','readable UTF-8 JSON control file required');
    return data;
  }
  return {reserve,read,config};
}
module.exports={readScope,label,requireValue,validatePath};
