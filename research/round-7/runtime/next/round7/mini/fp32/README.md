# Mini full-precision weights

These NumPy archives contain the FP32 tensors from the four selected training checkpoints in `train.py`. Each has 499,108 parameters. Tensor keys and shapes match the PyTorch state dictionary. Use `numpy.load(path, allow_pickle=False)` to read the arrays. The browser benchmark used the corresponding INT8 exports in the parent directory.

| Archive | Training objective |
| --- | --- |
| `plain.npz` | Weighted token classification |
| `span.npz` | Adds endpoint supervision and a complete-span loss |
| `paired.npz` | Adds a private/public role-pair loss |
| `distill.npz` | Adds an auxiliary loss from the offline teacher |
