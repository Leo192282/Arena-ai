/* GDX-Toolbox native — profil cheat: apply, verify, profile-init. */
#include "gdx.h"

#include <ctype.h>

#include "cJSON.h"
#include "miniz.h"

/* ---------------- util JSON ---------------- */

static const char *jstr(cJSON *o, const char *k)
{
    cJSON *i = cJSON_GetObjectItemCaseSensitive(o, k);
    return (i && cJSON_IsString(i)) ? i->valuestring : NULL;
}

static cJSON *jarr(cJSON *o, const char *k)
{
    cJSON *i = cJSON_GetObjectItemCaseSensitive(o, k);
    return (i && cJSON_IsArray(i)) ? i : NULL;
}

static int jbool_def(cJSON *o, const char *k, int def)
{
    cJSON *i = cJSON_GetObjectItemCaseSensitive(o, k);
    if (!i)
        return def;
    if (cJSON_IsTrue(i))
        return 1;
    if (cJSON_IsFalse(i))
        return 0;
    return i->valueint != 0;
}

static int jnum_def(cJSON *o, const char *k, int def)
{
    cJSON *i = cJSON_GetObjectItemCaseSensitive(o, k);
    if (!i || !cJSON_IsNumber(i))
        return def;
    return i->valueint;
}

static const char *code_label(const char *code)
{
    if (strcmp(code, "APPLIED") == 0)
        return "TERPASANG";
    if (strcmp(code, "ALREADY") == 0)
        return "SUDAH ADA";
    if (strcmp(code, "SKIPPED") == 0)
        return "DILEWATI";
    if (strcmp(code, "MISSING_TARGET") == 0)
        return "TARGET TIDAK ADA";
    if (strcmp(code, "PATTERN_NOT_FOUND") == 0)
        return "POLA TIDAK DITEMUKAN";
    if (strcmp(code, "ERROR") == 0)
        return "GAGAL";
    if (strcmp(code, "PATCHED") == 0)
        return "TERPASANG";
    if (strcmp(code, "NOT_APPLIED") == 0)
        return "BELUM";
    if (strcmp(code, "MISSING") == 0)
        return "TIDAK ADA";
    return code;
}

int dx_code_ok(const char *code)
{
    return strcmp(code, "APPLIED") == 0 || strcmp(code, "ALREADY") == 0 ||
           strcmp(code, "SKIPPED") == 0 || strcmp(code, "PATCHED") == 0;
}

void dx_print_result(const char *code, const char *id, const char *detail)
{
    printf("  [%-18s] %-24s %s\n", code_label(code), id, detail);
}

/* ---------------- muat profil ---------------- */

static cJSON *profile_load(const char *path, char *pdir, size_t dircap,
                           char *err, size_t errcap)
{
    size_t len = 0;
    char *buf = (char *)dx_read_file(path, &len, err, errcap);
    if (!buf)
        return NULL;
    cJSON *root = cJSON_ParseWithLength(buf, len);
    free(buf);
    if (!root) {
        snprintf(err, errcap, "profil JSON tidak valid: %s", path);
        return NULL;
    }
    if (!jarr(root, "patches")) {
        snprintf(err, errcap,
                 "profil harus objek JSON dengan field 'patches' (list)");
        cJSON_Delete(root);
        return NULL;
    }
    dx_dirname(path, pdir, dircap);
    return root;
}

/* ---------------- patch pada buffer ---------------- */

static const char *do_pattern(const unsigned char *data, size_t len, cJSON *p,
                              unsigned char **newd, size_t *newl,
                              char *detail, size_t dcap)
{
    const char *find_s = jstr(p, "find");
    const char *repl_s = jstr(p, "replace");
    if (!find_s || !repl_s) {
        snprintf(detail, dcap, "patch pattern butuh 'find' dan 'replace'");
        return "ERROR";
    }
    long occ = 0;
    cJSON *oc = cJSON_GetObjectItemCaseSensitive(p, "occurrence");
    if (oc) {
        if (cJSON_IsString(oc) && strcmp(oc->valuestring, "all") == 0)
            occ = -1;
        else if (cJSON_IsNumber(oc))
            occ = oc->valueint;
        else if (cJSON_IsString(oc)) {
            unsigned long long v;
            if (dx_parse_ull(oc->valuestring, &v))
                occ = (long)v;
        }
    }
    char err[GDX_ERR_MAX];
    unsigned char *nd = NULL;
    size_t nl = 0;
    int cnt = 0;
    int r = dx_apply_pattern(data, len, find_s, repl_s, occ, &nd, &nl, &cnt,
                             err, sizeof(err));
    if (r < 0) {
        snprintf(detail, dcap, "%s", err);
        return "ERROR";
    }
    if (r == 1) {
        int rp[DX_MAX_PATTERN];
        char err2[GDX_ERR_MAX];
        int rn = dx_parse_pattern(repl_s, rp, DX_MAX_PATTERN, err2, sizeof(err2));
        if (rn > 0) {
            long hits[4096];
            if (dx_find_all(data, len, rp, rn, hits, 4096) > 0) {
                snprintf(detail, dcap, "pola replace sudah ada");
                return "ALREADY";
            }
        }
        snprintf(detail, dcap, "pola find tidak ditemukan di file");
        return "PATTERN_NOT_FOUND";
    }
    if (len > 0 && memcmp(data, nd, len) == 0) {
        free(nd);
        snprintf(detail, dcap, "tidak ada byte berubah");
        return "ALREADY";
    }
    *newd = nd;
    *newl = nl;
    snprintf(detail, dcap, "%d occurrence dipatch", cnt);
    return "APPLIED";
}

static const char *do_string(const unsigned char *data, size_t len, cJSON *p,
                             unsigned char **newd, size_t *newl,
                             char *detail, size_t dcap)
{
    const char *find_s = jstr(p, "find");
    const char *repl_s = jstr(p, "replace");
    if (!find_s || !repl_s) {
        snprintf(detail, dcap, "patch string butuh 'find' dan 'replace'");
        return "ERROR";
    }
    const char *enc = jstr(p, "encoding");
    if (!enc)
        enc = "ascii";
    char err[GDX_ERR_MAX];
    unsigned char *nd = NULL;
    size_t nl = 0;
    int cnt = 0;
    int r = dx_apply_string(data, len, find_s, repl_s, enc, &nd, &nl, &cnt,
                            err, sizeof(err));
    if (r < 0) {
        snprintf(detail, dcap, "%s", err);
        return "ERROR";
    }
    if (r == 1) {
        unsigned char *rb = NULL;
        size_t rn = 0;
        if (dx_encode_string(repl_s, enc, &rb, &rn, err, sizeof(err)) == 0) {
            int found = 0;
            if (rn <= len) {
                for (size_t i = 0; i + rn <= len; i++)
                    if (memcmp(data + i, rb, rn) == 0) {
                        found = 1;
                        break;
                    }
            }
            free(rb);
            if (found) {
                snprintf(detail, dcap, "string replace sudah ada");
                return "ALREADY";
            }
        }
        snprintf(detail, dcap, "string find tidak ditemukan di file");
        return "PATTERN_NOT_FOUND";
    }
    if (len > 0 && memcmp(data, nd, len) == 0) {
        free(nd);
        snprintf(detail, dcap, "tidak ada perubahan");
        return "ALREADY";
    }
    *newd = nd;
    *newl = nl;
    snprintf(detail, dcap, "%d kemunculan diganti", cnt);
    return "APPLIED";
}

static const char *do_value(unsigned char *data, size_t len, cJSON *p,
                            const DxPE *pe, char *detail, size_t dcap)
{
    const char *off_s = jstr(p, "offset");
    cJSON *valj = cJSON_GetObjectItemCaseSensitive(p, "value");
    if (!off_s || !valj) {
        snprintf(detail, dcap, "patch value butuh 'offset' dan 'value'");
        return "ERROR";
    }
    char err[GDX_ERR_MAX];
    long off = dx_resolve_offset(off_s, pe, err, sizeof(err));
    if (off < 0) {
        snprintf(detail, dcap, "%s", err);
        return "ERROR";
    }
    int width = jnum_def(p, "width", 4);
    unsigned long long value;
    if (cJSON_IsString(valj)) {
        if (!dx_parse_ull(valj->valuestring, &value)) {
            snprintf(detail, dcap, "nilai tidak valid: %s", valj->valuestring);
            return "ERROR";
        }
    } else if (cJSON_IsNumber(valj)) {
        if (valj->valuedouble < 0) {
            snprintf(detail, dcap, "nilai negatif tidak didukung");
            return "ERROR";
        }
        value = (unsigned long long)valj->valuedouble;
    } else {
        snprintf(detail, dcap, "field 'value harus angka atau string hex");
        return "ERROR";
    }
    const char *endian = jstr(p, "endian");
    int big = endian && strcmp(endian, "big") == 0;
    unsigned long long cur;
    if (dx_read_value(data, len, off, width, big, &cur, err, sizeof(err)) != 0) {
        snprintf(detail, dcap, "%s", err);
        return "ERROR";
    }
    if (cur == value) {
        snprintf(detail, dcap, "nilai sudah sesuai @0x%lx", (unsigned long)off);
        return "ALREADY";
    }
    if (dx_write_value(data, len, off, value, width, big, err, sizeof(err)) != 0) {
        snprintf(detail, dcap, "%s", err);
        return "ERROR";
    }
    snprintf(detail, dcap, "0x%lx: %llu -> %llu (width %d)",
             (unsigned long)off, cur, value, width);
    return "APPLIED";
}

/* ---------------- entri zip ---------------- */

typedef struct {
    char *name;
    unsigned char *data;
    size_t size;
    int method; /* 0 stored, 8 deflate */
    int dirty;
} ZEnt;

static int zip_load(const char *path, ZEnt **out, int *n, char *err,
                    size_t errcap)
{
    mz_zip_archive z;
    memset(&z, 0, sizeof(z));
    if (!mz_zip_reader_init_file(&z, path, 0)) {
        snprintf(err, errcap, "bukan zip valid: %s", path);
        return -1;
    }
    mz_uint cnt = mz_zip_reader_get_num_files(&z);
    ZEnt *ents = NULL;
    int ne = 0, cap = 0;
    for (mz_uint i = 0; i < cnt; i++) {
        mz_zip_archive_file_stat st;
        if (!mz_zip_reader_file_stat(&z, i, &st)) {
            snprintf(err, errcap, "gagal membaca entry ke-%u", (unsigned)i);
            goto fail;
        }
        if (st.m_is_directory)
            continue;
        char name[2048];
        mz_uint need = mz_zip_reader_get_filename(&z, i, name, sizeof(name));
        if (need >= sizeof(name)) {
            snprintf(err, errcap, "nama entry terlalu panjang");
            goto fail;
        }
        size_t sz = 0;
        void *buf = mz_zip_reader_extract_to_heap(&z, i, &sz, 0);
        if (!buf && st.m_uncomp_size > 0) {
            snprintf(err, errcap, "gagal ekstrak entry: %s", name);
            goto fail;
        }
        if (ne == cap) {
            cap = cap ? cap * 2 : 64;
            ents = xrealloc(ents, sizeof(ZEnt) * (size_t)cap);
        }
        ZEnt *e = &ents[ne++];
        e->name = xstrdup(name);
        e->data = xmalloc(sz ? sz : 1);
        if (buf && sz)
            memcpy(e->data, buf, sz);
        e->size = sz;
        e->method = st.m_method == 0 ? 0 : 8;
        e->dirty = 0;
        free(buf);
    }
    mz_zip_reader_end(&z);
    *out = ents;
    *n = ne;
    return 0;
fail:
    for (int i = 0; i < ne; i++) {
        free(ents[i].name);
        free(ents[i].data);
    }
    free(ents);
    mz_zip_reader_end(&z);
    return -1;
}

static ZEnt *zip_find(ZEnt *ents, int n, const char *name)
{
    for (int i = 0; i < n; i++)
        if (strcmp(ents[i].name, name) == 0)
            return &ents[i];
    return NULL;
}

static void zip_free(ZEnt *ents, int n)
{
    for (int i = 0; i < n; i++) {
        free(ents[i].name);
        free(ents[i].data);
    }
    free(ents);
}

static int zip_save(const char *path, ZEnt *ents, int n, char *err,
                    size_t errcap)
{
    char tmp[GDX_PATH_MAX];
    snprintf(tmp, sizeof(tmp), "%s.tmp~", path);
    mz_zip_archive z;
    memset(&z, 0, sizeof(z));
    if (!mz_zip_writer_init_file(&z, tmp, 0)) {
        snprintf(err, errcap, "gagal membuat zip: %s", tmp);
        return -1;
    }
    for (int i = 0; i < n; i++) {
        int level = ents[i].method == 0 ? 0 : 6;
        if (!mz_zip_writer_add_mem(&z, ents[i].name, ents[i].data, ents[i].size,
                                   level)) {
            mz_zip_writer_end(&z);
            remove(tmp);
            snprintf(err, errcap, "gagal menambah entry: %s", ents[i].name);
            return -1;
        }
    }
    mz_bool fin = mz_zip_writer_finalize_archive(&z);
    mz_bool ended = mz_zip_writer_end(&z);
    if (!fin || !ended) {
        remove(tmp);
        snprintf(err, errcap, "gagal finalisasi zip");
        return -1;
    }
    remove(path);
    if (rename(tmp, path) != 0) {
        remove(tmp);
        snprintf(err, errcap, "gagal menulis output: %s", path);
        return -1;
    }
    return 0;
}

/* ---------------- apply ---------------- */

static int apply_exe(const char *target, cJSON *prof, const char *out,
                     int backup, int *ntotal, int *nbad, char *err,
                     size_t errcap)
{
    size_t len = 0;
    unsigned char *data = dx_read_file(target, &len, err, errcap);
    if (!data)
        return -1;
    DxPE pe;
    int pe_ok = dx_pe_parse(data, len, &pe, err, errcap) == 0;

    cJSON *patches = jarr(prof, "patches");
    int n = cJSON_GetArraySize(patches);
    int changed = 0;
    for (int i = 0; i < n; i++) {
        cJSON *p = cJSON_GetArrayItem(patches, i);
        char id[128];
        const char *jid = jstr(p, "id");
        if (jid)
            snprintf(id, sizeof(id), "%s", jid);
        else
            snprintf(id, sizeof(id), "patch_%d", i);
        if (!jbool_def(p, "enabled", 1)) {
            dx_print_result("SKIPPED", id, "enabled=false");
            (*ntotal)++;
            continue;
        }
        const char *type = jstr(p, "type");
        char detail[GDX_DET_MAX];
        detail[0] = 0;
        const char *code = NULL;
        unsigned char *nd = NULL;
        size_t nl = 0;
        if (!type) {
            code = "ERROR";
            snprintf(detail, sizeof(detail), "tipe tidak dikenal: (kosong)");
        } else if (strcmp(type, "pattern") == 0) {
            code = do_pattern(data, len, p, &nd, &nl, detail, sizeof(detail));
        } else if (strcmp(type, "string") == 0) {
            code = do_string(data, len, p, &nd, &nl, detail, sizeof(detail));
        } else if (strcmp(type, "value") == 0) {
            code = do_value(data, len, p, pe_ok ? &pe : NULL, detail,
                            sizeof(detail));
        } else if (strcmp(type, "entry") == 0) {
            code = "ERROR";
            snprintf(detail, sizeof(detail),
                     "tipe 'entry' hanya untuk target APK/ZIP");
        } else {
            code = "ERROR";
            snprintf(detail, sizeof(detail), "tipe tidak dikenal: %s", type);
        }
        if (nd) {
            if (strcmp(code, "APPLIED") == 0) {
                free(data);
                data = nd;
                len = nl;
                changed = 1;
            } else {
                free(nd);
            }
        } else if (strcmp(code, "APPLIED") == 0) {
            changed = 1;
        }
        dx_print_result(code, id, detail);
        (*ntotal)++;
        if (!dx_code_ok(code))
            (*nbad)++;
    }
    if (changed) {
        char bak[GDX_PATH_MAX];
        if (!(out && *out))
            dx_make_backup(target, backup, bak, sizeof(bak));
        if (out && *out) {
            if (dx_write_file(out, data, len) != 0) {
                snprintf(err, errcap, "gagal menulis output: %s", out);
                free(data);
                if (pe_ok)
                    dx_pe_free(&pe);
                return -1;
            }
        } else if (dx_write_file_atomic(target, data, len) != 0) {
            snprintf(err, errcap, "gagal menulis file: %s", target);
            free(data);
            if (pe_ok)
                dx_pe_free(&pe);
            return -1;
        }
    }
    free(data);
    if (pe_ok)
        dx_pe_free(&pe);
    return 0;
}

static int apply_zip(const char *target, cJSON *prof, const char *pdir,
                     const char *out, int backup, int *ntotal, int *nbad,
                     char *err, size_t errcap)
{
    ZEnt *ents = NULL;
    int ne = 0;
    if (zip_load(target, &ents, &ne, err, errcap) != 0)
        return -1;
    cJSON *patches = jarr(prof, "patches");
    int np = cJSON_GetArraySize(patches);
    int changed = 0;
    for (int i = 0; i < np; i++) {
        cJSON *p = cJSON_GetArrayItem(patches, i);
        char id[128];
        const char *jid = jstr(p, "id");
        if (jid)
            snprintf(id, sizeof(id), "%s", jid);
        else
            snprintf(id, sizeof(id), "patch_%d", i);
        if (!jbool_def(p, "enabled", 1)) {
            dx_print_result("SKIPPED", id, "enabled=false");
            (*ntotal)++;
            continue;
        }
        const char *type = jstr(p, "type");
        const char *fname = jstr(p, "file");
        char detail[GDX_DET_MAX];
        detail[0] = 0;
        const char *code = NULL;
        if (!type) {
            code = "ERROR";
            snprintf(detail, sizeof(detail), "tipe tidak dikenal: (kosong)");
        } else if (strcmp(type, "entry") == 0) {
            if (!fname) {
                code = "ERROR";
                snprintf(detail, sizeof(detail),
                         "patch entry butuh 'file' (path di dalam apk)");
            } else {
                const char *src = jstr(p, "source");
                if (!src) {
                    code = "ERROR";
                    snprintf(detail, sizeof(detail),
                             "patch entry butuh 'source' (file payload)");
                } else {
                    char src_path[GDX_PATH_MAX];
                    if (src[0] == '/' || (src[0] && src[1] == ':'))
                        snprintf(src_path, sizeof(src_path), "%s", src);
                    else
                        dx_path_join(src_path, sizeof(src_path), pdir, src);
                    size_t slen = 0;
                    char serr[GDX_ERR_MAX];
                    unsigned char *sdata =
                        dx_read_file(src_path, &slen, serr, sizeof(serr));
                    if (!sdata) {
                        code = "ERROR";
                        snprintf(detail, sizeof(detail),
                                 "payload tidak ditemukan: %s", src_path);
                    } else {
                        ZEnt *e = zip_find(ents, ne, fname);
                        int same = e && e->size == slen &&
                                   memcmp(e->data, sdata, slen) == 0;
                        if (same) {
                            code = "ALREADY";
                            snprintf(detail, sizeof(detail),
                                     "isi entry sudah sesuai payload");
                        } else {
                            if (e) {
                                free(e->data);
                                e->data = sdata;
                                e->size = slen;
                                e->dirty = 1;
                                code = "APPLIED";
                                snprintf(detail, sizeof(detail),
                                         "entry diganti dari %s",
                                         dx_basename(src_path));
                                sdata = NULL;
                            } else {
                                ents = xrealloc(ents,
                                                sizeof(ZEnt) * (size_t)(ne + 1));
                                ZEnt *neu = &ents[ne++];
                                neu->name = xstrdup(fname);
                                neu->data = sdata;
                                neu->size = slen;
                                neu->method = 8;
                                neu->dirty = 1;
                                code = "APPLIED";
                                snprintf(detail, sizeof(detail),
                                         "entry baru ditambahkan");
                                sdata = NULL;
                                changed = 1;
                            }
                            if (e)
                                changed = 1;
                        }
                        free(sdata);
                    }
                }
            }
        } else if (strcmp(type, "pattern") == 0 || strcmp(type, "string") == 0 ||
                   strcmp(type, "value") == 0) {
            if (!fname) {
                code = "ERROR";
                snprintf(detail, sizeof(detail),
                         "patch %s butuh 'file' (path di dalam apk)", type);
            } else {
                ZEnt *e = zip_find(ents, ne, fname);
                if (!e) {
                    code = "MISSING_TARGET";
                    snprintf(detail, sizeof(detail), "entry tidak ada: %s",
                             fname);
                } else if (strcmp(type, "pattern") == 0) {
                    unsigned char *nd = NULL;
                    size_t nl = 0;
                    code = do_pattern(e->data, e->size, p, &nd, &nl, detail,
                                      sizeof(detail));
                    if (nd) {
                        if (strcmp(code, "APPLIED") == 0) {
                            free(e->data);
                            e->data = nd;
                            e->size = nl;
                            e->dirty = 1;
                            changed = 1;
                        } else {
                            free(nd);
                        }
                    }
                } else if (strcmp(type, "string") == 0) {
                    unsigned char *nd = NULL;
                    size_t nl = 0;
                    code = do_string(e->data, e->size, p, &nd, &nl, detail,
                                     sizeof(detail));
                    if (nd) {
                        if (strcmp(code, "APPLIED") == 0) {
                            free(e->data);
                            e->data = nd;
                            e->size = nl;
                            e->dirty = 1;
                            changed = 1;
                        } else {
                            free(nd);
                        }
                    }
                } else {
                    code = do_value(e->data, e->size, p, NULL, detail,
                                    sizeof(detail));
                    if (strcmp(code, "APPLIED") == 0) {
                        e->dirty = 1;
                        changed = 1;
                    }
                }
            }
        } else {
            code = "ERROR";
            snprintf(detail, sizeof(detail), "tipe tidak dikenal: %s", type);
        }
        dx_print_result(code, id, detail);
        (*ntotal)++;
        if (!dx_code_ok(code))
            (*nbad)++;
    }
    int any_dirty = 0;
    for (int i = 0; i < ne; i++)
        if (ents[i].dirty)
            any_dirty = 1;
    if (changed && any_dirty) {
        char bak[GDX_PATH_MAX];
        const char *dest = (out && *out) ? out : target;
        if (!(out && *out))
            dx_make_backup(target, backup, bak, sizeof(bak));
        if (zip_save(dest, ents, ne, err, errcap) != 0) {
            zip_free(ents, ne);
            return -1;
        }
    }
    zip_free(ents, ne);
    return 0;
}

/* ---------------- verify ---------------- */

static const char *find_bytes(const unsigned char *h, size_t hn,
                              const unsigned char *n, size_t nn, int *found)
{
    *found = 0;
    if (nn == 0 || hn < nn)
        return NULL;
    for (size_t i = 0; i + nn <= hn; i++)
        if (memcmp(h + i, n, nn) == 0) {
            *found = 1;
            break;
        }
    return NULL;
}

static int verify_one(const unsigned char *data, size_t len, cJSON *p,
                      const DxPE *pe, const char *pdir, const char *type,
                      const char *fname, char *detail, size_t dcap)
{
    char err[GDX_ERR_MAX];
    if (strcmp(type, "pattern") == 0) {
        const char *find_s = jstr(p, "find");
        const char *repl_s = jstr(p, "replace");
        if (!find_s || !repl_s) {
            snprintf(detail, dcap, "patch pattern butuh 'find' dan 'replace'");
            return 0; /* ERROR */
        }
        int fp[DX_MAX_PATTERN], rp[DX_MAX_PATTERN];
        int fn = dx_parse_pattern(find_s, fp, DX_MAX_PATTERN, err, sizeof(err));
        int rn = dx_parse_pattern(repl_s, rp, DX_MAX_PATTERN, err, sizeof(err));
        if (fn < 0 || rn < 0) {
            snprintf(detail, dcap, "%s", err);
            return 0;
        }
        long hits[4096];
        if (dx_find_all(data, len, rp, rn, hits, 4096) > 0) {
            snprintf(detail, dcap, "pola replace ada");
            return 2; /* PATCHED */
        }
        if (dx_find_all(data, len, fp, fn, hits, 4096) > 0) {
            snprintf(detail, dcap, "pola find masih asli");
            return 1; /* NOT_APPLIED */
        }
        snprintf(detail, dcap, "pola tidak ditemukan sama sekali");
        return -1; /* MISSING */
    }
    if (strcmp(type, "string") == 0) {
        const char *find_s = jstr(p, "find");
        const char *repl_s = jstr(p, "replace");
        if (!find_s || !repl_s) {
            snprintf(detail, dcap, "patch string butuh 'find' dan 'replace'");
            return 0;
        }
        const char *enc = jstr(p, "encoding");
        if (!enc)
            enc = "ascii";
        unsigned char *fb = NULL, *rb = NULL;
        size_t fn = 0, rn = 0;
        if (dx_encode_string(find_s, enc, &fb, &fn, err, sizeof(err)) != 0 ||
            dx_encode_string(repl_s, enc, &rb, &rn, err, sizeof(err)) != 0) {
            free(fb);
            free(rb);
            snprintf(detail, dcap, "%s", err);
            return 0;
        }
        int found = 0;
        find_bytes(data, len, rb, rn, &found);
        if (found) {
            free(fb);
            free(rb);
            snprintf(detail, dcap, "string replace ada");
            return 2;
        }
        find_bytes(data, len, fb, fn, &found);
        free(fb);
        free(rb);
        if (found) {
            snprintf(detail, dcap, "string find masih asli");
            return 1;
        }
        snprintf(detail, dcap, "string tidak ditemukan sama sekali");
        return -1;
    }
    if (strcmp(type, "value") == 0) {
        const char *off_s = jstr(p, "offset");
        cJSON *valj = cJSON_GetObjectItemCaseSensitive(p, "value");
        if (!off_s || !valj) {
            snprintf(detail, dcap, "patch value butuh 'offset' dan 'value'");
            return 0;
        }
        long off = dx_resolve_offset(off_s, pe, err, sizeof(err));
        if (off < 0) {
            snprintf(detail, dcap, "%s", err);
            return 0;
        }
        int width = jnum_def(p, "width", 4);
        unsigned long long value;
        if (cJSON_IsString(valj)) {
            if (!dx_parse_ull(valj->valuestring, &value)) {
                snprintf(detail, dcap, "nilai tidak valid: %s",
                         valj->valuestring);
                return 0;
            }
        } else if (cJSON_IsNumber(valj)) {
            value = (unsigned long long)valj->valuedouble;
        } else {
            snprintf(detail, dcap, "field 'value' harus angka atau string hex");
            return 0;
        }
        const char *endian = jstr(p, "endian");
        int big = endian && strcmp(endian, "big") == 0;
        unsigned long long cur;
        if (dx_read_value(data, len, off, width, big, &cur, err,
                          sizeof(err)) != 0) {
            snprintf(detail, dcap, "%s", err);
            return 0; /* ERROR */
        }
        if (cur == value) {
            snprintf(detail, dcap, "nilai sesuai @0x%lx", (unsigned long)off);
            return 2;
        }
        snprintf(detail, dcap, "nilai @0x%lx = %llu (target %llu)",
                 (unsigned long)off, cur, value);
        return 1;
    }
    if (strcmp(type, "entry") == 0) {
        (void)fname;
        (void)pdir;
        snprintf(detail, dcap, "tipe 'entry' hanya untuk target APK/ZIP");
        return 0;
    }
    snprintf(detail, dcap, "tipe tidak dikenal: %s", type);
    return 0;
}

static const char *verdict_code(int v)
{
    switch (v) {
    case 2:  return "PATCHED";
    case 1:  return "NOT_APPLIED";
    case -1: return "MISSING";
    default: return "ERROR";
    }
}

int dx_profile_verify(const char *target, const char *profile_path,
                      char *err, size_t errcap, int *nbad)
{
    *nbad = 0;
    char pdir[GDX_PATH_MAX];
    cJSON *prof = profile_load(profile_path, pdir, sizeof(pdir), err, errcap);
    if (!prof)
        return -1;
    char derr[GDX_ERR_MAX];
    int kind = dx_detect_kind(target, derr, sizeof(derr));
    if (kind == KIND_NONE) {
        snprintf(err, errcap, "%s", derr);
        cJSON_Delete(prof);
        return -1;
    }
    if (kind == KIND_XAPK) {
        snprintf(err, errcap,
                 "target XAPK: verify dilakukan pada file apk di dalamnya");
        cJSON_Delete(prof);
        return -1;
    }
    if (kind != KIND_EXE && kind != KIND_APK && kind != KIND_ZIP) {
        snprintf(err, errcap, "target tidak didukung: %s", dx_kind_name(kind));
        cJSON_Delete(prof);
        return -1;
    }

    printf("Verifikasi %s (profil: %s):\n", target,
           dx_basename(profile_path));

    unsigned char *edata = NULL;
    size_t elen = 0;
    DxPE pe;
    int pe_ok = 0;
    ZEnt *ents = NULL;
    int ne = 0;
    if (kind == KIND_EXE) {
        edata = dx_read_file(target, &elen, err, errcap);
        if (!edata) {
            cJSON_Delete(prof);
            return -1;
        }
        pe_ok = dx_pe_parse(edata, elen, &pe, err, sizeof(err)) == 0;
    } else {
        if (zip_load(target, &ents, &ne, err, errcap) != 0) {
            cJSON_Delete(prof);
            return -1;
        }
    }

    cJSON *patches = jarr(prof, "patches");
    int np = cJSON_GetArraySize(patches);
    int ntotal = 0;
    for (int i = 0; i < np; i++) {
        cJSON *p = cJSON_GetArrayItem(patches, i);
        char id[128];
        const char *jid = jstr(p, "id");
        if (jid)
            snprintf(id, sizeof(id), "%s", jid);
        else
            snprintf(id, sizeof(id), "patch_%d", i);
        if (!jbool_def(p, "enabled", 1)) {
            dx_print_result("SKIPPED", id, "enabled=false");
            ntotal++;
            continue;
        }
        const char *type = jstr(p, "type");
        const char *fname = jstr(p, "file");
        char detail[GDX_DET_MAX];
        detail[0] = 0;
        const char *code;
        if (!type) {
            code = "ERROR";
            snprintf(detail, sizeof(detail), "tipe tidak dikenal: (kosong)");
        } else if (strcmp(type, "entry") == 0) {
            if (kind == KIND_EXE) {
                code = "ERROR";
                snprintf(detail, sizeof(detail),
                         "tipe 'entry' hanya untuk target APK/ZIP");
            } else if (!fname) {
                code = "ERROR";
                snprintf(detail, sizeof(detail),
                         "patch entry butuh 'file'");
            } else {
                ZEnt *e = zip_find(ents, ne, fname);
                const char *src = jstr(p, "source");
                if (!src)
                    src = "";
                char src_path[GDX_PATH_MAX] = "";
                int src_ok = 0;
                if (src[0]) {
                    if (src[0] == '/' || (src[0] && src[1] == ':'))
                        snprintf(src_path, sizeof(src_path), "%s", src);
                    else
                        dx_path_join(src_path, sizeof(src_path), pdir, src);
                    src_ok = path_exists(src_path);
                }
                if (!e) {
                    code = "MISSING";
                    snprintf(detail, sizeof(detail), "entry tidak ada: %s",
                             fname);
                } else if (!src_ok) {
                    code = "ERROR";
                    snprintf(detail, sizeof(detail),
                             "payload tidak ditemukan: %s",
                             src_path[0] ? src_path : "(source kosong)");
                } else {
                    size_t slen = 0;
                    char serr[GDX_ERR_MAX];
                    unsigned char *sdata =
                        dx_read_file(src_path, &slen, serr, sizeof(serr));
                    int same = sdata && e->size == slen &&
                               memcmp(e->data, sdata, slen) == 0;
                    free(sdata);
                    if (same) {
                        code = "PATCHED";
                        snprintf(detail, sizeof(detail),
                                 "isi entry cocok payload");
                    } else {
                        code = "NOT_APPLIED";
                        snprintf(detail, sizeof(detail),
                                 "isi entry berbeda dari payload");
                    }
                }
            }
        } else if (strcmp(type, "pattern") == 0 || strcmp(type, "string") == 0 ||
                   strcmp(type, "value") == 0) {
            if (kind == KIND_EXE) {
                int v = verify_one(edata, elen, p, pe_ok ? &pe : NULL, pdir,
                                   type, fname, detail, sizeof(detail));
                code = verdict_code(v);
            } else if (!fname) {
                code = "ERROR";
                snprintf(detail, sizeof(detail),
                         "patch %s butuh 'file' (path di dalam apk)", type);
            } else {
                ZEnt *e = zip_find(ents, ne, fname);
                if (!e) {
                    code = "MISSING";
                    snprintf(detail, sizeof(detail), "entry tidak ada: %s",
                             fname);
                } else {
                    int v = verify_one(e->data, e->size, p, NULL, pdir, type,
                                       fname, detail, sizeof(detail));
                    code = verdict_code(v);
                }
            }
        } else {
            code = "ERROR";
            snprintf(detail, sizeof(detail), "tipe tidak dikenal: %s", type);
        }
        dx_print_result(code, id, detail);
        ntotal++;
        if (!dx_code_ok(code))
            (*nbad)++;
    }
    printf("  -> %d ok, %d bermasalah\n", ntotal - *nbad, *nbad);

    if (edata)
        free(edata);
    if (pe_ok)
        dx_pe_free(&pe);
    if (ents)
        zip_free(ents, ne);
    cJSON_Delete(prof);
    return *nbad ? 1 : 0;
}

/* ---------------- apply (driver) ---------------- */

int dx_profile_apply(const char *target, const char *profile_path,
                     const char *out, int backup, char *err, size_t errcap,
                     int *nbad)
{
    *nbad = 0;
    char pdir[GDX_PATH_MAX];
    cJSON *prof = profile_load(profile_path, pdir, sizeof(pdir), err, errcap);
    if (!prof)
        return -1;
    char derr[GDX_ERR_MAX];
    int kind = dx_detect_kind(target, derr, sizeof(derr));
    if (kind == KIND_NONE) {
        snprintf(err, errcap, "%s", derr);
        cJSON_Delete(prof);
        return -1;
    }
    if (kind == KIND_XAPK) {
        snprintf(err, errcap,
                 "target XAPK: jalankan 'unpack' dulu, patch file *.apk di "
                 "dalamnya, lalu 'pack' folder hasilnya menjadi .xapk");
        cJSON_Delete(prof);
        return -1;
    }
    if (kind != KIND_EXE && kind != KIND_APK && kind != KIND_ZIP) {
        snprintf(err, errcap, "target tidak didukung: %s", dx_kind_name(kind));
        cJSON_Delete(prof);
        return -1;
    }

    printf("Terapkan cheat ke %s (profil: %s):\n", target,
           dx_basename(profile_path));
    int ntotal = 0;
    int rc;
    if (kind == KIND_EXE)
        rc = apply_exe(target, prof, out, backup, &ntotal, nbad, err, errcap);
    else
        rc = apply_zip(target, prof, pdir, out, backup, &ntotal, nbad, err,
                       errcap);
    printf("  -> %d ok, %d bermasalah\n", ntotal - *nbad, *nbad);
    if (rc != 0) {
        cJSON_Delete(prof);
        return -1;
    }
    char bak[GDX_PATH_MAX];
    snprintf(bak, sizeof(bak), "%s.bak", target);
    if (!out && path_exists(bak))
        printf("Backup file asli: %s\n", bak);
    if (*nbad == 0)
        printf("[OK] Selesai.\n");
    cJSON_Delete(prof);
    return *nbad ? 1 : 0;
}

/* ---------------- profile-init ---------------- */

static void add_skeleton_patches(cJSON *root, int is_exe)
{
    cJSON *arr = cJSON_CreateArray();
    cJSON_AddItemToObject(root, "patches", arr);
    cJSON *p;

    p = cJSON_CreateObject();
    cJSON_AddItemToArray(arr, p);
    cJSON_AddStringToObject(p, "id", is_exe ? "contoh_pola_amunisi"
                                            : "contoh_pola_native");
    cJSON_AddStringToObject(p, "type", "pattern");
    cJSON_AddFalseToObject(p, "enabled");
    cJSON_AddStringToObject(p, "description",
                            is_exe
                                ? "Contoh: sub amunisi -> add amunisi (ganti "
                                  "dengan pola asli)"
                                : "Contoh: mov r0,#0; bx lr -> mov r0,#1; bx "
                                  "lr (ganti pola asli)");
    if (!is_exe)
        cJSON_AddStringToObject(p, "file", "lib/arm64-v8a/libnative.so");
    cJSON_AddStringToObject(p, "find",
                            is_exe ? "8B 45 08 83 E8 01 89 45 08"
                                   : "00 A0 E3 1E FF 2F E1");
    cJSON_AddStringToObject(p, "replace",
                            is_exe ? "8B 45 08 83 C0 63 89 45 08"
                                   : "01 A0 E3 1E FF 2F E1");
    cJSON_AddNumberToObject(p, "occurrence", 0);

    p = cJSON_CreateObject();
    cJSON_AddItemToArray(arr, p);
    cJSON_AddStringToObject(p, "id", "contoh_string");
    cJSON_AddStringToObject(p, "type", "string");
    cJSON_AddFalseToObject(p, "enabled");
    cJSON_AddStringToObject(p, "description",
                            "Contoh: ubah status string (panjang sama)");
    if (!is_exe)
        cJSON_AddStringToObject(p, "file", "classes.dex");
    cJSON_AddStringToObject(p, "find",
                            is_exe ? "GODMODE_OFF" : "cheats_locked");
    cJSON_AddStringToObject(p, "replace",
                            is_exe ? "GODMODE_ON_" : "cheats_open__");
    cJSON_AddStringToObject(p, "encoding", "ascii");

    if (is_exe) {
        p = cJSON_CreateObject();
        cJSON_AddItemToArray(arr, p);
        cJSON_AddStringToObject(p, "id", "contoh_nilai");
        cJSON_AddStringToObject(p, "type", "value");
        cJSON_AddFalseToObject(p, "enabled");
        cJSON_AddStringToObject(p, "description",
                                "Contoh: timpa 4 byte (uint32) di section "
                                ".data");
        cJSON_AddStringToObject(p, "offset", ".data+0x10");
        cJSON_AddNumberToObject(p, "width", 4);
        cJSON_AddStringToObject(p, "value", "0x000F4240");
        cJSON_AddStringToObject(p, "endian", "little");
    } else {
        p = cJSON_CreateObject();
        cJSON_AddItemToArray(arr, p);
        cJSON_AddStringToObject(p, "id", "contoh_tambah_file");
        cJSON_AddStringToObject(p, "type", "entry");
        cJSON_AddFalseToObject(p, "enabled");
        cJSON_AddStringToObject(p, "description",
                                "Contoh: sisipkan file payload ke assets/");
        cJSON_AddStringToObject(p, "file", "assets/cheats.txt");
        cJSON_AddStringToObject(p, "source", "payloads/cheats.txt");
    }
}

static void add_candidates(cJSON *root, int kind, const char *file)
{
    unsigned char *data = NULL;
    size_t len = 0;
    if (kind == KIND_EXE) {
        char e[GDX_ERR_MAX];
        data = dx_read_file(file, &len, e, sizeof(e));
    } else {
        mz_zip_archive z;
        memset(&z, 0, sizeof(z));
        if (mz_zip_reader_init_file(&z, file, 0)) {
            if (mz_zip_reader_locate_file(&z, "classes.dex", NULL, 0) >= 0) {
                size_t sz = 0;
                mz_uint idx =
                    (mz_uint)mz_zip_reader_locate_file(&z, "classes.dex", NULL, 0);
                void *buf = mz_zip_reader_extract_to_heap(&z, idx, &sz, 0);
                if (buf) {
                    data = xmalloc(sz ? sz : 1);
                    memcpy(data, buf, sz);
                    len = sz;
                    free(buf);
                }
            }
            mz_zip_reader_end(&z);
        }
    }
    cJSON *arr = cJSON_CreateArray();
    cJSON_AddItemToObject(root, "candidates", arr);
    if (!data)
        return;
    DxStrHit *hits = NULL;
    int nh = 0;
    dx_extract_strings(data, len, 6, 1, 0, 60, &hits, &nh);
    free(data);
    int added = 0;
    for (int i = 0; i < nh && added < 20; i++) {
        const char *t = hits[i].txt;
        int interesting = 0;
        for (const char *c = t; *c; c++) {
            if (isdigit((unsigned char)*c) || *c == '_')
                interesting = 1;
        }
        int has_up = 0, has_low = 0;
        for (const char *c = t; *c; c++) {
            if (isupper((unsigned char)*c))
                has_up = 1;
            if (islower((unsigned char)*c))
                has_low = 1;
        }
        if (has_up && !has_low)
            interesting = 1;
        if (interesting) {
            char off[32];
            snprintf(off, sizeof(off), "0x%lx", (unsigned long)hits[i].off);
            cJSON *o = cJSON_CreateObject();
            cJSON_AddItemToArray(arr, o);
            cJSON_AddStringToObject(o, "offset", off);
            cJSON_AddStringToObject(o, "text", t);
            added++;
        }
    }
    for (int i = 0; i < nh; i++)
        free(hits[i].txt);
    free(hits);
}

int dx_profile_init(const char *file, const char *out, const char *name,
                    char *err, size_t errcap)
{
    char derr[GDX_ERR_MAX];
    int kind = dx_detect_kind(file, derr, sizeof(derr));
    if (kind == KIND_NONE) {
        snprintf(err, errcap, "%s", derr);
        return -1;
    }
    if (kind == KIND_XAPK) {
        snprintf(err, errcap,
                 "XAPK: bongkar dulu (unpack), lalu profile-init pada apk di "
                 "dalamnya");
        return -1;
    }
    int is_exe = kind == KIND_EXE;
    cJSON *root = cJSON_CreateObject();
    cJSON_AddStringToObject(root, "name",
                            name && *name ? name : dx_basename(file));
    cJSON_AddStringToObject(root, "target", is_exe ? "exe" : "apk");
    cJSON_AddStringToObject(
        root, "instructions",
        is_exe
            ? "Isi 'patches' dengan patch aktif (enabled=true). Offset EXE: "
              "absolut ('0x401000') atau section ('.text+0x123'). Cari "
              "kandidat string: gdx strings <exe>"
            : "Isi 'patches' dengan patch aktif. Field 'file' = path di dalam "
              "apk (mis. lib/arm64-v8a/libnative.so / classes.dex). Tipe "
              "'entry' menambah/mengganti file di dalam apk (source relatif "
              "terhadap file profil ini).");
    add_skeleton_patches(root, is_exe);
    add_candidates(root, kind, file);
    char *printed = cJSON_Print(root);
    cJSON_Delete(root);
    if (!printed) {
        snprintf(err, errcap, "gagal membuat profil");
        return -1;
    }
    char dest[GDX_PATH_MAX];
    if (out && *out) {
        snprintf(dest, sizeof(dest), "%s", out);
    } else {
        const char *b = dx_basename(file);
        size_t n = strlen(b);
        const char *dot = strrchr(b, '.');
        size_t stem = (dot && dot != b) ? (size_t)(dot - b) : n;
        snprintf(dest, sizeof(dest), "%.*s.cheats.json", (int)stem, b);
    }
    int r = dx_write_file_atomic(dest, printed, strlen(printed));
    free(printed);
    if (r != 0) {
        snprintf(err, errcap, "gagal menulis profil: %s", dest);
        return -1;
    }
    printf("[OK] Kerangka profil dibuat: %s\n", dest);
    printf("     Edit patch (enabled=true, find/replace sesuai game), lalu: "
           "apply %s --profile %s\n",
           file, dest);
    return 0;
}
