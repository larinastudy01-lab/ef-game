// Disposable loopback PostgreSQL/PostgREST/Auth fixture. Never reads .env or production credentials.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const crypto = require('node:crypto'), net = require('node:net');
const { spawnSync, spawn } = require('node:child_process');
const root = path.resolve(__dirname, '..'), work = path.join(root, '.tmp/p0-concurrency');
const configPath = path.join(work, 'runtime-private.json');
const cleanEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => /^(SystemRoot|WINDIR|COMSPEC|PATH|TEMP|TMP)$/i.test(key)));
const hash = text => crypto.createHash('sha256').update(text).digest('hex');
function config() {
  const c = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  if (c.kind !== 'ef-p0-concurrency-synthetic-v1' || c.host !== '127.0.0.1'
      || !/^p0conc_[a-f0-9]{12}$/.test(c.database)
      || !path.resolve(c.runtime).startsWith(path.resolve(os.tmpdir()) + path.sep + 'ef-p0-concurrency-')
      || c.dataDir !== path.join(c.runtime, 'pgdata')) throw Error('ISOLATED_DATABASE_GUARD');
  return c;
}
function command(c, name, args, input) {
  const result = spawnSync(path.join(c.tools, 'pg-core/pgsql/bin', name + '.exe'), args, {
    windowsHide: true, encoding: 'utf8', input, timeout: 60000, maxBuffer: 8 * 1024 * 1024,
    env: { ...cleanEnv, PGPASSWORD: c.adminPassword, PGCLIENTENCODING: 'UTF8' },
  });
  fs.appendFileSync(path.join(work, 'database-private.log'), JSON.stringify({ name, status: result.status, stdout: result.stdout, stderr: result.stderr }) + '\n');
  if (result.status !== 0) throw Error('ISOLATED_COMMAND_FAILED_' + name);
  return result.stdout.trim();
}
function sql(c, query, database = c.database) {
  if (database !== c.database && database !== 'postgres') throw Error('DATABASE_TARGET_GUARD');
  return command(c, 'psql', ['-X', '-h', c.host, '-p', String(c.port), '-U', c.adminUser,
    '-d', database, '-A', '-t', '-v', 'ON_ERROR_STOP=1', '-f', '-'], query);
}
function verify(c) {
  const identity = JSON.parse(sql(c, "select json_build_object('host',inet_server_addr(),'port',inet_server_port(),'database',current_database(),'dataDirectory',current_setting('data_directory'),'version',version(),'systemIdentifier',(select system_identifier::text from pg_control_system()))"));
  if (identity.host !== c.host || identity.port !== c.port || identity.database !== c.database
      || path.resolve(identity.dataDirectory) !== path.resolve(c.dataDir)) throw Error('LIVE_DATABASE_IDENTITY_MISMATCH');
  return identity;
}
async function freePort() {
  return new Promise((resolve, reject) => { const server = net.createServer(); server.on('error', reject);
    server.listen(0, '127.0.0.1', () => { const port = server.address().port; server.close(() => resolve(port)); }); });
}
function launch(c, name, executable, args, env) {
  const log = fs.openSync(path.join(work, name + '-private.log'), 'a');
  const child = spawn(executable, args, { cwd: c.runtime, detached: true, windowsHide: true,
    env: { ...cleanEnv, ...env }, stdio: ['ignore', log, log] });
  fs.closeSync(log); child.unref();
  c.services.push({ name, pid: child.pid, executable });
  fs.writeFileSync(configPath, JSON.stringify(c, null, 2));
}
async function healthy(url) {
  for (let n = 0; n < 40; n++) {
    try { if ((await fetch(url, { signal: AbortSignal.timeout(1000) })).ok) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  throw Error('ISOLATED_SERVICE_HEALTH_TIMEOUT');
}
function sign(c, claims) {
  const head = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({ iss: c.authOrigin, aud: 'authenticated', iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 86400, ...claims })).toString('base64url');
  return head + '.' + body + '.' + crypto.createHmac('sha256', c.jwtSecret).update(head + '.' + body).digest('base64url');
}
async function init() {
  fs.mkdirSync(work, { recursive: true });
  if (fs.existsSync(configPath)) throw Error('REFUSE_REPLACING_EXISTING_FIXTURE');
  const tools = path.resolve(process.env.EF_P0_NATIVE_TOOLS || '.tmp/p0c2/tools/native-windows');
  for (const name of ['pg-core/pgsql/bin/initdb.exe', 'auth.exe', 'postgrest/postgrest.exe']) {
    if (!fs.existsSync(path.join(tools, name))) throw Error('NATIVE_TEST_TOOL_MISSING');
  }
  const runtime = fs.mkdtempSync(path.join(os.tmpdir(), 'ef-p0-concurrency-'));
  if (/[^\x00-\x7f]/.test(runtime)) throw Error('NATIVE_RUNTIME_REQUIRES_ASCII_TEMP_PATH');
  // PostgreSQL's Windows support files also require an ASCII executable path.
  const toolsAlias = path.join(runtime, 'tools');
  fs.symlinkSync(tools, toolsAlias, 'junction');
  const c = { kind: 'ef-p0-concurrency-synthetic-v1', host: '127.0.0.1', port: await freePort(),
    authPort: await freePort(), restPort: await freePort(), tools: toolsAlias, runtime, dataDir: path.join(runtime, 'pgdata'),
    database: 'p0conc_' + crypto.randomBytes(6).toString('hex'), adminUser: 'p0conc_admin', services: [],
    adminPassword: crypto.randomBytes(32).toString('hex'), authPassword: crypto.randomBytes(32).toString('hex'),
    restPassword: crypto.randomBytes(32).toString('hex'), jwtSecret: crypto.randomBytes(48).toString('hex') };
  c.authOrigin = 'http://127.0.0.1:' + c.authPort;
  c.restOrigin = 'http://127.0.0.1:' + c.restPort;
  fs.writeFileSync(configPath, JSON.stringify(c, null, 2), { flag: 'wx' });
  const pw = path.join(runtime, 'password-private.txt'); fs.writeFileSync(pw, c.adminPassword);
  command(c, 'initdb', ['-D', c.dataDir, '-U', c.adminUser, '--pwfile', pw, '--encoding=UTF8', '--locale=C', '--auth=scram-sha-256']);
  fs.appendFileSync(path.join(c.dataDir, 'postgresql.conf'), `\nlisten_addresses='127.0.0.1'\nport=${c.port}\nshared_buffers='64MB'\nmax_connections=40\nlog_statement='none'\n`);
  return bootstrap(c);
}
async function bootstrap(c) {
  const { tools, runtime } = c;
  command(c, 'pg_ctl', ['start', '-D', c.dataDir, '-l', path.join(runtime, 'postgres-private.log'), '-w', '-t', '30']);
  sql(c, 'create database ' + c.database, 'postgres');
  sql(c, `create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create role supabase_auth_admin login noinherit password '${c.authPassword}'; create schema auth authorization supabase_auth_admin;
    create role authenticator login noinherit password '${c.restPassword}'; grant anon,authenticated,service_role to authenticator;
    grant usage on schema public,auth to anon,authenticated,service_role; create extension pgcrypto;`);
  sql(c, 'alter role supabase_auth_admin set search_path=auth,public;');
  return servicesAndSchema(c);
}
async function servicesAndSchema(c) {
  const { tools, runtime } = c;
  sql(c, "do $$ begin if not exists(select 1 from pg_roles where rolname='postgres') then create role postgres nologin; end if; end $$;");
  const uri = (user, password) => `postgres://${user}:${password}@127.0.0.1:${c.port}/${c.database}?sslmode=disable`;
  launch(c, 'auth', path.join(tools, 'auth.exe'), [], {
    GOTRUE_DB_DRIVER: 'postgres', DATABASE_URL: uri('supabase_auth_admin', c.authPassword), GOTRUE_DB_NAMESPACE: 'auth',
    GOTRUE_API_HOST: '127.0.0.1', GOTRUE_API_PORT: String(c.authPort), API_EXTERNAL_URL: c.authOrigin,
    GOTRUE_SITE_URL: 'http://127.0.0.1', GOTRUE_JWT_SECRET: c.jwtSecret, GOTRUE_JWT_EXP: '86400',
    GOTRUE_JWT_AUD: 'authenticated', GOTRUE_JWT_ADMIN_ROLES: 'service_role', GOTRUE_JWT_DEFAULT_GROUP_NAME: 'authenticated',
    GOTRUE_JWT_ISSUER: c.authOrigin, GOTRUE_DISABLE_SIGNUP: 'true', GOTRUE_MAILER_AUTOCONFIRM: 'true',
    GOTRUE_DB_MAX_POOL_SIZE: '4', GOTRUE_DB_ADVISOR_ENABLED: 'false', GOTRUE_TRACING_ENABLED: 'false', GOTRUE_METRICS_ENABLED: 'false',
  });
  await healthy(c.authOrigin + '/health');
  // Supabase's JWT SQL helpers; required by the repository policies, not an Auth bypass.
  sql(c, `create or replace function auth.uid() returns uuid language sql stable as $$
    select coalesce(nullif(current_setting('request.jwt.claim.sub',true),''),nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid $$;
    create or replace function auth.role() returns text language sql stable as $$ select nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'role' $$;
    create or replace function auth.jwt() returns jsonb language sql stable as $$ select nullif(current_setting('request.jwt.claims',true),'')::jsonb $$;
    grant execute on all functions in schema auth to anon,authenticated,service_role;`);
  const sources = [];
  const storageRoot = path.resolve(process.env.EF_P0_STORAGE_SQL || '.tmp/p0c4/official-storage');
  for (const name of ['0002-storage-schema.sql','0003-pathtoken-column.sql','0004-add-migrations-rls.sql','0007-add-rls-to-buckets.sql','0008-add-public-to-buckets.sql','0013-add-bucket-custom-limits.sql','0014-use-bytes-for-max-size.sql']) {
    const text = fs.readFileSync(path.join(storageRoot, name), 'utf8');
    sql(c, "set storage.install_roles='false';\n" + text); sources.push({ source: 'storage/' + name, sha256: hash(text) });
  }
  sql(c, 'grant usage on schema storage to anon,authenticated,service_role; grant all on all tables in schema storage to anon,authenticated,service_role; grant execute on all functions in schema storage to anon,authenticated,service_role;');
  for (const name of ['01_CREATE_AUTH_PATIENTS_RESULTS.sql','03_CREATE_NOTES_REMINDERS.sql','04_CREATE_RESEARCH_RECOMMENDATION.sql','07_CREATE_CLINICIAN_APPLICATIONS.sql','08_CREATE_ACCESS_CONSENT.sql','09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql','10_FIX_PATIENT_CREATION_RPC.sql']) {
    const text = fs.readFileSync(path.join(root, 'supabase/rebuild', name), 'utf8'); sql(c, text);
    sources.push({ source: 'supabase/rebuild/' + name, sha256: hash(text) });
  }
  const rpc = fs.readFileSync(path.join(root, 'supabase/migrations/20260901_fix_recommendation_participant_rpc.sql'), 'utf8');
  sql(c, rpc); sources.push({ source: 'supabase/migrations/20260901_fix_recommendation_participant_rpc.sql', sha256: hash(rpc) });
  c.sources = sources;
  fs.writeFileSync(configPath, JSON.stringify(c, null, 2));
  return restAndEvidence(c);
}
async function restAndEvidence(c) {
  const { tools, runtime, sources } = c;
  const uri = (user, password) => `postgres://${user}:${password}@127.0.0.1:${c.port}/${c.database}?sslmode=disable`;
  const restConfig = path.join(runtime, 'postgrest-private.conf');
  fs.writeFileSync(restConfig, `db-uri = "${uri('authenticator',c.restPassword)}"\ndb-schemas = "public"\ndb-anon-role = "anon"\ndb-pool = 4\njwt-secret = "${c.jwtSecret}"\nserver-host = "127.0.0.1"\nserver-port = ${c.restPort}\n`);
  launch(c, 'postgrest', path.join(tools, 'postgrest/postgrest.exe'), [restConfig], {
    PATH: path.join(tools, 'pg-core/pgsql/bin') + path.delimiter + (cleanEnv.PATH || cleanEnv.Path || ''),
  });
  await healthy(c.restOrigin + '/');
  const evidence = { createdAt: new Date().toISOString(), environment: 'native PostgreSQL/PostgREST/Auth, not a standard Supabase stack',
    identity: { ...verify(c), dataDirectory: "<owned temporary cluster>", dataDirectoryVerified: true }, poolSize: 4, sources, productionConnections: 0, productionTestWrites: 0 };
  fs.mkdirSync(path.join(root, 'artifacts/p0-concurrency'), { recursive: true });
  fs.writeFileSync(path.join(root, 'artifacts/p0-concurrency/database-environment.json'), JSON.stringify(evidence, null, 2));
  console.log(JSON.stringify({ status: 'PASS', database: c.database, nativeDatabaseCreated: true, productionConnections: 0 }));
}
async function seed() {
  const c = config(); verify(c);
  const file = path.join(work, 'accounts-private.json');
  if (fs.existsSync(file)) throw Error('REFUSE_REPLACING_TEST_IDENTITIES');
  const accounts = [];
  for (let index = 0; index < 20; index++) {
    const email = 'concurrency-' + crypto.randomBytes(8).toString('hex') + '@example.invalid';
    const password = crypto.randomBytes(28).toString('hex');
    const response = await fetch(c.authOrigin + '/admin/users', { method: 'POST', headers: { Authorization: 'Bearer ' + sign(c, { role: 'service_role' }), 'Content-Type': 'application/json' }, body: JSON.stringify({ email,password,email_confirm:true }) });
    const user = await response.json(); if (!response.ok) throw Error('FIXTURE_USER_CREATE_' + response.status);
    const patientId = crypto.randomUUID();
    sql(c, `insert into public.patients(id,guardian_id,nickname,birth_date) values('${patientId}','${user.id}','Synthetic ${index}','2021-01-01');`);
    accounts.push({ index, email,password,ownerId:user.id,patientId });
  }
  fs.writeFileSync(file, JSON.stringify(accounts), { flag: 'wx' });
  console.log(JSON.stringify({ ordinaryTestAccounts: accounts.length, productionTestWrites: 0 }));
}
if (require.main === module) (async () => {
  if (process.argv[2] === 'restart') {
    const c = config();
    for (const port of [c.port, c.authPort, c.restPort]) {
      await new Promise((resolve, reject) => {
        const listener = net.createServer(); listener.once('error', () => reject(Error('OWNED_FIXTURE_PORT_IN_USE')));
        listener.listen(port, c.host, () => listener.close(resolve));
      });
    }
    command(c, 'pg_ctl', ['start', '-D', c.dataDir, '-l', path.join(c.runtime, 'postgres-private.log'), '-w', '-t', '30']);
    verify(c);
    c.services = [];
    const uri = `postgres://supabase_auth_admin:${c.authPassword}@127.0.0.1:${c.port}/${c.database}?sslmode=disable`;
    launch(c, 'auth', path.join(c.tools, 'auth.exe'), [], {
      GOTRUE_DB_DRIVER: 'postgres', DATABASE_URL: uri, GOTRUE_DB_NAMESPACE: 'auth', GOTRUE_API_HOST: c.host,
      GOTRUE_API_PORT: String(c.authPort), API_EXTERNAL_URL: c.authOrigin, GOTRUE_SITE_URL: 'http://127.0.0.1',
      GOTRUE_JWT_SECRET: c.jwtSecret, GOTRUE_JWT_EXP: '86400', GOTRUE_JWT_AUD: 'authenticated',
      GOTRUE_JWT_ADMIN_ROLES: 'service_role', GOTRUE_JWT_DEFAULT_GROUP_NAME: 'authenticated', GOTRUE_JWT_ISSUER: c.authOrigin,
      GOTRUE_DISABLE_SIGNUP: 'true', GOTRUE_MAILER_AUTOCONFIRM: 'true', GOTRUE_DB_MAX_POOL_SIZE: '4',
      GOTRUE_DB_ADVISOR_ENABLED: 'false', GOTRUE_TRACING_ENABLED: 'false', GOTRUE_METRICS_ENABLED: 'false',
    });
    await healthy(c.authOrigin + '/health');
    return restAndEvidence(c); // Existing fixture data and RLS are retained, no bootstrap/schema changes.
  }
  if (process.argv[2] === 'init') return init();
  if (process.argv[2] === 'resume-bootstrap') {
    const c = config();
    if (c.services.length || !fs.existsSync(path.join(c.dataDir, 'PG_VERSION'))) throw Error('RESUME_REQUIRES_OWN_INITIALIZED_CLUSTER');
    return bootstrap(c);
  }
  if (process.argv[2] === 'resume-services') {
    const c = config(); verify(c);
    if (sql(c, "select count(*) from pg_tables where schemaname='public'") !== '0') throw Error('RESUME_REQUIRES_EMPTY_APPLICATION_SCHEMA');
    for (const service of c.services) {
      let alive = true; try { process.kill(service.pid, 0); } catch { alive = false; }
      if (alive) throw Error('REFUSE_REPLACING_LIVE_SERVICE');
    }
    c.services = [];
    sql(c, 'alter role supabase_auth_admin set search_path=auth,public;');
    return servicesAndSchema(c);
  }
  if (process.argv[2] === 'resume-rest') {
    const c = config(); verify(c); await healthy(c.authOrigin + '/health');
    for (const service of c.services.filter(service => service.name === 'postgrest')) {
      let alive = true; try { process.kill(service.pid, 0); } catch { alive = false; }
      if (alive) throw Error('REFUSE_REPLACING_LIVE_SERVICE');
    }
    c.services = c.services.filter(service => service.name !== 'postgrest');
    if (!c.sources) {
      c.sources = ['01_CREATE_AUTH_PATIENTS_RESULTS.sql','03_CREATE_NOTES_REMINDERS.sql','04_CREATE_RESEARCH_RECOMMENDATION.sql','07_CREATE_CLINICIAN_APPLICATIONS.sql','08_CREATE_ACCESS_CONSENT.sql','09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql','10_FIX_PATIENT_CREATION_RPC.sql']
        .map(name => ({ source:'supabase/rebuild/' + name,sha256:hash(fs.readFileSync(path.join(root,'supabase/rebuild',name))) }));
    }
    return restAndEvidence(c);
  }
  if (process.argv[2] === 'retry-init') {
    const failed = config();
    if (failed.services.length || fs.existsSync(path.join(failed.dataDir, 'PG_VERSION'))) throw Error('RETRY_REQUIRES_FAILED_EMPTY_BOOTSTRAP');
    fs.renameSync(configPath, path.join(work, 'failed-bootstrap-' + Date.now() + '-private.json'));
    return init();
  }
  if (process.argv[2] === 'seed') return seed();
  const c = config(); const identity = verify(c);
  if (process.argv[2] === 'stop') {
    // Confirm both executable identity and the fixture's listening port before stopping.
    const targets = [];
    for (const service of c.services) {
      let alive = true; try { process.kill(service.pid, 0); } catch { alive = false; }
      if (!alive) continue;
      const port = service.name === 'auth' ? c.authPort : service.name === 'postgrest' ? c.restPort : null;
      if (!Number.isInteger(port) || !Number.isInteger(service.pid)) throw Error('UNKNOWN_OWNED_SERVICE');
      const result = spawnSync('powershell.exe', ['-NoProfile','-Command', `$fixtureProcess=Get-Process -Id ${service.pid} -ErrorAction Stop; $fixtureListener=Get-NetTCPConnection -State Listen -LocalPort ${port} -ErrorAction Stop | Where-Object { $_.OwningProcess -eq ${service.pid} }; [pscustomobject]@{path=$fixtureProcess.Path;ownsPort=[bool]$fixtureListener}|ConvertTo-Json -Compress`], { encoding: 'utf8', windowsHide: true });
      if (result.status !== 0) throw Error('SERVICE_IDENTITY_CHECK_FAILED');
      const observed = JSON.parse(result.stdout);
      if (!observed.ownsPort || fs.realpathSync(observed.path).toLowerCase() !== fs.realpathSync(service.executable).toLowerCase()) throw Error('SERVICE_IDENTITY_MISMATCH');
      targets.push(service.pid);
    }
    for (const pid of targets) process.kill(pid);
    command(c, 'pg_ctl', ['stop','-D',c.dataDir,'-m','fast','-w']); console.log('Owned fixture stopped; data retained.'); return;
  }
  console.log(JSON.stringify(identity));
})().catch(error => { console.error(JSON.stringify({ status:'BLOCKED',reason:error.message })); process.exitCode=1; });
module.exports = { config, verify, sql, sign, work };
