import json
from pathlib import Path
from graphify.build import build_from_json
from graphify.cluster import cluster
from graphify.export import to_html

graph_path = Path("graphify-out/graph.json")
if graph_path.exists():
    data = json.loads(graph_path.read_text(encoding="utf-8"))
    G = build_from_json(data)
    communities = cluster(G)
    to_html(G, communities, "graphify-out/graph.html")
    print("graphify-out/graph.html successfully refreshed!")

