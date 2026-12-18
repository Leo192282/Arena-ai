#version 120
#include "/lib/options.glsl"
uniform sampler2D colortex0;
uniform sampler2D depthtex0;
uniform mat4 gbufferProjectionInverse;
uniform vec3 fogColor;
uniform float far;
uniform float rainStrength;
uniform int isEyeInWater;
varying vec2 screenUV;
/* DRAWBUFFERS:0 */
void main() {
    vec4 scene=texture2D(colortex0,screenUV);
    float depth=texture2D(depthtex0,screenUV).r;
    if(depth < 0.99999 && isEyeInWater == 0) {
        vec4 view=gbufferProjectionInverse*vec4(screenUV*2.0-1.0,depth*2.0-1.0,1.0);
        float distanceToCamera=length(view.xyz / max(abs(view.w),0.00001));
        float distanceRatio=clamp(distanceToCamera/max(far,1.0),0.0,1.0);
        float fog=smoothstep(0.20,1.0,distanceRatio)*FOG_AMOUNT*(1.0+rainStrength*0.35);
        scene.rgb=mix(scene.rgb,fogColor,clamp(fog,0.0,0.65));
    }
    gl_FragData[0]=scene;
}
