# CameraX and TFLite use reflection/metadata internally; keep model and tensor metadata intact.
-keep class org.tensorflow.lite.** { *; }
-dontwarn org.tensorflow.lite.**
-keep class androidx.camera.** { *; }
-dontwarn androidx.camera.**
