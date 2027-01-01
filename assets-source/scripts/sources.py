"""Fetch art inputs for local authoring. Playback uses the committed assets."""
from pathlib import Path
from urllib.request import urlretrieve

folder = Path(".qa/source")
folder.mkdir(exist_ok=True, parents=True)
cdn = "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/"
for local, channel, size in [
    ("floor", "diff", "2k"),
    ("floor_arm", "arm", "1k"),
    ("floor_n", "nor_gl", "1k"),
]:
    path = folder / (local + ".jpg")
    if not path.exists():
        urlretrieve(f"{cdn}{size}/concrete_floor_02/concrete_floor_02_{channel}_{size}.jpg", path)
path = folder / "base.obj"
if not path.exists():
    urlretrieve("https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/3dobjs/base.obj", path)
if "explicitly released as CC0" not in path.read_text()[:512]:
    raise ValueError("Check the MakeHuman asset license before rebuilding")
