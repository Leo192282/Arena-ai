/* GDX-Toolbox native — deklarasi bersama. */
#ifndef GDX_H
#define GDX_H

#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define GDX_VERSION   "2.0.0"
#define GDX_INFO_NAME ".gdx_info.json"
#define GDX_INNER_DIR "__apks__"
#define GDX_PATH_MAX  1800
#define GDX_ERR_MAX   512
#define GDX_DET_MAX   256

enum {
    KIND_NONE = 0,
    KIND_EXE,
    KIND_APK,
    KIND_XAPK,
    KIND_ZIP,
    KIND_UNKNOWN
};

/* ---------- util ---------- */
void *xmalloc(size_t n);
void *xrealloc(void *p, size_t n);
char *xstrdup(const char *s);
int path_exists(const char *p);
int path_is_dir(const char *p);
unsigned char *dx_read_file(const char *p, size_t *out_size, char *err, size_t errcap);
int dx_write_file(const char *p, const void *data, size_t size);
int dx_write_file_atomic(const char *p, const void *data, size_t size);
int dx_copy_file(const char *src, const char *dst);
int dx_mkdir(const char *p);
int dx_mkdir_p(const char *p);
void dx_path_join(char *out, size_t cap, const char *a, const char *b);
void dx_to_slashes(char *s);
int dx_safe_entry_name(const char *name);
const char *dx_basename(const char *p);
void dx_dirname(const char *p, char *out, size_t cap);
int dx_ends_with_ci(const char *s, const char *suf);
int dx_detect_kind(const char *path, char *err, size_t errcap);
const char *dx_kind_name(int kind);
const char *dx_human(unsigned long long n);
void dx_make_backup(const char *target, int backup, char *bak_out, size_t bak_cap);

/* ---------- PE ---------- */
typedef struct {
    char name[32];
    uint32_t vsize, vaddr, rawsize, rawptr, chars;
} DxSection;

typedef struct {
    char dll[256];
    char **funcs;
    int nfuncs;
} DxImport;

typedef struct {
    int is64;
    uint16_t machine;
    uint32_t entry_rva;
    uint64_t image_base;
    uint32_t size_of_headers;
    uint32_t checksum;
    uint16_t subsystem;
    DxSection *sections;
    int nsec;
    DxImport *imports;
    int nimports;
    char **exports;
    int nexports;
    int exp_count;
    char exp_dll[256];
    size_t overlay_size;
} DxPE;

int dx_pe_parse(const unsigned char *data, size_t len, DxPE *out,
                char *err, size_t errcap);
void dx_pe_free(DxPE *pe);
long dx_rva_to_off(const DxPE *pe, uint32_t rva);
const char *dx_machine_name(uint16_t m);
const char *dx_subsystem_name(uint16_t s);

/* ---------- patcher ---------- */
#define DX_MAX_PATTERN 1024

int dx_parse_pattern(const char *s, int *out, int cap, char *err, size_t errcap);
int dx_find_all(const unsigned char *data, size_t len, const int *pat, int plen,
                long *hits, int maxhits);
/* 0 = ok, 1 = tidak ditemukan, -1 = error */
int dx_apply_pattern(const unsigned char *data, size_t len,
                     const char *find_s, const char *repl_s, long occurrence,
                     unsigned char **out_new, size_t *out_len, int *count,
                     char *err, size_t errcap);
int dx_encode_string(const char *s, const char *enc,
                     unsigned char **out, size_t *outlen,
                     char *err, size_t errcap);
int dx_apply_string(const unsigned char *data, size_t len,
                    const char *find_s, const char *repl_s, const char *enc,
                    unsigned char **out_new, size_t *out_len, int *count,
                    char *err, size_t errcap);
int dx_write_value(unsigned char *data, size_t len, long off,
                   unsigned long long val, int width, int big,
                   char *err, size_t errcap);
int dx_read_value(const unsigned char *data, size_t len, long off,
                  int width, int big, unsigned long long *out,
                  char *err, size_t errcap);
long dx_resolve_offset(const char *spec, const DxPE *pe, char *err, size_t errcap);
int dx_parse_ull(const char *s, unsigned long long *out);

typedef struct {
    long off;
    char *txt;
} DxStrHit;

int dx_extract_strings(const unsigned char *data, size_t len, int min_len,
                       int want_ascii, int want_utf16, int limit,
                       DxStrHit **out, int *count);

/* ---------- arsip ---------- */
int dx_unpack(const char *path, const char *outdir, char *err, size_t errcap);
int dx_unpack_exe(const char *path, const char *outdir, char *err, size_t errcap);
int dx_pack(const char *dir, const char *outpath, char *err, size_t errcap);
int dx_inspect(const char *path, char *err, size_t errcap);
int dx_cmd_strings(const char *path, const char *entry, int min_len,
                   const char *enc, int limit, char *err, size_t errcap);

/* ---------- profil ---------- */
int dx_profile_apply(const char *target, const char *profile_path,
                     const char *out, int backup,
                     char *err, size_t errcap, int *nbad);
int dx_profile_verify(const char *target, const char *profile_path,
                      char *err, size_t errcap, int *nbad);
int dx_profile_init(const char *file, const char *out, const char *name,
                    char *err, size_t errcap);

/* ---------- hasil ---------- */
const char *dx_code_label(const char *code);
int dx_code_ok(const char *code);
void dx_print_result(const char *code, const char *id, const char *detail);

#endif
