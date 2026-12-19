window.__ModuleLoader__.load({
  id: 'dsh-shunshouji',
  factory(require) {
    try {
      // 安全模式：命中任一条件就什么都不注册，页面保持原样。
      // 1) 宿主/调试器设了 window.__SHUNSHOUJI_SAFE__
      // 2) 地址栏带 shunshouji-safe
      // 3) 本机 localStorage 里 shunshouji.safe = '1'
      const safe = (() => {
        try {
          if (window.__SHUNSHOUJI_SAFE__ === true) return true;
          if (String(window.location && window.location.search).indexOf('shunshouji-safe') !== -1) return true;
          if (window.localStorage && window.localStorage.getItem('shunshouji.safe') === '1') return true;
        } catch (error) {}
        return false;
      })();

      if (safe) return { apply() {} };

      const React = require('react');
      const h = React.createElement;
      const useState = React.useState;
      const useEffect = React.useEffect;

      // 只列真的接上的信号；没接的不放进清单，免得勾了不响。
      const SIGNALS = [
        { id: 'tool-error', label: '工具报错（退出码非零 / 报错文本）' },
        { id: 'denied', label: '审批被拒 / 沙箱拦截' },
        { id: 'file-change', label: '写了、改了文件' },
        { id: 'compaction', label: '上下文被压缩' },
      ];
      const SIGNAL_IDS = SIGNALS.map((s) => s.id);

      const EXAMPLE_NOTE = {
        name: '经验',
        enabled: true,
        signals: SIGNAL_IDS.slice(),
        criteria:
          '每个对话中，解决一个具体的中等难度或高等难度及以上的问题时，把当前对话中对新对话开展友好和以后协作友好的经验写下来，\n具体的例如这个代码小游戏怎么跑、这台电脑什么底细、哪些坑踩过、跟这位用户该怎么说话更合适、这个问题怎么解决或者暂时未解决、发现了什么重大风险等',
        action:
          '新建一个md，把东西记录下来，这个路径可以看到目录，但不要每个目录都点开看费token,也可以选择不新建，只是进行补充说明',
        target: '协作经验',
        format:
          '每篇都分三段：\n标题，大白话，看完就知道这篇讲什么；\n开篇一句俏皮话，看完知道遇到了什么问题，怎么解决的；\n内容大白话讲故事，不用术语，让人能顺着读下来，后半段用技术版罗列事实、证据、命令、待验证项\n\n怎么更新\n1. 加新篇：编号往下排，别改老篇的编号，内容说明具体发生了什么事件，从中获得了什么经验\n2. 改老篇：直接在原文改，同时在 `07-改动记录.md` 里加一行说明改了什么\n3. 推翻旧结论：不要删，划掉并写明“被什么推翻”，这样下次不会又绕回同一个坑\n4.别攒着：每查实一件事、每踩一个坑，当场记；上下文会被压缩，文件不会\n5. 内容带时间戳',
        cadence: 0,
      };

      const s = {
        page: {
          height: '100%',
          overflowY: 'auto',
          background: 'var(--dsw-alias-bg-base)',
          color: 'var(--dsw-alias-label-primary)',
          padding: '36px 28px 96px',
          boxSizing: 'border-box',
          fontSize: 14,
          lineHeight: 1.65,
        },
        wrap: { maxWidth: 880, margin: '0 auto' },
        title: { margin: 0, fontSize: 22, fontWeight: 600, letterSpacing: 0.3 },
        badge: {
          fontSize: 11,
          padding: '2px 8px',
          borderRadius: 999,
          border: '1px solid var(--dsw-alias-border-l2)',
          color: 'var(--dsw-alias-label-secondary)',
          whiteSpace: 'nowrap',
        },
        lead: { margin: '0 0 22px', color: 'var(--dsw-alias-label-secondary)', maxWidth: 720 },
        card: {
          border: '1px solid var(--dsw-alias-border-l1)',
          background: 'var(--dsw-alias-bg-layer-1)',
          borderRadius: 12,
          padding: '16px 18px',
          marginBottom: 14,
        },
        cardHead: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10, flexWrap: 'wrap' },
        dot: { width: 8, height: 8, borderRadius: 999, background: 'var(--dsw-alias-brand-primary)' },
        nameInput: {
          flex: '0 1 220px',
          minWidth: 120,
          background: 'transparent',
          border: '1px solid transparent',
          borderRadius: 8,
          padding: '4px 8px',
          font: 'inherit',
          fontSize: 15,
          fontWeight: 600,
          color: 'var(--dsw-alias-label-primary)',
        },
        row: { padding: '9px 0', borderTop: '1px dashed var(--dsw-alias-border-l1)' },
        labelRow: { display: 'flex', alignItems: 'flex-start', gap: 4, marginBottom: 6, flexWrap: 'wrap' },
        labelText: { color: 'var(--dsw-alias-label-secondary)', fontSize: 12.5 },
        infoWrap: { display: 'inline-flex', alignItems: 'flex-start', flexWrap: 'wrap', maxWidth: 600 },
        infoDot: {
          width: 18,
          height: 18,
          padding: 0,
          border: 'none',
          background: 'transparent',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          transform: 'translateY(-3px)',
          flex: '0 0 auto',
        },
        infoBody: {
          marginTop: 6,
          padding: '7px 9px',
          borderRadius: 8,
          border: '1px solid var(--dsw-alias-border-l1)',
          background: 'var(--dsw-alias-bg-layer-2)',
          color: 'var(--dsw-alias-label-secondary)',
          fontSize: 12,
          lineHeight: 1.6,
          whiteSpace: 'pre-wrap',
        },
        input: {
          width: '100%',
          boxSizing: 'border-box',
          background: 'var(--dsw-alias-bg-layer-2)',
          border: '1px solid var(--dsw-alias-border-l2)',
          borderRadius: 8,
          padding: '7px 10px',
          font: 'inherit',
          fontSize: 13,
          color: 'var(--dsw-alias-label-primary)',
        },
        textarea: {
          width: '100%',
          boxSizing: 'border-box',
          background: 'var(--dsw-alias-bg-layer-2)',
          border: '1px solid var(--dsw-alias-border-l2)',
          borderRadius: 8,
          padding: '8px 10px',
          font: 'inherit',
          fontSize: 13,
          lineHeight: 1.6,
          color: 'var(--dsw-alias-label-primary)',
          resize: 'vertical',
        },
        checks: { display: 'flex', flexWrap: 'wrap', gap: '8px 18px' },
        check: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--dsw-alias-label-secondary)' },
        hint: { fontSize: 12.5, color: 'var(--dsw-alias-label-secondary)', marginTop: 6 },
        num: {
          width: 64,
          background: 'var(--dsw-alias-bg-layer-2)',
          border: '1px solid var(--dsw-alias-border-l2)',
          borderRadius: 6,
          padding: '3px 8px',
          font: 'inherit',
          fontSize: 12.5,
          color: 'var(--dsw-alias-label-primary)',
          textAlign: 'center',
        },
        btn: {
          fontSize: 12.5,
          padding: '5px 12px',
          borderRadius: 8,
          border: '1px solid var(--dsw-alias-border-l2)',
          background: 'transparent',
          color: 'var(--dsw-alias-label-primary)',
          cursor: 'pointer',
          font: 'inherit',
        },
        primary: {
          fontSize: 13,
          padding: '7px 16px',
          borderRadius: 8,
          border: '1px solid var(--dsw-alias-border-l2)',
          background: 'var(--dsw-alias-bg-layer-2)',
          color: 'var(--dsw-alias-label-primary)',
          cursor: 'pointer',
          font: 'inherit',
          fontWeight: 600,
        },
        actions: { display: 'flex', gap: 10, alignItems: 'center', marginTop: 18, flexWrap: 'wrap' },
        status: { fontSize: 12.5, color: 'var(--dsw-alias-label-secondary)' },
        err: { color: 'var(--dsw-alias-state-error-primary)', fontSize: 13 },
        switchOn: {
          fontSize: 12,
          padding: '3px 10px',
          borderRadius: 999,
          border: '1px solid var(--dsw-alias-border-l2)',
          background: 'var(--dsw-alias-bg-layer-2)',
          color: 'var(--dsw-alias-label-primary)',
          cursor: 'pointer',
          font: 'inherit',
          whiteSpace: 'nowrap',
        },
        switchOff: {
          fontSize: 12,
          padding: '3px 10px',
          borderRadius: 999,
          border: '1px solid var(--dsw-alias-border-l2)',
          background: 'transparent',
          color: 'var(--dsw-alias-label-secondary)',
          cursor: 'pointer',
          font: 'inherit',
          whiteSpace: 'nowrap',
        },
      };

      function bs(base, disabled) {
        if (!disabled) return base;
        return { ...base, opacity: 0.45, cursor: 'not-allowed' };
      }

      function clampInt(value, min, max) {
        const n = Math.round(Number(value));
        return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
      }

      // 比较两张便条是否一样；按键名排序，免得字段顺序不同被当成“改过”。
      const noteKey = (note) => {
        if (!note) return '';
        return JSON.stringify(Object.keys(note).sort().map((key) => [key, note[key]]));
      };

      async function call(action, body) {
        let response;
        let timer;
        try {
          const controller = typeof AbortController === 'function' ? new AbortController() : null;
          timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
          response = await fetch('/api/shunshouji/' + action, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body || {}),
            signal: controller ? controller.signal : undefined,
          });
        } catch (error) {
          if (error && error.name === 'AbortError') return { ok: false, error: { message: '宿主没有回应（超时了）' } };
          return { ok: false, error: { message: '连不上宿主：' + ((error && error.message) || error) } };
        } finally {
          if (timer) clearTimeout(timer);
        }
        if (response.status === 401 || response.status === 403) {
          return { ok: false, error: { message: '登录已过期，刷新页面再试' } };
        }
        let data = null;
        try {
          data = await response.json();
        } catch (error) {}
        if (!data || typeof data !== 'object') {
          return { ok: false, error: { message: '宿主没有回准话（HTTP ' + response.status + '）' } };
        }
        return data;
      }

      function errorText(result) {
        const error = (result && result.error) || {};
        return error.message || error.code || '未知错误';
      }

      function Field(props) {
        return h(
          'div',
          { style: s.row },
          h(
            'div',
            { style: s.labelRow },
            h('div', { style: s.labelText }, props.label),
            props.info ? h(Info, { text: props.info }) : null,
          ),
          props.children,
        );
      }

      function Info(props) {
        const [open, setOpen] = useState(false);
        return h(
          'span',
          { style: s.infoWrap },
          h(
            'button',
            {
              type: 'button',
              style: s.infoDot,
              title: '点开看说明',
              'aria-label': '查看说明',
              'aria-expanded': open,
              onClick: () => setOpen(!open),
            },
            h(
              'svg',
              { width: 18, height: 18, viewBox: '0 0 24 24', 'aria-hidden': true },
              h('circle', {
                cx: 12,
                cy: 12,
                r: 11,
                style: { fill: 'var(--dsw-alias-label-secondary)', fillOpacity: 0.35 },
              }),
              h('rect', {
                x: 10.6,
                y: 6,
                width: 2.8,
                height: 8.2,
                rx: 1.4,
                style: { fill: 'var(--dsw-alias-bg-base)' },
              }),
              h('circle', {
                cx: 12,
                cy: 17.4,
                r: 1.5,
                style: { fill: 'var(--dsw-alias-bg-base)' },
              }),
            ),
          ),
          open ? h('span', { role: 'note', style: { ...s.infoBody, width: '100%' } }, props.text) : null,
        );
      }

      function Switch(props) {
        const on = props.on === true;
        return h(
          'button',
          {
            type: 'button',
            role: 'switch',
            'aria-checked': on,
            'aria-label': props.ariaLabel || props.label,
            style: on ? s.switchOn : s.switchOff,
            onClick: props.onClick,
            title: props.title || '',
          },
          props.label,
        );
      }

      function NoteCard(props) {
        const note = props.note;
        const patch = (key, value) => props.onPatch(note.id, { [key]: value });
        const renderSignal = (signal) =>
          h(
            'label',
            { key: signal.id, style: s.check },
            h('input', {
              type: 'checkbox',
              checked: Array.isArray(note.signals) && note.signals.includes(signal.id),
              onChange: (event) => {
                const current = Array.isArray(note.signals) ? note.signals.slice() : [];
                const next = event.target.checked ? current.concat(signal.id) : current.filter((id) => id !== signal.id);
                patch('signals', next.filter((id) => SIGNAL_IDS.includes(id)));
              },
            }),
            signal.label,
          );
        return h(
          'section',
          { style: s.card },
          h(
            'div',
            { style: s.cardHead },
            h('span', { style: s.dot }),
            h('input', {
              style: s.nameInput,
              value: note.name,
              maxLength: 60,
              placeholder: '给这张便条起个名，比如“经验”。',
              onChange: (event) => patch('name', event.target.value),
              'aria-label': '便条名字',
            }),
            h(Switch, {
              on: note.enabled !== false,
              label: note.enabled !== false ? '全局开启' : '全局关闭',
              ariaLabel: '便条「' + (note.name || '') + '」的全局开关',
              title: '点一下立刻保存，管这张便条在全部对话里响不响',
              onClick: () => props.onToggle(note.id),
            }),
            h(
              'div',
              { style: { marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' } },
              h(
                'button',
                {
                  type: 'button',
                  style: bs(s.btn, !props.noteDirty || props.busy),
                  onClick: () => props.onUndoNote(note.id),
                  disabled: !props.noteDirty || props.busy,
                  title: '只撤销这张便条，回到上次保存',
                },
                '撤销',
              ),
              h(
                'button',
                {
                  type: 'button',
                  style: { ...bs(s.primary, !props.noteDirty || props.busy), fontSize: 12, padding: '4px 10px' },
                  onClick: () => props.onSaveNote(note.id),
                  disabled: !props.noteDirty || props.busy,
                  title: '只保存这张便条，不顺手把别处的草稿也存了',
                },
                '保存',
              ),
              h('button', { type: 'button', style: s.btn, onClick: () => props.onDelete(note.id) }, '删除'),
            ),
          ),
          h(
            Field,
            {
              label: '触发信号',
              info: '勾了才叫；这里只列真的接上的。勾太多会吵、浪费 token；顺手记一下，不适合抢注意力。',
            },
            h(
              'div',
              { style: s.checks },
              SIGNALS.map(renderSignal),
            ),
          ),
          h(
            Field,
            { label: '判断标准' },
            h('textarea', {
              style: s.textarea,
              rows: 3,
              maxLength: 2000,
              value: note.criteria,
              placeholder: '写清楚：什么信息需要记一笔。例：一个以后会重复踩的坑。',
              onChange: (event) => patch('criteria', event.target.value),
            }),
          ),
          h(
            Field,
            {
              label: '动作',
              info: '做便条内容时，只准动落点路径的文件，不可以动别的路径文件；落点空着就不动；没有顺手找到也不翻来翻去地找，而是直接不找；文件不存在，除非便条里面说可以新建，否则不新建。',
            },
            h('input', {
              style: s.input,
              value: note.action,
              maxLength: 500,
              placeholder: '写清楚我具体得怎么做这事儿，是直接写东西呢，还是只用瞄一眼就OK了',
              onChange: (event) => patch('action', event.target.value),
            }),
          ),
          h(
            Field,
            {
              label: '落点',
              info: '怎样填更方便 AI 直接拎出文件、不用来回搜与找：从盘符写全（例如 C:\\Users\\...\\我的小本本.md），或者写清文件夹。落点是文本文件且超过 1600 字时，提醒里会附上末尾一行当落笔锚点；落点空着就不动。',
            },
            h('input', {
              style: s.input,
              value: note.target,
              maxLength: 300,
              placeholder: '记到哪个文件或文件夹。例：目录\\文件名.md',
              onChange: (event) => patch('target', event.target.value),
            }),
          ),
          h(
            Field,
            {
              label: '格式',
              info: 'AI 顺手的写法：纯文本、一行一条、字段固定；docx、表格这类要整篇读改，更费 token。',
            },
            h('textarea', {
              style: s.textarea,
              rows: 3,
              value: note.format,
              maxLength: 1000,
              placeholder: '写清楚格式要求，没要求随便也行。建议纯文本、一行一条、字段固定。',
              onChange: (event) => patch('format', event.target.value),
            }),
          ),
          h(
            Field,
            {
              label: '节奏',
              info: '这是相对稳定的喊 AI 看一下小本本的方法；频繁叫会吵，一般建议填 3–5。每次提醒都会进历史、花 token。',
            },
            h(
              'div',
              { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 13 } },
              '每',
              h('input', {
                type: 'number',
                min: 0,
                max: 50,
                style: { ...s.input, width: 76 },
                value: note.cadence == null ? 0 : note.cadence,
                onChange: (event) => patch('cadence', clampInt(event.target.value, 0, 50)),
                'aria-label': '每几轮提醒一次',
              }),
              '轮交互提醒我看一眼（0＝不叫）',
            ),
          ),
        );
      }

      class ErrorBoundary extends React.Component {
        constructor(p) {
          super(p);
          this.state = { error: null };
        }
        static getDerivedStateFromError(error) {
          return { error: String((error && error.message) || error) };
        }
        componentDidCatch(error, info) {
          try {
            console.error('[顺手记] 页面渲染出错', error, info);
          } catch (ignored) {}
        }
        render() {
          if (this.state.error) {
            return h(
              'div',
              { style: s.page },
              h('div', { style: s.wrap }, h('div', { style: s.card }, h('div', { style: s.err }, '顺手记页面出错了：' + this.state.error))),
            );
          }
          return this.props.children;
        }
      }

      function Page() {
        const [draft, setDraft] = useState(null);
        const [saved, setSaved] = useState(null);
        const [busy, setBusy] = useState(false);
        const [message, setMessage] = useState('正在读取便条…');
        const draftRef = React.useRef(null);
        const busyRef = React.useRef(false);

        useEffect(() => {
          draftRef.current = draft;
        }, [draft]);

        const load = async () => {
          setMessage('正在读取便条…');
          try {
            const result = await call('state');
            if (result.ok && result.value) {
              setDraft(result.value);
              setSaved(result.value);
              setMessage('已读取');
            } else {
              setMessage('读取失败：' + errorText(result));
            }
          } catch (error) {
            setMessage('读取失败：' + ((error && error.message) || error));
          }
        };

        useEffect(() => {
          void load();
        }, []);

        const dirty = draft && saved ? JSON.stringify(draft) !== JSON.stringify(saved) : false;

        const saveDraft = async (next) => {
          if (!next || busyRef.current) return;
          busyRef.current = true;
          setBusy(true);
          setMessage('保存中…');
          const snapshot = JSON.stringify(next);
          try {
            const result = await call('save', next);
            if (result.ok && result.value) {
              setSaved(result.value);
              if (JSON.stringify(draftRef.current) === snapshot) setDraft(result.value);
              setMessage('已保存');
            } else {
              setMessage('保存失败：' + errorText(result));
            }
          } catch (error) {
            setMessage('保存失败：' + ((error && error.message) || error));
          } finally {
            busyRef.current = false;
            setBusy(false);
          }
        };

        const patchNote = (id, patch) => {
          setDraft((current) => {
            if (!current || !Array.isArray(current.notes)) return current;
            return {
              ...current,
              notes: current.notes.map((note) => (note.id === id ? { ...note, ...patch } : note)),
            };
          });
        };

        const toggleNote = (id) => {
          if (!draft || busyRef.current) return;
          const next = {
            ...draft,
            notes: draft.notes.map((note) => (note.id === id ? { ...note, enabled: note.enabled === false } : note)),
          };
          setDraft(next);
          void saveDraft(next);
        };

        const toggleMaster = () => {
          if (!draft || busyRef.current) return;
          const next = { ...draft, master: draft.master === false };
          setDraft(next);
          void saveDraft(next);
        };

        const deleteNote = (id) => {
          if (!draft) return;
          const note = draft.notes.find((n) => n.id === id);
          if (!note) return;
          if (!window.confirm('删除便条「' + (note.name || '未命名') + '」？')) return;
          setDraft({ ...draft, notes: draft.notes.filter((n) => n.id !== id) });
        };

        const addNote = () => {
          if (!draft) return;
          if ((draft.notes || []).length >= 20) {
            setMessage('最多 20 张便条');
            return;
          }
          const note = {
            id: 'note-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
            name: '新便条',
            enabled: true,
            signals: [],
            criteria: '',
            action: '记一条',
            target: '',
            format: '',
            cadence: 0,
          };
          setDraft({ ...draft, notes: (draft.notes || []).concat(note) });
        };

        const addExample = () => {
          if (!draft) return;
          if ((draft.notes || []).length >= 20) {
            setMessage('最多 20 张便条');
            return;
          }
          const note = {
            id: 'note-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
            ...EXAMPLE_NOTE,
            signals: EXAMPLE_NOTE.signals.slice(),
          };
          setDraft({ ...draft, notes: (draft.notes || []).concat(note) });
        };

        const save = () => void saveDraft(draft);

        const saveNote = async (id) => {
          if (!draft || !saved || busyRef.current) return;
          const note = (draft.notes || []).find((n) => n.id === id);
          if (!note) return;
          const baseNotes = Array.isArray(saved.notes) ? saved.notes : [];
          const exists = baseNotes.some((n) => n.id === id);
          const notes = exists ? baseNotes.map((n) => (n.id === id ? note : n)) : baseNotes.concat(note);
          busyRef.current = true;
          setBusy(true);
          setMessage('保存中…');
          try {
            const result = await call('save', { ...saved, notes });
            if (result.ok && result.value) {
              const server = result.value;
              const serverNote = (server.notes || []).find((n) => n.id === id);
              setSaved(server);
              setDraft((current) => {
                if (!current || !Array.isArray(current.notes)) return current;
                return {
                  ...current,
                  notes: current.notes.map((n) => (n.id === id && serverNote ? serverNote : n)),
                };
              });
              setMessage('已保存这张便条');
            } else {
              setMessage('保存失败：' + errorText(result));
            }
          } catch (error) {
            setMessage('保存失败：' + ((error && error.message) || error));
          } finally {
            busyRef.current = false;
            setBusy(false);
          }
        };

        const undoNote = (id) => {
          if (!saved || busyRef.current) return;
          const savedNote = (saved.notes || []).find((n) => n.id === id);
          setDraft((current) => {
            if (!current) return current;
            if (!savedNote) return { ...current, notes: (current.notes || []).filter((n) => n.id !== id) };
            return { ...current, notes: (current.notes || []).map((n) => (n.id === id ? savedNote : n)) };
          });
          setMessage(savedNote ? '已撤销这张便条的修改' : '已撤销这张新便条');
        };

        const reset = async () => {
          if (busy) return;
          if (!window.confirm('恢复默认（一张空便条、总开关关、频次 1/1/3/10）？当前未保存的修改会丢。')) return;
          setBusy(true);
          setMessage('恢复中…');
          try {
            const result = await call('reset');
            if (result.ok && result.value) {
              setDraft(result.value);
              setSaved(result.value);
              setMessage('已恢复默认');
            } else {
              setMessage('恢复失败：' + errorText(result));
            }
          } catch (error) {
            setMessage('恢复失败：' + ((error && error.message) || error));
          } finally {
            setBusy(false);
          }
        };

        if (!draft) {
          return h(
            'div',
            { style: s.page },
            h(
              'div',
              { style: s.wrap },
              h('p', { style: s.lead }, message),
              h('button', { type: 'button', style: s.btn, onClick: () => void load() }, '重试'),
            ),
          );
        }

        const notes = Array.isArray(draft.notes) ? draft.notes : [];
        const freq = draft.freq || {};
        const savedNotes = Array.isArray(saved && saved.notes) ? saved.notes : [];
        const noteDirty = (note) => {
          const sNote = savedNotes.find((n) => n.id === note.id);
          return !sNote || noteKey(note) !== noteKey(sNote);
        };

        return h(
          'div',
          { style: s.page },
          h(
            'div',
            { style: s.wrap },
            h(
              'div',
              { style: { display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 6, flexWrap: 'wrap' } },
              h('h1', { style: s.title }, '顺手记'),
              h('span', { style: s.badge }, '便条墙'),
              h('span', { role: 'status', 'aria-live': 'polite', style: { marginLeft: 'auto', ...s.status } }, dirty ? '有未保存的修改' : '全部已保存'),
            ),
            h(
              'p',
              { style: s.lead },
              '对话过程中，让AI可以顺手记个小本本',
            ),
            h(
              'div',
              { style: s.card },
              h(
                'div',
                { style: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' } },
                h('div', { style: { fontSize: 15, fontWeight: 600 } }, '总开关'),
                h(Switch, {
                  on: draft.master !== false,
                  label: draft.master !== false ? '开' : '全关',
                  ariaLabel: '总开关',
                  title: '全关＝所有便条一起静音，点一下立刻生效',
                  onClick: toggleMaster,
                }),
                h('div', { style: { color: 'var(--dsw-alias-label-secondary)', fontSize: 12.5 } }, '关着就一条都不叫；开了之后，勾了信号的便条才会叫。'),
              ),
            ),
            notes.map((note) =>
              h(NoteCard, {
                key: note.id,
                note,
                noteDirty: noteDirty(note),
                busy,
                onPatch: patchNote,
                onToggle: toggleNote,
                onSaveNote: saveNote,
                onUndoNote: undoNote,
                onDelete: deleteNote,
              }),
            ),
            notes.length === 0
              ? h('div', { style: s.card }, h('div', { style: s.hint, marginTop: 0 }, '还没有便条，点下面「新建便条」加一张。'))
              : null,
            h(
              'div',
              { style: { display: 'flex', gap: 10, marginBottom: 14 } },
              h(
                'button',
                { type: 'button', style: bs(s.btn, busy || notes.length >= 20), onClick: addNote, disabled: busy || notes.length >= 20 },
                notes.length >= 20 ? '最多 20 张' : '新建便条',
              ),
              h(
                'button',
                { type: 'button', style: bs(s.btn, busy || notes.length >= 20), onClick: addExample, disabled: busy || notes.length >= 20 },
                '新建示例',
              ),
            ),
            h(
              'section',
              { style: s.card },
              h(
                'div',
                { style: { display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 4 } },
                h('div', { style: { fontSize: 15, fontWeight: 600 } }, '全局兜底'),
                h(Info, {
                  text: '所有便条共用这套上限。建议固定「每 1 轮交互最多提醒 1 次」这两个数字，改高了容易吵、也容易乱。',
                }),
              ),
              h(
                'div',
                { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 10, fontSize: 13 } },
                '每',
                h('input', {
                  style: s.num,
                  type: 'number',
                  min: 1,
                  max: 500,
                  value: freq.window,
                  onChange: (event) => setDraft({ ...draft, freq: { ...freq, window: clampInt(event.target.value, 1, 500) } }),
                }),
                '轮交互最多提醒',
                h('input', {
                  style: s.num,
                  type: 'number',
                  min: 1,
                  max: 100,
                  value: freq.max,
                  onChange: (event) => setDraft({ ...draft, freq: { ...freq, max: clampInt(event.target.value, 1, 100) } }),
                }),
                '次，两次提醒至少间隔',
                h('input', {
                  style: s.num,
                  type: 'number',
                  min: 0,
                  max: 100,
                  value: freq.gap,
                  onChange: (event) => setDraft({ ...draft, freq: { ...freq, gap: clampInt(event.target.value, 0, 100) } }),
                }),
                '轮交互，同一个对话最多',
                h('input', {
                  style: s.num,
                  type: 'number',
                  min: 1,
                  max: 1000,
                  value: freq.perSession,
                  onChange: (event) => setDraft({ ...draft, freq: { ...freq, perSession: clampInt(event.target.value, 1, 1000) } }),
                }),
                '次提醒。',
              ),
            ),
            h(
              'div',
              { style: s.actions },
              h('button', { type: 'button', style: bs(s.primary, busy || !dirty), onClick: save, disabled: busy || !dirty }, busy ? '保存中…' : '保存全部'),
              h('button', { type: 'button', style: bs(s.btn, busy), onClick: () => void reset(), disabled: busy }, '恢复默认'),
              h('span', { role: 'status', 'aria-live': 'polite', style: s.status }, message),
            ),
          ),
        );
      }

      function PanelIcon(props) {
        try {
          const size = props && props.size ? props.size : 20;
          return h(
            'svg',
            {
              width: size,
              height: size,
              viewBox: '0 0 24 24',
              fill: 'none',
              stroke: 'currentColor',
              strokeWidth: 1.6,
              strokeLinecap: 'round',
              strokeLinejoin: 'round',
              'aria-hidden': true,
            },
            h('path', { d: 'M6 3.5h8.5L19 8v12.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-16a1 1 0 0 1 1-1z' }),
            h('path', { d: 'M14.5 3.5V8H19' }),
            h('path', { d: 'M9 12.5h6M9 16h4' }),
          );
        } catch (error) {
          return null;
        }
      }

      function PanelPage() {
        return h(ErrorBoundary, null, h(Page));
      }

      return {
        inject: ['slots'],
        apply(ctx) {
          ctx.slots.inject('sidebar.panellist', () =>
            ctx.slots.register({ name: 'sidebar.panellist', id: 'shunshouji', label: '顺手记', order: 30 }, PanelIcon),
          );
          ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: 'shunshouji' }, PanelPage));
        },
      };
    } catch (error) {
      try {
        console.error('[顺手记] 客户端模块加载失败', error);
      } catch (ignored) {}
      return { apply() {} };
    }
  },
});
