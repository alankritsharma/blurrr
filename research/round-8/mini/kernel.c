// Fixed-shape SIMD kernel. All regions are private to the WebAssembly instance.
typedef float vec __attribute__((vector_size(16)));
enum { W=WIDTH,V=W/4,N=128 };
typedef struct {vec w[3*W][V],b[V];} Conv;
typedef struct {vec emb[9473][V];Conv conv[5];vec qkv[W][3*V],qb[3*V],mix[W][V],mb[V],head[W],bias;} Net;
static Net net;
static unsigned short ids[N][4];
static vec buf[2][N][V],proj[N][3*V],scores[N];
static float attention[N];
Net *weights(){return &net;}
unsigned short *input(){return ids[0];}
vec *output(){return scores;}
static inline float sum(vec v){return (v[0]+v[1])+(v[2]+v[3]);}
static inline void norm(vec *x){
 vec s={0};
 for(int c=0;c<V;c++)s+=x[c]*x[c];
 float d=1.f/__builtin_sqrtf(sum(s)/W+1e-5f);
 for(int c=0;c<V;c++)x[c]*=d;
}
static inline float negexp(float x){
 if(x<-18)return 0;
 float f=1+x/4096.f;
 for(int k=0;k<12;k++)f*=f;
 return f;
}
static void attend(vec x[][V],int n){
 for(int i=0;i<n;i++){
  for(int c=0;c<3*V;c++)proj[i][c]=net.qb[c];
  for(int j=0;j<W;j++){
   float a=((float*)x[i])[j];
   for(int c=0;c<3*V;c++)proj[i][c]+=net.qkv[j][c]*a;
  }
 }
 for(int i=0;i<n;i++){
  float high=-1e30f;
  for(int k=0;k<n;k++){
   vec z={0};
   for(int c=0;c<V;c++)z+=proj[i][c]*proj[k][V+c];
   float s=attention[k]=sum(z)*(1.f/__builtin_sqrtf((float)W));
   high=high>s?high:s;
  }
  float total=0;vec mix[V]={0};
  for(int k=0;k<n;k++){
   float a=negexp(attention[k]-high);total+=a;
   for(int c=0;c<V;c++)mix[c]+=a*proj[k][V*2+c];
  }
  for(int c=0;c<V;c++)x[i][c]+=net.mb[c];
  for(int j=0;j<W;j++){
   float a=((float*)mix)[j]/total;
   for(int c=0;c<V;c++)x[i][c]+=net.mix[j][c]*a;
  }
  norm(x[i]);
 }
}
void predict(int n){
 if(n<1||n>N)__builtin_trap();
 for(int i=0;i<n;i++)for(int c=0;c<V;c++){
   vec v={0};for(int j=0;j<4;j++)v+=net.emb[ids[i][j]][c];
   buf[0][i][c]=v*.5f;
 }
 for(int l=0;l<5;l++){
  vec (*x)[V]=buf[l%2],(*y)[V]=buf[1-l%2];Conv *b=&net.conv[l];
  int d=l<4?1<<l:1;
  for(int i=0;i<n;i++){
   for(int c=0;c<V;c++)y[i][c]=b->b[c];
   for(int k=0;k<3;k++){
    int p=i+(k-1)*d;if(p<0||p>=n)continue;
    for(int j=0;j<W;j++){
     float a=((float*)x[p])[j];
     for(int c=0;c<V;c++)y[i][c]+=b->w[k*W+j][c]*a;
    }
   }
   for(int c=0;c<V;c++)y[i][c]=x[i][c]+__builtin_elementwise_max(y[i][c],(vec){0});
   norm(y[i]);
  }
  if(l==1||l==3)attend(y,n);
 }
 for(int i=0;i<n;i++){
  scores[i]=net.bias;
  for(int j=0;j<W;j++)scores[i]+=((float*)buf[1][i])[j]*net.head[j];
 }
}
