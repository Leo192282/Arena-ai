#version 120
#include "/lib/options.glsl"
uniform sampler2D colortex0;
uniform float viewWidth;
uniform float viewHeight;
varying vec2 screenUV;
vec3 highlights(vec2 uv) { vec3 c=texture2D(colortex0,clamp(uv,0.0,1.0)).rgb; return max(c-vec3(0.72),0.0); }
void main() {
    vec4 src=texture2D(colortex0,screenUV);
    vec2 texel=1.0/max(vec2(viewWidth,viewHeight),vec2(1.0));
    vec3 glow=(highlights(screenUV+vec2(texel.x*3.0,0.0))+highlights(screenUV-vec2(texel.x*3.0,0.0))+highlights(screenUV+vec2(0.0,texel.y*3.0))+highlights(screenUV-vec2(0.0,texel.y*3.0)))*0.25;
    vec3 color=src.rgb+glow*BLOOM_AMOUNT;
    float luma=dot(color,vec3(0.2126,0.7152,0.0722));
    color=mix(vec3(luma),color,SATURATION);
    color=(color-0.5)*1.035+0.5;
    gl_FragColor=vec4(clamp(color,0.0,1.0),src.a);
}
