/* AccuWeather (opcional): usa a chave do próprio usuário. O plano grátis tem ~50 chamadas/dia, então o resultado fica em cache
   (localStorage) e só é renovado a cada N minutos (padrão 40). Se falhar ou estourar o limite, o app volta ao Open-Meteo sozinho. */
const Accu = (() => {
  const H = 'https://dataservice.accuweather.com', CK = 'accu_cache';
  const on = () => !!(cfg?.accu?.on && cfg.accu.key);
  const mins = () => Math.max(10, +cfg?.accu?.min || 40);
  const rd = () => { try { return JSON.parse(localStorage.getItem(CK)) || {}; } catch { return {}; } };
  const wr = c => { try { localStorage.setItem(CK, JSON.stringify(c)); } catch { } };
  async function j(path) {
    const r = await fetch(H + path + (path.includes('?') ? '&' : '?') + 'apikey=' + encodeURIComponent(cfg.accu.key) + '&language=pt-br');
    if (!r.ok) throw new Error('AccuWeather ' + r.status); return r.json();
  }
  /* ícone do AccuWeather (1–44) → código WMO usado pelos ícones e efeitos do app */
  const WMO = i => i <= 2 || i === 30 || i === 31 || i === 33 || i === 34 ? 0 : i <= 5 || i === 35 || i === 36 || i === 37 || i === 38 ? 2 : i <= 8 ? 3 : i === 11 ? 45 : i === 12 || i === 13 || i === 14 || i === 39 || i === 40 ? 80 : i >= 15 && i <= 17 || i === 41 || i === 42 ? 95 : i === 18 ? 63 : i === 24 || i === 26 || i === 25 || i === 29 ? 66 : i >= 19 && i <= 23 || i === 43 || i === 44 ? 73 : 3;
  async function get(lat, lon) {
    if (!on()) return null;
    const k = (+lat).toFixed(2) + ',' + (+lon).toFixed(2), c = rd(), e = c[k];
    if (e && Date.now() - e.t < mins() * 60e3) return e;
    try {
      const key = e?.loc || (await j(`/locations/v1/cities/geoposition/search?q=${lat},${lon}`)).Key;
      const [cur] = await j(`/currentconditions/v1/${key}?details=true`);
      let min = e?.min, max = e?.max;
      if (!e || Date.now() - (e.dt || 0) > 3 * 36e5) { try { const f = await j(`/forecasts/v1/daily/1day/${key}?metric=true`); min = f.DailyForecasts[0].Temperature.Minimum.Value; max = f.DailyForecasts[0].Temperature.Maximum.Value; } catch { } }
      const out = { t: Date.now(), dt: min != null && min !== e?.min ? Date.now() : e?.dt, loc: key, temp: cur.Temperature.Metric.Value, code: WMO(cur.WeatherIcon), day: !!cur.IsDayTime, gust: cur.WindGust?.Speed?.Metric?.Value ?? 0, rain: cur.PrecipitationSummary?.PastHour?.Metric?.Value ?? 0, text: cur.WeatherText, min, max };
      c[k] = out; wr(c); return out;
    } catch (err) { return e && Date.now() - e.t < 6 * 36e5 ? e : null; }
  }
  return { on, get, mins, clear: () => localStorage.removeItem(CK) };
})();
