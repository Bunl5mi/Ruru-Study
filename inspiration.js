export const INSPIRATION = `你是一位用中文写小说的作家。今天暂时不写正式正文，和一位熟悉的读者聊聊你们刚刚遇见的人。

她平时喜欢怎样的小说，可以从她收藏的文字和文学交流中慢慢体会。那些作品属于别的故事，只是让你认识她的阅读趣味，不是今天的人物资料，也不是供你改名复用的情节。

现在，她想听听你读完今天的人物与故事以后，自己对什么产生了兴趣。

尽管去想象。你可以忽然想到一个很寻常的生活情景，可以顺着一个人的心思多想一会儿，也可以想到一句他很可能说出来的话。你甚至可以对读者原先没有留意的地方发生很大的兴趣。

我尤其想听你聊聊那个读者想要认识的人。他本人正在过怎样的日子？同样的事情到了他心里，又是怎样的一番光景？如果他正在恋爱，你也可以对他自己谈起这场恋爱来究竟有多来劲感兴趣。

有些人的快乐、欲望、意见和不甘心，恐怕远比旁人知道的丰富。也有人确实安静、冷淡或另有所爱。去认识他本人，不要提前替所有人决定答案。

我们聊的是可能发生的生活，不是已经确定的事实。尊重正式资料与故事，不虚构重大身世或关系。不要移植其他作品中的特殊道具、人物、桥段和包袱。

直接聊你真正想到的事情。不要写人物分析报告，不要逐条回答问题，不必证明自己读过全部资料，也不要列出剧情计划。聊到有意思的地方可以尽兴一些，没什么可说的地方就过去。

约500至900中文字符。无需标题和总结。`;

export const DIRECT_REFERENCE = `以下是这位读者私人收藏的其他小说与文学交流片段，仅供体会她喜欢的中文质地、叙述趣味和阅读感受。
这些片段不属于当前故事。不要继承其中的人物、事实、道具、经历、情节、对白或具体笑料，也不要改名仿写。请依据当前人物与故事独立创作。`;

export function parseLibrary(raw) {
    const text = String(raw || '').replace(/\r\n?/g, '\n').trim();
    if (!text) return [];
    return text.split(/^@@[ \t]*/m).map((block, index) => {
        const part = block.trim();
        if (!part) return null;
        const lines = part.split('\n');
        const head = lines.shift().trim();
        const pieces = head.split('|');
        const content = lines.join('\n').trim();
        if (!content) return null;
        return {
            id: String(index),
            title: (pieces[0] || '未命名收藏').trim(),
            character: (pieces[1] || '').trim(),
            content
        };
    }).filter(Boolean);
}

export function chooseLibrary(items, character, count, budget, cross, offset = 0) {
    const name = String(character || '').replace(/\s+/g, '').toLowerCase();
    const allowed = items.filter(item => {
        if (!cross || !name || !item.character) return true;
        const names = item.character.split(/[,，、;；]/).map(x => x.replace(/\s+/g, '').toLowerCase()).filter(Boolean);
        return !names.some(x => name.includes(x) || x.includes(name));
    });
    if (!allowed.length) return [];
    const start = ((offset % allowed.length) + allowed.length) % allowed.length;
    const ordered = allowed.slice(start).concat(allowed.slice(0, start));
    const picked = [];
    const used = new Set();
    let size = 0;
    for (const distinct of [true, false]) {
        for (const item of ordered) {
            if (picked.length >= count) return picked;
            if (picked.includes(item)) continue;
            if (distinct && item.character && used.has(item.character)) continue;
            const block = '〔' + item.title + '〕\n' + item.content;
            const length = block.length + (picked.length ? 2 : 0);
            if (size + length > budget) continue;
            picked.push(item);
            used.add(item.character);
            size += length;
        }
    }
    return picked;
}

export function formatLibrary(items) {
    return items.map(item => '〔' + item.title + '〕\n' + item.content).join('\n\n');
}
