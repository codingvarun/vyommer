import urllib.request, os

headers={'User-Agent': 'VyommerBot/1.0 (https://vyommer.com/)'}
base_dir='/Users/varun/Downloads/environment_app/apps/mobile/assets/images/astro'
os.makedirs(base_dir, exist_ok=True)

files = {
    'andromeda.jpg': 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/98/Andromeda_Galaxy_%28with_h-alpha%29.jpg/600px-Andromeda_Galaxy_%28with_h-alpha%29.jpg',
    'orion.jpg': 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f3/Orion_Nebula_-_Hubble_2006_mosaic_18000.jpg/600px-Orion_Nebula_-_Hubble_2006_mosaic_18000.jpg',
    'pleiades.jpg': 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/Pleiades_large.jpg/600px-Pleiades_large.jpg',
    'crab.jpg': 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/Crab_Nebula.jpg/600px-Crab_Nebula.jpg',
    'ring.jpg': 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/Ring_Nebula_%28M57%29.jpg/600px-Ring_Nebula_%28M57%29.jpg',
    'hercules.jpg': 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8b/Hercules_Globular_Cluster_-_Hubble.jpg/600px-Hercules_Globular_Cluster_-_Hubble.jpg',
    'omega.jpg': 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9f/Omega_Centauri_by_Hubble_Space_Telescope.jpg/600px-Omega_Centauri_by_Hubble_Space_Telescope.jpg',
    'rosette.jpg': 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1c/Rosette_Nebula.jpg/600px-Rosette_Nebula.jpg',
    'whirlpool.jpg': 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/db/Messier51_sRGB.jpg/600px-Messier51_sRGB.jpg'
}

for name, url in files.items():
    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req) as response:
            with open(os.path.join(base_dir, name), 'wb') as f:
                f.write(response.read())
        print(f"Downloaded {name}")
    except Exception as e:
        print(f"Failed {name}: {e}")
