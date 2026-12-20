CC      ?= gcc
CFLAGS  ?= -O2 -std=gnu11 -Wall -Ideps
ZIG     ?= zig

SRCS = gdx_main.c gdx_core.c gdx_zip.c gdx_profile.c \
       deps/cJSON.c deps/miniz.c deps/miniz_tdef.c deps/miniz_tinfl.c \
       deps/miniz_zip.c
HDRS = gdx.h deps/cJSON.h deps/miniz.h deps/miniz_zip.h

all: gdx

gdx: $(SRCS) $(HDRS)
	$(CC) $(CFLAGS) $(SRCS) -o $@

# Cross-compile ke Windows (butuh zig: pip install ziglang)
windows: $(SRCS) $(HDRS)
	$(ZIG) cc -target x86_64-windows-gnu -O2 -std=gnu11 -Ideps $(SRCS) \
	  -o GDX-Toolbox.exe

test: gdx
	python3 ../tests/test_native.py ./gdx

clean:
	rm -f gdx GDX-Toolbox.exe

.PHONY: all windows test clean
