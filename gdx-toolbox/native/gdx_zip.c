/* GDX-Toolbox native — deteksi, bongkar, pasang, inspeksi, strings. */
#include "gdx.h"

#include <ctype.h>
#include <dirent.h>
#include <errno.h>
#include <sys/stat.h>

#include "cJSON.h"
#include "miniz.h"

/* ---------------- deteksi ---------------- */

int dx_detect_kind(const char *path, char *err, size_t errcap)
{
    if (!path_exists(path)) {
        snprintf(err, errcap, "file tidak ditemukan: %s", path);
        return KIND_NONE;
    }
    FILE *f = fopen(path, "rb");
    if (f) {
        unsigned char mag[2] = { 0, 0 };
        fread(mag, 1, 2, f);
        fclose(f);
        if (mag[0] == 'M' && mag[1] == 'Z')
            return KIND_EXE;
    }
    mz_zip_archive z;
    memset(&z, 0, sizeof(z));
    if (mz_zip_reader_init_file(&z, path, 0)) {
        int has_manifest = 0, has_dex = 0, has_apk = 0;
        mz_uint n = mz_zip_reader_get_num_files(&z);
        for (mz_uint i = 0; i < n; i++) {
            mz_zip_archive_file_stat st;
            if (!mz_zip_reader_file_stat(&z, i, &st))
                continue;
            if (strcmp(st.m_filename, "AndroidManifest.xml") == 0)
                has_manifest = 1;
            if (strcmp(st.m_filename, "classes.dex") == 0)
                has_dex = 1;
            if (dx_ends_with_ci(st.m_filename, ".apk"))
                has_apk = 1;
        }
        mz_zip_reader_end(&z);
        if (has_apk)
            return KIND_XAPK;
        if (has_manifest || has_dex)
            return KIND_APK;
        return KIND_ZIP;
    }
    return KIND_UNKNOWN;
}

/* ---------------- info json ---------------- */

static int write_info_json(const char *outdir, const char *kind,
                           const char *source, cJSON *entries,
                           char *err, size_t errcap)
{
    cJSON *root = cJSON_CreateObject();
    cJSON_AddStringToObject(root, "source", source);
    cJSON_AddStringToObject(root, "kind", kind);
    cJSON_AddItemToObject(root, "entries", entries ? entries : cJSON_CreateObject());
    char *printed = cJSON_Print(root);
    cJSON_Delete(root);
    if (!printed) {
        snprintf(err, errcap, "gagal serialisasi " GDX_INFO_NAME);
        return -1;
    }
    char info[GDX_PATH_MAX];
    dx_path_join(info, sizeof(info), outdir, GDX_INFO_NAME);
    int r = dx_write_file(info, printed, strlen(printed));
    free(printed);
    if (r != 0) {
        snprintf(err, errcap, "gagal menulis " GDX_INFO_NAME);
        return -1;
    }
    return 0;
}

/* ---------------- ekstrak zip ---------------- */

static int extract_zip_to(const char *zippath, const char *outdir,
                          int with_info, const char *kind,
                          char *err, size_t errcap)
{
    mz_zip_archive z;
    memset(&z, 0, sizeof(z));
    if (!mz_zip_reader_init_file(&z, zippath, 0)) {
        snprintf(err, errcap, "bukan zip valid: %s", zippath);
        return -1;
    }
    cJSON *entries = with_info ? cJSON_CreateObject() : NULL;
    mz_uint n = mz_zip_reader_get_num_files(&z);
    for (mz_uint i = 0; i < n; i++) {
        mz_zip_archive_file_stat st;
        if (!mz_zip_reader_file_stat(&z, i, &st)) {
            snprintf(err, errcap, "gagal membaca entry ke-%u di %s", (unsigned)i,
                     zippath);
            goto fail;
        }
        if (st.m_is_directory)
            continue;
        char name[2048];
        mz_uint need = mz_zip_reader_get_filename(&z, i, name, sizeof(name));
        if (need >= sizeof(name)) {
            snprintf(err, errcap, "nama entry terlalu panjang di %s", zippath);
            goto fail;
        }
        if (!dx_safe_entry_name(name)) {
            snprintf(err, errcap, "entry berbahaya (zip-slip) ditolak: %s", name);
            goto fail;
        }
        size_t sz = 0;
        void *buf = mz_zip_reader_extract_to_heap(&z, i, &sz, 0);
        if (!buf && st.m_uncomp_size > 0) {
            snprintf(err, errcap, "gagal ekstrak entry: %s", name);
            goto fail;
        }
        char dest[GDX_PATH_MAX];
        dx_path_join(dest, sizeof(dest), outdir, name);
        char parent[GDX_PATH_MAX];
        dx_dirname(dest, parent, sizeof(parent));
        if (dx_mkdir_p(parent) != 0) {
            snprintf(err, errcap, "gagal membuat folder: %s", parent);
            free(buf);
            goto fail;
        }
        if (dx_write_file(dest, buf ? buf : "", sz) != 0) {
            snprintf(err, errcap, "gagal menulis file: %s", dest);
            free(buf);
            goto fail;
        }
        free(buf);
        if (entries) {
            cJSON *e = cJSON_CreateObject();
            cJSON_AddItemToObject(e, "size", cJSON_CreateNumber((double)st.m_uncomp_size));
            cJSON_AddItemToObject(e, "compress", cJSON_CreateNumber((double)st.m_method));
            cJSON_AddItemToObject(e, "crc", cJSON_CreateNumber((double)st.m_crc32));
            cJSON_AddItemToObject(entries, name, e);
        }
    }
    mz_zip_reader_end(&z);
    if (with_info)
        return write_info_json(outdir, kind, dx_basename(zippath), entries, err, errcap);
    return 0;

fail:
    if (entries)
        cJSON_Delete(entries);
    mz_zip_reader_end(&z);
    return -1;
}

/* ---------------- bongkar exe ---------------- */

static void sanitize_section_name(const char *raw, char *out, size_t cap,
                                  const char *used[], int nused)
{
    char base[64];
    size_t j = 0;
    for (size_t i = 0; raw[i] && j + 1 < sizeof(base); i++) {
        unsigned char c = (unsigned char)raw[i];
        if (isalnum(c) || c == '.' || c == '_' || c == '-')
            base[j++] = (char)c;
    }
    base[j] = 0;
    /* buang titik di awal & akhir ( ".text" -> "text" ) */
    size_t start = 0;
    while (start < j && base[start] == '.')
        start++;
    if (start) {
        memmove(base, base + start, j - start + 1);
        j -= start;
    }
    while (j > 0 && base[j - 1] == '.')
        base[--j] = 0;
    if (j == 0)
        snprintf(base, sizeof(base), "unnamed");
    snprintf(out, cap, "%s", base);
    int k = 1;
    for (;;) {
        int clash = 0;
        for (int i = 0; i < nused; i++)
            if (strcmp(used[i], out) == 0)
                clash = 1;
        if (!clash)
            break;
        k++;
        snprintf(out, cap, "%s_%d", base, k);
    }
}

int dx_unpack_exe(const char *path, const char *outdir, char *err, size_t errcap)
{
    size_t len = 0;
    unsigned char *data = dx_read_file(path, &len, err, errcap);
    if (!data)
        return -1;
    DxPE pe;
    if (dx_pe_parse(data, len, &pe, err, errcap) != 0) {
        free(data);
        return -1;
    }
    if (dx_mkdir_p(outdir) != 0) {
        snprintf(err, errcap, "gagal membuat folder: %s", outdir);
        goto fail;
    }
    {
        char secdir[GDX_PATH_MAX];
        dx_path_join(secdir, sizeof(secdir), outdir, "sections");
        if (dx_mkdir_p(secdir) != 0) {
            snprintf(err, errcap, "gagal membuat folder: %s", secdir);
            goto fail;
        }
        static char namesbuf[256][80];
        const char *used[256];
        int nused = 0;
        for (int i = 0; i < pe.nsec && nused < 256; i++) {
            char safe[80];
            sanitize_section_name(pe.sections[i].name, safe, sizeof(safe),
                                  used, nused);
            snprintf(namesbuf[nused], sizeof(namesbuf[0]), "%s", safe);
            used[nused] = namesbuf[nused];
            nused++;
            char fpath[GDX_PATH_MAX];
            char fname[96];
            snprintf(fname, sizeof(fname), "%s.bin", safe);
            dx_path_join(fpath, sizeof(fpath), secdir, fname);
            size_t off = pe.sections[i].rawptr;
            size_t sz = pe.sections[i].rawsize;
            if (off > len)
                sz = 0;
            else if (off + sz > len)
                sz = len - off;
            if (dx_write_file(fpath, data + off, sz) != 0) {
                snprintf(err, errcap, "gagal menulis section: %s", fpath);
                goto fail;
            }
        }
    }
    if (pe.overlay_size) {
        char fpath[GDX_PATH_MAX];
        dx_path_join(fpath, sizeof(fpath), outdir, "overlay.bin");
        if (dx_write_file(fpath, data + (len - pe.overlay_size),
                          pe.overlay_size) != 0) {
            snprintf(err, errcap, "gagal menulis overlay.bin");
            goto fail;
        }
    }
    { /* pe_info.json */
        cJSON *root = cJSON_CreateObject();
        cJSON_AddStringToObject(root, "arch", pe.is64 ? "PE32+" : "PE32");
        cJSON_AddStringToObject(root, "machine", dx_machine_name(pe.machine));
        cJSON_AddNumberToObject(root, "machine_code", pe.machine);
        cJSON_AddNumberToObject(root, "entry_rva", (double)pe.entry_rva);
        cJSON_AddNumberToObject(root, "entry_va",
                                (double)(pe.image_base + pe.entry_rva));
        cJSON_AddNumberToObject(root, "image_base", (double)pe.image_base);
        cJSON_AddNumberToObject(root, "size_of_headers", (double)pe.size_of_headers);
        cJSON_AddNumberToObject(root, "checksum", (double)pe.checksum);
        cJSON_AddStringToObject(root, "subsystem", dx_subsystem_name(pe.subsystem));
        cJSON *secs = cJSON_CreateArray();
        cJSON_AddItemToObject(root, "sections", secs);
        for (int i = 0; i < pe.nsec; i++) {
            cJSON *s = cJSON_CreateObject();
            cJSON_AddStringToObject(s, "name", pe.sections[i].name);
            cJSON_AddNumberToObject(s, "vsize", (double)pe.sections[i].vsize);
            cJSON_AddNumberToObject(s, "vaddr", (double)pe.sections[i].vaddr);
            cJSON_AddNumberToObject(s, "rawsize", (double)pe.sections[i].rawsize);
            cJSON_AddNumberToObject(s, "rawptr", (double)pe.sections[i].rawptr);
            cJSON_AddNumberToObject(s, "chars", (double)pe.sections[i].chars);
            cJSON_AddItemToArray(secs, s);
        }
        cJSON *imps = cJSON_CreateArray();
        cJSON_AddItemToObject(root, "imports", imps);
        for (int i = 0; i < pe.nimports; i++) {
            cJSON *im = cJSON_CreateObject();
            cJSON_AddStringToObject(im, "dll", pe.imports[i].dll);
            cJSON *fs = cJSON_CreateArray();
            cJSON_AddItemToObject(im, "funcs", fs);
            for (int j = 0; j < pe.imports[i].nfuncs; j++)
                cJSON_AddItemToArray(fs,
                                     cJSON_CreateString(pe.imports[i].funcs[j]));
            cJSON_AddItemToArray(imps, im);
        }
        cJSON *ex = cJSON_CreateObject();
        cJSON_AddItemToObject(root, "exports", ex);
        if (pe.exp_dll[0])
            cJSON_AddStringToObject(ex, "name", pe.exp_dll);
        cJSON_AddNumberToObject(ex, "count", pe.exp_count);
        cJSON *efs = cJSON_CreateArray();
        cJSON_AddItemToObject(ex, "funcs", efs);
        for (int i = 0; i < pe.nexports; i++)
            cJSON_AddItemToArray(efs, cJSON_CreateString(pe.exports[i]));
        cJSON_AddNumberToObject(root, "overlay_size", (double)pe.overlay_size);
        char *printed = cJSON_Print(root);
        cJSON_Delete(root);
        if (printed) {
            char fpath[GDX_PATH_MAX];
            dx_path_join(fpath, sizeof(fpath), outdir, "pe_info.json");
            dx_write_file(fpath, printed, strlen(printed));
            free(printed);
        }
    }
    { /* imports.txt */
        char fpath[GDX_PATH_MAX];
        dx_path_join(fpath, sizeof(fpath), outdir, "imports.txt");
        size_t alloc = 256, blen = 0;
        char *buf = xmalloc(alloc);
        buf[0] = 0;
        for (int i = 0; i < pe.nimports; i++) {
            size_t need = strlen(pe.imports[i].dll) + 4;
            for (int j = 0; j < pe.imports[i].nfuncs; j++)
                need += strlen(pe.imports[i].funcs[j]) + 2;
            while (alloc < blen + need + 4) {
                alloc *= 2;
                buf = xrealloc(buf, alloc);
            }
            blen += (size_t)snprintf(buf + blen, alloc - blen, "%s: ",
                                     pe.imports[i].dll);
            for (int j = 0; j < pe.imports[i].nfuncs; j++) {
                blen += (size_t)snprintf(buf + blen, alloc - blen, "%s%s",
                                         j ? ", " : "",
                                         pe.imports[i].funcs[j]);
            }
            buf[blen++] = '\n';
            buf[blen] = 0;
        }
        dx_write_file(fpath, buf, blen);
        free(buf);
    }
    { /* exports.txt */
        char fpath[GDX_PATH_MAX];
        dx_path_join(fpath, sizeof(fpath), outdir, "exports.txt");
        size_t alloc = 256, blen = 0;
        char *buf = xmalloc(alloc);
        buf[0] = 0;
        if (pe.exp_dll[0]) {
            blen += (size_t)snprintf(buf, alloc, "DLL: %s (%d fungsi)\n",
                                     pe.exp_dll, pe.exp_count);
        }
        for (int i = 0; i < pe.nexports; i++) {
            size_t need = strlen(pe.exports[i]) + 4;
            while (alloc < blen + need + 4) {
                alloc *= 2;
                buf = xrealloc(buf, alloc);
            }
            blen += (size_t)snprintf(buf + blen, alloc - blen, "%s\n",
                                     pe.exports[i]);
        }
        dx_write_file(fpath, buf, blen);
        free(buf);
    }
    dx_pe_free(&pe);
    free(data);
    return 0;

fail:
    dx_pe_free(&pe);
    free(data);
    return -1;
}

/* ---------------- bongkar ---------------- */

static int dir_is_empty(const char *path)
{
    DIR *d = opendir(path);
    if (!d)
        return 0;
    int empty = 1;
    struct dirent *e;
    while ((e = readdir(d))) {
        if (strcmp(e->d_name, ".") && strcmp(e->d_name, "..")) {
            empty = 0;
            break;
        }
    }
    closedir(d);
    return empty;
}

static void derive_outdir(const char *file, char *out, size_t cap)
{
    const char *b = dx_basename(file);
    size_t n = strlen(b);
    const char *dot = strrchr(b, '.');
    size_t stem = (dot && dot != b) ? (size_t)(dot - b) : n;
    snprintf(out, cap, "%.*s_unpacked", (int)stem, b);
}

int dx_unpack(const char *path, const char *outdir_in, char *err, size_t errcap)
{
    char outdir[GDX_PATH_MAX];
    if (outdir_in && *outdir_in)
        snprintf(outdir, sizeof(outdir), "%s", outdir_in);
    else
        derive_outdir(path, outdir, sizeof(outdir));
    dx_to_slashes(outdir);

    int kind = dx_detect_kind(path, err, errcap);
    if (kind == KIND_NONE)
        return -1;
    if (path_exists(outdir) && !path_is_dir(outdir)) {
        snprintf(err, errcap, "folder tujuan bukan folder: %s", outdir);
        return -1;
    }
    if (path_is_dir(outdir) && !dir_is_empty(outdir)) {
        snprintf(err, errcap, "folder tujuan sudah ada & tidak kosong: %s",
                 outdir);
        return -1;
    }
    if (kind == KIND_EXE)
        return dx_unpack_exe(path, outdir, err, errcap);
    if (kind == KIND_UNKNOWN) {
        snprintf(err, errcap, "file bukan zip/APK/XAPK/EXE yang dikenal: %s",
                 path);
        return -1;
    }
    if (dx_mkdir_p(outdir) != 0) {
        snprintf(err, errcap, "gagal membuat folder: %s", outdir);
        return -1;
    }
    if (extract_zip_to(path, outdir, 1, dx_kind_name(kind), err, errcap) != 0)
        return -1;
    if (kind == KIND_XAPK) { /* bongkar tiap apk di dalamnya */
        DIR *d = opendir(outdir);
        if (d) {
            struct dirent *e;
            char apks[128][512];
            int napk = 0;
            while ((e = readdir(d)) && napk < 128) {
                if (dx_ends_with_ci(e->d_name, ".apk")) {
                    char full[GDX_PATH_MAX];
                    dx_path_join(full, sizeof(full), outdir, e->d_name);
                    if (!path_is_dir(full))
                        snprintf(apks[napk++], sizeof(apks[0]), "%s", e->d_name);
                }
            }
            closedir(d);
            for (int i = 0; i < napk; i++) {
                char inner_in[GDX_PATH_MAX], inner_out[GDX_PATH_MAX];
                dx_path_join(inner_in, sizeof(inner_in), outdir, apks[i]);
                char rel[600];
                snprintf(rel, sizeof(rel), "%s/%s", GDX_INNER_DIR, apks[i]);
                dx_path_join(inner_out, sizeof(inner_out), outdir, rel);
                if (extract_zip_to(inner_in, inner_out, 0, NULL, err, errcap) != 0)
                    return -1;
            }
        }
    }
    return 0;
}

/* ---------------- pack ---------------- */

typedef struct {
    char *rel;
    unsigned char *data;
    size_t size;
    int level; /* 0 = stored, 6 = deflate */
} PackEnt;

static int cmp_str(const void *a, const void *b)
{
    return strcmp(*(char *const *)a, *(char *const *)b);
}

static int walk_files(const char *base, const char *rel,
                      char ***out, int *n, int *cap)
{
    char dir[GDX_PATH_MAX];
    if (rel[0])
        dx_path_join(dir, sizeof(dir), base, rel);
    else
        snprintf(dir, sizeof(dir), "%s", base);
    DIR *d = opendir(dir);
    if (!d)
        return -1;
    struct dirent *e;
    while ((e = readdir(d))) {
        if (!strcmp(e->d_name, ".") || !strcmp(e->d_name, ".."))
            continue;
        char childrel[GDX_PATH_MAX];
        if (rel[0])
            snprintf(childrel, sizeof(childrel), "%s/%s", rel, e->d_name);
        else
            snprintf(childrel, sizeof(childrel), "%s", e->d_name);
        if (!rel[0] && strcmp(e->d_name, GDX_INNER_DIR) == 0)
            continue; /* hasil bongkar apk di dalam xapk */
        if (strcmp(childrel, GDX_INFO_NAME) == 0)
            continue;
        if (dx_ends_with_ci(childrel, ".bak"))
            continue;
        char full[GDX_PATH_MAX];
        dx_path_join(full, sizeof(full), base, childrel);
        if (path_is_dir(full)) {
            if (walk_files(base, childrel, out, n, cap) != 0) {
                closedir(d);
                return -1;
            }
        } else {
            if (*n == *cap) {
                *cap = *cap ? *cap * 2 : 128;
                *out = xrealloc(*out, sizeof(char *) * (size_t)*cap);
            }
            (*out)[(*n)++] = xstrdup(childrel);
        }
    }
    closedir(d);
    return 0;
}

int dx_pack(const char *dir, const char *outpath, char *err, size_t errcap)
{
    if (!path_is_dir(dir)) {
        snprintf(err, errcap, "folder tidak ditemukan: %s", dir);
        return -1;
    }
    char **rels = NULL;
    int nrels = 0, caprels = 0;
    if (walk_files(dir, "", &rels, &nrels, &caprels) != 0) {
        snprintf(err, errcap, "gagal membaca folder: %s", dir);
        goto fail_rel;
    }
    if (nrels > 1)
        qsort(rels, (size_t)nrels, sizeof(char *), cmp_str);

    /* peta kompresi dari info unpack (bila ada) */
    cJSON *info_root = NULL, *info_entries = NULL;
    {
        char info[GDX_PATH_MAX];
        dx_path_join(info, sizeof(info), dir, GDX_INFO_NAME);
        if (path_exists(info)) {
            size_t ilen = 0;
            char *ibuf = (char *)dx_read_file(info, &ilen, err, errcap);
            if (ibuf) {
                info_root = cJSON_ParseWithLength(ibuf, ilen);
                free(ibuf);
                if (info_root)
                    info_entries = cJSON_GetObjectItemCaseSensitive(info_root,
                                                                  "entries");
            }
        }
    }

    char tmp[GDX_PATH_MAX];
    snprintf(tmp, sizeof(tmp), "%s.tmp~", outpath);
    mz_zip_archive z;
    memset(&z, 0, sizeof(z));
    if (!mz_zip_writer_init_file(&z, tmp, 0)) {
        snprintf(err, errcap, "gagal membuat zip: %s", tmp);
        goto fail_all;
    }
    for (int i = 0; i < nrels; i++) {
        char full[GDX_PATH_MAX];
        dx_path_join(full, sizeof(full), dir, rels[i]);
        size_t flen = 0;
        unsigned char *fdata = dx_read_file(full, &flen, err, errcap);
        if (!fdata) {
            mz_zip_writer_end(&z);
            remove(tmp);
            goto fail_all;
        }
        int level = 6;
        if (info_entries) {
            cJSON *e = cJSON_GetObjectItemCaseSensitive(info_entries, rels[i]);
            if (e && cJSON_IsObject(e)) {
                cJSON *c = cJSON_GetObjectItemCaseSensitive(e, "compress");
                if (c && cJSON_IsNumber(c) && c->valueint == 0)
                    level = 0;
            }
        }
        if (!mz_zip_writer_add_mem(&z, rels[i], fdata, flen, level)) {
            free(fdata);
            mz_zip_writer_end(&z);
            remove(tmp);
            snprintf(err, errcap, "gagal menambah entry: %s", rels[i]);
            goto fail_all;
        }
        free(fdata);
    }
    {
        mz_bool fin = mz_zip_writer_finalize_archive(&z);
        mz_bool ended = mz_zip_writer_end(&z);
        if (!fin || !ended) {
            remove(tmp);
            snprintf(err, errcap, "gagal finalisasi zip");
            goto fail_all;
        }
    }
    remove(outpath);
    if (rename(tmp, outpath) != 0) {
        remove(tmp);
        snprintf(err, errcap, "gagal menulis output: %s", outpath);
        goto fail_all;
    }
    if (info_root)
        cJSON_Delete(info_root);
    for (int i = 0; i < nrels; i++)
        free(rels[i]);
    free(rels);
    return 0;

fail_all:
    if (info_root)
        cJSON_Delete(info_root);
fail_rel:
    for (int i = 0; i < nrels; i++)
        free(rels[i]);
    free(rels);
    return -1;
}

/* ---------------- inspect ---------------- */

static int is_dex_name(const char *n)
{
    size_t ln = strlen(n);
    if (ln < 11 || strncmp(n, "classes", 7) != 0)
        return 0;
    if (strcmp(n + ln - 4, ".dex") != 0)
        return 0;
    for (size_t i = 7; i + 4 < ln; i++)
        if (!isdigit((unsigned char)n[i]))
            return 0;
    return 1;
}

typedef struct {
    char name[96];
    int cnt;
} TopItem;

static int cmp_top(const void *a, const void *b)
{
    const TopItem *x = (const TopItem *)a;
    const TopItem *y = (const TopItem *)b;
    return y->cnt - x->cnt;
}

int dx_inspect(const char *path, char *err, size_t errcap)
{
    int kind = dx_detect_kind(path, err, errcap);
    if (kind == KIND_NONE)
        return -1;
    long fsize = 0;
    {
        struct stat st;
        if (stat(path, &st) == 0)
            fsize = (long)st.st_size;
    }
    printf("File  : %s (%s)\n", path, dx_human((unsigned long long)fsize));

    if (kind == KIND_EXE) {
        size_t len = 0;
        unsigned char *data = dx_read_file(path, &len, err, errcap);
        if (!data)
            return -1;
        DxPE pe;
        if (dx_pe_parse(data, len, &pe, err, errcap) != 0) {
            free(data);
            return -1;
        }
        free(data);
        printf("Jenis : EXE (%s, %s)\n", pe.is64 ? "PE32+" : "PE32",
               dx_machine_name(pe.machine));
        printf("Entry : RVA 0x%x  VA 0x%llx  ImageBase 0x%llx\n",
               (unsigned)pe.entry_rva,
               (unsigned long long)(pe.image_base + pe.entry_rva),
               (unsigned long long)pe.image_base);
        printf("Subsystem: %s   Checksum: 0x%x\n",
               dx_subsystem_name(pe.subsystem), (unsigned)pe.checksum);
        printf("Sections (%d):\n", pe.nsec);
        printf("  %-10s %-12s %-12s %-12s %-12s\n", "Nama", "VA", "Raw ptr",
               "Raw size", "VSize");
        for (int i = 0; i < pe.nsec; i++)
            printf("  %-10s 0x%010x 0x%010x 0x%010x 0x%010x\n",
                   pe.sections[i].name, (unsigned)pe.sections[i].vaddr,
                   (unsigned)pe.sections[i].rawptr,
                   (unsigned)pe.sections[i].rawsize,
                   (unsigned)pe.sections[i].vsize);
        printf("Imports: %d DLL\n", pe.nimports);
        for (int i = 0; i < pe.nimports && i < 8; i++) {
            printf("  %s (%d fungsi): ", pe.imports[i].dll,
                   pe.imports[i].nfuncs);
            for (int j = 0; j < pe.imports[i].nfuncs && j < 6; j++)
                printf("%s%s", j ? ", " : "", pe.imports[i].funcs[j]);
            if (pe.imports[i].nfuncs > 6)
                printf(", ...");
            printf("\n");
        }
        if (pe.nimports > 8)
            printf("  ... +%d DLL lagi\n", pe.nimports - 8);
        printf("Exports: %d fungsi%s%s%s\n", pe.exp_count,
               pe.exp_dll[0] ? " (" : "", pe.exp_dll[0] ? pe.exp_dll : "",
               pe.exp_dll[0] ? ")" : "");
        printf("Overlay: %s\n", dx_human((unsigned long long)pe.overlay_size));
        dx_pe_free(&pe);
        return 0;
    }
    if (kind == KIND_UNKNOWN) {
        snprintf(err, errcap, "file tidak dikenali (bukan zip/APK/XAPK/EXE)");
        return -1;
    }

    mz_zip_archive z;
    memset(&z, 0, sizeof(z));
    if (!mz_zip_reader_init_file(&z, path, 0)) {
        snprintf(err, errcap, "bukan zip valid: %s", path);
        return -1;
    }
    mz_uint n = mz_zip_reader_get_num_files(&z);
    unsigned long long usize = 0, csize = 0;
    int stored = 0, deflated = 0, has_manifest = 0, dex_count = 0, so_count = 0;
    int signed_ = 0;
    char obb[512] = "";
    char inner[512] = "";
    TopItem tops[512];
    int ntops = 0;
    for (mz_uint i = 0; i < n; i++) {
        mz_zip_archive_file_stat st;
        if (!mz_zip_reader_file_stat(&z, i, &st))
            continue;
        usize += st.m_uncomp_size;
        csize += st.m_comp_size;
        if (st.m_method == 0)
            stored++;
        else if (st.m_method == 8)
            deflated++;
        const char *nm = st.m_filename;
        if (strcmp(nm, "AndroidManifest.xml") == 0)
            has_manifest = 1;
        if (is_dex_name(nm))
            dex_count++;
        if (dx_ends_with_ci(nm, ".so"))
            so_count++;
        if (dx_ends_with_ci(nm, ".obb") && strlen(obb) + strlen(nm) + 2 < sizeof(obb)) {
            if (obb[0])
                strcat(obb, ", ");
            strcat(obb, nm);
        }
        if (dx_ends_with_ci(nm, ".apk") && strlen(inner) + strlen(nm) + 2 < sizeof(inner)) {
            if (inner[0])
                strcat(inner, ", ");
            strcat(inner, nm);
        }
        if (strncmp(nm, "META-INF/", 9) == 0) {
            if (dx_ends_with_ci(nm, ".SF") || dx_ends_with_ci(nm, ".RSA") ||
                dx_ends_with_ci(nm, ".DSA") || dx_ends_with_ci(nm, ".EC"))
                signed_ = 1;
        }
        char top[96];
        const char *slash = strchr(nm, '/');
        if (slash) {
            size_t tn = (size_t)(slash - nm);
            if (tn >= sizeof(top))
                tn = sizeof(top) - 1;
            memcpy(top, nm, tn);
            top[tn] = 0;
        } else {
            snprintf(top, sizeof(top), "(root)");
        }
        int found = -1;
        for (int t = 0; t < ntops; t++)
            if (strcmp(tops[t].name, top) == 0)
                found = t;
        if (found >= 0)
            tops[found].cnt++;
        else if (ntops < 512) {
            snprintf(tops[ntops].name, sizeof(tops[0].name), "%s", top);
            tops[ntops].cnt = 1;
            ntops++;
        }
    }
    mz_zip_reader_end(&z);

    const char *label = kind == KIND_APK ? "APK"
                        : kind == KIND_XAPK ? "XAPK (berisi APK)"
                                            : "ZIP";
    printf("Jenis : %s\n", label);
    printf("Entries: %u  (deflated %d / stored %d)\n", (unsigned)n, deflated,
           stored);
    printf("Ukuran : %s -> %s\n", dx_human((unsigned long long)fsize),
           dx_human(usize));
    printf("Deteksi: ");
    int first = 1;
#define SEP() do { if (!first) printf(" | "); first = 0; } while (0)
    if (has_manifest) { SEP(); printf("AndroidManifest.xml"); }
    if (dex_count) { SEP(); printf("classes.dex x%d", dex_count); }
    if (so_count) { SEP(); printf(".so x%d", so_count); }
    if (obb[0]) { SEP(); printf("OBB: %s", obb); }
    SEP();
    printf("signature %s", signed_ ? "ADA" : "TIDAK ADA");
#undef SEP
    printf("\n");
    if (inner[0])
        printf("APK dalam: %s\n", inner);
    if (ntops > 1)
        qsort(tops, (size_t)ntops, sizeof(TopItem), cmp_top);
    printf("Struktur top-level:\n");
    for (int i = 0; i < ntops && i < 12; i++)
        printf("  %-28s %d entries\n", tops[i].name, tops[i].cnt);
    return 0;
}

/* ---------------- perintah strings ---------------- */

int dx_cmd_strings(const char *path, const char *entry, int min_len,
                   const char *enc, int limit, char *err, size_t errcap)
{
    int want_ascii = 1, want_utf16 = 1;
    char e[32];
    size_t ei = 0;
    const char *src_enc = enc && *enc ? enc : "both";
    for (; src_enc[ei] && ei + 1 < sizeof(e); ei++)
        e[ei] = (char)tolower((unsigned char)src_enc[ei]);
    e[ei] = 0;
    if (strcmp(e, "ascii") == 0)
        want_utf16 = 0;
    else if (strcmp(e, "utf16") == 0)
        want_ascii = 0;

    unsigned char *data = NULL;
    size_t len = 0;
    char src[GDX_PATH_MAX + 256];

    if (path_exists(path) && !path_is_dir(path)) {
        FILE *f = fopen(path, "rb");
        mz_zip_archive z;
        memset(&z, 0, sizeof(z));
        int iszip = f && mz_zip_reader_init_file(&z, path, 0);
        if (f)
            fclose(f);
        if (iszip) {
            const char *use = entry;
            char dexname[] = "classes.dex";
            if (!use) {
                if (mz_zip_reader_locate_file(&z, dexname, NULL, 0) >= 0)
                    use = dexname;
                else {
                    mz_zip_reader_end(&z);
                    snprintf(err, errcap,
                             "file zip — tentukan entry, contoh: "
                             "--entry lib/arm64-v8a/libnative.so");
                    return -1;
                }
            }
            if (mz_zip_reader_locate_file(&z, use, NULL, 0) < 0) {
                mz_zip_reader_end(&z);
                snprintf(err, errcap, "entry tidak ada: %s", use);
                return -1;
            }
            int idx = (int)mz_zip_reader_locate_file(&z, use, NULL, 0);
            size_t sz = 0;
            void *buf = mz_zip_reader_extract_to_heap(&z, (mz_uint)idx, &sz, 0);
            if (!buf && sz == 0) {
                /* entry kosong: buffer boleh kosong */
                data = xmalloc(1);
                len = 0;
            } else if (!buf) {
                mz_zip_reader_end(&z);
                snprintf(err, errcap, "gagal ekstrak entry: %s", use);
                return -1;
            } else {
                data = xmalloc(sz ? sz : 1);
                memcpy(data, buf, sz);
                len = sz;
                free(buf);
            }
            mz_zip_reader_end(&z);
            snprintf(src, sizeof(src), "%s!%s", path, use);
        } else {
            char serr[GDX_ERR_MAX];
            data = dx_read_file(path, &len, serr, sizeof(serr));
            if (!data) {
                snprintf(err, errcap, "%s", serr);
                return -1;
            }
            snprintf(src, sizeof(src), "%s", path);
        }
    } else {
        snprintf(err, errcap, "file tidak ditemukan: %s", path);
        return -1;
    }

    DxStrHit *hits = NULL;
    int nhits = 0;
    dx_extract_strings(data, len, min_len, want_ascii, want_utf16, limit,
                       &hits, &nhits);
    free(data);
    printf("Strings dari %s (min %d char, %d hasil%s):\n", src, min_len, nhits,
           nhits >= limit ? ", terbatas" : "");
    for (int i = 0; i < nhits; i++)
        printf("  %08lx  %s\n", (unsigned long)hits[i].off, hits[i].txt);
    for (int i = 0; i < nhits; i++)
        free(hits[i].txt);
    free(hits);
    return 0;
}
