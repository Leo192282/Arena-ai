/* GDX-Toolbox native — utilitas, parser PE, engine patch, ekstrak string. */
#include "gdx.h"

#include <ctype.h>
#include <errno.h>
#include <sys/stat.h>
#include <sys/types.h>

#ifdef _WIN32
#include <direct.h>
#endif

/* ---------------- util ---------------- */

void *xmalloc(size_t n)
{
    void *p = malloc(n ? n : 1);
    if (!p) {
        fprintf(stderr, "[FATAL] kehabisan memori\n");
        exit(1);
    }
    return p;
}

void *xrealloc(void *p, size_t n)
{
    void *q = realloc(p, n ? n : 1);
    if (!q) {
        fprintf(stderr, "[FATAL] kehabisan memori\n");
        exit(1);
    }
    return q;
}

char *xstrdup(const char *s)
{
    size_t n = strlen(s) + 1;
    char *p = xmalloc(n);
    memcpy(p, s, n);
    return p;
}

int path_exists(const char *p)
{
    struct stat st;
    return stat(p, &st) == 0;
}

int path_is_dir(const char *p)
{
    struct stat st;
    return stat(p, &st) == 0 && S_ISDIR(st.st_mode);
}

unsigned char *dx_read_file(const char *p, size_t *out_size,
                            char *err, size_t errcap)
{
    FILE *f = fopen(p, "rb");
    if (!f) {
        snprintf(err, errcap, "tidak bisa membuka file: %s", p);
        return NULL;
    }
    if (fseek(f, 0, SEEK_END) != 0) {
        fclose(f);
        snprintf(err, errcap, "gagal mencari ukuran file: %s", p);
        return NULL;
    }
    long sz = ftell(f);
    fseek(f, 0, SEEK_SET);
    if (sz < 0) {
        fclose(f);
        snprintf(err, errcap, "ukuran file tidak valid: %s", p);
        return NULL;
    }
    unsigned char *buf = xmalloc((size_t)sz ? (size_t)sz : 1);
    size_t rd = sz ? fread(buf, 1, (size_t)sz, f) : 0;
    fclose(f);
    if (rd != (size_t)sz) {
        free(buf);
        snprintf(err, errcap, "gagal membaca file: %s", p);
        return NULL;
    }
    *out_size = (size_t)sz;
    return buf;
}

int dx_write_file(const char *p, const void *data, size_t size)
{
    FILE *f = fopen(p, "wb");
    if (!f)
        return -1;
    size_t w = fwrite(data, 1, size, f);
    fclose(f);
    return w == size ? 0 : -1;
}

int dx_write_file_atomic(const char *p, const void *data, size_t size)
{
    char tmp[GDX_PATH_MAX];
    snprintf(tmp, sizeof(tmp), "%s.gdxtmp", p);
    if (dx_write_file(tmp, data, size) != 0) {
        remove(tmp);
        return -1;
    }
    remove(p); /* rename tidak menimpa di Windows */
    if (rename(tmp, p) != 0) {
        remove(tmp);
        return -1;
    }
    return 0;
}

int dx_copy_file(const char *src, const char *dst)
{
    char err[GDX_ERR_MAX];
    size_t n = 0;
    unsigned char *d = dx_read_file(src, &n, err, sizeof(err));
    if (!d)
        return -1;
    int r = dx_write_file(dst, d, n);
    free(d);
    return r;
}

int dx_mkdir(const char *p)
{
#ifdef _WIN32
    return _mkdir(p);
#else
    return mkdir(p, 0755);
#endif
}

int dx_mkdir_p(const char *path)
{
    char tmp[GDX_PATH_MAX];
    size_t len = strlen(path);
    if (!len || len >= sizeof(tmp))
        return -1;
    memcpy(tmp, path, len + 1);
    dx_to_slashes(tmp);
    for (char *c = tmp + 1; *c; c++) {
        if (*c == '/') {
            *c = 0;
            if (dx_mkdir(tmp) != 0 && errno != EEXIST)
                return -1;
            *c = '/';
        }
    }
    if (dx_mkdir(tmp) != 0 && errno != EEXIST)
        return -1;
    return 0;
}

void dx_path_join(char *out, size_t cap, const char *a, const char *b)
{
    while (*b == '/' || *b == '\\')
        b++;
    size_t la = strlen(a);
    while (la > 0 && (a[la - 1] == '/' || a[la - 1] == '\\'))
        la--;
    snprintf(out, cap, "%.*s/%s", (int)la, a, b);
}

void dx_to_slashes(char *s)
{
    for (; *s; s++)
        if (*s == '\\')
            *s = '/';
}

int dx_safe_entry_name(const char *name)
{
    if (!name || !*name)
        return 0;
    if (name[0] == '/' || name[0] == '\\')
        return 0;
    if (strchr(name, '\\'))
        return 0;
    if (isalpha((unsigned char)name[0]) && name[1] == ':')
        return 0;
    const char *s = name;
    for (;;) {
        const char *slash = strchr(s, '/');
        size_t n = slash ? (size_t)(slash - s) : strlen(s);
        if (n == 2 && s[0] == '.' && s[1] == '.')
            return 0;
        if (!slash)
            break;
        s = slash + 1;
    }
    return 1;
}

const char *dx_basename(const char *p)
{
    const char *s = p;
    for (const char *q = p; *q; q++)
        if (*q == '/' || *q == '\\')
            s = q + 1;
    return s;
}

void dx_dirname(const char *p, char *out, size_t cap)
{
    const char *b = dx_basename(p);
    size_t n = (size_t)(b - p);
    while (n > 0 && (p[n - 1] == '/' || p[n - 1] == '\\'))
        n--;
    if (n == 0) {
        snprintf(out, cap, ".");
        return;
    }
    if (n >= cap)
        n = cap - 1;
    memcpy(out, p, n);
    out[n] = 0;
}

int dx_ends_with_ci(const char *s, const char *suf)
{
    size_t ls = strlen(s), lf = strlen(suf);
    if (ls < lf)
        return 0;
    s += ls - lf;
    for (; *s; s++, suf++)
        if (tolower((unsigned char)*s) != tolower((unsigned char)*suf))
            return 0;
    return 1;
}

const char *dx_kind_name(int kind)
{
    switch (kind) {
    case KIND_EXE:    return "exe";
    case KIND_APK:    return "apk";
    case KIND_XAPK:   return "xapk";
    case KIND_ZIP:    return "zip";
    case KIND_UNKNOWN:return "unknown";
    default:          return "?";
    }
}

const char *dx_human(unsigned long long n)
{
    static char buf[32];
    double v = (double)n;
    const char *unit = "B";
    for (int i = 0; i < 4; i++) {
        if (v < 1024.0 || i == 3) {
            if (strcmp(unit, "B") == 0)
                snprintf(buf, sizeof(buf), "%llu B", n);
            else
                snprintf(buf, sizeof(buf), "%.1f %s", v, unit);
            return buf;
        }
        v /= 1024.0;
        unit = (unit[0] == 'B') ? "KB" : (unit[0] == 'K') ? "MB" : "GB";
    }
    return buf;
}

void dx_make_backup(const char *target, int backup, char *bak_out, size_t bak_cap)
{
    if (bak_out && bak_cap)
        snprintf(bak_out, bak_cap, "%s.bak", target);
    if (!backup)
        return;
    char bak[GDX_PATH_MAX];
    snprintf(bak, sizeof(bak), "%s.bak", target);
    if (!path_exists(bak))
        dx_copy_file(target, bak);
}

/* ---------------- PE ---------------- */

static uint16_t ru16(const unsigned char *d, size_t len, size_t o)
{
    if (o + 2 > len)
        return 0;
    return (uint16_t)(d[o] | (d[o + 1] << 8));
}

static uint32_t ru32(const unsigned char *d, size_t len, size_t o)
{
    if (o + 4 > len)
        return 0;
    return (uint32_t)d[o] | ((uint32_t)d[o + 1] << 8) |
           ((uint32_t)d[o + 2] << 16) | ((uint32_t)d[o + 3] << 24);
}

static uint64_t ru64(const unsigned char *d, size_t len, size_t o)
{
    if (o + 8 > len)
        return 0;
    return (uint64_t)ru32(d, len, o) | ((uint64_t)ru32(d, len, o + 4) << 32);
}

static void cstr_at(const unsigned char *d, size_t len, size_t o,
                    char *out, size_t cap)
{
    size_t i = 0;
    if (o >= len || cap == 0) {
        if (cap)
            out[0] = 0;
        return;
    }
    while (o + i < len && d[o + i] && i + 1 < cap) {
        out[i] = (char)d[o + i];
        i++;
    }
    out[i] = 0;
}

long dx_rva_to_off(const DxPE *pe, uint32_t rva)
{
    for (int i = 0; i < pe->nsec; i++) {
        const DxSection *s = &pe->sections[i];
        uint32_t span = s->vsize > s->rawsize ? s->vsize : s->rawsize;
        if (rva >= s->vaddr && rva < s->vaddr + span) {
            uint32_t delta = rva - s->vaddr;
            if (delta >= s->rawsize)
                return -1;
            return (long)s->rawptr + (long)delta;
        }
    }
    return -1;
}

const char *dx_machine_name(uint16_t m)
{
    switch (m) {
    case 0x014C: return "x86 (32-bit)";
    case 0x8664: return "x64 (64-bit)";
    case 0x01C0: return "ARM";
    case 0x01C4: return "ARM Thumb-2";
    case 0xAA64: return "ARM64";
    default:     return "tidak dikenal";
    }
}

const char *dx_subsystem_name(uint16_t s)
{
    switch (s) {
    case 1:  return "Native";
    case 2:  return "Windows GUI";
    case 3:  return "Windows Console";
    case 5:  return "OS/2";
    case 7:  return "POSIX";
    case 9:  return "Windows CE";
    default: return "lainnya";
    }
}

int dx_pe_parse(const unsigned char *d, size_t len, DxPE *pe,
                char *err, size_t errcap)
{
    memset(pe, 0, sizeof(*pe));
    if (len < 0x40 || d[0] != 'M' || d[1] != 'Z') {
        snprintf(err, errcap, "bukan file PE (header MZ tidak ada)");
        return -1;
    }
    uint32_t lfanew = ru32(d, len, 0x3C);
    if ((size_t)lfanew + 24 > len || d[lfanew] != 'P' || d[lfanew + 1] != 'E' ||
        d[lfanew + 2] != 0 || d[lfanew + 3] != 0) {
        snprintf(err, errcap, "signature PE tidak valid");
        return -1;
    }
    size_t coff = lfanew + 4;
    pe->machine = ru16(d, len, coff);
    int nsec = ru16(d, len, coff + 2);
    size_t size_opt = ru16(d, len, coff + 16);
    size_t opt = coff + 20;
    if (opt + 112 > len) {
        snprintf(err, errcap, "optional header terpotong");
        return -1;
    }
    uint16_t magic = ru16(d, len, opt);
    if (magic == 0x10B)
        pe->is64 = 0;
    else if (magic == 0x20B)
        pe->is64 = 1;
    else {
        snprintf(err, errcap, "optional header magic tak dikenal: 0x%04x", magic);
        return -1;
    }
    pe->entry_rva = ru32(d, len, opt + 16);
    pe->image_base = pe->is64 ? ru64(d, len, opt + 24) : ru32(d, len, opt + 28);
    pe->size_of_headers = ru32(d, len, opt + 60);
    pe->checksum = ru32(d, len, opt + 64);
    pe->subsystem = ru16(d, len, opt + 68);

    size_t sec_off = opt + size_opt;
    pe->sections = xmalloc(sizeof(DxSection) * (nsec > 0 ? (size_t)nsec : 1));
    pe->nsec = 0;
    for (int i = 0; i < nsec; i++) {
        size_t o = sec_off + 40 * (size_t)i;
        if (o + 40 > len)
            break;
        DxSection *s = &pe->sections[pe->nsec++];
        memset(s, 0, sizeof(*s));
        memcpy(s->name, d + o, 8);
        s->name[8] = 0;
        s->vsize = ru32(d, len, o + 8);
        s->vaddr = ru32(d, len, o + 12);
        s->rawsize = ru32(d, len, o + 16);
        s->rawptr = ru32(d, len, o + 20);
        s->chars = ru32(d, len, o + 36);
    }

    /* Import (data dir index 1) */
    uint32_t imp_rva = ru32(d, len, opt + 112 + 8);
    long ioff = imp_rva ? dx_rva_to_off(pe, imp_rva) : -1;
    if (ioff >= 0) {
        size_t off = (size_t)ioff;
        for (int guard = 0; guard < 4096; guard++) {
            if (off + 20 > len)
                break;
            uint32_t oft = ru32(d, len, off);
            uint32_t name_rva = ru32(d, len, off + 12);
            uint32_t ft = ru32(d, len, off + 16);
            if (!oft && !name_rva && !ft)
                break;
            pe->imports = xrealloc(pe->imports,
                                   sizeof(DxImport) * (size_t)(pe->nimports + 1));
            DxImport *im = &pe->imports[pe->nimports];
            memset(im, 0, sizeof(*im));
            pe->nimports++;
            long no = name_rva ? dx_rva_to_off(pe, name_rva) : -1;
            if (no >= 0)
                cstr_at(d, len, (size_t)no, im->dll, sizeof(im->dll));
            uint32_t thunk = oft ? oft : ft;
            long to = thunk ? dx_rva_to_off(pe, thunk) : -1;
            if (to >= 0) {
                size_t t = (size_t)to;
                int step = pe->is64 ? 8 : 4;
                for (int j = 0; j < 8192; j++) {
                    if (t + (size_t)step > len)
                        break;
                    uint64_t val = pe->is64 ? ru64(d, len, t) : ru32(d, len, t);
                    if (!val)
                        break;
                    uint64_t ordflag =
                        pe->is64 ? 0x8000000000000000ULL : 0x80000000ULL;
                    char fname[256];
                    if (val & ordflag) {
                        snprintf(fname, sizeof(fname), "#%llu",
                                 (unsigned long long)(val & 0xFFFF));
                    } else {
                        long fo = dx_rva_to_off(pe, (uint32_t)(val & 0x7FFFFFFF));
                        fname[0] = 0;
                        if (fo >= 0)
                            cstr_at(d, len, (size_t)fo + 2, fname, sizeof(fname));
                        if (!fname[0])
                            snprintf(fname, sizeof(fname), "?");
                    }
                    im->funcs = xrealloc(im->funcs,
                                         sizeof(char *) * (size_t)(im->nfuncs + 1));
                    im->funcs[im->nfuncs++] = xstrdup(fname);
                    t += (size_t)step;
                }
            }
            off += 20;
        }
    }

    /* Export (data dir index 0) */
    uint32_t exp_rva = ru32(d, len, opt + 112);
    long eoff = exp_rva ? dx_rva_to_off(pe, exp_rva) : -1;
    if (eoff >= 0 && (size_t)eoff + 40 <= len) {
        uint32_t name_rva = ru32(d, len, (size_t)eoff + 12);
        pe->exp_count = (int)ru32(d, len, (size_t)eoff + 20);
        int nnames = (int)ru32(d, len, (size_t)eoff + 24);
        uint32_t names_rva = ru32(d, len, (size_t)eoff + 28);
        long dno = name_rva ? dx_rva_to_off(pe, name_rva) : -1;
        if (dno >= 0)
            cstr_at(d, len, (size_t)dno, pe->exp_dll, sizeof(pe->exp_dll));
        long noff = names_rva ? dx_rva_to_off(pe, names_rva) : -1;
        if (noff >= 0) {
            if (nnames > 4096)
                nnames = 4096;
            for (int i = 0; i < nnames; i++) {
                uint32_t nr = ru32(d, len, (size_t)noff + 4 * (size_t)i);
                long fo = dx_rva_to_off(pe, nr);
                char f[256];
                f[0] = 0;
                if (fo >= 0)
                    cstr_at(d, len, (size_t)fo, f, sizeof(f));
                if (f[0]) {
                    pe->exports = xrealloc(pe->exports,
                                           sizeof(char *) * (size_t)(pe->nexports + 1));
                    pe->exports[pe->nexports++] = xstrdup(f);
                }
            }
        }
    }

    /* Overlay */
    size_t end = pe->size_of_headers;
    for (int i = 0; i < pe->nsec; i++) {
        size_t e = (size_t)pe->sections[i].rawptr + (size_t)pe->sections[i].rawsize;
        if (e > end)
            end = e;
    }
    pe->overlay_size = end < len ? len - end : 0;
    return 0;
}

void dx_pe_free(DxPE *pe)
{
    for (int i = 0; i < pe->nimports; i++) {
        for (int j = 0; j < pe->imports[i].nfuncs; j++)
            free(pe->imports[i].funcs[j]);
        free(pe->imports[i].funcs);
    }
    free(pe->imports);
    for (int i = 0; i < pe->nexports; i++)
        free(pe->exports[i]);
    free(pe->exports);
    free(pe->sections);
    memset(pe, 0, sizeof(*pe));
}

/* ---------------- patcher ---------------- */

static int is_wild_token(const char *t)
{
    if (!t || !*t)
        return 0;
    for (const char *p = t; *p; p++)
        if (*p != '?')
            return 0;
    return 1;
}

static int hex_byte(const char *t, int *out)
{
    if (strlen(t) != 2 || !isxdigit((unsigned char)t[0]) ||
        !isxdigit((unsigned char)t[1]))
        return -1;
    *out = (int)strtol(t, NULL, 16);
    return 0;
}

int dx_parse_pattern(const char *s, int *out, int cap, char *err, size_t errcap)
{
    if (!s || !*s) {
        snprintf(err, errcap, "pola kosong");
        return -1;
    }
    int n = 0;
    int has_space = 0;
    for (const char *q = s; *q; q++)
        if (*q == ' ' || *q == '\t' || *q == '\r' || *q == '\n') {
            has_space = 1;
            break;
        }
    const char *p = s;
    if (has_space) {
        while (*p && n < cap) {
            while (*p == ' ' || *p == '\t' || *p == '\r' || *p == '\n')
                p++;
            if (!*p)
                break;
            const char *e = p;
            while (*e && *e != ' ' && *e != '\t' && *e != '\r' && *e != '\n')
                e++;
            char tok[16];
            size_t tl = (size_t)(e - p);
            if (tl == 0 || tl >= sizeof(tok)) {
                snprintf(err, errcap, "token pola tidak valid: %.*s",
                         (int)tl, p);
                return -1;
            }
            memcpy(tok, p, tl);
            tok[tl] = 0;
            if (is_wild_token(tok))
                out[n++] = -1;
            else {
                int b;
                if (hex_byte(tok, &b) != 0) {
                    snprintf(err, errcap, "token pola tidak valid: %s", tok);
                    return -1;
                }
                out[n++] = b;
            }
            p = e;
        }
    } else {
        while (*p && n < cap) {
            if (*p == '?') {
                const char *e = p;
                while (*e == '?')
                    e++;
                out[n++] = -1;
                p = e;
            } else {
                if (!p[1]) {
                    snprintf(err, errcap, "panjang pola hex ganjil: %s", s);
                    return -1;
                }
                char tok[3] = { p[0], p[1], 0 };
                int b;
                if (hex_byte(tok, &b) != 0) {
                    snprintf(err, errcap, "token pola tidak valid: %s", tok);
                    return -1;
                }
                out[n++] = b;
                p += 2;
            }
        }
    }
    if (n == 0) {
        snprintf(err, errcap, "pola kosong");
        return -1;
    }
    return n;
}

int dx_find_all(const unsigned char *data, size_t len, const int *pat, int plen,
                long *hits, int maxhits)
{
    int n = 0;
    if (plen <= 0 || len < (size_t)plen || maxhits <= 0)
        return 0;
    for (size_t i = 0; i + (size_t)plen <= len; i++) {
        int ok = 1;
        for (int j = 0; j < plen; j++) {
            if (pat[j] >= 0 && data[i + (size_t)j] != (unsigned char)pat[j]) {
                ok = 0;
                break;
            }
        }
        if (ok) {
            hits[n++] = (long)i;
            if (n >= maxhits)
                break;
        }
    }
    return n;
}

#define DX_MAX_HITS 65536

int dx_apply_pattern(const unsigned char *data, size_t len,
                     const char *find_s, const char *repl_s, long occurrence,
                     unsigned char **out_new, size_t *out_len, int *count,
                     char *err, size_t errcap)
{
    int fp[DX_MAX_PATTERN], rp[DX_MAX_PATTERN];
    int fn = dx_parse_pattern(find_s, fp, DX_MAX_PATTERN, err, errcap);
    if (fn < 0)
        return -1;
    int rn = dx_parse_pattern(repl_s, rp, DX_MAX_PATTERN, err, errcap);
    if (rn < 0)
        return -1;
    if (fn != rn) {
        snprintf(err, errcap,
                 "panjang find (%d token) harus sama dengan replace (%d token)",
                 fn, rn);
        return -1;
    }
    long *hits = xmalloc(sizeof(long) * DX_MAX_HITS);
    int nh = dx_find_all(data, len, fp, fn, hits, DX_MAX_HITS);
    if (nh == 0) {
        free(hits);
        return 1;
    }
    if (occurrence >= 0 && occurrence >= nh) {
        free(hits);
        return 1;
    }
    unsigned char *nd = xmalloc(len ? len : 1);
    memcpy(nd, data, len);
    int napply = 0;
    for (int k = 0; k < nh; k++) {
        if (occurrence >= 0 && k != occurrence)
            continue;
        long m = hits[k];
        for (int j = 0; j < rn; j++)
            if (rp[j] >= 0)
                nd[m + (size_t)j] = (unsigned char)rp[j];
        napply++;
    }
    free(hits);
    *out_new = nd;
    *out_len = len;
    *count = napply;
    return 0;
}

static void lowcopy(char *dst, size_t cap, const char *s)
{
    size_t i = 0;
    for (; s[i] && i + 1 < cap; i++)
        dst[i] = (char)tolower((unsigned char)s[i]);
    dst[i] = 0;
}

int dx_encode_string(const char *s, const char *enc,
                     unsigned char **out, size_t *outlen,
                     char *err, size_t errcap)
{
    char e[32];
    lowcopy(e, sizeof(e), enc && *enc ? enc : "ascii");
    size_t n = strlen(s);
    if (strcmp(e, "ascii") == 0 || strcmp(e, "utf-8") == 0 ||
        strcmp(e, "utf8") == 0) {
        unsigned char *b = xmalloc(n ? n : 1);
        memcpy(b, s, n);
        *out = b;
        *outlen = n;
        return 0;
    }
    if (strcmp(e, "utf-16le") == 0 || strcmp(e, "utf16") == 0) {
        for (size_t i = 0; i < n; i++) {
            if ((unsigned char)s[i] > 127) {
                snprintf(err, errcap,
                         "string non-ASCII belum didukung untuk utf-16le");
                return -1;
            }
        }
        unsigned char *b = xmalloc(n ? 2 * n : 1);
        for (size_t i = 0; i < n; i++) {
            b[2 * i] = (unsigned char)s[i];
            b[2 * i + 1] = 0;
        }
        *out = b;
        *outlen = 2 * n;
        return 0;
    }
    snprintf(err, errcap,
             "encoding string tidak dikenal: %s (pakai ascii/utf-16le)", enc);
    return -1;
}

int dx_apply_string(const unsigned char *data, size_t len,
                    const char *find_s, const char *repl_s, const char *enc,
                    unsigned char **out_new, size_t *out_len, int *count,
                    char *err, size_t errcap)
{
    unsigned char *f = NULL, *r = NULL;
    size_t fn = 0, rn = 0;
    if (dx_encode_string(find_s, enc, &f, &fn, err, errcap) != 0)
        return -1;
    if (dx_encode_string(repl_s, enc, &r, &rn, err, errcap) != 0) {
        free(f);
        return -1;
    }
    if (fn != rn) {
        snprintf(err, errcap,
                 "panjang string harus sama untuk patch in-place (%u != %u byte)",
                 (unsigned)fn, (unsigned)rn);
        free(f);
        free(r);
        return -1;
    }
    if (fn == 0) {
        snprintf(err, errcap, "string find kosong");
        free(f);
        free(r);
        return -1;
    }
    int cnt = 0;
    for (size_t i = 0; i + fn <= len;) {
        if (memcmp(data + i, f, fn) == 0) {
            cnt++;
            i += fn;
        } else {
            i++;
        }
    }
    if (cnt == 0) {
        free(f);
        free(r);
        return 1;
    }
    unsigned char *nd = xmalloc(len ? len : 1);
    memcpy(nd, data, len);
    for (size_t i = 0; i + fn <= len;) {
        if (memcmp(nd + i, f, fn) == 0) {
            memcpy(nd + i, r, fn);
            i += fn;
        } else {
            i++;
        }
    }
    free(f);
    free(r);
    *out_new = nd;
    *out_len = len;
    *count = cnt;
    return 0;
}

int dx_write_value(unsigned char *data, size_t len, long off,
                   unsigned long long val, int width, int big,
                   char *err, size_t errcap)
{
    if (width != 1 && width != 2 && width != 4 && width != 8) {
        snprintf(err, errcap, "width harus 1/2/4/8");
        return -1;
    }
    if (off < 0 || (size_t)off + (size_t)width > len) {
        snprintf(err, errcap,
                 "offset 0x%lx (+%d) di luar ukuran file (0x%lx)",
                 (unsigned long)off, width, (unsigned long)len);
        return -1;
    }
    unsigned long long maxv =
        width == 8 ? ~0ULL : ((1ULL << (width * 8)) - 1ULL);
    if (val > maxv) {
        snprintf(err, errcap, "nilai %llu melebihi maksimum width %d (%llu)",
                 val, width, maxv);
        return -1;
    }
    for (int i = 0; i < width; i++) {
        int sh = big ? (width - 1 - i) * 8 : i * 8;
        data[off + i] = (unsigned char)((val >> sh) & 0xFF);
    }
    return 0;
}

int dx_read_value(const unsigned char *data, size_t len, long off,
                  int width, int big, unsigned long long *out,
                  char *err, size_t errcap)
{
    if (width != 1 && width != 2 && width != 4 && width != 8) {
        snprintf(err, errcap, "width harus 1/2/4/8");
        return -1;
    }
    if (off < 0 || (size_t)off + (size_t)width > len) {
        snprintf(err, errcap, "offset 0x%lx di luar ukuran file",
                 (unsigned long)off);
        return -1;
    }
    unsigned long long v = 0;
    for (int i = 0; i < width; i++) {
        int sh = big ? (width - 1 - i) * 8 : i * 8;
        v |= ((unsigned long long)data[off + i]) << sh;
    }
    *out = v;
    return 0;
}

long dx_resolve_offset(const char *spec, const DxPE *pe, char *err, size_t errcap)
{
    if (!spec || !*spec) {
        snprintf(err, errcap, "offset kosong");
        return -1;
    }
    const char *plus = strchr(spec, '+');
    if (plus && plus != spec) {
        const char *suf = plus + 1;
        char *end = NULL;
        unsigned long long v = strtoull(suf, &end, 0);
        if (end && *end == 0 && *suf) {
            if (!pe) {
                snprintf(err, errcap,
                         "offset section (%.*s) hanya bisa dipakai target EXE",
                         (int)(plus - spec), spec);
                return -1;
            }
            char sec[96];
            size_t n = (size_t)(plus - spec);
            if (n >= sizeof(sec))
                n = sizeof(sec) - 1;
            memcpy(sec, spec, n);
            sec[n] = 0;
            for (int i = 0; i < pe->nsec; i++) {
                if (strcmp(pe->sections[i].name, sec) == 0) {
                    uint32_t inner = (uint32_t)v;
                    uint32_t sz = pe->sections[i].rawsize > pe->sections[i].vsize
                                      ? pe->sections[i].rawsize
                                      : pe->sections[i].vsize;
                    if (inner >= sz) {
                        snprintf(err, errcap,
                                 "offset +%s melebihi ukuran section %s",
                                 suf, sec);
                        return -1;
                    }
                    return (long)pe->sections[i].rawptr + (long)inner;
                }
            }
            snprintf(err, errcap, "section '%s' tidak ditemukan di PE", sec);
            return -1;
        }
    }
    char *end = NULL;
    unsigned long long v = strtoull(spec, &end, 0);
    if (end && *end == 0 && *spec && spec[0] != '-')
        return (long)v;
    snprintf(err, errcap, "offset tidak valid: %s", spec);
    return -1;
}

int dx_parse_ull(const char *s, unsigned long long *out)
{
    if (!s)
        return 0;
    while (*s == ' ' || *s == '\t')
        s++;
    if (!*s || *s == '-')
        return 0;
    char *end = NULL;
    unsigned long long v = strtoull(s, &end, 0);
    if (end == s)
        return 0;
    while (*end == ' ' || *end == '\t')
        end++;
    if (*end)
        return 0;
    *out = v;
    return 1;
}

/* ---------------- ekstrak string ---------------- */

static int cmp_hit(const void *a, const void *b)
{
    const DxStrHit *x = (const DxStrHit *)a;
    const DxStrHit *y = (const DxStrHit *)b;
    if (x->off < y->off)
        return -1;
    if (x->off > y->off)
        return 1;
    return 0;
}

int dx_extract_strings(const unsigned char *data, size_t len, int min_len,
                       int want_ascii, int want_utf16, int limit,
                       DxStrHit **out, int *count)
{
    if (min_len < 1)
        min_len = 1;
    if (limit < 1)
        limit = 1;
    DxStrHit *hits = NULL;
    int n = 0, cap = 0;

#define PUSH_HIT(oc_, txt_)                                                     \
    do {                                                                        \
        if (n == cap) {                                                         \
            cap = cap ? cap * 2 : 64;                                           \
            hits = xrealloc(hits, sizeof(DxStrHit) * (size_t)cap);              \
        }                                                                       \
        hits[n].off = (oc_);                                                    \
        hits[n].txt = (txt_);                                                   \
        n++;                                                                    \
    } while (0)

    if (want_ascii) {
        size_t i = 0;
        while (i < len) {
            if (data[i] >= 0x20 && data[i] <= 0x7E) {
                size_t j = i;
                while (j < len && data[j] >= 0x20 && data[j] <= 0x7E)
                    j++;
                if ((int)(j - i) >= min_len) {
                    char *buf = xmalloc(j - i + 1);
                    memcpy(buf, data + i, j - i);
                    buf[j - i] = 0;
                    PUSH_HIT((long)i, buf);
                }
                i = j;
            } else {
                i++;
            }
        }
    }
    if (want_utf16) {
        size_t i = 0;
        while (i + 1 < len) {
            if (data[i] >= 0x20 && data[i] <= 0x7E && data[i + 1] == 0) {
                size_t j = i;
                while (j + 1 < len && data[j] >= 0x20 && data[j] <= 0x7E &&
                       data[j + 1] == 0)
                    j += 2;
                int chars = (int)((j - i) / 2);
                if (chars >= min_len) {
                    char *buf = xmalloc((size_t)chars + 1);
                    for (int k = 0; k < chars; k++)
                        buf[k] = (char)data[i + 2 * (size_t)k];
                    buf[chars] = 0;
                    PUSH_HIT((long)i, buf);
                }
                i = j ? j : i + 1;
            } else {
                i++;
            }
        }
    }
#undef PUSH_HIT

    if (n > 1)
        qsort(hits, (size_t)n, sizeof(DxStrHit), cmp_hit);
    if (n > limit) {
        for (int i = limit; i < n; i++)
            free(hits[i].txt);
        n = limit;
    }
    *out = hits;
    *count = n;
    return 0;
}
