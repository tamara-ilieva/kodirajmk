export const catalog = [
  { id: 1, title: 'Орбита', tags: ['Научна фантастика', 'Авантура'], minutes: 118, views: 84 },
  { id: 2, title: 'Сцената', tags: ['Музика', 'Драма'], minutes: 93, views: 71 },
  { id: 3, title: 'Сигнал', tags: ['Научна фантастика', 'Мистерија'], minutes: 95, views: 52 },
  { id: 4, title: 'По текот на реката', tags: ['Природа', 'Документарец'], minutes: 81, views: 65 },
  { id: 5, title: 'Игра во паркот', tags: ['Комедија', 'Авантура'], minutes: 87, views: 96 },
  { id: 6, title: 'Град под дожд', tags: ['Драма', 'Мистерија'], minutes: 107, views: 71 },
  { id: 7, title: 'Пеш до врвот', tags: ['Природа', 'Авантура'], minutes: 89, views: 63 },
  { id: 8, title: 'Ноќен ритам', tags: ['Музика', 'Комедија'], minutes: 97, views: 81 },
  { id: 9, title: 'Тивки архиви', tags: ['Мистерија', 'Документарец'], minutes: 78, views: 51 },
  { id: 10, title: 'Три станици', tags: ['Драма', 'Авантура'], minutes: 111, views: 64 },
  { id: 11, title: 'Звуци од шумата', tags: ['Музика', 'Природа'], minutes: 83, views: 42 },
  { id: 12, title: 'Научен дневник', tags: ['Научна фантастика', 'Комедија'], minutes: 101, views: 64 }
];

export const peers = [
  { name: 'Ада', ratings: { 1: 1, 2: -1, 3: 1, 4: 1, 6: -1, 7: 1 } },
  { name: 'Борис', ratings: { 1: -1, 2: 1, 3: -1, 5: 1, 6: 1, 8: 1 } },
  { name: 'Ива', ratings: { 1: 1, 2: 1, 3: 1, 4: -1, 5: 1, 9: 1, 10: 1 } },
  { name: 'Леон', ratings: { 2: -1, 4: 1, 7: 1, 11: 1, 12: 1 } }
];

export const tags = [...new Set(catalog.flatMap(film => film.tags))];

function rank(rows) {
  return rows.sort((a, b) => b.score - a.score || a.film.id - b.film.id);
}

export function weightedRanking(weights) {
  return rank(catalog.slice(0, 3).map(film => {
    const parts = [
      film.tags.includes('Научна фантастика') ? weights.genre : 0,
      film.minutes <= 100 ? weights.length : 0,
      film.views >= 70 ? weights.views : 0
    ];
    return { film, parts, score: parts.reduce((sum, points) => sum + points, 0) };
  }));
}

export function similarities(ratings) {
  return peers.map(peer => {
    let agreements = 0;
    let disagreements = 0;
    for (const [id, rating] of ratings) {
      const other = peer.ratings[id];
      if (other === undefined) continue;
      if (other === rating) agreements += 1;
      else disagreements += 1;
    }
    return { ...peer, agreements, disagreements, similarity: agreements - disagreements };
  });
}

export function recommend(method, { interests = [], ratings = new Map() } = {}, films = catalog) {
  const profile = new Set(interests);
  if (method === 'content') {
    for (const film of catalog) {
      if (ratings.get(film.id) === 1) film.tags.forEach(tag => profile.add(tag));
    }
  }
  const similarPeers = method === 'collaborative' ? similarities(ratings).filter(peer => peer.similarity > 0) : [];

  const candidates = films.filter(film => !ratings.has(film.id)).map(film => {
    if (method === 'content') {
      const matches = film.tags.filter(tag => profile.has(tag));
      return { film, score: matches.length, matches };
    }
    if (method === 'collaborative') {
      const votes = similarPeers.filter(peer => peer.ratings[film.id] !== undefined).map(peer => ({
        name: peer.name, score: peer.similarity * peer.ratings[film.id]
      }));
      return { film, score: votes.reduce((sum, vote) => sum + vote.score, 0), votes };
    }
    return { film, score: film.views };
  });

  return rank(candidates.filter(row => method === 'popularity' || row.score > 0));
}

const topics = {
  Музика: ['Како звучи бас без електрична гитара?', 'Ритам со две чаши', 'Еден рефрен, три аранжмани', 'Проба пред првиот настап'],
  Спорт: ['Три начини да ја додадеш топката', 'Како се чита ракометна тактика?', 'Од тренинг до прва трка', 'Што менува загревањето?'],
  Наука: ['Зошто небото е сино?', 'Експеримент со пловност', 'Како работи компас?', 'Траги од светлина во капка вода']
};

export const feedTopics = Object.keys(topics);

export function compareFeeds(topic) {
  const focused = topics[topic].map(title => ({ title, topic }));
  const outside = feedTopics.filter(other => other !== topic).map(other => ({ title: topics[other][0], topic: other }));
  return { focused, diverse: [...focused.slice(0, 2), ...outside] };
}
