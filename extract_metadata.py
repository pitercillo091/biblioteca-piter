#!/usr/bin/env python3
"""Biblioteca Multimedia de Piter - Extractor de metadatos de Plex"""

import urllib.request
import json
import os
import sys
import time
from pathlib import Path

PLEX_URL = os.environ.get('PLEX_URL', 'http://192.168.0.12:32400')
PLEX_TOKEN = os.environ.get('PLEX_TOKEN', 's_hdSdj2tPEvLDGdtRU9')
OUTPUT_DIR = Path(__file__).parent
METADATA_FILE = OUTPUT_DIR / 'metadata.json'
COVERS_DIR = OUTPUT_DIR / 'assets' / 'covers'
BACKDROPS_DIR = OUTPUT_DIR / 'assets' / 'backdrops'

COVERS_DIR.mkdir(parents=True, exist_ok=True)
BACKDROPS_DIR.mkdir(parents=True, exist_ok=True)

def api_json(path):
    url = f"{PLEX_URL}{path}{'&' if '?' in path else '?'}X-Plex-Token={PLEX_TOKEN}"
    req = urllib.request.Request(url, headers={'Accept': 'application/json'})
    r = urllib.request.urlopen(req, timeout=30)
    raw = json.loads(r.read().decode())
    return raw.get('MediaContainer', {})

def download(url, dest):
    if not url or dest.exists():
        return dest.exists()
    try:
        full = f"{PLEX_URL}{url}{'&' if '?' in url else '?'}X-Plex-Token={PLEX_TOKEN}"
        r = urllib.request.urlopen(full, timeout=15)
        with open(dest, 'wb') as f:
            f.write(r.read())
        return True
    except:
        return False

def get_image(images, img_type):
    """Find image URL by type (coverPoster, background)"""
    if isinstance(images, list):
        for img in images:
            if isinstance(img, dict) and img.get('type') == img_type:
                return img.get('url', '')
    return ''

def extract_movie(item):
    IK = item
    images = IK.get('Image', [])
    return {
        'type': 'movie',
        'id': IK.get('ratingKey', ''),
        'title': IK.get('title', ''),
        'originalTitle': IK.get('originalTitle', ''),
        'year': IK.get('year', 0),
        'duration': round(IK.get('duration', 0) / 60000),
        'rating': round(IK.get('audienceRating', 0), 1),
        'contentRating': IK.get('contentRating', ''),
        'summary': IK.get('summary', ''),
        'studio': IK.get('studio', ''),
        'tagline': IK.get('tagline', ''),
        'genres': [g.get('tag', '') for g in IK.get('Genre', [])],
        'directors': [d.get('tag', '') for d in IK.get('Director', [])],
        'actors': [r.get('tag', '') for r in IK.get('Role', [])[:8]],
        'countries': [c.get('tag', '') for c in IK.get('Country', [])],
        'posterUrl': get_image(images, 'coverPoster') or IK.get('thumb', ''),
        'backdropUrl': get_image(images, 'background') or IK.get('art', ''),
    }

def extract_show(item):
    IK = item
    images = IK.get('Image', [])
    return {
        'type': 'show',
        'id': IK.get('ratingKey', ''),
        'title': IK.get('title', ''),
        'year': IK.get('year', 0),
        'rating': round(IK.get('audienceRating', 0), 1),
        'contentRating': IK.get('contentRating', ''),
        'summary': IK.get('summary', ''),
        'studio': IK.get('studio', ''),
        'genres': [g.get('tag', '') for g in IK.get('Genre', [])],
        'posterUrl': get_image(images, 'coverPoster') or IK.get('thumb', ''),
        'backdropUrl': get_image(images, 'background') or IK.get('art', ''),
        'seasons': [],
    }

def extract_artist(item):
    IK = item
    images = IK.get('Image', [])
    poster = ''
    if isinstance(images, list):
        for img in images:
            if isinstance(img, dict) and 'poster' in img.get('type', ''):
                poster = img.get('url', '')
                break
        if not poster and images:
            poster = images[0].get('url', '') if isinstance(images[0], dict) else ''
    return {
        'type': 'artist',
        'id': IK.get('ratingKey', ''),
        'title': IK.get('title', ''),
        'summary': IK.get('summary', ''),
        'posterUrl': poster or IK.get('thumb', ''),
        'albums': [],
    }

def extract_other(item):
    IK = item
    images = IK.get('Image', [])
    return {
        'type': 'other',
        'id': IK.get('ratingKey', ''),
        'title': IK.get('title', ''),
        'year': IK.get('year', 0),
        'duration': round(IK.get('duration', 0) / 60000) if IK.get('duration') else 0,
        'summary': IK.get('summary', ''),
        'posterUrl': get_image(images, 'coverPoster') or IK.get('thumb', ''),
        'backdropUrl': get_image(images, 'background') or IK.get('art', ''),
    }

def main():
    print("=" * 60)
    print("  Biblioteca Multimedia de Piter - Extractor")
    print("=" * 60)

    # Verify - if Plex unreachable, keep existing metadata.json
    try:
        urllib.request.urlopen(f"{PLEX_URL}/identity?X-Plex-Token={PLEX_TOKEN}", timeout=5)
        print("✓ Plex conectado\n")
    except Exception as e:
        print(f"⚠ Plex no alcanzable ({e})")
        if METADATA_FILE.exists():
            print(f"ℹ Manteniendo metadata.json existente ({METADATA_FILE.stat().st_size // 1024} KB)")
            print("=" * 60)
            return
        else:
            print("✗ No hay metadata.json previo y Plex no es alcanzable")
            sys.exit(1)

    sections = api_json("/library/sections")
    dirs = sections.get('Directory', [])
    print(f"📚 {len(dirs)} bibliotecas encontradas\n")

    all_items = []

    for sec in dirs:
        key = sec['key']
        title = sec['title']
        lib_type = sec['type']
        agent = sec.get('agent', '')

        print(f"{'─'*50}")
        print(f"📖 {title} ({lib_type})")

        # Paginate through all items
        page = 0
        size = 500
        while True:
            container = api_json(f"/library/sections/{key}/all?X-Plex-Container-Size={size}&X-Plex-Container-Offset={page * size}")
            items = container.get('Metadata', [])
            if not items:
                break

            for item in items:
                t = item.get('title', '?')
                extracted = None

                if lib_type == 'movie' and agent != 'com.plexapp.agents.none':
                    extracted = extract_movie(item)
                elif lib_type == 'show':
                    extracted = extract_show(item)
                    # Get seasons
                    if extracted:
                        sk = item.get('ratingKey', '')
                        sd = api_json(f"/library/metadata/{sk}/children")
                        for s in sd.get('Metadata', []):
                            season = {
                                'index': s.get('index', 0),
                                'title': s.get('title', ''),
                                'episodes': [],
                            }
                            ed = api_json(f"/library/metadata/{s['ratingKey']}/children")
                            for ep in ed.get('Metadata', []):
                                season['episodes'].append({
                                    'title': ep.get('title', ''),
                                    'index': ep.get('index', 0),
                                    'season': s.get('index', 0),
                                    'year': ep.get('year', 0),
                                    'duration': round(ep.get('duration', 0) / 60000) if ep.get('duration') else 0,
                                    'rating': round(ep.get('audienceRating', 0), 1),
                                    'summary': ep.get('summary', ''),
                                })
                            extracted['seasons'].append(season)
                        te = sum(len(s['episodes']) for s in extracted['seasons'])
                        print(f"  📺 {t} → {len(extracted['seasons'])}T / {te} eps")

                elif lib_type == 'artist':
                    extracted = extract_artist(item)
                    if extracted:
                        ad = api_json(f"/library/metadata/{item['ratingKey']}/children")
                        for a in ad.get('Metadata', []):
                            album = {
                                'title': a.get('title', ''),
                                'year': a.get('year', 0),
                                'tracks': [],
                            }
                            td = api_json(f"/library/metadata/{a['ratingKey']}/children")
                            for tr in td.get('Metadata', []):
                                album['tracks'].append({
                                    'title': tr.get('title', ''),
                                    'index': tr.get('index', 0),
                                    'duration': round(tr.get('duration', 0) / 1000) if tr.get('duration') else 0,
                                })
                            extracted['albums'].append(album)
                        tt = sum(len(a['tracks']) for a in extracted['albums'])
                        print(f"  🎵 {t} → {len(extracted['albums'])} álbumes / {tt} canciones")

                elif lib_type == 'movie' and agent == 'com.plexapp.agents.none':
                    extracted = extract_other(item)
                    if extracted:
                        print(f"  🎬 {t}")

                if extracted:
                    all_items.append(extracted)

            if len(items) < size:
                break
            page += 1

    # Summary
    movies = [i for i in all_items if i['type'] == 'movie']
    shows = [i for i in all_items if i['type'] == 'show']
    artists = [i for i in all_items if i['type'] == 'artist']
    others = [i for i in all_items if i['type'] == 'other']
    te = sum(sum(len(s['episodes']) for s in sh['seasons']) for sh in shows)
    ta = sum(sum(len(a['tracks']) for a in ar['albums']) for ar in artists)

    print(f"\n{'='*60}")
    print(f"  🎬 Películas: {len(movies)}")
    print(f"  📺 Series: {len(shows)} ({te} episodios)")
    print(f"  🎵 Artistas: {len(artists)} ({ta} canciones)")
    print(f"  📹 Otros: {len(others)}")
    print(f"  📊 Total: {len(all_items)}")

    # Download covers
    print(f"\n📥 Descargando carátulas...")
    count = 0
    for item in all_items:
        for field, dest_dir in [('posterUrl', COVERS_DIR), ('backdropUrl', BACKDROPS_DIR)]:
            url = item.get(field, '')
            if url:
                fname = f"{item['id']}_{field.replace('Url','')}.jpg"
                if download(url, dest_dir / fname):
                    count += 1
        time.sleep(0.05)
    print(f"  ✓ {count} imágenes descargadas")

    # Save
    output = {
        'version': '1.0',
        'generated': time.strftime('%Y-%m-%dT%H:%M:%S'),
        'summary': {
            'movies': len(movies), 'shows': len(shows), 'episodes': te,
            'artists': len(artists), 'tracks': ta, 'otherVideos': len(others),
            'total': len(all_items),
        },
        'items': all_items,
    }
    with open(METADATA_FILE, 'w', encoding='utf-8') as f:
        json.dump(output, f, ensure_ascii=False, indent=2)

    print(f"\n✅ metadata.json guardado ({os.path.getsize(METADATA_FILE)//1024} KB)")
    print("=" * 60)

if __name__ == '__main__':
    main()
