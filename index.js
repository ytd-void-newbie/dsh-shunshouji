/**
 * 顺手记 · 宿主那半
 *
 * 观察者只读：工具结果、会话事件只往内存里记「这一轮出过什么事」。
 * 决策器只在一处：每步开始前（agent/pre-step）统一判断、合并成一条提醒。
 * 子 agent（origin=subagent）一律不挂；便条仍在 notes.json，界面读写走三条小路由。
 */

export const inject = ['agents'];

import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const HERE = dirname(fileURLToPath(import.meta.url));
/**
 * 便条和运行日志住在用户数据目录，不再跟着插件包走。
 * 从商店升级或重装插件时，插件目录会被换掉；数据放在那里会被一起冲走。
 * 优先用宿主给的 DSH_HOME，没设就退回 ~/.dsh。
 */
const DSH_HOME = process.env.DSH_HOME || join(homedir(), '.dsh');
const DATA_DIR = join(DSH_HOME, 'shunshouji');
const STORE = join(DATA_DIR, 'notes.json');
const DBG = join(DATA_DIR, 'debug2.log');
/** 老版本放在插件目录里的便条文件，只用于升级时搬一次家。 */
const LEGACY_STORE = join(HERE, 'notes.json');

const SIG = 'plugin:shunshouji';

function ensureDataDir() {
  try {
    mkdirSync(DATA_DIR, { recursive: true });
  } catch (error) {}
}

/** 旧版本把便条放在插件目录里；新家还没有便条时复制过去，老文件留着当退路。 */
function migrateLegacyStore() {
  try {
    if (!existsSync(STORE) && existsSync(LEGACY_STORE)) {
      ensureDataDir();
      copyFileSync(LEGACY_STORE, STORE);
    }
  } catch (error) {}
}

function dbg(line) {
  try {
    ensureDataDir();
    const st = statSync(DBG, { throwIfNoEntry: false });
    if (st && st.size > 262144) writeFileSync(DBG, '', 'utf8');
    appendFileSync(DBG, new Date().toISOString() + ' ' + line + '\n', 'utf8');
  } catch (error) {}
}

function safeModeOn() {
  try {
    if (String(process.env.SHUNSHOUJI_SAFE || '') === '1') return true;
    // 新位置优先；插件目录里的旧刹车文件也继续认，老用户不会突然失灵。
    return existsSync(join(DATA_DIR, 'SAFE_MODE')) || existsSync(join(HERE, 'SAFE_MODE'));
  } catch (error) {
    return false;
  }
}

const SIGNAL_LABELS = {
  'tool-error': '工具报错',
  'denied': '审批被拒 / 沙箱拦截',
  'file-change': '写了、改了文件',
  'compaction': '上下文被压缩',
};
const SIGNAL_IDS = new Set(Object.keys(SIGNAL_LABELS));

const DEFAULT_STATE = {
  version: 1,
  master: false,
  freq: { window: 1, max: 1, gap: 3, perSession: 10 },
  notes: [
    {
      id: 'note-1',
      name: '',
      enabled: false,
      signals: [],
      criteria: '',
      action: '',
      target: '',
      format: '',
      cadence: 0,
    },
  ],
};

function text(value, max) {
  return typeof value === 'string' ? value.slice(0, max) : '';
}

function number(value, fallback, min, max) {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitize(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const freq = source.freq && typeof source.freq === 'object' ? source.freq : {};
  const out = {
    version: 1,
    // 缺字段一律当“关”：只有明确写了 true 才开。手改坏一半的文件不会自己叫起来。
    master: source.master === true,
    freq: {
      window: number(freq.window, 1, 1, 500),
      max: number(freq.max, 1, 1, 100),
      gap: number(freq.gap, 3, 0, 100),
      perSession: number(freq.perSession, 10, 1, 1000),
    },
    notes: [],
  };
  const list = Array.isArray(source.notes) ? source.notes.slice(0, 20) : [];
  const seen = new Set();
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    let id = text(item.id, 80).trim();
    if (!id || seen.has(id)) id = randomUUID();
    seen.add(id);
    const note = {
      id,
      name: text(item.name, 60).trim(),
      enabled: item.enabled === true,
      signals: Array.isArray(item.signals) ? item.signals.filter((s) => SIGNAL_IDS.has(s)) : [],
      criteria: text(item.criteria, 2000),
      action: text(item.action, 500),
      target: text(item.target, 300),
      format: text(item.format, 1000),
      cadence: number(item.cadence, 0, 0, 50),
    };
    out.notes.push(note);
  }
  return out;
}

function readState() {
  try {
    return sanitize(JSON.parse(readFileSync(STORE, 'utf8')));
  } catch (error) {
    // 坏文件先留尸检样本，再回默认态；原文件不直接覆盖。
    try {
      if (existsSync(STORE)) {
        const bad = STORE + '.bad-' + Date.now();
        renameSync(STORE, bad);
        dbg('readState: bad json, backed up to ' + bad);
      }
    } catch (backupError) {
      dbg('readState: bad json, backup failed ' + (backupError && backupError.message));
    }
    return sanitize(DEFAULT_STATE);
  }
}

function writeState(state) {
  const clean = sanitize(state);
  ensureDataDir();
  const temp = STORE + '.tmp';
  writeFileSync(temp, JSON.stringify(clean, null, 2), 'utf8');
  renameSync(temp, STORE);
  return clean;
}

function ensureStore() {
  try {
    if (!existsSync(STORE)) writeState(DEFAULT_STATE);
  } catch (error) {
    // 只读安装也能跑：读不到就用默认，界面保存会报错。
  }
}

function json(value) {
  return Response.json(value, { headers: { 'cache-control': 'no-store' } });
}

function fail(code, message) {
  return json({ ok: false, error: { code, message } });
}

function ok(value) {
  return json({ ok: true, value });
}

function blocksText(blocks) {
  if (!Array.isArray(blocks)) return '';
  return blocks.map((block) => (block && typeof block.text === 'string' ? block.text : '')).join('\n');
}

function clip(value, max) {
  const s = String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max) + '…' : s;
}

/** 落点若是超过 1600 字的文本文件，取末尾非空的一行当“落笔锚点”；读文件不花 token。 */
function lastLineAnchor(note) {
  try {
    const target = text(note && note.target, 300).trim();
    if (!target) return '';
    const candidates = [];
    if (/^[A-Za-z]:[\\/]/.test(target) || target.startsWith('\\\\') || target.startsWith('/')) {
      candidates.push(target);
    } else {
      candidates.push(join(HERE, '..', target));
      candidates.push(target);
    }
    let file = '';
    for (const candidate of candidates) {
      try {
        if (existsSync(candidate) && statSync(candidate).isFile()) {
          file = candidate;
          break;
        }
      } catch (error) {}
    }
    if (!file) return '';
    const content = readFileSync(file, 'utf8');
    if (content.length <= 1600) return '';
    const lines = content.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return '';
    const last = lines[lines.length - 1];
    return last.length > 200 ? '…' + last.slice(last.length - 200) : last;
  } catch (error) {
    return '';
  }
}

function failureText(result) {
  if (!result) return null;

  if (result.isError === true) {
    const error = result.error || {};
    const reason = (error.info && error.info.reason) || error.message || '未知错误';
    return clip(reason, 160);
  }

  const text = blocksText(result.content);
  const marked = /\[exit code:\s*(\d+)\]/.exec(text);
  if (marked && marked[1] !== '0') return 'exit code ' + marked[1];

  const value = result.value;
  if (value && typeof value === 'object' && typeof value.exitCode === 'number' && value.exitCode !== 0) {
    return 'exit code ' + value.exitCode;
  }

  return null;
}

function deniedReason(reason) {
  return /deny|denied|reject|approval|sandbox|forbid|拒绝|未批准|拦下|沙箱/i.test(String(reason || ''));
}

/** Windows 路径比较用：斜杠统一、大小写不敏感、去掉尾部分隔符。 */
function normPath(value) {
  return String(value || '').replace(/\//g, '\\').toLowerCase().replace(/\\+$/, '');
}

/** 一条完整消息；宿主只接受这个形状，传字符串会把会话账本写坏。 */
function reminderMessage(body) {
  return {
    id: randomUUID(),
    role: 'user',
    content: [{ type: 'text', text: body }],
    source: { kind: SIG },
  };
}

function reminderText(entries, notes, cadenceNotes) {
  const lines = [];

  const sigEntries = entries.filter((entry) => entry.kind !== 'cadence');
  if (sigEntries.length > 0) {
    const desc = sigEntries
      .map((entry) => entry.desc + (entry.count > 1 ? '（×' + entry.count + '）' : ''))
      .join('；');
    lines.push('【顺手记·信号】刚刚 ' + desc + '。');
  }

  if (cadenceNotes.length > 0) {
    const names = cadenceNotes.map((note) => '「' + (note.name || '未命名') + '」').join('、');
    lines.push('【顺手记·节奏】便条' + names + '到点，这一轮开头看一眼。');
  }

  for (const row of notes) {
    const note = row.note;
    lines.push('便条「' + (note.name || '未命名') + '」：' + note.criteria);
    lines.push('动作：' + note.action + '；落点：' + note.target + '；格式：' + note.format);
    const anchor = lastLineAnchor(note);
    if (anchor) lines.push('落点末尾一行（只看落笔处，不用通读全文）：' + anchor);
  }

  lines.push('边界：做便条内容时，只准动落点路径的文件，不可以动别的路径文件，落点空着就不动，没有顺手找到也不翻来翻去地找，而是直接不找，文件不存在除非便条里面说可以新建，否则不新建');
  lines.push('顺手记，不用专门汇报；顺手就记一下，不顺手就放一边。');
  return lines.join('\n');
}

function allowed(state, meter) {
  if (state.master === false) return false;
  const f = state.freq;
  if (meter.total >= f.perSession) return false;
  meter.hits = meter.hits.filter((turn) => meter.turn - turn < f.window);
  if (meter.hits.length >= f.max) return false;
  if (meter.lastHitTurn !== null && meter.turn - meter.lastHitTurn < f.gap) return false;
  return true;
}

function isSubagent(agent) {
  try {
    const header = agent && agent.session && agent.session.header;
    return !!(header && header.origin === 'subagent');
  } catch (error) {
    return false;
  }
}

function attach(agent) {
  const meter = { turn: 0, hits: [], lastHitTurn: null, total: 0 };
  const cadenceLast = new Map();
  /** 这一轮出过的事：{ atTurn, kind, desc, count }。观察者只往这里写，绝不碰会话账本。 */
  let pending = [];

  dbg('attach ' + agent.id + ' origin=' + ((agent.session && agent.session.header && agent.session.header.origin) || 'main'));

  const observe = (kind, desc, path) => {
    try {
      const atTurn = meter.turn;
      const found = pending.find((entry) => entry.kind === kind && entry.atTurn === atTurn);
      if (found) {
        found.count += 1;
        found.desc = desc;
        if (path) found.paths.push(path);
      } else {
        pending.push({ atTurn, kind, desc, count: 1, paths: path ? [path] : [] });
      }
    } catch (error) {}
  };

  /** 每步开头统一算账：把攒下的事合并成一条，成功进入这一步才扣额度。 */
  const decide = (payload, decision) => {
    const turn = payload.turn;
    if (turn > meter.turn) meter.turn = turn;

    if (safeModeOn()) {
      if (pending.length > 0) dbg('decide turn=' + turn + ' -> safe');
      pending = [];
      return [];
    }

    const state = readState();
    if (state.master === false) {
      pending = [];
      return [];
    }

    // 跨轮带一条：上一轮结束时发生的事（比如 max tokens）留到这一轮开头。
    const entries = pending.filter((entry) => entry.atTurn >= turn - 1);
    pending = [];

    const kinds = new Set(entries.map((entry) => entry.kind));

    const matched = new Map();
    const addNote = (note, reason) => {
      let row = matched.get(note.id);
      if (!row) {
        row = { note, reasons: new Set() };
        matched.set(note.id, row);
      }
      row.reasons.add(reason);
    };

    for (const kind of kinds) {
      const kindEntries = entries.filter((entry) => entry.kind === kind);
      for (const note of state.notes) {
        if (note.enabled !== true || !note.signals.includes(kind)) continue;
        // 自己写自己的账本不算信号：否则“记一笔 → 又提醒 → 再记一笔”会自己转圈。
        if (kind === 'file-change' && note.target) {
          const target = normPath(note.target);
          const touched = kindEntries.flatMap((entry) => entry.paths || []);
          if (
            touched.length > 0 &&
            touched.every((path) => {
              const current = normPath(path);
              return current === target || current.startsWith(target + '\\');
            })
          ) continue;
        }
        addNote(note, kind);
      }
    }

    // 节奏只在每轮第一步算一次。
    const cadenceNotes = [];
    if (payload.step === 1) {
      for (const note of state.notes) {
        const every = Number(note.cadence) || 0;
        if (!every || note.enabled !== true) continue;
        const last = cadenceLast.get(note.id);
        if (last === undefined) {
          cadenceLast.set(note.id, turn);
          continue;
        }
        if (turn - last < every) continue;
        cadenceLast.set(note.id, turn);
        cadenceNotes.push(note);
        addNote(note, 'cadence');
      }
    }

    if (matched.size === 0) return [];

    if (!allowed(state, meter)) {
      dbg('decide turn=' + turn + ' kinds=' + [...kinds].join(',') + ' -> blocked total=' + meter.total);
      return [];
    }

    meter.hits.push(meter.turn);
    meter.lastHitTurn = meter.turn;
    meter.total += 1;

    const body = reminderText(entries, [...matched.values()], cadenceNotes);
    dbg(
      'decide turn=' + turn + ' step=' + payload.step + ' kinds=' + [...kinds].join(',') +
        ' notes=' + matched.size + ' -> delivered total=' + meter.total,
    );
    return [reminderMessage(body)];
  };

  // ---- 决策器：唯一投递点 ----
  const offPre = agent.ctx.on('agent/pre-step', async (payload, next) => {
    const decision = await next();
    try {
      if (decision.kind !== 'enter') return decision;
      const extra = decide(payload, decision);
      if (extra.length === 0) return decision;
      return { ...decision, messages: [...decision.messages, ...extra] };
    } catch (error) {
      dbg('pre-step ERROR ' + (error && error.message));
      return decision;
    }
  });

  // ---- 观察者：只记，不写账本 ----
  const offTools = agent.ctx.on('tools/result', (exec, result) => {
    try {
      const name = exec && exec.name ? String(exec.name) : '工具';
      const failure = failureText(result);
      const info = (result && result.error && result.error.info) || {};
      const detail = [failure, info.code, info.reason].filter(Boolean).join(' ');
      if (failure) {
        if (deniedReason(detail)) return observe('denied', name + ' 被拒：' + failure);
        return observe('tool-error', name + ' 报错：' + failure);
      }
      if (name === 'write' || name === 'edit') {
        const args = (exec && (exec.args || exec.arguments)) || {};
        const path = typeof args.file_path === 'string' ? args.file_path : '';
        observe('file-change', '刚用 ' + name + ' 动了文件', path);
      }
    } catch (error) {}
  });

  const offSession = agent.ctx.on('session/event', (session, event) => {
    try {
      if (!session || session.id !== agent.id) return;
      if (!event || !event.type) return;
      if (event.type === 'turn/start') {
        const turn = event.data && typeof event.data.turn === 'number' ? event.data.turn : 0;
        if (turn > meter.turn) meter.turn = turn;
        return;
      }
      if (event.type === 'compaction/summary') {
        observe('compaction', '上下文刚被压缩');
        return;
      }
      if (event.type === 'compaction/end') {
        const data = event.data || {};
        if (!data.error) observe('compaction', '上下文刚被压缩');
      }
    } catch (error) {}
  });

  return () => {
    try { offPre(); } catch (error) {}
    try { offTools(); } catch (error) {}
    try { offSession(); } catch (error) {}
  };
}

function registerRoutes(ctx) {
  ctx.inject(['connection'], (child) => {
    const routes = [
      {
        path: '/api/shunshouji/state',
        methods: ['POST'],
        requestBody: 'buffered',
        fetch: async () => ok(readState()),
      },
      {
        path: '/api/shunshouji/save',
        methods: ['POST'],
        requestBody: 'buffered',
        fetch: async (request) => {
          let body;
          try {
            body = await request.json();
          } catch (error) {
            return fail('bad-json', '请求不是 JSON');
          }
          try {
            const state = writeState(body && body.state ? body.state : body);
            return ok(state);
          } catch (error) {
            return fail('write-failed', error instanceof Error ? error.message : String(error));
          }
        },
      },
      {
        path: '/api/shunshouji/reset',
        methods: ['POST'],
        requestBody: 'buffered',
        fetch: async () => {
          try {
            return ok(writeState(DEFAULT_STATE));
          } catch (error) {
            return fail('write-failed', error instanceof Error ? error.message : String(error));
          }
        },
      },
    ];
    const disposers = routes.map((route) => {
      try {
        return child.connection.fetch.register(route);
      } catch (error) {
        console.error('[顺手记] 路由注册失败 ' + route.path, error);
        return () => {};
      }
    });
    return () => {
      for (const dispose of disposers) {
        try { dispose(); } catch (error) {}
      }
    };
  });
}

export function apply(ctx) {
  ensureDataDir();
  migrateLegacyStore();
  dbg('apply start');
  ensureStore();
  registerRoutes(ctx);
  if (safeModeOn()) return;

  const disposers = new Map();

  const attachOne = (agent) => {
    if (!agent || !agent.id || disposers.has(agent.id)) return;
    if (isSubagent(agent)) {
      dbg('skip subagent ' + agent.id);
      return;
    }
    try {
      disposers.set(agent.id, attach(agent));
      dbg('attach ok ' + agent.id);
    } catch (error) {
      disposers.delete(agent.id);
      dbg('attach FAIL ' + agent.id + ' ' + (error && error.message));
    }
  };

  const detachOne = (agent) => {
    if (!agent || !agent.id) return;
    const dispose = disposers.get(agent.id);
    if (!dispose) return;
    disposers.delete(agent.id);
    try { dispose(); } catch (error) {}
  };

  try {
    const live = ctx.agents.list();
    dbg('apply: agents.list -> ' + live.length);
    for (const agent of live) attachOne(agent);
  } catch (error) {
    dbg('apply: list FAIL ' + (error && error.message));
  }

  ctx.on('agent/created', ({ agent }) => { dbg('event agent/created ' + (agent && agent.id)); attachOne(agent); });
  ctx.on('agent/disposed', ({ agent }) => detachOne(agent));

  // 兜底：恢复出来的会话未必走 agent/created。任何一条会话事件来了，
  // 发现这个会话还没挂监听，就当场补挂（只多一次查表，不额外调模型）。
  ctx.on('session/event', (session) => {
    try {
      const id = session && session.id;
      if (!id || disposers.has(id)) return;
      const agent = ctx.agents.get(id);
      if (!agent) return;
      dbg('lazy attach ' + id);
      attachOne(agent);
    } catch (error) {}
  });

  ctx.effect(() => () => {
    for (const dispose of disposers.values()) {
      try { dispose(); } catch (error) {}
    }
    disposers.clear();
  });
}
