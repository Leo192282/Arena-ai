#!/usr/bin/env bash
set -euo pipefail
PROJECT=$(cd "$(dirname "$0")/.." && pwd)
TOOLS="$PROJECT/.tools"
OH="$TOOLS/openh264"
OUT="$TOOLS/ffmpeg"
FFSRC=/tmp/creative-aldi-ffmpeg
OHSRC=/tmp/creative-aldi-openh264
mkdir -p "$OH/include/wels" "$OH/lib" "$OUT/bin"
if [ ! -d "$OHSRC/.git" ]; then git clone --depth 1 --branch v2.7.0 https://github.com/cisco/openh264.git "$OHSRC"; fi
if [ ! -d "$FFSRC/.git" ]; then git clone --depth 1 --branch n8.1.4 https://github.com/FFmpeg/FFmpeg.git "$FFSRC"; fi
if [ ! -f "$OH/lib/libopenh264.a" ]; then
  make -C "$OHSRC" -j2 OS=linux ARCH=x86_64 USE_ASM=No BUILDTYPE=Release libopenh264.a
  cp "$OHSRC/libopenh264.a" "$OH/lib/"
  cp "$OHSRC"/codec/api/wels/codec*.h "$OH/include/wels/"
fi
cd "$FFSRC"
if [ ! -f config.h ] || ! grep -q 'CONFIG_LIBOPENH264_ENCODER 1' config.h || ! grep -q 'CONFIG_IMAGE2_DEMUXER 1' config.h; then
  OPENH264_PREFIX="$OH" ./configure \
    --pkg-config="$PROJECT/tools/pkg_config_openh264.py" \
    --prefix="$OUT" --disable-doc --disable-debug --disable-autodetect --disable-x86asm \
    --disable-shared --enable-static --enable-ffprobe --disable-ffplay --disable-network \
    --disable-everything --enable-libopenh264 \
    --enable-encoder=libopenh264 --enable-encoder=aac --enable-encoder=mpeg4 \
    --enable-decoder=rawvideo --enable-decoder=pcm_s16le --enable-decoder=mjpeg --enable-decoder=h264 \
    --enable-demuxer=rawvideo --enable-demuxer=image2 --enable-demuxer=image2pipe --enable-demuxer=wav --enable-demuxer=mov \
    --enable-muxer=mp4 --enable-protocol=file --enable-protocol=pipe \
    --enable-filter=scale --enable-filter=format --enable-filter=aresample \
    --enable-parser=h264 --enable-parser=aac --enable-parser=mjpeg \
    --enable-bsf=h264_mp4toannexb --enable-bsf=extract_extradata
fi
make -j2 ffmpeg ffprobe
cp ffmpeg ffprobe "$OUT/bin/"
"$OUT/bin/ffmpeg" -hide_banner -encoders | grep -E 'libopenh264| aac '
"$OUT/bin/ffprobe" -version | head -n 1
