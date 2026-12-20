// RobMotion — konfigurasi render. Frame JPEG kualitas tinggi; WebGL lewat GPU (ANGLE).
// Komputer tanpa GPU: jalankan dengan variabel GL=swangle (jauh lebih lambat).
import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(95);
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer((process.env.GL as Parameters<typeof Config.setChromiumOpenGlRenderer>[0]) || "angle");
