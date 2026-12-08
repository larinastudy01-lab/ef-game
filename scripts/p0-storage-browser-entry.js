import * as sync from '../src/utils/resultSync';
import { getStorageDiagnostics } from '../src/utils/storageDiagnostics';
import * as runtime from '../src/utils/resultStorageRuntime';
import * as store from '../src/utils/resultStore';
import { gameLocalStorage, gameSessionStorage } from '../src/temporaryGameTesting/runtime';
import { saveUnifiedResult } from '../src/utils/resultManager';
import { createTestAttempt } from '../src/utils/useTestAttempt';
window.storageAudit = { ...sync, ...runtime, ...store, getStorageDiagnostics, gameLocalStorage, gameSessionStorage, saveUnifiedResult, createTestAttempt };
