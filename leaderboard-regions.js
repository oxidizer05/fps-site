// Geographic groups based on UN M49. MENA is the site's grouping of Northern
// Africa and Middle Eastern countries. https://unstats.un.org/unsd/methodology/m49/overview/
const leaderboardCountryRegions = new Map();
for (const [region, countries] of Object.entries({
  na: 'bm ca gl pm us',
  latam: 'ag ai ar aw bb bl bo bq br bs bv bz cl co cr cu cw dm do ec fk gd gf gp gs gt gy hn ht jm kn ky lc mf mq ms mx ni pa pe pr py sr sv sx tc tt uy vc ve vg vi',
  eu: 'ad al at ax ba be bg by ch cz de dk ee es fi fo fr gb gg gi gr hr hu ie im is it je li lt lu lv mc md me mk mt nl no pl pt ro rs ru se si sj sk sm ua uk va xk',
  mena: 'ae bh dz eg eh il iq ir jo kw lb ly ma om ps qa sa sd sy tn tr ye',
  asia: 'af am az bd bn bt cn cy ge hk id in jp kg kh kp kr kz la lk mm mn mo mv my np ph pk sg th tj tl tm tw uz vn',
  oceania: 'as au cc ck cx fj fm gu hm ki mh mp nc nf nr nu nz pf pg pn pw sb tk to tv um vu wf ws',
  other: 'ao aq bf bi bj bw cd cf cg ci cm cv dj er et ga gh gm gn gq gw io ke km lr ls mg ml mr mu mw mz na ne ng re rw sc sh sl sn so ss st sz td tf tg tz ug yt za zm zw',
})) {
  for (const country of countries.split(' ')) leaderboardCountryRegions.set(country, region);
}

function leaderboardRegion(country) {
  const code = typeof country === 'string' ? country.trim().toLowerCase() : '';
  return leaderboardCountryRegions.get(code) || 'unspecified';
}
