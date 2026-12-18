#version 120
#include "/lib/shadow_projection.glsl"
varying vec2 texCoord;
varying vec4 vertexColor;
void main() {
    gl_Position = shadowDistort(ftransform());
    texCoord = (gl_TextureMatrix[0] * gl_MultiTexCoord0).xy;
    vertexColor = gl_Color;
}
