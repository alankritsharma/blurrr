def export_tree(predictor):
    nodes = []
    for node in predictor.nodes:
        if node["is_leaf"]:
            nodes.append([float(node["value"])])
        else:
            nodes.append([int(node["feature_idx"]), float(node["num_threshold"]),
                          int(node["left"]), int(node["right"])])
    return nodes
