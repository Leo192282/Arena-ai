#version 120
uniform sampler2D gtexture;
uniform sampler2D lightmap;
varying vec2 texCoord;
varying vec2 lightCoord;
varying vec4 vertexColor;
/* DRAWBUFFERS:0 */
void main() { vec4 color=texture2D(gtexture,texCoord)*vertexColor; if(color.a<0.1) discard; color.rgb*=texture2D(lightmap,lightCoord).rgb; gl_FragData[0]=color; }
