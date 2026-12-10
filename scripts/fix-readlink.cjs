const fs = require('fs');

function patchError(err) {
  if (err && err.code === 'EISDIR') {
    const e = new Error(err.message);
    e.code = 'EINVAL';
    e.errno = -4071;
    e.syscall = err.syscall;
    e.path = err.path;
    return e;
  }
  return err;
}

const origReadlinkSync = fs.readlinkSync;
fs.readlinkSync = function (p, options) {
  try {
    return origReadlinkSync.call(fs, p, options);
  } catch (err) {
    throw patchError(err);
  }
};

const origReadlink = fs.readlink;
fs.readlink = function (p, options, cb) {
  if (typeof options === 'function') {
    cb = options;
    options = undefined;
  }
  return origReadlink.call(fs, p, options, (err, res) => {
    if (err) return cb(patchError(err));
    cb(null, res);
  });
};

if (fs.promises && fs.promises.readlink) {
  const origPromisesReadlink = fs.promises.readlink;
  fs.promises.readlink = async function (p, options) {
    try {
      return await origPromisesReadlink.call(fs.promises, p, options);
    } catch (err) {
      throw patchError(err);
    }
  };
}
