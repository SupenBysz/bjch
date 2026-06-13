'use strict';

const WINDOWS_REMOVE_RETRY_ERROR_CODES = new Set(['EBUSY', 'ENOTEMPTY', 'EPERM']);

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function createArchiveRuntimeTracker() {
  const runtimes = new Set();

  return {
    wrap(factory) {
      return (...args) => {
        const runtime = factory(...args);
        runtimes.add(runtime);
        return runtime;
      };
    },
    closeAll() {
      for (const runtime of runtimes) {
        try {
          runtime.close?.();
        } catch {
          // Test cleanup should still attempt to remove the temp directory.
        }
      }
      runtimes.clear();
    }
  };
}

function patchFsPromisesRmForArchiveRuntimeCleanup(fsp, tracker) {
  const originalRm = fsp.rm.bind(fsp);

  fsp.rm = async (targetPath, options = {}) => {
    tracker.closeAll();
    const removeOptions = {
      ...options,
      maxRetries: Math.max(options.maxRetries ?? 0, 10),
      retryDelay: Math.max(options.retryDelay ?? 0, 100)
    };

    for (let attempt = 0; attempt < 8; attempt += 1) {
      try {
        return await originalRm(targetPath, removeOptions);
      } catch (error) {
        const code = error && typeof error === 'object' ? error.code : null;
        const shouldRetry =
          process.platform === 'win32' &&
          WINDOWS_REMOVE_RETRY_ERROR_CODES.has(code) &&
          attempt < 7;
        if (!shouldRetry) {
          throw error;
        }
        await sleep(100 + attempt * 100);
      }
    }
  };

  return () => {
    fsp.rm = originalRm;
  };
}

module.exports = {
  createArchiveRuntimeTracker,
  patchFsPromisesRmForArchiveRuntimeCleanup
};
