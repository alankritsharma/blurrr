// Self-contained Float32 SIMD kernel. Channels-last, eight vectors of four lanes.
typedef float v4 __attribute__((vector_size(16)));
enum { N = 512, W = 32, V = W/4, L = 7 };
typedef struct {
  v4 filter[3 * W][V];
  v4 bias[V];
} Layer;
typedef struct {
  v4 lookup[256][V];
  Layer layers[L];
  float head[W];
  float bias;
} Network;

static Network model;
static unsigned char ids[N];
static float logits[N];
static v4 storage[2][N][V];
static const int dilation[L] = {1, 2, 4, 8, 16, 8, 1};
Network *weights(void) { return &model; }
unsigned char *input(void) { return ids; }
float *output(void) { return logits; }

void predict(int n) {
  if (n <= 0 || n > N) __builtin_trap();
  for (int i = 0; i < n; ++i)
    for (int c = 0; c < V; ++c)
      storage[0][i][c] = model.lookup[ids[i]][c];

  for (int b = 0; b < L; ++b) {
    Layer *layer = &model.layers[b];
    v4 (*src)[V] = storage[b % 2], (*dst)[V] = storage[1 - b % 2];
    for (int i = 0; i < n; ++i) {
      v4 y[V];
      for (int c = 0; c < V; ++c)
        y[c] = src[i][c] + layer->bias[c];
      for (int k = 0; k < 3; ++k) {
        int p = i + (k - 1) * dilation[b];
        if (p < 0 || p >= n) continue;
        const float *x = (const float *)src[p];
        for (int j = 0; j < W; ++j) {
          const v4 *w = layer->filter[k * W + j];
          #pragma clang loop unroll(full)
          for (int c = 0; c < V; ++c)
            y[c] += x[j] * w[c];
        }
      }
      for (int c = 0; c < V; ++c)
        dst[i][c] = __builtin_elementwise_max(y[c], (v4){0});
    }
  }
  for (int i = 0; i < n; ++i) {
    float z = model.bias;
    for (int j = 0; j < W; ++j)
      z += model.head[j] * ((const float *)storage[L % 2][i])[j];
    logits[i] = z;
  }
}
