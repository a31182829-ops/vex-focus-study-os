// VEX.STUDY: retrieve captions already published for a YouTube video.
// This endpoint does not download or transcribe audio.
function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}
function decodeEntities(value) {
  return value.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}
function extractPlayerResponse(html) {
  const markers = ['ytInitialPlayerResponse =', 'var ytInitialPlayerResponse ='];
  for (const marker of markers) {
    const at = html.indexOf(marker);
    if (at < 0) continue;
    const start = html.indexOf('{', at + marker.length);
    if (start < 0) continue;
    let depth = 0, quoted = false, escaped = false;
    for (let i = start; i < html.length; i++) {
      const c = html[i];
      if (quoted) {
        if (escaped) escaped = false;
        else if (c.charCodeAt(0) === 92) escaped = true;
        else if (c === '"') quoted = false;
      } else if (c === '"') quoted = true;
      else if (c === '{') depth++;
      else if (c === '}' && --depth === 0) {
        try { return JSON.parse(html.slice(start, i + 1)); } catch (_) { break; }
      }
    }
  }
  return null;
}
function transcriptFromJson3(data) {
  return (data.events || []).flatMap(event => (event.segs || []).map(seg => seg.utf8 || '')).join('')
    .replace(/\s+/g, ' ').trim();
}
function transcriptFromXml(xml) {
  const parts = [];
  for (const match of xml.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)) {
    parts.push(decodeEntities(match[1].replace(/<[^>]*>/g, '')));
  }
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST for caption requests.' });
  const videoId = String((req.body && req.body.videoId) || '');
  if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) return send(res, 400, { error: 'Invalid YouTube video ID.' });
  try {
    const watch = await fetch('https://www.youtube.com/watch?v=' + videoId, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; VEXStudy/1.0)', 'Accept-Language': 'en-US,en;q=0.8' }
    });
    if (!watch.ok) return send(res, 502, { error: 'YouTube could not provide this video page right now.' });
    const html = await watch.text();
    const player = extractPlayerResponse(html);
    const tracks = player && player.captions && player.captions.playerCaptionsTracklistRenderer &&
      player.captions.playerCaptionsTracklistRenderer.captionTracks;
    if (!tracks || !tracks.length) return send(res, 404, { error: 'This video has no captions available to import.' });

    // Prefer English when present; otherwise use the first available caption track.
    const track = tracks.find(t => /^en(?:-|$)/i.test((t.languageCode || ''))) || tracks[0];
    const baseUrl = track.baseUrl;
    if (!baseUrl) return send(res, 404, { error: 'YouTube did not expose a usable caption track.' });
    const captionUrl = new URL(baseUrl);
    captionUrl.searchParams.set('fmt', 'json3');
    const captionResponse = await fetch(captionUrl.toString(), {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; VEXStudy/1.0)' }
    });
    if (!captionResponse.ok) return send(res, 502, { error: 'The caption track could not be loaded. Try again later.' });
    const raw = await captionResponse.text();
    let transcript = '';
    try { transcript = transcriptFromJson3(JSON.parse(raw)); } catch (_) { transcript = transcriptFromXml(raw); }
    if (!transcript) return send(res, 404, { error: 'The caption track was empty or unavailable.' });
    if (transcript.length > 180000) transcript = transcript.slice(0, 180000);
    return send(res, 200, { transcript, language: track.name && track.name.simpleText ? track.name.simpleText : (track.languageCode || 'Unknown') });
  } catch (error) {
    return send(res, 500, { error: 'Caption retrieval failed. YouTube may be temporarily blocking requests.' });
  }
};
