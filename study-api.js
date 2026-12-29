let secret = '';
let secretBase = '';

export function normalizeBase(value) {
    const url = new URL(String(value || '').trim());
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(url.hostname))) throw new Error('独立 API 请使用 HTTPS 地址。');
    if (url.username || url.password || url.search || url.hash) throw new Error('API 地址中不能包含账号、密钥、查询参数或片段。');
    url.pathname = url.pathname.replace(/\/+$/, '').replace(/\/(chat\/completions|models)$/, '');
    if (!url.pathname || url.pathname === '/') url.pathname = '/v1';
    return url.href.replace(/\/+$/, '');
}

export function setSecret(base, key) {
    const normalized = normalizeBase(base);
    const value = String(key || '').trim();
    if (!value) throw new Error('请填写 API 密钥。');
    if (/[\r\n]/.test(value)) throw new Error('密钥包含无效字符。');
    secret = value;
    secretBase = normalized;
}

export function forgetSecret() {
    secret = '';
    secretBase = '';
}

export function hasSecret(base) {
    try { return !!secret && secretBase === normalizeBase(base); } catch { return false; }
}

async function send(base, path, payload) {
    const address = normalizeBase(base);
    if (!hasSecret(address)) throw new Error('请先为当前地址临时载入密钥。');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 180000);
    try {
        const response = await fetch(address + path, {
            method: payload ? 'POST' : 'GET',
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + secret },
            body: payload ? JSON.stringify(payload) : undefined,
            credentials: 'omit',
            cache: 'no-store',
            redirect: 'error',
            referrerPolicy: 'no-referrer',
            signal: controller.signal
        });
        if (!response.ok) throw new Error('HTTP ' + response.status + '：请检查接口地址、密钥、模型与请求参数。');
        const data = await response.json();
        if (data?.error) throw new Error('服务商返回错误，请检查模型配置与额度。');
        return data;
    } catch (e) {
        if (e?.name === 'AbortError') throw new Error('独立 API 等待超时，未自动重试。服务端可能仍然计费。');
        if (e instanceof TypeError) throw new Error('浏览器无法连接该 API。请检查网络、HTTPS、跨域许可或地址重定向。');
        if (e instanceof SyntaxError) throw new Error('接口未返回可识别的 JSON。');
        throw e;
    } finally { clearTimeout(timer); }
}

export async function getModels(base) {
    const result = await send(base, '/models');
    const list = Array.isArray(result?.data) ? result.data : [];
    return [...new Set(list.map(x => x?.id).filter(x => typeof x === 'string' && x.trim()))].sort();
}

export async function requestStudy(config, messages, size) {
    const model = String(config.apiModel || '').trim();
    if (!model) throw new Error('请先选择或填写独立模型名称。');
    const payload = { model, messages, stream: false };
    if (config.apiLimitType === 'max_completion_tokens') payload.max_completion_tokens = size;
    else payload.max_tokens = size;
    const temp = String(config.apiTemp ?? '').trim();
    if (temp !== '') {
        const n = Number(temp);
        if (!Number.isFinite(n) || n < 0 || n > 2) throw new Error('温度必须为0至2，或留空。');
        payload.temperature = n;
    }
    if (['low','medium','high'].includes(config.apiReasoning)) payload.reasoning_effort = config.apiReasoning;
    return send(config.apiBase, '/chat/completions', payload);
}
