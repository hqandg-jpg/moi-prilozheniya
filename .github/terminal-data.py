# Собирает новости, цифры экономики и ставки рынка для «Торгового терминала». Только чтение открытых адресов из terminal/data/sources.js.
import base64, json, re, sys, time, urllib.request
src = json.loads(re.search(r'window\.SOURCES = (\{.*\});', open('terminal/data/sources.js', encoding='utf-8').read(), re.S).group(1))
try: old = json.load(open(sys.argv[1]))
except Exception: old = {}
for k, u in src.items():
    try:
        r = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0', 'Accept': '*/*'}), timeout=40); b = r.read()
        if not b or len(b) > 8_000_000 or b.lstrip()[:15].lower().startswith((b'<!doctype html', b'<html')): raise ValueError('не те данные')
        old[k] = {'t': int(time.time()), 'd': base64.b64encode(b).decode()}; print('готово', k, len(b))
    except Exception as e: print('не ответил, остались прошлые данные:', k, e)
json.dump(old, open(sys.argv[1], 'w'))
