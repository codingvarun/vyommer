import json

def create_lottie(name):
    # Minimal valid empty lottie
    return {
        "v": "5.5.2",
        "fr": 30,
        "ip": 0,
        "op": 60,
        "w": 500,
        "h": 500,
        "nm": name,
        "ddd": 0,
        "assets": [],
        "layers": []
    }

# We'll just create empty/minimal lotties for now so it compiles and loads without crashing.
for name in ["rain", "snow", "stars", "clouds", "clear"]:
    with open(f"apps/mobile/assets/lottie/{name}.json", "w") as f:
        json.dump(create_lottie(name), f)
