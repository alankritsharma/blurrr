// BERT encoder with 8-bit weights for WebAssembly SIMD. One text at a time, no threads.
#include <wasm_simd128.h>
#ifndef W
#define W 384
#endif
#define F (4*W)
#ifndef H
#define H 12
#endif
#define D (W/H)
#define N 256
typedef signed char i8; typedef short i16;
extern unsigned char __heap_base;
static float x[N][W] __attribute__((aligned(16))), q[N][W] __attribute__((aligned(16))), k[N][W] __attribute__((aligned(16))), v[N][W] __attribute__((aligned(16))), y[N][W] __attribute__((aligned(16))), up[F] __attribute__((aligned(16))), att[N] __attribute__((aligned(16))), out[N][16];
static i16 qx[F] __attribute__((aligned(16)));
static float gelu[4097];
unsigned char *heap(){return &__heap_base;}
float *input(){return x[0];}
float *output(){return out[0];}
float *table(){return gelu;}
static inline float hsum(v128_t a){a=wasm_f32x4_add(a,wasm_i32x4_shuffle(a,a,2,3,0,1));return wasm_f32x4_extract_lane(wasm_f32x4_add(a,wasm_i32x4_shuffle(a,a,1,0,3,2)),0);}
static inline int isum(v128_t a){a=wasm_i32x4_add(a,wasm_i32x4_shuffle(a,a,2,3,0,1));return wasm_i32x4_extract_lane(wasm_i32x4_add(a,wasm_i32x4_shuffle(a,a,1,0,3,2)),0);}
// Weights of one dense layer: scale[out], bias[out], then rows of bytes.
static const i8 *dense(const i8 *p,const float *in,float *o,int ni,int no){
  const float *scale=(const float*)p,*bias=scale+no; const i8 *w=(const i8*)(bias+no);
  if(in){
    v128_t m=wasm_f32x4_splat(1e-9f);
    for(int i=0;i<ni;i+=4)m=wasm_f32x4_max(m,wasm_f32x4_abs(wasm_v128_load(in+i)));
    float a=wasm_f32x4_extract_lane(m,0);for(int i=1;i<4;i++){float b=((float*)&m)[i];a=a>b?a:b;}
    // 11-bit activations: 2047*127*1536 stays inside 32 bits.
    v128_t s=wasm_f32x4_splat(2047.f/a);
    for(int i=0;i<ni;i+=8)wasm_v128_store(qx+i,wasm_i16x8_narrow_i32x4(wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_nearest(wasm_f32x4_mul(wasm_v128_load(in+i),s))),wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_nearest(wasm_f32x4_mul(wasm_v128_load(in+i+4),s)))));
    a/=2047.f;
    int r=0;
    for(;r+4<=no;r+=4){
      const i8 *w0=w+r*ni,*w1=w0+ni,*w2=w1+ni,*w3=w2+ni; v128_t s0=wasm_i32x4_splat(0),s1=s0,s2=s0,s3=s0;
      for(int i=0;i<ni;i+=8){v128_t z=wasm_v128_load(qx+i);
        s0=wasm_i32x4_add(s0,wasm_i32x4_dot_i16x8(z,wasm_i16x8_load8x8(w0+i)));s1=wasm_i32x4_add(s1,wasm_i32x4_dot_i16x8(z,wasm_i16x8_load8x8(w1+i)));
        s2=wasm_i32x4_add(s2,wasm_i32x4_dot_i16x8(z,wasm_i16x8_load8x8(w2+i)));s3=wasm_i32x4_add(s3,wasm_i32x4_dot_i16x8(z,wasm_i16x8_load8x8(w3+i)));}
      o[r]=isum(s0)*a*scale[r]+bias[r];o[r+1]=isum(s1)*a*scale[r+1]+bias[r+1];o[r+2]=isum(s2)*a*scale[r+2]+bias[r+2];o[r+3]=isum(s3)*a*scale[r+3]+bias[r+3];
    }
    for(;r<no;r++){v128_t s0=wasm_i32x4_splat(0);for(int i=0;i<ni;i+=8)s0=wasm_i32x4_add(s0,wasm_i32x4_dot_i16x8(wasm_v128_load(qx+i),wasm_i16x8_load8x8(w+r*ni+i)));o[r]=isum(s0)*a*scale[r]+bias[r];}
  }
  return (const i8*)(((unsigned long)(w+ni*no)+15)&~15ul);
}
static const i8 *norm(const i8 *p,float *a){
  const float *g=(const float*)p,*b=g+W;
  if(a){
    v128_t s=wasm_f32x4_splat(0);for(int i=0;i<W;i+=4)s=wasm_f32x4_add(s,wasm_v128_load(a+i));
    v128_t mean=wasm_f32x4_splat(hsum(s)/W),z=wasm_f32x4_splat(0);
    for(int i=0;i<W;i+=4){v128_t d=wasm_f32x4_sub(wasm_v128_load(a+i),mean);wasm_v128_store(a+i,d);z=wasm_f32x4_add(z,wasm_f32x4_mul(d,d));}
    v128_t r=wasm_f32x4_splat(1.f/__builtin_sqrtf(hsum(z)/W+1e-12f));
    for(int i=0;i<W;i+=4)wasm_v128_store(a+i,wasm_f32x4_add(wasm_f32x4_mul(wasm_f32x4_mul(wasm_v128_load(a+i),r),wasm_v128_load(g+i)),wasm_v128_load(b+i)));
  }
  return (const i8*)(b+W);
}
static inline v128_t vexp(v128_t a){   // exp for a<=0
  a=wasm_f32x4_max(a,wasm_f32x4_splat(-80.f));
  v128_t t=wasm_f32x4_mul(a,wasm_f32x4_splat(1.44269504f)),n=wasm_f32x4_nearest(t),f=wasm_f32x4_mul(wasm_f32x4_sub(t,n),wasm_f32x4_splat(.69314718f));
  v128_t r=wasm_f32x4_splat(1.f/120);const float c[]={1.f/24,1.f/6,.5f,1.f,1.f};
  for(int i=0;i<5;i++)r=wasm_f32x4_add(wasm_f32x4_mul(r,f),wasm_f32x4_splat(c[i]));
  return wasm_f32x4_mul(r,wasm_i32x4_shl(wasm_i32x4_add(wasm_i32x4_trunc_sat_f32x4(n),wasm_i32x4_splat(127)),23));
}
void run(const i8 *p,int layers,int n,int labels){
  for(int i=0;i<n;i++)norm(p,x[i]);
  p=norm(p,0);
  for(int l=0;l<layers;l++){
    const i8 *pk=dense(p,0,0,W,W),*pv=dense(pk,0,0,W,W),*po=dense(pv,0,0,W,W),*n1=dense(po,0,0,W,W),*pu=norm(n1,0),*pd=dense(pu,0,0,W,F),*n2=dense(pd,0,0,F,W);
    for(int i=0;i<n;i++){dense(p,x[i],q[i],W,W);dense(pk,x[i],k[i],W,W);dense(pv,x[i],v[i],W,W);for(int c=0;c<W;c+=4)wasm_v128_store(y[i]+c,wasm_f32x4_splat(0));}
    const float root=1.f/__builtin_sqrtf(D);
    for(int h=0;h<W;h+=D)for(int i=0;i<n;i++){
      float hi=-1e30f;
      for(int j=0;j<n;j++){v128_t s=wasm_f32x4_splat(0);for(int c=h;c<h+D;c+=4)s=wasm_f32x4_add(s,wasm_f32x4_mul(wasm_v128_load(q[i]+c),wasm_v128_load(k[j]+c)));float a=att[j]=hsum(s)*root;hi=a>hi?a:hi;}
      v128_t t=wasm_f32x4_splat(0),m=wasm_f32x4_splat(hi);
      for(int j=n;j&3;j++)att[j]=-1e30f;
      for(int j=0;j<n;j+=4){v128_t e=vexp(wasm_f32x4_sub(wasm_v128_load(att+j),m));wasm_v128_store(att+j,e);t=wasm_f32x4_add(t,e);}
      float tot=0;for(int j=0;j<n;j++)tot+=att[j];
      for(int j=0;j<n;j++){float a=att[j]/tot;if(a<1e-6f)continue;v128_t z=wasm_f32x4_splat(a);for(int c=h;c<h+D;c+=4)wasm_v128_store(y[i]+c,wasm_f32x4_add(wasm_v128_load(y[i]+c),wasm_f32x4_mul(z,wasm_v128_load(v[j]+c))));}
    }
    for(int i=0;i<n;i++){
      dense(po,y[i],q[i],W,W);for(int c=0;c<W;c+=4)wasm_v128_store(x[i]+c,wasm_f32x4_add(wasm_v128_load(x[i]+c),wasm_v128_load(q[i]+c)));norm(n1,x[i]);
      dense(pu,x[i],up,W,F);
      for(int c=0;c<F;c++){float a=up[c];if(a>7.99f)continue;if(a<-7.99f){up[c]=0;continue;}float t=(a+8.f)*256.f;int j=(int)t;up[c]=gelu[j]+(gelu[j+1]-gelu[j])*(t-j);}
      dense(pd,up,q[i],F,W);for(int c=0;c<W;c+=4)wasm_v128_store(x[i]+c,wasm_f32x4_add(wasm_v128_load(x[i]+c),wasm_v128_load(q[i]+c)));norm(n2,x[i]);
    }
    p=norm(n2,0);
  }
  for(int i=0;i<n;i++)dense(p,x[i],out[i],W,labels);
}
