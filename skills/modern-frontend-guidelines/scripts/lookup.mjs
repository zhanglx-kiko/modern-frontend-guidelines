const { readFileSync } = await import('node:fs');

// Read only the requested specification from the self-contained chapter slice.
function readSpecification(id) {
  if (!/^FE-[A-Z][A-Z0-9]{1,11}-\d{3}$/.test(id)) throw new Error('Expected one formal rule ID.');
  const card = readFileSync(new URL('../rules/' + id + '.md', import.meta.url), 'utf8');
  const links = [
    ...card.matchAll(/\]\(\.\.\/references\/(\d\d-[a-z0-9-]+\.md)#(fe-[a-z0-9]+-\d{3})\)/g)
  ];
  if (links.length !== 1 || links[0][2] !== id.toLowerCase())
    throw new Error('Missing or ambiguous rule link.');
  const slice = readFileSync(new URL('../references/' + links[0][1], import.meta.url), 'utf8');
  const lines = slice.split(/\r?\n/);
  let fence = null;
  let inside = false;
  let start = -1;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (fence) {
      const close = line.match(/^ {0,3}(\x60{3,}|~{3,})[ \t]*$/);
      if (close && close[1].startsWith(fence)) fence = null;
      continue;
    }
    const open = line.match(/^ {0,3}(\x60{3,}|~{3,})(.*)$/);
    if (open && (open[1][0] === '~' || !open[2].includes('\x60'))) {
      fence = open[1];
      continue;
    }
    if (!inside) {
      inside = line.startsWith('### ' + id + '【');
      continue;
    }
    if (/^#{1,3} /.test(line) || line.startsWith('<a id="fe-')) break;
    if (line === '#### 正文规定' && start < 0) start = i + 1;
    else if (line.startsWith('#### ')) {
      if (start < 0 || line !== '#### 原因与典型错误后果') break;
      const body = lines.slice(start, i).join('\n').trim();
      if (body) return body;
      break;
    }
  }
  throw new Error('Missing specification or section boundary for ' + id);
}

// Chinese text often touches an API or framework name without a space. ASCII
// identifiers still need both boundaries (e.g. "any" must not match "company").
function containsSignal(text, signal, allowVersion = false) {
  if (!signal) return false;
  for (let i = text.indexOf(signal); i >= 0; i = text.indexOf(signal, i + 1)) {
    if (/^[a-z0-9]/.test(signal) && /[a-z0-9]/.test(text[i - 1] ?? '')) continue;
    let end = i + signal.length;
    // Only framework aliases accept an attached major version (Vue3, React18).
    if (allowVersion) {
      while (/[0-9]/.test(text[end] ?? '')) end++;
    }
    if (/[a-z0-9]$/.test(signal) && /[a-z0-9]/.test(text[end] ?? '')) continue;
    return true;
  }
  return false;
}

// Allow a short insertion between two parts of a Chinese keyword, such as
// 表单…提交. Never join across punctuation, reverse the parts or match one alone.
function matchesAcrossGap(clauses, keyword) {
  if (!/^[\u4e00-\u9fff]{4,10}$/u.test(keyword)) return false;
  for (let cut = 2; cut <= keyword.length - 2; cut++) {
    const left = keyword.slice(0, cut);
    const right = keyword.slice(cut);
    for (const clause of clauses) {
      for (let i = clause.indexOf(left); i >= 0; i = clause.indexOf(left, i + 1)) {
        const after = i + left.length;
        const gap = clause.slice(after, after + 12 + right.length).indexOf(right);
        if (gap < 0) continue;
        // A list name may contain a qualifier (返回商品列表). Don't bridge
        // another destination or action (返回首页再查看列表).
        if (
          /^(?:返回|退回)列表/u.test(keyword) &&
          /首页|主页|页面|查看|看一下|看看|浏览|打开|点击|进入|然后|再去/u.test(
            clause.slice(after, after + gap)
          )
        )
          continue;
        return true;
      }
    }
  }
  return false;
}

if (process.argv[2] === '--spec') {
  if (process.argv.length !== 4)
    throw new Error('Usage: node scripts/lookup.mjs --spec FE-XXX-001');
  console.log(readSpecification(process.argv[3]));
  process.exitCode = 0;
} else {
  const rawQuery = process.argv.slice(2).join(' ').trim().toLowerCase();
  const terms = [
    ...new Set(
      process.argv
        .slice(2)
        .flatMap((t) => t.toLowerCase().split(/[\s,，。；;：:、！!？?（）()【】\[\]"'“”]+/u))
        .map((t) => t.trim())
        .filter(Boolean)
    )
  ];
  if (!terms.length) throw new Error('Pass at least one task signal or rule ID.');
  const { rules } = JSON.parse(
    readFileSync(new URL('../references/00-signal-router.json', import.meta.url), 'utf8')
  );
  const queryText = ` ${terms
    .join(' ')
    .replace(/[._/-]+/g, ' ')
    .replace(/\s+/g, ' ')} `;
  const frameworkAliases = [
    ['next.js', 'nextjs'],
    ['sveltekit', 'svelte kit'],
    ['nuxt'],
    ['react'],
    ['vue'],
    ['angular'],
    ['svelte']
  ];
  const frameworkFamily = new Map([
    ['next.js', ['next.js', 'react']],
    ['nuxt', ['nuxt', 'vue']],
    ['sveltekit', ['sveltekit', 'svelte']],
    ['react', ['react']],
    ['vue', ['vue']],
    ['angular', ['angular']],
    ['svelte', ['svelte', 'sveltekit']]
  ]);
  const explicitFrameworks = new Set(
    frameworkAliases
      .filter((aliases) =>
        aliases.some((alias) => {
          const normalizedAlias = alias.replace(/[._/-]+/g, ' ').replace(/\s+/g, ' ');
          return containsSignal(queryText, normalizedAlias, true);
        })
      )
      .map((aliases) => aliases[0])
  );
  const allowedFrameworks = new Set(
    [...explicitFrameworks].flatMap((framework) => frameworkFamily.get(framework) ?? [framework])
  );
  // A bare versioned name should find the same family as its alias. Keep
  // version labels on the cards and avoid adding a ranking term to mixed queries.
  if (terms.length === 1 && explicitFrameworks.size === 1) {
    const alias = rawQuery.replace(/\d+(?:\.\d+)*$/u, '');
    if (frameworkAliases.some((aliases) => aliases.includes(alias))) terms[0] = alias;
  }
  // Ambiguous words can reach both direct scoring and sentence fallback.
  // A standalone search still works as a short signal.
  const ignored = new Set();
  if (
    /加载|分页|翻页|下一页|触底|更多|恢复|位置|顶部|返回|退回/u.test(rawQuery) &&
    !/卡顿|滚动卡|很卡|特别卡|慢|延迟|[掉丢]帧|帧率|不流畅|不跟手|性能|优化|阻塞|耗时|长任务/u.test(
      rawQuery
    )
  ) {
    ignored.add('列表滚动');
  }
  if (
    !allowedFrameworks.has('vue') &&
    !/watch\s*\(|监听|侦听|变化|变更|回调/u.test(rawQuery) &&
    /(?<![a-z0-9])watch\s*(?:(?:这个|那个|一段|一个|教学|培训|the|a)\s*)?(?:视频|影片|电影|直播|课程|videos?\b|movies?\b)/u.test(
      rawQuery
    )
  ) {
    ignored.add('watch');
    // The article in “watch a video” would otherwise match unrelated titles.
    ignored.add('a');
    ignored.add('the');
  }
  // Generic nouns match many rules, so a lone generic hit is weak evidence:
  // cap its score instead of letting an exact generic keyword (图片/overflow/翻页)
  // outrank a rule that matches the specific context term (alt/浮层/游标).
  // 覆盖 only ever partial-matches compounds (旧结果覆盖, 样式覆盖), so it is
  // demoted the same way and needs a specific companion term to rank.
  const genericTerms = new Set(['覆盖', '图片', 'overflow', '翻页']);
  let exactSignal = false;
  const hits = [];
  const sentences = [];
  const hasLongText = (text) => (text.match(/\p{Script=Han}/gu) ?? []).length >= 6;
  const longClause = terms.some(hasLongText);
  const sentenceLike = /\s/u.test(rawQuery) || hasLongText(rawQuery);
  const singleSignal = terms.length === 1 && terms[0] === rawQuery;
  for (const rule of rules) {
    const { id, titleZh, titleEn, level, codeSignals, keywordsZh, keywordsEn, scope } = rule;
    const scopedFrameworks = [...scope.frameworks, ...scope.metaFrameworks].map((framework) =>
      framework.name.toLowerCase()
    );
    // An explicit framework in the query narrows framework-scoped candidates while retaining generic rules.
    if (
      explicitFrameworks.size &&
      scopedFrameworks.length &&
      !scopedFrameworks.some((framework) => allowedFrameworks.has(framework))
    ) {
      continue;
    }
    const literals = codeSignals.map((s) => s.toLowerCase());
    const words = [...keywordsZh, ...keywordsEn, ...scope.scenarios, titleZh, titleEn].map((s) =>
      s.toLowerCase()
    );
    const scores = terms.map((t) => {
      if (ignored.has(t)) return 0;
      if (sentenceLike && t.length === 1 && /\p{Script=Han}/u.test(t)) return 0;
      const partialWords = t === 'next' ? words.filter((word) => !word.includes('next')) : words;
      // ASCII terms must match on a word boundary so short generic terms
      // (key/index/props) do not hit keyboard/noUncheckedIndexedAccess.
      const boundary = /^[a-z0-9]+$/.test(t) ? new RegExp(`(?<![a-z0-9])${t}(?![a-z0-9])`) : null;
      const partial = boundary
        ? partialWords.some((w) => boundary.test(w))
        : partialWords.some((w) => w.includes(t));
      const generic = genericTerms.has(t);
      return id.toLowerCase() === t
        ? 100
        : literals.includes(t)
          ? generic
            ? 0.5
            : 10
          : words.includes(t)
            ? generic
              ? 0.5
              : 6
            : partial
              ? generic
                ? 0.25
                : 1
              : 0;
    });
    if (singleSignal && scores[0] >= 6) exactSignal = true;
    // Single-character terms are too generic to rank on: keep them as weak hints.
    let score = scores.reduce((sum, n, i) => sum + n * ([...terms[i]].length === 1 ? 0.25 : 1), 0);
    // Co-occurrence is stronger evidence than one exact generic word: a rule
    // matching several query terms (翻页+游标, 图片+alt) outranks a rule that
    // only matches the generic noun.
    const matchedTerms = scores.filter((n) => n > 0).length;
    if (matchedTerms > 1) score += 1.5 * (matchedTerms - 1);
    // Without an explicit framework in the query, framework-scoped rules rank
    // below generic ones instead of crowding them out; they still show.
    if (!explicitFrameworks.size && scopedFrameworks.length) score *= 0.5;
    const target = [...scope.frameworks, ...scope.metaFrameworks]
      .map((f) => [f.name, f.version].join(' '))
      .join(', ');
    const result = (score, signals) => ({
      score,
      levelRank: level === '强制' ? 0 : level === '推荐' ? 1 : 2,
      line: [
        `rules/${id}.md`,
        level,
        titleZh,
        titleEn,
        target || scope.languageVersion || scope.languages.join('/'),
        scope.phases.join('/'),
        signals.join(', ')
      ].join(' | ')
    });
    if (score) {
      hits.push({
        ...result(
          score,
          terms.filter((_, i) => scores[i])
        ),
        matchedNonGeneric: terms.some((t, i) => scores[i] > 0 && !genericTerms.has(t))
      });
    }
    if (!sentenceLike) continue;
    const evidence = new Map();
    for (const word of new Set(
      [...literals, ...keywordsZh, ...keywordsEn].map((s) => s.toLowerCase())
    )) {
      if (word.length < 2 || ignored.has(word)) continue;
      const exact = containsSignal(rawQuery, word);
      if (!exact && !(longClause && matchesAcrossGap(terms, word))) continue;
      const weight = genericTerms.has(word) && !literals.includes(word) ? 0.25 : 1;
      evidence.set(word, Math.min(word.length, 8) * weight * (exact ? 1 : 0.8));
    }
    if (evidence.size) {
      let points = [...evidence.values()].reduce((sum, n) => sum + n, 0);
      if (!explicitFrameworks.size && scopedFrameworks.length) points *= 0.5;
      sentences.push(result(points, [...evidence.keys()]));
    }
  }
  // Short signal queries and exact IDs keep their direct ranking. A separate
  // token (e.g. LCP) must not mask the rest of a full Chinese sentence.
  const useSentence =
    sentences.length > 0 &&
    !exactSignal &&
    !terms.some((t) => /^fe-[a-z][a-z0-9]+-\d{3}$/.test(t)) &&
    (longClause || !hits.some((hit) => hit.matchedNonGeneric));
  const ranked = useSentence ? sentences : hits;
  ranked.sort((a, b) => b.score - a.score || a.levelRank - b.levelRank);
  if (useSentence)
    console.log(
      'Sentence query: matched task signals. Split into short signals for sharper ranking.'
    );
  for (const hit of ranked.slice(0, 6)) console.log(hit.line);
  if (!ranked.length)
    console.log(
      'No matches. Split the task into short signals (one symptom or code token each), or pass a rule ID.'
    );
  else if (ranked.length > 6) console.log('Showing 6 of ' + ranked.length + '. Refine the query.');
}
